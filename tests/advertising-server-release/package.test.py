"""Exercise the featured sealer through the accepted installer, entirely offline."""
import ast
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
# Reuse the accepted installer fixture and transports. They fake process/I/O
# boundaries, while the sealed bootstrap and all release guards run unchanged.
spec = importlib.util.spec_from_file_location(
    'selqiro_advertising_server_release_fixture', ROOT / 'tests/advertising-server-release/helpers.py')
H = importlib.util.module_from_spec(spec)
spec.loader.exec_module(H)
P = H.load('selqiro_advertising_server_packager', path=ROOT / 'scripts/releases/advertising_server/package.py')
H.P = P


class AdvertisingServerRelease(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix='selqiro-advertising-server-release-')
        self.home = Path(self.temp.name).resolve()
        self.source = H.Source()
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

    def build(self, name='featured.zip'):
        return P.build(self.home, 'candidate', 31, self.home / name)

    def harness(self):
        proof = self.build()
        return H.Harness(self.home, proof['file'], proof)

    def test_seal_binds_exact_parent_commit_tree_and_every_runtime_or_sql_byte(self):
        proof = self.build()
        again = self.build('same.zip')
        self.assertEqual(proof['sha256'], again['sha256'])
        self.assertEqual(proof['verified_accepted_runtime_sources'], 18)
        self.assertEqual(proof['unchanged_runtime_sources'], 15)
        self.assertEqual(proof['display_only_runtime_sources'], 3)
        self.assertEqual(proof['display_only_string_changes'], 7)
        self.assertEqual(proof['archive_files'], 26)
        self.assertEqual(proof['verification_files'], len(P.TEST_FILES))
        self.assertEqual(proof['route_count'], len(P.ROUTES))
        self.assertEqual(proof['release_scope'], 'private_advertising_server_drafts')
        self.assertEqual(proof['public_activation'], 'closed')
        self.assertEqual(proof['paid_activation'], 'closed')
        with zipfile.ZipFile(proof['file']) as sealed:
            prefix = P.PREFIX + '/'
            manifest = json.loads(sealed.read(prefix + 'manifest.json'))
            self.assertEqual(manifest['candidate_commit'], self.source.commit)
            self.assertEqual(manifest['base_commit'], P.BASE)
            self.assertEqual(manifest['candidate_branch'], P.BRANCH)
            self.assertEqual(manifest['candidate_tree'], self.source.tree)
            for name in P.MODULES[1:]:
                original = self.source.base[P.ACCEPTED_DIRECTORY + name + '.py']
                actual = sealed.read(prefix + name + '.py')
                for before, after in P.DISPLAY_TEXT.get(name, ()):
                    self.assertIn(repr(after).encode(), actual)
                    actual = actual.replace(repr(after).encode(), repr(before).encode())
                self.assertEqual(actual, original)
            for names, source, target in ((P.REUSED, 'scripts/releases/my_area_management/', 'runtime/'),
                    (P.SUPERVISOR, 'scripts/releases/profile_announcements/', 'supervisor_runtime/')):
                for name in names:
                    self.assertEqual(sealed.read(prefix + target + name + '.py'), self.source.base[source + name + '.py'])
            original = self.source.base[P.ACCEPTED_DIRECTORY + 'bootstrap.py']
            self.assertEqual(sealed.read(prefix + 'uuenda.py'), original.replace(b'@MANIFEST_SHA256@', proof['manifest_sha256'].encode()))
            for name, digest in manifest['files'].items():
                self.assertEqual(hashlib.sha256(sealed.read(prefix + name)).hexdigest(), digest)
            for name in P.DATABASE_FILES:
                self.assertEqual(sealed.read(prefix + 'database/' + name), self.source.candidate[P.DATABASE + name])
            self.assertNotIn(prefix + 'activate.py', sealed.namelist())
        self.assertTrue(all(call[0] in ('rev-parse', 'rev-list', 'show', 'cat-file') for call in self.source.calls))

    def test_display_adapter_changes_only_seven_literals_and_refuses_missing_or_ambiguous_source(self):
        changed_count = 0
        for module, changes in P.DISPLAY_TEXT.items():
            original = self.source.base[P.ACCEPTED_DIRECTORY + module + '.py']
            adjusted = P.adapt_display_text(module, original)
            original_tree = ast.parse(original)
            adjusted_tree = ast.parse(adjusted)
            original_values = [node.value for node in ast.walk(original_tree) if isinstance(node, ast.Constant)]
            adjusted_values = [node.value for node in ast.walk(adjusted_tree) if isinstance(node, ast.Constant)]
            self.assertEqual(len(original_values), len(adjusted_values))
            changed = [(old, new) for old, new in zip(original_values, adjusted_values) if old != new]
            self.assertEqual(set(changed), set(changes))
            changed_count += len(changed)
            for before, after in changes:
                adjusted = adjusted.replace(repr(after).encode(), repr(before).encode())
            self.assertEqual(adjusted, original)
            before, after = changes[0]
            with self.assertRaisesRegex(ValueError, 'PACKAGE_DISPLAY_TEXT_SOURCE_INVALID'):
                P.adapt_display_text(module, original.replace(repr(before).encode(), b"'changed message'"))
            with self.assertRaisesRegex(ValueError, 'PACKAGE_DISPLAY_TEXT_SOURCE_INVALID'):
                P.adapt_display_text(module, original + ('\nprint(%r)\n' % before).encode())
        self.assertEqual(changed_count, 7)
        protocol = self.source.base[P.ACCEPTED_DIRECTORY + 'database_protocol.py']
        self.assertEqual(P.adapt_display_text('database_protocol', protocol), protocol)

    def test_original_bootstrap_rebinds_featured_tests_routes_and_database_contract(self):
        harness = self.harness()
        self.assertEqual(harness.workflow.PREFIX, P.PREFIX)
        self.assertEqual(harness.support.BASE, P.BASE)
        self.assertEqual(harness.support.BRANCH, P.BRANCH)
        self.assertEqual(harness.support.TEST_FILES, P.TEST_FILES)
        self.assertEqual(harness.support.ROUTES, P.ROUTES)
        self.assertIn('tests/advertising-server/server.test.cjs', harness.support.TEST_FILES)
        self.assertIn('/v2/my-area/advertising/page', harness.support.ROUTES)
        self.assertIn('/api/v2/advertising-drafts/[action]/route', harness.support.ROUTES)
        self.assertFalse(any('native' in path or 'browser' in path for path in harness.support.TEST_FILES))
        binding = harness.database.release_binding({'database_files': harness.database_files})
        self.assertEqual(binding['contract']['baseline_sha256'], 'c' * 64)
        self.assertEqual(binding['contract']['installed_sha256'], 'd' * 64)
        self.assertEqual(harness.workflow.Verification.__bases__[0], harness.accepted_verification.Verification)

    def test_prior_identity_unreviewed_scope_or_nonchild_candidate_cannot_be_sealed(self):
        path = P.DIRECTORY + 'settings.py'
        original = self.source.candidate[path]
        variants = (
            (P.BASE, '6fa50f80dd0f6ecb6221c08d3cc081eca3c189fc', 'PACKAGE_SETTINGS_BINDING_INVALID'),
            (P.BRANCH, 'work/uudiste-logod-too-20261216', 'PACKAGE_SETTINGS_BINDING_INVALID'),
            (P.PREFIX, 'selqiro-uudiste-logod-too-20261216', 'PACKAGE_SETTINGS_BINDING_INVALID'),
            (P.TEST_FILES[0], 'tests/unreviewed.test.cjs', 'PACKAGE_VERIFICATION_SCOPE_INVALID'),
            (P.ROUTES[0], '/unreviewed/page', 'PACKAGE_VERIFICATION_SCOPE_INVALID'),
        )
        for before, after, error in variants:
            self.source.candidate[path] = original.replace(before.encode(), after.encode())
            with self.subTest(binding=before), self.assertRaisesRegex(ValueError, error):
                self.build()
        self.source.candidate[path] = original
        for parents in ([], ['f' * 40], [P.BASE, 'f' * 40]):
            self.source.parents = parents
            with self.subTest(parents=parents), self.assertRaisesRegex(ValueError, 'PACKAGE_EXPECTED_SINGLE_PARENT_REQUIRED'):
                self.build()
        self.assertFalse((self.home / 'featured.zip').exists())

    def test_accepted_runtime_drift_and_missing_application_test_refuse_archive(self):
        for path in self.source.base:
            if path.endswith('.py'):
                original = self.source.candidate[path]
                self.source.candidate[path] += b'\n# accepted source drift\n'
                with self.subTest(source=path), self.assertRaisesRegex(ValueError, 'ACCEPTED_RUNTIME_CHANGED'):
                    self.build()
                self.source.candidate[path] = original
        del self.source.candidate[P.TEST_FILES[0]]
        with self.assertRaisesRegex(ValueError, 'PACKAGE_TEST_FILE_MISSING'):
            self.build()
        self.assertFalse((self.home / 'featured.zip').exists())

    def test_sql_hash_nonce_readonly_contract_and_cli_pin_drift_refuse_archive(self):
        original = dict(self.source.candidate)
        variants = [
            ('apply.sql', b'-- changed\n', False, 'DATABASE_FILE_CHANGED'),
            ('verify.sql', b"BEGIN; SELECT '__RUN_NONCE__'; COMMIT;", True, 'DATABASE_READ_ONLY_TEMPLATE_REQUIRED'),
            ('apply.sql', b"SELECT '__RUN_NONCE__', '__RUN_NONCE__';", True, 'DATABASE_SQL_TEMPLATE_INVALID'),
            ('cli-pin.json', b'{}', False, 'ACCEPTED_CLI_PIN_CHANGED'),
        ]
        for name, value, rehash, error in variants:
            self.source.candidate = dict(original)
            self.source.candidate[P.DATABASE + name] = value
            if rehash:
                self.source.update_sql_hashes()
            with self.subTest(name=name), self.assertRaisesRegex(ValueError, error):
                self.build()
        self.source.candidate = dict(original)
        path = P.DATABASE + 'expected-contract.json'
        self.source.candidate[path] = original[path].replace(P.BASE.encode(), b'0' * 40)
        with self.assertRaisesRegex(ValueError, 'DATABASE_CONTRACT_INVALID'):
            self.build()
        self.source.candidate[path] = original[path].replace(b'"sql_sha256":', b'"sql_sha256": {}, "sql_sha256":')
        with self.assertRaisesRegex(ValueError, 'PACKAGE_DUPLICATE_JSON_KEY'):
            self.build()
        self.assertFalse((self.home / 'featured.zip').exists())

    def test_bootstrap_refuses_display_module_tampering_and_symlinked_sql_before_import(self):
        proof = self.build()
        with zipfile.ZipFile(proof['file']) as sealed:
            sealed.extractall(self.home)
        root = self.home / P.PREFIX
        bootstrap = H.load(H.PREFIX + 'featured_bad_bootstrap', data=(root / 'uuenda.py').read_bytes())
        path = root / 'workflow.py'
        original = path.read_bytes()
        path.write_bytes(original + b'\n# tampered adapted module\n')
        with self.assertRaises(ValueError):
            bootstrap.load_verified(root)
        path.write_bytes(original)
        path = root / 'database/apply.sql'
        original = path.read_bytes()
        path.unlink()
        target = self.home / 'same-sql.sql'
        target.write_bytes(original)
        path.symlink_to(target)
        with self.assertRaises(ValueError):
            bootstrap.load_verified(root)
        self.assertNotIn(H.PREFIX + 'workflow', sys.modules)

    def test_workflow_builds_once_then_installs_reads_back_and_pushes_exact_commit(self):
        harness = self.harness()
        self.assertEqual(harness.run(), 0, harness.output.getvalue())
        self.assertEqual(harness.events, ['tests', 'handoff', 'build', 'database_preflight', 'database_apply', 'database_verify', 'push'])
        self.assertEqual(harness.remote, self.source.commit)
        self.assertEqual(harness.apply_calls, 1)
        self.assertNotIn('Uudiste', harness.output.getvalue())
        self.assertIn('reklaamimustandi omandit', harness.output.getvalue())
        report = harness.latest()
        self.assertEqual(report['checks']['tests']['result']['pass'], 31)
        self.assertEqual(report['database_apply_count'], 1)
        self.assertTrue(report['database_commit_confirmation']['separate_read_only_request'])
        self.assertEqual(report['database_commit_confirmation']['response']['installed_sha256'], 'd' * 64)

    def test_lost_write_ack_and_unknown_read_resume_with_only_independent_read(self):
        harness = self.harness()
        harness.lost_ack, harness.verify_state = True, 'before'
        self.assertEqual(harness.run(), 1)
        before = harness.latest()
        self.assertEqual(before['last_stop'], 'DATABASE_READBACK_NOT_CONFIRMED_NO_WRITE_RETRY')
        self.assertEqual(before['database_apply_count'], 1)
        self.assertEqual(harness.remote, P.BASE)
        harness.verify_state = None
        self.assertEqual(harness.run(), 0, harness.output.getvalue())
        self.assertEqual(harness.events, ['tests', 'handoff', 'build', 'database_preflight', 'database_apply', 'database_verify', 'database_verify', 'push'])
        self.assertEqual(harness.apply_calls, 1)
        self.assertEqual(harness.latest()['database_requests'][1]['status'], 'not_confirmed')

    def test_completed_repeat_preserves_journal_and_emits_report_without_work(self):
        harness = self.harness()
        self.assertEqual(harness.run(), 0, harness.output.getvalue())
        first_path = Path(harness.reports[0]['path'])
        first_bytes, first_report = first_path.read_bytes(), harness.latest()
        original_events = list(harness.events)
        journal = harness.home / 'Library/Application Support/Selqiro/profile-news-20261215' / harness.proof['manifest_sha256']
        originals = {path: path.read_bytes() for path in journal.glob('state-*.json')}
        self.assertEqual(harness.run(), 0, harness.output.getvalue())
        self.assertEqual(harness.events, original_events)
        self.assertEqual(harness.latest(), first_report)
        self.assertNotEqual(Path(harness.reports[1]['path']), first_path)
        self.assertEqual(first_path.read_bytes(), first_bytes)
        self.assertEqual({path: path.read_bytes() for path in journal.glob('state-*.json')}, originals)

    def test_old_release_receipt_or_apply_ack_cannot_authorize_featured_publish(self):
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
