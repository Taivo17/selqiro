#!/usr/bin/env python3
"""Offline regression tests for the exact phone-image handoff continuation."""
import copy
import importlib.util
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch
import zipfile

HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('mobile_continuation_test_helpers',
    HERE / 'continuation_helpers.py')
C = importlib.util.module_from_spec(spec)
spec.loader.exec_module(C)


class Continuation(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.addCleanup(self.temporary.cleanup)
        self.home = Path(self.temporary.name)
        self.modules = C.isolated_modules()
        self.modules.__enter__()
        self.addCleanup(self.modules.__exit__, None, None, None)
        self.fixture = C.Fixture(self.home)

    def harness(self):
        return C.Harness(self.fixture, self.fixture.seal())

    def assert_old_unchanged(self, package, history):
        self.assertEqual(C.frozen_tree(self.fixture.old_package), package)
        self.assertEqual(C.frozen_tree(self.fixture.old_journal), history)

    def test_production_pins_and_unchanged_220_test_six_route_scope(self):
        settings = C.P.S
        self.assertEqual(settings.BASE, '41705d3b40130d4fdb1295cdad939b21acf232c6')
        self.assertEqual(settings.REMOTE_BASE, '170733a13a095105e0bdb7d586971a7bfe875b70')
        self.assertEqual(settings.ORIGINAL_MANIFEST,
            '3ec2b2c22375c3786156d77d2d1a7cd1380ee834726627d9c2fcb758579c4c16')
        self.assertEqual(settings.ORIGINAL_REPORT,
            'eafcf50952fe37070a8df49c24e1fefd4b6b5687084655bd095081f87c269987')
        self.assertEqual(settings.ORIGINAL_BYTES, 208603)
        self.assertEqual((settings.ORIGINAL_COMMAND_COUNT, settings.ORIGINAL_TEST_INDEX,
                          settings.ORIGINAL_HANDOFF_INDEX), (110, 82, 109))
        self.assertEqual(settings.TEST_COUNT, 220)
        self.assertEqual(settings.TEST_FILES, C.O.TEST_FILES)
        self.assertEqual(settings.ROUTES, C.O.ROUTES)
        self.assertEqual((len(settings.TEST_FILES), len(settings.ROUTES)), (18, 6))
        self.assertEqual(len(settings.ALLOWED_DELTA), 12)
        self.assertFalse(any(name.startswith(('src/', 'supabase/')) for name in settings.ALLOWED_DELTA))

    def test_real_handoff_command_rejects_released_schema_and_accepts_generated_pair(self):
        # The real renderer runs as an isolated child. No build, Git write,
        # database, network, or provider command is part of this test.
        for name, raw in ((C.RENDERER, self.fixture.base[C.RENDERER]),
                          (C.STATE, self.fixture.base[C.STATE]),
                          (C.HANDOFF, self.fixture.base[C.HANDOFF])):
            C.write(self.home / 'check' / name, raw)
        command = [sys.executable, '-I', '-B',
                   str(self.home / 'check' / C.RENDERER), '--check']
        result = subprocess.run(command, capture_output=True, check=False, timeout=10)
        self.assertEqual(result.returncode, 1)
        self.assertEqual(C.sha(result.stdout), C.P.S.ORIGINAL_HANDOFF_STDOUT)
        self.assertEqual(result.stderr, b'')
        C.write(self.home / 'check' / C.STATE, self.fixture.candidate[C.STATE])
        C.write(self.home / 'check' / C.HANDOFF, self.fixture.candidate[C.HANDOFF])
        before = C.frozen_tree(self.home / 'check')
        result = subprocess.run(command, capture_output=True, check=False, timeout=10)
        self.assertEqual(result.returncode, 0)
        self.assertEqual(result.stdout, b'HANDOFF_CHECK=PASS\n')
        self.assertEqual(C.frozen_tree(self.home / 'check'), before)

    def test_sealer_deterministic_reuses_original_sql_runtime_and_corrected_docs(self):
        first = self.fixture.seal('first.zip')
        second = self.fixture.seal('second.zip')
        self.assertEqual(first['sha256'], second['sha256'])
        self.assertEqual(first['new_candidate_tests'], 220)
        self.assertEqual(first['new_candidate_build_limit'], 1)
        self.assertEqual(first['database_write_limit'], 1)
        self.assertTrue(first['independent_readback_required'])
        self.assertEqual(first['original_journal_writes'], 0)
        self.assertEqual(first['original_database_files_unchanged'], 5)
        self.assertEqual(first['original_display_string_changes_verified'], 7)
        self.assertEqual(first['committed_handoff']['state_sha256'],
                         C.sha(self.fixture.candidate[C.STATE]))
        with zipfile.ZipFile(first['file']) as sealed:
            root = C.P.S.PREFIX + '/'
            for name in C.P.DATABASE_FILES:
                self.assertEqual(sealed.read(root + 'database/' + name),
                    (self.fixture.old_package / 'database' / name).read_bytes())
            for name in C.P.ACCEPTED:
                self.assertEqual(sealed.read(root + 'accepted/' + name + '.py'),
                    (self.fixture.old_package / (name + '.py')).read_bytes())
            for target, names in (('runtime/', C.P.REUSED), ('supervisor_runtime/', C.P.SUPERVISOR)):
                for name in names:
                    self.assertEqual(sealed.read(root + target + name + '.py'),
                        (self.fixture.old_package / target / (name + '.py')).read_bytes())
            manifest = json.loads(sealed.read(root + 'manifest.json'))
            self.assertEqual({row['path'] for row in manifest['delta']}, C.P.S.ALLOWED_DELTA)

    def test_sealer_rejects_malformed_or_manually_changed_handoff(self):
        original = dict(self.fixture.candidate)
        for name, replacement, expected in (
            (C.STATE, b'{"format":"wrong"}', 'PACKAGE_HANDOFF_STATE_INVALID'),
            (C.STATE, b'{"format":"x","format":"y"}', 'PACKAGE_HANDOFF_STATE_INVALID'),
            (C.HANDOFF, b'# Manual replacement\n', 'PACKAGE_HANDOFF_RENDER_CHANGED')):
            with self.subTest(path=name, expected=expected):
                self.fixture.candidate = dict(original)
                self.fixture.candidate[name] = replacement
                with self.assertRaisesRegex(ValueError, expected):
                    self.fixture.seal()
                self.assertFalse((self.home / 'continuation.zip').exists())
        self.fixture.candidate = dict(original)
        self.fixture.candidate[C.RENDERER] += b'\n# Changed checker\n'
        with self.fixture.sealer(), self.assertRaisesRegex(ValueError, 'ACCEPTED_HANDOFF_RENDERER_CHANGED'):
            C.P.verify_handoff(self.home, self.fixture.commit)

    def test_sealer_refuses_non_child_report_mutation_or_unreviewed_paths(self):
        self.fixture.parent = C.P.S.REMOTE_BASE
        with self.assertRaisesRegex(ValueError, 'PACKAGE_EXACT_TWO_COMMIT_LINEAGE_REQUIRED'):
            self.fixture.seal()
        self.fixture.parent = C.P.S.BASE
        original = dict(self.fixture.candidate)
        forbidden = ('src/app/api/example/route.ts', 'supabase/releases/advertising-mobile-image-v1/apply.sql',
                     'scripts/releases/my_area_management/verification.py',
                     'scripts/releases/profile_news/database.py',
                     'scripts/releases/advertising_mobile_image/settings.py',
                     'tests/advertising-mobile-image/protocol.test.cjs', 'package-lock.json')
        for name in forbidden:
            with self.subTest(path=name):
                self.fixture.candidate = dict(original)
                self.fixture.candidate[name] = self.fixture.candidate.get(name, b'') + b'\n// Changed\n'
                with self.assertRaisesRegex(ValueError, 'UNREVIEWED_RECOVERY_PATH'):
                    self.fixture.seal()
        self.fixture.candidate = original
        raw = self.fixture.report.read_bytes()
        C.write(self.fixture.report, raw.replace(b'CLI_EXECUTION_FAILED', b'CLI_EXECUTION_PASSED'))
        with self.assertRaisesRegex(ValueError, 'ORIGINAL_REPORT_CHANGED'):
            self.fixture.seal()

    def test_delta_requires_both_docs_and_rejects_invalid_modes_or_duplicate_paths(self):
        harness = self.harness()
        rows = harness.manifest['delta']
        harness.source_module.validate_delta(rows)
        for missing in (C.STATE, C.HANDOFF):
            with self.subTest(missing=missing), self.assertRaisesRegex(harness.support.Stop, 'RECOVERY_HANDOFF_CORRECTION_REQUIRED'):
                harness.source_module.validate_delta([row for row in rows if row['path'] != missing])
        bad = copy.deepcopy(rows)
        bad[0]['new_mode'] = '120000'
        with self.assertRaisesRegex(harness.support.Stop, 'RECOVERY_NEW_FILE_INVALID'):
            harness.source_module.validate_delta(bad)
        bad = copy.deepcopy(rows)
        bad[-1]['path'] = bad[0]['path']
        with self.assertRaisesRegex(harness.support.Stop, 'UNREVIEWED_RECOVERY_PATH'):
            harness.source_module.validate_delta(bad)

    def test_bootstrap_refuses_changed_or_symlink_payload_before_loading_runtime(self):
        proof = self.fixture.seal()
        with zipfile.ZipFile(proof['file']) as sealed:
            sealed.extractall(self.home)
        root = self.home / C.P.S.PREFIX
        bootstrap = C.H.load('mobile_continue_rejected_bootstrap', data=(root / 'jatka.py').read_bytes())
        path = root / 'prior.py'
        raw = path.read_bytes()
        path.write_bytes(raw + b'\nraise AssertionError("must not execute")\n')
        with self.assertRaisesRegex(ValueError, 'PACKAGE_FILE_CHANGED'):
            bootstrap.load_verified(root)
        path.unlink()
        C.write(self.home / 'outside.py', raw)
        path.symlink_to(self.home / 'outside.py')
        with self.assertRaisesRegex(ValueError, 'PACKAGE_FILE_INVALID'):
            bootstrap.load_verified(root)
        self.assertNotIn(C.NAMESPACE + 'workflow', sys.modules)

    def test_prior_accepts_unset_optional_git_config_but_only_exact_tests_only_stop(self):
        harness = self.harness()
        prior = harness.prior_module
        prior.validate_prior(self.fixture.old, self.home / 'selqiro', self.fixture.original_manifest)
        self.assertEqual(self.fixture.old['commands'][3]['exit_code'], 1)
        mutations = (
            ('stage', lambda data: data.update(stage='build')),
            ('stop', lambda data: data.update(last_stop='SOMETHING_ELSE')),
            ('build', lambda data: data.update(build_attempted=True)),
            ('build intent', lambda data: data.update(build_intent={'started': True})),
            ('database', lambda data: data['database_requests'].append({'stage': 'preflight'})),
            ('push', lambda data: data.update(push_attempted=True)),
            ('source', lambda data: data['source'].update(tree='0' * 40)),
            ('input', lambda data: data.update(inputs_sha256='0' * 64)),
            ('command count', lambda data: data['commands'].append(C.command_row())),
            ('handoff stage', lambda data: data['commands'][109].update(stage='build')),
            ('handoff code', lambda data: data['commands'][109].update(exit_code=2)),
            ('handoff output', lambda data: data['commands'][109].update(stdout_sha256='0' * 64)),
            ('handoff bytes', lambda data: data['commands'][109].update(stdout_bytes=73)),
            ('process cleanup', lambda data: data['commands'][3].update(cleanup='uncertain')),
            ('stream close', lambda data: data['commands'][3]['process_completion'].update(stream_close='pending')),
            ('child alive', lambda data: data['commands'][3]['process_completion'].update(child_reaped=False)),
            ('stdout incomplete', lambda data: data['commands'][3].update(stdout_complete=False)),
            ('unexpected exit', lambda data: data['commands'][3].update(stage='git_status')),
            ('tests exit', lambda data: data['commands'][82].update(exit_code=1)),
            ('tests index', lambda data: data['checks']['tests'].update(command_index=81)),
            ('proof output', lambda data: data['checks']['tests'].update(stdout_sha256='0' * 64)),
            ('test count', lambda data: data['checks']['tests']['result'].update(tests=219, **{'pass': 219})),
            ('false handoff proof', lambda data: data['checks'].update(handoff={'status': 'passed'})),
        )
        for name, mutate in mutations:
            with self.subTest(mutation=name):
                data = copy.deepcopy(self.fixture.old)
                mutate(data)
                with self.assertRaises(harness.support.Stop):
                    prior.validate_prior(data, self.home / 'selqiro', self.fixture.original_manifest)

    def test_old_lease_is_read_only_and_rejects_even_same_byte_replacement(self):
        harness = self.harness()
        package, history = C.frozen_tree(self.fixture.old_package), C.frozen_tree(self.fixture.old_journal)
        prior = harness.prior()
        try:
            readonly = harness.prior_module.ReadOnlySnapshot(prior.directory, prior.data)
            with self.assertRaisesRegex(harness.support.Stop, 'ORIGINAL_JOURNAL_WRITE_REFUSED'):
                readonly.save()
            self.assert_old_unchanged(package, history)
            file = self.fixture.old_package / 'README.txt'
            replacement = self.home / 'same-bytes'
            C.write(replacement, file.read_bytes(), 0o644)
            replacement.replace(file)
            with self.assertRaisesRegex(harness.support.Stop, 'ORIGINAL_HISTORY_OR_PACKAGE_CHANGED'):
                prior.require_unchanged()
        finally:
            prior.close()

    def test_wrong_old_cursor_or_package_refused_before_any_source_or_provider_step(self):
        harness = self.harness()
        cursor = self.fixture.old_journal / 'cursor.json'
        raw = cursor.read_bytes()
        data = json.loads(raw)
        data['sha256'] = '0' * 64
        C.write(cursor, C.encoded(data))
        self.assertEqual(harness.run(), 1)
        self.assertEqual(harness.latest()['last_stop'], 'EXACT_ORIGINAL_CHECKPOINT_REQUIRED')
        self.assertEqual(harness.events, [])
        C.write(cursor, raw)
        (self.fixture.old_package / 'runtime/verification.py').write_bytes(b'# changed\n')
        self.assertEqual(harness.run(), 1)
        self.assertEqual(harness.latest()['last_stop'], 'ORIGINAL_PACKAGE_CHANGED')
        self.assertEqual(harness.events, [])

    def test_old_local_dependency_drift_refused_without_history_write_or_fetch(self):
        harness = self.harness()
        package, history = C.frozen_tree(self.fixture.old_package), C.frozen_tree(self.fixture.old_journal)
        harness.original_inputs['dependencies']['sha256'] = '0' * 64
        self.assertEqual(harness.run(), 1)
        self.assertEqual(harness.latest()['last_stop'], 'SOURCE_OR_DEPENDENCIES_CHANGED')
        self.assertEqual(harness.events, [])
        self.assert_old_unchanged(package, history)

    def test_changed_candidate_delta_refused_before_fast_forward(self):
        harness = self.harness()
        self.fixture.candidate[C.HANDOFF] += b'\nUnsealed edit\n'
        self.assertEqual(harness.run(), 1)
        self.assertEqual(harness.latest()['last_stop'], 'RECOVERY_EXACT_DELTA_CHANGED')
        self.assertEqual(harness.events, ['fetch'])
        self.assertEqual(harness.head, C.P.S.BASE)

    def test_candidate_worktree_overlay_bytes_are_verified(self):
        harness = self.harness()
        prior, journal = harness.prior(), harness.new_journal()
        try:
            prior.bind(journal)
            guard = harness.source_module.RecoveryGuard(self.home / 'selqiro', {}, journal, harness.manifest, prior)
            for row in harness.manifest['delta']:
                C.write(guard.target / row['path'], self.fixture.candidate[row['path']], 0o644)
            with patch.object(harness.accepted_guard, 'snapshot', return_value=harness.inputs['source']):
                self.assertEqual(guard.snapshot(), harness.inputs['source'])
                C.write(guard.target / C.STATE, b'{}\n')
                with self.assertRaisesRegex(harness.support.Stop, 'RECOVERY_OVERLAY_BYTES_CHANGED'):
                    guard.snapshot()
        finally:
            journal.close()
            prior.close()

    def test_fresh_inputs_drift_after_tests_prevents_handoff_build_database_and_push(self):
        harness = self.harness()
        def mutate(stage, journal):
            if stage == 'tests':
                harness.inputs['dependencies']['sha256'] = '0' * 64
        harness.after_command = mutate
        self.assertEqual(harness.run(), 1)
        self.assertEqual(harness.latest()['last_stop'], 'SOURCE_OR_DEPENDENCIES_CHANGED')
        self.assertEqual(harness.events, ['fetch', 'merge', 'tests'])
        self.assertEqual(harness.apply_calls, 0)
        self.assertEqual(harness.remote, C.P.S.REMOTE_BASE)

    def test_success_is_fresh_checks_one_build_one_apply_independent_readback_one_push(self):
        harness = self.harness()
        package, history = C.frozen_tree(self.fixture.old_package), C.frozen_tree(self.fixture.old_journal)
        self.assertEqual(harness.run(), 0, harness.output.getvalue())
        self.assertEqual(harness.events, ['fetch', 'merge', 'tests', 'handoff', 'build',
            'database_preflight', 'database_apply', 'database_verify', 'push'])
        result = harness.latest()
        self.assertEqual(result['stage'], 'complete')
        self.assertEqual(result['commit'], self.fixture.commit)
        self.assertEqual(result['push'], 'verified')
        self.assertEqual(harness.apply_calls, 1)
        self.assertEqual(result['database_apply_count'], 1)
        self.assertEqual(result['checks']['tests']['result']['pass'], 220)
        self.assertEqual(set(result['checks']), {'tests', 'handoff', 'build'})
        self.assertNotEqual(result['checks']['tests']['command_index'], 82)
        self.assertNotEqual(result['inputs_sha256'], self.fixture.old['inputs_sha256'])
        self.assertEqual(result['continuation']['original_checks'], self.fixture.old['checks'])
        self.assertEqual(result['continuation']['original_build_attempted'], False)
        self.assertEqual(result['continuation']['original_journal_writes'], 0)
        self.assertTrue(result['original_evidence_unchanged'])
        self.assertEqual(result['original_local_verification']['inputs_sha256'], self.fixture.old['inputs_sha256'])
        self.assert_old_unchanged(package, history)
        # An already completed continuation emits another immutable report, but
        # never starts another check, build, database command, fetch, or push.
        events = list(harness.events)
        new_journal = self.home / 'Library/Application Support/Selqiro/profile-news-20261215' / harness.proof['manifest_sha256']
        checkpoints = C.frozen_tree(new_journal)
        self.assertEqual(harness.run(), 0, harness.output.getvalue())
        self.assertEqual(harness.events, events)
        self.assertEqual(C.frozen_tree(new_journal), checkpoints)
        self.assertNotEqual(harness.reports[-1]['path'], harness.reports[-2]['path'])
        self.assertEqual(harness.latest(), result)
        self.assert_old_unchanged(package, history)

    def test_unconfirmed_build_is_never_retried_and_never_reaches_database(self):
        harness = self.harness()
        def interrupt(stage, journal):
            if stage == 'build':
                raise harness.support.Stop('SYNTHETIC_BUILD_ACK_LOST')
        harness.after_command = interrupt
        self.assertEqual(harness.run(), 1)
        self.assertEqual(harness.latest()['last_stop'], 'SYNTHETIC_BUILD_ACK_LOST')
        self.assertTrue(harness.latest()['build_attempted'])
        harness.after_command = None
        self.assertEqual(harness.run(), 1)
        self.assertEqual(harness.latest()['last_stop'], 'BUILD_NOT_CONFIRMED_NO_AUTOMATIC_RETRY')
        self.assertEqual(harness.events.count('build'), 1)
        self.assertEqual(harness.apply_calls, 0)
        self.assertNotIn('push', harness.events)

    def test_apply_ack_alone_cannot_push_and_retry_only_reads_back(self):
        harness = self.harness()
        harness.verify_state = 'before'
        self.assertEqual(harness.run(), 1)
        self.assertEqual(harness.apply_calls, 1)
        self.assertNotIn('push', harness.events)
        self.assertNotEqual(harness.latest().get('database_commit_confirmation', {}).get('state'), 'after')
        harness.verify_state = None
        self.assertEqual(harness.run(), 0, harness.output.getvalue())
        self.assertEqual(harness.apply_calls, 1)
        self.assertEqual(harness.events.count('build'), 1)
        self.assertEqual(harness.events.count('database_apply'), 1)
        self.assertEqual(harness.events.count('database_verify'), 2)
        self.assertEqual(harness.events.count('push'), 1)


if __name__ == '__main__':
    unittest.main(verbosity=2)
