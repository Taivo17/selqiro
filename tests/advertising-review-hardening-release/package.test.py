"""Offline release binding and recovery checks; synthetic Git/DB boundaries only."""
import copy
import hashlib
import importlib.util
import json
from pathlib import Path
import sys
import tempfile
import types
import unittest
from unittest.mock import patch
import zipfile

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location(
    'selqiro_review_hardening_release_fixture', ROOT / 'tests/advertising-server-release/helpers.py')
H = importlib.util.module_from_spec(spec)
spec.loader.exec_module(H)
P = H.load('selqiro_advertising_review_hardening_packager', path=ROOT / 'scripts/releases/advertising_review_hardening/package.py')
H.P = P


class Source(H.Source):
    def __init__(self):
        super().__init__()
        raw = (ROOT / P.ACCEPTED_PACKAGER).read_bytes()
        self.base[P.ACCEPTED_PACKAGER] = raw
        self.candidate[P.ACCEPTED_PACKAGER] = raw

    def git(self, repo, *args):
        if args == ('rev-parse', '--verify', '--end-of-options', self.commit + '^{commit}'):
            self.calls.append(args)
            return (self.commit + '\n').encode()
        return super().git(repo, *args)


class ReviewHardeningRelease(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix='selqiro-review-hardening-release-test-')
        self.home = Path(self.temp.name).resolve()
        self.source = Source()
        self.git = patch.object(P, 'git', self.source.git)
        self.git.start()
        self.no_process = patch('subprocess.run', side_effect=AssertionError('Offline test cannot start a process'))
        self.no_process.start()
        self.modules = H.isolated_modules()
        self.modules.__enter__()

    def tearDown(self):
        self.modules.__exit__(None, None, None)
        self.no_process.stop()
        self.git.stop()
        self.temp.cleanup()

    def build(self, count=37, name='fixture-only.zip'):
        return P.build(self.home, 'candidate', count, self.home / name)

    def harness(self):
        proof = self.build()
        return H.Harness(self.home, proof['file'], proof)

    def real_cli_harness(self):
        harness = self.harness()
        cli = sys.modules[H.REUSED_PREFIX + 'cli']
        accepted_guard = harness.guard

        class RealCliGuard(accepted_guard):
            def install(self):
                result = super().install()
                # The inherited harness replaces all external commands. Restore
                # only the actual filesystem pin validator after its setup.
                harness.database.pinned_cli = cli.pinned_cli
                return result

        harness.guard = RealCliGuard
        return harness, cli

    def test_exact_parent_candidate_sql_and_all_sealed_bytes_are_bound(self):
        proof = self.build()
        same = self.build(name='fixture-only-again.zip')
        self.assertEqual(proof['sha256'], same['sha256'])
        self.assertEqual(proof['archive_files'], 26)
        self.assertEqual(proof['unchanged_runtime_sources'], 15)
        self.assertEqual(proof['display_only_string_changes'], 7)
        self.assertEqual(proof['database_write_limit'], 1)
        self.assertTrue(proof['independent_readback_required'])
        self.assertEqual(proof['release_scope'], 'private_advertising_review_hardening')
        self.assertEqual(proof['database_mutation'], 'intentional_advertising_conflicts_use_terminal_PT409')
        self.assertEqual(proof['version_and_permission_guards'], 'preserved')
        self.assertEqual(proof['automatic_resubmission'], 'none')
        for field in ('provider_calls', 'configuration_mutation', 'storage_object_mutation',
                      'user_content_mutation', 'backend_termination', 'project_restart'):
            self.assertEqual(proof[field], 'none_during_installation')
        self.assertEqual(proof['production_cpu_resolution'], 'not_yet_verified')
        self.assertEqual(proof['public_activation'], 'closed')
        self.assertEqual(proof['paid_activation'], 'closed')
        self.assertEqual(proof['mac_execution'], 'not_performed')
        self.assertEqual(proof['accepted_packager_sha256'], H.sha(self.source.base[P.ACCEPTED_PACKAGER]))
        with zipfile.ZipFile(proof['file']) as sealed:
            prefix = P.PREFIX + '/'
            manifest = json.loads(sealed.read(prefix + 'manifest.json'))
            self.assertEqual(manifest['candidate_commit'], self.source.commit)
            self.assertEqual(manifest['base_commit'], P.BASE)
            self.assertEqual(manifest['candidate_tree'], self.source.tree)
            self.assertEqual(manifest['candidate_branch'], P.BRANCH)
            for name, digest in manifest['files'].items():
                self.assertEqual(hashlib.sha256(sealed.read(prefix + name)).hexdigest(), digest)
            for name in P.DATABASE_FILES:
                self.assertEqual(sealed.read(prefix + 'database/' + name), self.source.candidate[P.DATABASE + name])
            for name in P.MODULES[1:]:
                actual = sealed.read(prefix + name + '.py')
                original = self.source.base[P.ACCEPTED_DIRECTORY + name + '.py']
                for before, after in P.DISPLAY_TEXT.get(name, ()):
                    self.assertIn(repr(after).encode(), actual)
                    actual = actual.replace(repr(after).encode(), repr(before).encode())
                self.assertEqual(actual, original)
        self.assertTrue(all(call[0] in ('rev-parse', 'rev-list', 'show', 'cat-file') for call in self.source.calls))

    def test_changed_accepted_packager_never_executes(self):
        self.source.candidate[P.ACCEPTED_PACKAGER] = b'raise AssertionError("must not execute")\n'
        with self.assertRaisesRegex(ValueError, 'ACCEPTED_PACKAGER_CHANGED'):
            self.build()
        self.assertFalse((self.home / 'fixture-only.zip').exists())

    def test_real_hardening_sql_is_sealed_without_synthetic_sql_fallback(self):
        # Other tests use deliberate transport/catalog fixtures. This check
        # requires every actual release file; a missing file is a test failure.
        actual = {name: (ROOT / P.DATABASE / name).read_bytes()
                  for name in P.DATABASE_FILES}
        self.source.candidate.update({P.DATABASE + name: raw
                                      for name, raw in actual.items()})
        contract = json.loads(actual['expected-contract.json'])
        self.assertEqual(contract['source_base_commit'], P.BASE)
        self.assertNotEqual(contract['baseline_sha256'], contract['installed_sha256'])
        for name in ('preflight.sql', 'apply.sql', 'verify.sql'):
            self.assertEqual(contract['sql_sha256'][name], H.sha(actual[name]))
        proof = self.build()
        with zipfile.ZipFile(proof['file']) as sealed:
            prefix = P.PREFIX + '/'
            manifest = json.loads(sealed.read(prefix + 'manifest.json'))
            for name, raw in actual.items():
                path = 'database/' + name
                self.assertEqual(sealed.read(prefix + path), raw)
                self.assertEqual(manifest['files'][path], H.sha(raw))

    def test_runtime_drift_or_ambiguous_progress_literal_refuses_seal(self):
        for path, original in self.source.base.items():
            if not path.endswith('.py') or path == P.ACCEPTED_PACKAGER:
                continue
            self.source.candidate[path] = original + b'\n# rejected runtime drift\n'
            with self.subTest(path=path), self.assertRaisesRegex(ValueError, 'ACCEPTED_RUNTIME_CHANGED'):
                self.build()
            self.source.candidate[path] = original
        path = P.ACCEPTED_DIRECTORY + 'workflow.py'
        literal = repr(P.DISPLAY_TEXT['workflow'][0][0]).encode()
        for raw in (self.source.base[path].replace(literal, b"'changed message'"),
                    self.source.base[path] + b'\nprint(' + literal + b')\n'):
            # Even a byte-identical base/candidate must still pass literal gates.
            self.source.base[path] = self.source.candidate[path] = raw
            with self.assertRaisesRegex(ValueError, 'PACKAGE_DISPLAY_TEXT_SOURCE_INVALID'):
                self.build()

    def test_only_direct_child_and_bound_settings_tests_routes_are_accepted(self):
        for parents in ([], ['f' * 40], [P.BASE, 'f' * 40]):
            self.source.parents = parents
            with self.subTest(parents=parents), self.assertRaisesRegex(ValueError, 'PACKAGE_EXPECTED_SINGLE_PARENT_REQUIRED'):
                self.build()
        self.source.parents = [P.BASE]
        path = P.DIRECTORY + 'settings.py'
        original = self.source.candidate[path]
        for before, after, code in (
                (P.BASE, 'f' * 40, 'PACKAGE_SETTINGS_BINDING_INVALID'),
                (P.BRANCH, 'work/other', 'PACKAGE_SETTINGS_BINDING_INVALID'),
                (P.PREFIX, 'different-package', 'PACKAGE_SETTINGS_BINDING_INVALID'),
                (P.FORMAT, 'different-v2', 'PACKAGE_SETTINGS_BINDING_INVALID'),
                (P.TEST_FILES[0], 'tests/missing.test.cjs', 'PACKAGE_VERIFICATION_SCOPE_INVALID'),
                (P.ROUTES[0], '/different/page', 'PACKAGE_VERIFICATION_SCOPE_INVALID')):
            self.source.candidate[path] = original.replace(before.encode(), after.encode())
            with self.subTest(binding=before), self.assertRaisesRegex(ValueError, code):
                self.build()

    def test_output_is_preserved_and_invalid_count_or_missing_test_cannot_seal(self):
        for count in (0, 501, True, 1.5):
            with self.subTest(count=count), self.assertRaisesRegex(ValueError, 'PACKAGE_TEST_COUNT_INVALID'):
                self.build(count=count)
        for path in P.TEST_FILES:
            raw = self.source.candidate.pop(path)
            with self.subTest(path=path), self.assertRaisesRegex(ValueError, 'PACKAGE_TEST_FILE_MISSING'):
                self.build()
            self.source.candidate[path] = raw
        destination = self.home / 'fixture-only.zip'
        destination.write_bytes(b'preserve this existing file')
        with self.assertRaisesRegex(ValueError, 'PACKAGE_OUTPUT_INVALID'):
            self.build()
        self.assertEqual(destination.read_bytes(), b'preserve this existing file')

    def test_sql_hash_nonce_readonly_contract_and_cli_pin_drift_refuse_seal(self):
        original = dict(self.source.candidate)
        for name, raw, rehash, code in (
                ('apply.sql', b'-- changed', False, 'DATABASE_FILE_CHANGED'),
                ('verify.sql', b"BEGIN; SELECT '__RUN_NONCE__'; COMMIT;", True, 'DATABASE_READ_ONLY_TEMPLATE_REQUIRED'),
                ('apply.sql', b"SELECT '__RUN_NONCE__', '__RUN_NONCE__';", True, 'DATABASE_SQL_TEMPLATE_INVALID'),
                ('cli-pin.json', b'{}', False, 'ACCEPTED_CLI_PIN_CHANGED')):
            self.source.candidate = dict(original)
            self.source.candidate[P.DATABASE + name] = raw
            if rehash:
                self.source.update_sql_hashes()
            with self.subTest(name=name), self.assertRaisesRegex(ValueError, code):
                self.build()
        self.source.candidate = dict(original)
        path = P.DATABASE + 'expected-contract.json'
        self.source.candidate[path] = original[path].replace(P.BASE.encode(), b'0' * 40)
        with self.assertRaisesRegex(ValueError, 'DATABASE_CONTRACT_INVALID'):
            self.build()
        self.source.candidate[path] = original[path].replace(b'"sql_sha256":', b'"sql_sha256": {}, "sql_sha256":')
        with self.assertRaisesRegex(ValueError, 'PACKAGE_DUPLICATE_JSON_KEY'):
            self.build()

    def test_bootstrap_refuses_tampered_or_symlinked_payload_before_import(self):
        proof = self.build()
        with zipfile.ZipFile(proof['file']) as sealed:
            sealed.extractall(self.home)
        root = self.home / P.PREFIX
        bootstrap = H.load(H.PREFIX + 'review_bad_bootstrap', data=(root / 'uuenda.py').read_bytes())
        path = root / 'workflow.py'
        original = path.read_bytes()
        path.write_bytes(original + b'\n# rejected tamper\n')
        with self.assertRaises(ValueError):
            bootstrap.load_verified(root)
        path.write_bytes(original)
        path = root / 'database/apply.sql'
        raw = path.read_bytes()
        path.unlink()
        target = self.home / 'outside.sql'
        target.write_bytes(raw)
        path.symlink_to(target)
        with self.assertRaises(ValueError):
            bootstrap.load_verified(root)
        self.assertNotIn(H.PREFIX + 'workflow', sys.modules)

    def test_workflow_builds_once_then_migrates_reads_back_and_pushes_exact_candidate(self):
        harness = self.harness()
        self.assertEqual(harness.support.BASE, P.BASE)
        self.assertEqual(harness.support.TEST_FILES, P.TEST_FILES)
        self.assertEqual(harness.support.ROUTES, P.ROUTES)
        self.assertEqual(len(harness.support.TEST_FILES), 24)
        self.assertIn('tests/advertising-review-hardening/client.test.cjs', harness.support.TEST_FILES)
        self.assertIn('tests/advertising-review-hardening/server.test.cjs', harness.support.TEST_FILES)
        self.assertEqual(len(harness.support.ROUTES), 7)
        self.assertIn('/api/v2/advertising-link-safety/[action]/route', harness.support.ROUTES)
        self.assertIn('/v2/admin/advertising/page', harness.support.ROUTES)
        self.assertEqual(harness.run(), 0, harness.output.getvalue())
        self.assertEqual(harness.events, ['tests', 'handoff', 'build', 'database_preflight', 'database_apply', 'database_verify', 'push'])
        self.assertEqual(harness.remote, self.source.commit)
        self.assertEqual(harness.apply_calls, 1)
        self.assertNotIn('Uudiste', harness.output.getvalue())
        self.assertIn('reklaami ülevaatuse aegumist', harness.output.getvalue())
        self.assertEqual(harness.latest()['checks']['tests']['result']['pass'], 37)
        self.assertTrue(harness.latest()['database_commit_confirmation']['separate_read_only_request'])

    def test_missing_cli_cache_stops_before_database_request_and_preserves_report(self):
        harness, _cli = self.real_cli_harness()
        self.assertEqual(harness.run(), 1)
        self.assertEqual(harness.events, ['tests', 'handoff', 'build'])
        self.assertEqual(harness.apply_calls, 0)
        self.assertEqual(harness.remote, P.BASE)
        report = harness.latest()
        self.assertEqual(report['last_stop'], 'CLI_CACHE_INVALID')
        self.assertEqual(report['database_apply_count'], 0)
        self.assertEqual(report['database_requests'], [])
        path = Path(harness.reports[0]['path'])
        self.assertTrue(path.is_file())
        self.assertIn('SAADA SEE FAIL:', harness.output.getvalue())

    def test_missing_pinned_package_metadata_cannot_bypass_existing_cli_check(self):
        # Tiny offline CLI blobs with the accepted pin structure make this
        # exercise the real validator without running or downloading a binary.
        pin_path = 'supabase/releases/owner-content-removal-v1/cli-pin.json'
        pin = json.loads(self.source.base[pin_path])
        bodies = {}
        for name, descriptor in pin['files'].items():
            executable = 'first_16_bytes_hex' in descriptor
            data = bytes.fromhex(descriptor['first_16_bytes_hex']) + name.encode() if executable else b'{}'
            descriptor.update(bytes=len(data), sha256=H.sha(data))
            bodies[name] = data
        raw = json.dumps(pin).encode()
        self.source.base[pin_path] = raw
        self.source.candidate[P.DATABASE + 'cli-pin.json'] = raw
        harness, cli = self.real_cli_harness()
        cache = self.home / cli.CACHE
        cache.mkdir(parents=True)
        for name, raw in bodies.items():
            if name.endswith('package.json'):
                continue
            path = cache / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(raw)
            path.chmod(0o700 if name in (cli.ENTRY, cli.SIDECAR) else 0o600)
        self.assertTrue((cache / cli.ENTRY).is_file())
        self.assertTrue((cache / cli.SIDECAR).is_file())
        self.assertFalse((cache / '@supabase/cli-darwin-arm64/package.json').exists())
        self.assertEqual(harness.run(), 1)
        self.assertEqual(harness.events, ['tests', 'handoff', 'build'])
        self.assertEqual(harness.apply_calls, 0)
        self.assertEqual(harness.remote, P.BASE)
        report = harness.latest()
        self.assertEqual(report['last_stop'], 'LOCAL_ERROR')
        self.assertEqual(report['database_apply_count'], 0)
        self.assertEqual(report['database_requests'], [])
        self.assertTrue(Path(harness.reports[0]['path']).is_file())

    def test_readme_explains_terminal_conflict_and_separate_production_validation(self):
        text = ' '.join(self.source.candidate[P.DIRECTORY + 'README.txt'].decode().split())
        for value in (P.BASE, P.PREFIX, '40001', 'PT409', 'Versiooni ja õiguste kontrollid',
                      'hilinenud vastus'.capitalize(), 'eraldi ainult lugemise',
                      'ei kutsu Google Web Risk API-t', 'ei muuda Verceli keskkonnamuutujaid',
                      'olemasolevat Git-autentimist', 'Supabase CLI-d', 'sünteetilisi',
                      'maksimaalselt üks kord', 'SAADA SEE FAIL:', 'Finderis',
                      'ei lõpeta andmebaasi ühendusi ega taaskäivita projekti',
                      'koormuse püsimine madalana kinnitatakse pärast pärispaigaldust'):
            self.assertIn(value, text)
        self.assertEqual(P.BASE, 'fb7d78a9ca809661063f0ed7e4cf33693ad234c9')
        self.assertEqual(P.BRANCH, 'work/reklaami-ulevaatuse-aegumine-20261222')
        self.assertEqual(P.DATABASE, 'supabase/releases/advertising-review-hardening-v1/')

    def test_lost_write_ack_and_unknown_read_resume_with_only_independent_read(self):
        harness = self.harness()
        harness.lost_ack, harness.verify_state = True, 'unknown'
        self.assertEqual(harness.run(), 1)
        self.assertEqual(harness.latest()['last_stop'], 'DATABASE_READBACK_NOT_CONFIRMED_NO_WRITE_RETRY')
        self.assertEqual(harness.remote, P.BASE)
        harness.verify_state = None
        self.assertEqual(harness.run(), 0, harness.output.getvalue())
        self.assertEqual(harness.apply_calls, 1)
        self.assertEqual(harness.events, ['tests', 'handoff', 'build', 'database_preflight', 'database_apply', 'database_verify', 'database_verify', 'push'])

    def test_completed_repeat_preserves_journal_and_produces_unique_report_without_work(self):
        harness = self.harness()
        self.assertEqual(harness.run(), 0, harness.output.getvalue())
        first_path = Path(harness.reports[0]['path'])
        first_bytes, first_report = first_path.read_bytes(), harness.latest()
        first_events = list(harness.events)
        journal = harness.home / 'Library/Application Support/Selqiro/profile-news-20261215' / harness.proof['manifest_sha256']
        originals = {path: path.read_bytes() for path in journal.glob('state-*.json')}
        self.assertEqual(harness.run(), 0, harness.output.getvalue())
        self.assertEqual(harness.events, first_events)
        self.assertEqual(harness.latest(), first_report)
        self.assertNotEqual(Path(harness.reports[1]['path']), first_path)
        self.assertEqual(first_path.read_bytes(), first_bytes)
        self.assertEqual({path: path.read_bytes() for path in journal.glob('state-*.json')}, originals)

    def test_older_receipt_or_apply_ack_cannot_authorize_review_release_publish(self):
        harness = self.harness()
        self.assertEqual(harness.run(), 0, harness.output.getvalue())
        journal = types.SimpleNamespace(data=harness.latest())
        package = {'database_files': harness.database_files}
        harness.database.require_verified(journal, package)
        confirmed = copy.deepcopy(journal.data['database_commit_confirmation'])
        for key, value in (('baseline_sha256', 'a' * 64), ('installed_sha256', 'b' * 64), ('stage', 'apply')):
            journal.data['database_commit_confirmation'] = copy.deepcopy(confirmed)
            journal.data['database_commit_confirmation']['response'][key] = value
            with self.subTest(key=key), self.assertRaisesRegex(harness.support.Stop, 'DATABASE_READBACK_REQUIRED'):
                harness.database.require_verified(journal, package)


if __name__ == '__main__':
    unittest.main(verbosity=2)
