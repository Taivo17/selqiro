"""Focused continuation recovery with real Git/journals and simulated Next commands."""
import copy
import datetime
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import sys
import types
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
RUNTIME = ROOT / 'scripts/releases/announcement_presentation_continue'
spec = importlib.util.spec_from_file_location('original_release_fixture',
    ROOT / 'tests/announcement-presentation-runner.test.py')
F = importlib.util.module_from_spec(spec)
spec.loader.exec_module(F)
S, J, G, V, R = F.S, F.JOURNAL, F.G, F.V, F.REPORTING


def load(name):
    module = types.ModuleType('selqiro_announcement_presentation_continue_' + name)
    module.__file__ = str(RUNTIME / (name + '.py'))
    sys.modules[module.__name__] = module
    exec(compile(Path(module.__file__).read_bytes(), module.__file__, 'exec'), module.__dict__)
    return module


B, P, C, W = [load(name) for name in ('build_outputs', 'prior', 'verification', 'workflow')]
STATS = {'original_simulated_builds': 0, 'continuation_simulated_builds': 0}


class ContinuationFixture(unittest.TestCase):
    def setUp(self):
        # Reuse setup only. The inherited module's 19 old tests are not run.
        F.Fixture.setUp(self)
        self.addCleanup(F.Fixture.tearDown, self)
        (self.home / 'Downloads').mkdir(mode=0o700)
        self.bin = self.home / 'bin'; self.bin.mkdir()
        self.node = self.bin / 'node'; self.node.write_text('fixture node binary\n')
        self.node.chmod(0o700)
        deps = self.local / 'node_modules/sharp'; deps.mkdir(parents=True)
        self.dependency = deps / 'index.js'; self.dependency.write_text('fixture dependency\n')
        self.environment_file = self.local / '.env.local'
        self.environment_file.write_text('FIXTURE_ONLY=1\n')
        self.env = S.environment(self.home)
        self.env['PATH'] = str(self.bin) + os.pathsep + self.env.get('PATH', '')
        self.original_id = S.sha(S.canonical(self.manifest))
        self.old = J.Journal(self.home, self.original_id, self.local, self.manifest)
        self.addCleanup(self.old.close)
        self.guard = G.GitGuard(self.local, self.env, self.old, self.manifest,
                               allowed_origins=(str(self.origin),))
        self.guard.install()
        self.original_calls, self.new_calls = [], []
        self.sequence = 0
        with patch.object(V, 'command', self.fake_command(self.original_calls, 'original')):
            with patch('builtins.print'):
                with self.assertRaisesRegex(S.Stop, 'EXTERNAL_INPUT_SYMLINK_REFUSED'):
                    V.Verification(self.guard).run()
        self.assertEqual(self.original_calls, ['tests', 'handoff', 'build'])
        self.assertEqual(set(self.old.data['checks']), {'tests', 'handoff'})
        self.old.data['last_stop'] = 'EXTERNAL_INPUT_SYMLINK_REFUSED'
        self.old.save()
        self.continuation_manifest = {'format': 'selqiro-announcement-presentation-continue-package-v1',
            'original_manifest_sha256': self.original_id,
            'original_report_sha256': self.old.saved.sha256,
            'runtime_source_tree': '0' * 40}
        self.old_directory = self.old.directory
        self.history_before = self.history()
        self.old.close()
        self.prior, self.new = None, None
        self.addCleanup(self.close_continuation)

    def history(self):
        return {p.name: p.read_bytes() for p in self.old_directory.iterdir() if p.is_file()}

    def assert_history_unchanged(self):
        self.assertEqual(self.history(), self.history_before)

    def fake_command(self, calls, kind, failure=None):
        def execute(journal, stage, argv, cwd, env, timeout):
            calls.append(stage)
            if stage == 'tests':
                raw = b'TAP version 13\n# tests 43\n# suites 0\n# pass 43\n# fail 0\n# cancelled 0\n# skipped 0\n# todo 0\n'
            elif stage == 'handoff':
                raw = b'HANDOFF_CHECK=PASS\n'
            else:
                self.assertEqual(stage, 'build')
                STATS[kind + '_simulated_builds'] += 1
                self.sequence += 1
                build = self.local / '.next'
                (build / 'server').mkdir(parents=True, exist_ok=True)
                (build / 'node_modules').mkdir(exist_ok=True)
                (build / 'BUILD_ID').write_text('fixture-build-%s' % self.sequence)
                routes = {route: 'fixture-%s.js' % i for i, route in enumerate(S.ROUTES)}
                (build / 'server/app-paths-manifest.json').write_text(json.dumps(routes))
                for path in routes.values():
                    (build / 'server' / path).write_text('compiled fixture %s' % self.sequence)
                link = build / 'node_modules/sharp-fixture'
                if not link.is_symlink():
                    link.symlink_to('../../node_modules/sharp')
                raw = b'Next.js 16.4.6\nCompiled successfully\n'
            journal.data['commands'].append({'stage': stage, 'status': 'failed' if failure else 'ok',
                'exit_code': 1 if failure else 0, 'cleanup': 'confirmed',
                'stdout_sha256': S.sha(raw), 'stdout_bytes': len(raw),
                'stderr_sha256': S.sha(b''), 'stderr_bytes': 0})
            journal.save()
            if failure == 'interrupted':
                raise KeyboardInterrupt()
            if failure:
                raise S.Stop('BUILD_FAILED')
            return raw
        return execute

    def open_continuation(self, name='fixture-continuation'):
        self.close_continuation()
        self.release_id = S.sha(name.encode())
        self.prior = P.PriorRelease(self.home, self.continuation_manifest, self.manifest)
        self.new = J.Journal(self.home, self.release_id, self.local, self.manifest)
        self.prior.seed(self.new)
        self.new_guard = G.GitGuard(self.local, self.env, self.new, self.manifest,
                                   allowed_origins=(str(self.origin),))
        self.verification = C.ContinuationVerification(self.new_guard, self.prior)
        return self.verification

    def close_continuation(self):
        if self.prior is not None:
            self.prior.close(); self.prior = None
        if self.new is not None:
            self.new.close(); self.new = None

    def run_continuation_build(self):
        with patch.object(C, 'command', self.fake_command(self.new_calls, 'continuation')):
            with patch('builtins.print'):
                self.verification.run()

    def test_exact_original_failure_reuses_tests_and_build_proof_without_replay(self):
        self.open_continuation()
        self.run_continuation_build()
        self.run_continuation_build()
        self.open_continuation()  # Read the saved, separate continuation journal.
        self.run_continuation_build()
        self.assertEqual(self.new_calls, ['build'])
        self.assertFalse(self.new.data['tests_rerun'])
        self.assertFalse(self.new.data['handoff_rerun'])
        self.assertEqual(self.new.data['checks']['tests'], self.old.data['checks']['tests'])
        self.assertEqual(len(self.new.data['build_outputs']['allowed_links']), 1)
        self.assert_history_unchanged()

    def test_changed_source_dependencies_and_environment_stop_before_new_build(self):
        self.open_continuation()
        for path, code in ((self.local / 'app.txt', 'UNCOMMITTED_WORK_PRESERVED'),
                           (self.dependency, 'SOURCE_OR_DEPENDENCIES_CHANGED')):
            with self.subTest(path=path.name):
                raw = path.read_bytes(); path.write_bytes(raw + b'changed')
                with self.assertRaisesRegex(S.Stop, code):
                    self.run_continuation_build()
                path.write_bytes(raw)
        info = self.environment_file.stat()
        os.utime(self.environment_file, ns=(info.st_atime_ns, info.st_mtime_ns + 1000000))
        with self.assertRaisesRegex(S.Stop, 'SOURCE_OR_DEPENDENCIES_CHANGED'):
            self.run_continuation_build()
        self.assertEqual(self.new_calls, [])
        self.assertFalse(self.new.data['build_attempted'])
        self.assert_history_unchanged()

    def test_failed_or_interrupted_new_build_is_not_blindly_repeated(self):
        for failure, exception in (('failed', S.Stop), ('interrupted', KeyboardInterrupt)):
            with self.subTest(failure=failure):
                self.open_continuation(failure)
                calls = []
                with patch.object(C, 'command', self.fake_command(calls, 'continuation', failure)):
                    with patch('builtins.print'):
                        with self.assertRaises(exception):
                            self.verification.run()
                        with self.assertRaisesRegex(S.Stop, 'BUILD_NOT_CONFIRMED_NO_AUTOMATIC_RETRY'):
                            self.verification.run()
                self.assertEqual(calls, ['build'])
                self.assertFalse(self.new.data['push_attempted'])
        self.assert_history_unchanged()

    def test_changed_artifact_refuses_push_and_keeps_remote_base(self):
        self.open_continuation(); self.run_continuation_build()
        (self.local / '.next/server/fixture-0.js').write_text('altered output')
        with self.assertRaisesRegex(S.Stop, 'BUILD_OUTPUTS_CHANGED'):
            self.new_guard.publish(self.verification.require_all)
        self.assertFalse(self.new.data['push_attempted'])
        self.assertEqual(F.git(self.origin, 'rev-parse', 'main'), self.base)
        self.assert_history_unchanged()

    def test_original_report_hash_and_check_command_bindings_are_required(self):
        changed = dict(self.continuation_manifest, original_report_sha256='f' * 64)
        with self.assertRaisesRegex(S.Stop, 'ORIGINAL_CHECKPOINT_CHANGED'):
            P.PriorRelease(self.home, changed, self.manifest)
        for mutation in ('command', 'input_hash', 'test_count', 'handoff_hash'):
            with self.subTest(mutation=mutation):
                data = copy.deepcopy(self.old.data)
                if mutation == 'command':
                    data['checks']['tests']['command_index'] = next(
                        i for i, row in enumerate(data['commands']) if row['stage'] == 'build')
                elif mutation == 'input_hash':
                    data['inputs_sha256'] = 'f' * 64
                elif mutation == 'test_count':
                    data['checks']['tests']['result']['pass'] = 42
                else:
                    data['checks']['handoff']['stdout_sha256'] = 'f' * 64
                with self.assertRaises(S.Stop):
                    P.validate_prior(data, self.local, self.manifest, self.original_id)
        self.assert_history_unchanged()

    def test_held_original_lock_prevents_continuation(self):
        old = J.Journal(self.home, self.original_id, self.local, self.manifest)
        try:
            with self.assertRaisesRegex(S.Stop, 'ORIGINAL_RELEASE_ALREADY_RUNNING'):
                P.PriorRelease(self.home, self.continuation_manifest, self.manifest)
        finally:
            old.close()
        self.assert_history_unchanged()

    def test_exact_push_with_lost_ack_is_resolved_by_readback_once(self):
        self.open_continuation(); self.run_continuation_build()
        original, pushes = self.new_guard.git, []
        def lost_ack(*args, **kwargs):
            result = original(*args, **kwargs)
            if args[0] == 'push':
                pushes.append(args)
                raise S.Stop('SIMULATED_LOST_ACK')
            return result
        self.new_guard.git = lost_ack
        self.new_guard.publish(self.verification.require_all)
        self.new_guard.publish(self.verification.require_all)
        self.assertEqual(len(pushes), 1)
        self.assertEqual(F.git(self.origin, 'rev-parse', 'main'), self.candidate)
        self.assertEqual(self.new.data['push'], 'verified')
        self.assert_history_unchanged()

    def test_full_workflow_publishes_exact_commit_and_reports_without_replay(self):
        reports = []
        real_guard = W.GitGuard
        def guard(target, env, journal, manifest):
            return real_guard(target, self.env, journal, manifest, allowed_origins=(str(self.origin),))
        def report(saved, downloads, prefix, possibly_stale=False):
            reports.append(R.publish_report(saved, downloads, prefix, possibly_stale, reveal=False))
        release_id = S.sha(b'full-workflow-fixture')
        with patch.object(W.sys, 'platform', 'darwin'), patch.object(W.sys, 'argv', ['jatka.py', '--publish']), \
             patch.object(W.Path, 'home', return_value=self.home), patch.object(W, 'GitGuard', guard), \
             patch.object(W, 'publish_report', report), patch.object(C, 'command', self.fake_command(self.new_calls, 'continuation')), \
             patch('builtins.print'):
            self.assertEqual(W.main(self.continuation_manifest, release_id, self.manifest), 0)
            self.assertEqual(W.main(self.continuation_manifest, release_id, self.manifest), 0)
        self.assertEqual(self.new_calls, ['build'])
        self.assertEqual(F.git(self.origin, 'rev-parse', 'main'), self.candidate)
        self.assertEqual(len(reports), 2)
        self.assertNotEqual(reports[0]['path'], reports[1]['path'])
        last = Path(reports[-1]['path'])
        self.assertEqual(last.stat().st_mode & 0o777, 0o600)
        data = json.loads(last.read_bytes())
        self.assertEqual(data['commit'], self.candidate)
        self.assertTrue(data['original_evidence_unchanged'])
        self.assertEqual(sum(row['stage'] == 'git_push' for row in data['commands']), 1)
        self.assertEqual(data['continuation']['original_journal_writes'], 0)
        self.assert_history_unchanged()

    def test_changed_original_cursor_is_detected_before_new_build(self):
        self.open_continuation()
        path, raw = self.prior.cursor_path, self.prior.cursor_raw
        path.write_bytes(raw + b' ')
        try:
            with self.assertRaisesRegex(S.Stop, 'ORIGINAL_HISTORY_CHANGED'):
                self.run_continuation_build()
            self.assertEqual(self.new_calls, [])
        finally:
            path.write_bytes(raw)
        self.assert_history_unchanged()


if __name__ == '__main__':
    result = unittest.TextTestRunner(verbosity=2).run(
        unittest.defaultTestLoader.loadTestsFromTestCase(ContinuationFixture))
    files = [Path(__file__), *[Path(module.__file__) for module in (B, P, C, W)]]
    proof = {'status': 'pass' if result.wasSuccessful() else 'fail',
        'recorded_at_utc': datetime.datetime.now(datetime.timezone.utc).isoformat(),
        'command': 'python3 -I -B tests/announcement-presentation-continue.test.py',
        'groups_run': result.testsRun, 'failures': len(result.failures), 'errors': len(result.errors),
        'skipped': len(result.skipped), 'fixture': 'Temporary real Git repositories, bare origin and private journal files; Node/test/handoff subprocess outputs simulated at their command boundary.',
        'application_tests_rerun': False, 'application_build_rerun': False,
        'live_github_or_database_operations': False, 'mac_execution': False,
        'simulated_commands': STATS,
        'source_sha256': {str(path.relative_to(ROOT)): hashlib.sha256(path.read_bytes()).hexdigest()
                          for path in files}}
    (ROOT / 'tests/announcement-presentation-continue-proof.json').write_text(
        json.dumps(proof, ensure_ascii=False, indent=2) + '\n')
    raise SystemExit(0 if result.wasSuccessful() else 1)
