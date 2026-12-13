"""Real temporary Git/journals; only the Next build and Darwin cwd probes are simulated."""
import copy
import importlib.util
import json
import os
from pathlib import Path
import sys
import types
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
RUNTIME = ROOT / 'scripts/releases/announcement_readability_continue'
spec = importlib.util.spec_from_file_location('readability_continuation_fixture',
    ROOT / 'tests/announcement-readability-runner.test.py')
F = importlib.util.module_from_spec(spec)
spec.loader.exec_module(F)
S, J, G, V, R = F.S, F.JOURNAL, F.G, F.V, F.REPORTING


def load(name, path=None, namespace='selqiro_announcement_readability_continue_'):
    module = types.ModuleType(namespace + name)
    module.__file__ = str(path or RUNTIME / (name + '.py'))
    sys.modules[module.__name__] = module
    exec(compile(Path(module.__file__).read_bytes(), module.__file__, 'exec'), module.__dict__)
    return module


load('support', RUNTIME / 'supervisor_support.py', 'selqiro_profile_announcements_')
for leaf in ('process_snapshot', 'process_cleanup', 'error_summary', 'transport', 'runtime_check'):
    load(leaf, ROOT / 'scripts/releases/profile_announcements' / (leaf + '.py'),
         'selqiro_profile_announcements_')
U = load('supervision')
U.install_bindings()
P, C, W = [load(leaf) for leaf in ('prior', 'verification', 'workflow')]
SNAPSHOT = sys.modules['selqiro_profile_announcements_process_snapshot']
CLEANUP = sys.modules['selqiro_profile_announcements_process_cleanup']


def linux_group_snapshot(pgid, probes):
    # Translate Darwin's group selector for this Linux test host; the process
    # observation, subprocess, capture, parsing and completion remain real.
    raw, stderr, evidence = SNAPSHOT.metadata([SNAPSHOT.PS, '-e', '-o', SNAPSHOT.PS_FIELDS])
    probes.append(evidence)
    S.require(not stderr and evidence['exit_code'] == 0, 'TEST_PROCESS_GROUP_PROBE_FAILED')
    return {pid: row for pid, row in SNAPSHOT.parse_ps(raw).items() if row['pgid'] == pgid}


class Continuation(unittest.TestCase):
    def setUp(self):
        if sys.platform.startswith('linux'):
            adapter = patch.object(CLEANUP, 'group_snapshot', linux_group_snapshot)
            adapter.start()
            self.addCleanup(adapter.stop)
        # Reuse fixture creation, not the original tests or release runner.
        F.Fixture.setUp(self)
        self.addCleanup(F.Fixture.tearDown, self)
        self.manifest['test_count'] = 78
        F.git(self.local, 'fetch', 'origin', self.manifest['candidate_branch'])
        F.git(self.local, 'merge', '--ff-only', 'FETCH_HEAD')
        (self.home / 'Downloads').mkdir(mode=0o700)
        node_bin = self.home / 'bin'; node_bin.mkdir()
        node = node_bin / 'node'; node.write_text('fixture node executable\n'); node.chmod(0o700)
        deps = self.local / 'node_modules/sharp'; deps.mkdir(parents=True)
        self.dependency = deps / 'index.js'; self.dependency.write_text('fixture dependency\n')
        self.environment_file = self.local / '.env.local'
        self.environment_file.write_text('FIXTURE_ONLY=1\n')
        self.env = S.environment(self.home)
        self.env['PATH'] = str(node_bin) + os.pathsep + self.env.get('PATH', '')
        self.original_id = S.sha(S.canonical(self.manifest))
        old = J.Journal(self.home, self.original_id, self.local, self.manifest)
        self.addCleanup(old.close)
        guard = G.GitGuard(self.local, self.env, old, self.manifest, allowed_origins=(str(self.origin),))
        inputs, digest = V.input_snapshot(guard)
        commands = [{'stage': 'git_fixture', 'status': 'ok', 'exit_code': 0, 'cleanup': 'confirmed',
                     'stdout_sha256': S.sha(b'fixture'), 'stderr_sha256': S.sha(b'')}
                    for _ in range(136)]
        checks = {}
        for kind, index in P.CHECK_INDICES.items():
            commands[index]['stage'] = kind
            checks[kind] = {'status': 'passed', 'inputs_sha256': digest, 'command_index': index,
                            'stdout_sha256': commands[index]['stdout_sha256'],
                            'result': {'tests': 78, 'suites': 0, 'pass': 78, 'fail': 0,
                                       'cancelled': 0, 'skipped': 0, 'todo': 0} if kind == 'tests'
                            else {'generated_handoff': 'matches_current_state'}}
        commands.append({'stage': 'build', 'status': 'running', 'cleanup': 'pending',
                         'started_at': S.now(), 'pid': 43210})
        old.data.update(stage='build', last_stop='LOCAL_ERROR', source_intent=self.candidate,
                        source=inputs['source'], inputs=inputs, inputs_sha256=digest, commands=commands,
                        checks=checks, build_attempted=True,
                        build_intent={'inputs_sha256': digest, 'started_at': S.now()})
        old.save()
        self.old_data = copy.deepcopy(old.data)
        self.old_directory = old.directory
        self.continuation_manifest = {'format': 'selqiro-announcement-readability-continue-package-v1',
            'original_manifest_sha256': self.original_id, 'original_report_sha256': old.saved.sha256,
            'original_report_bytes': old.saved.bytes, 'runtime_source_tree': '0' * 40}
        old.close()
        self.history_before = self.history()
        self.new, self.prior = None, None
        self.calls, self.reports, self.runtime_phases = [], [], []
        self.release_id = S.sha(b'continuation-fixture')
        self.addCleanup(self.close_continuation)
        self.addCleanup(self.assert_history_unchanged)

    def history(self):
        return {p.name: p.read_bytes() for p in self.old_directory.iterdir() if p.is_file()}

    def assert_history_unchanged(self):
        self.assertEqual(self.history(), self.history_before)

    def close_continuation(self):
        for name in ('new', 'prior'):
            value = getattr(self, name, None)
            if value is not None:
                value.close(); setattr(self, name, None)

    def open_continuation(self):
        self.close_continuation()
        self.prior = P.PriorRelease(self.home, self.continuation_manifest, self.manifest)
        self.new = J.Journal(self.home, self.release_id, self.local, self.manifest)
        self.prior.seed(self.new)
        self.new_guard = G.GitGuard(self.local, self.env, self.new, self.manifest,
                                   allowed_origins=(str(self.origin),))
        self.verification = C.ContinuationVerification(self.new_guard, self.prior)

    def runtime_clear(self, journal, target, home):
        self.assertEqual((target, home), (self.local, self.home))
        self.runtime_phases.append(journal.data['runtime_check_phase'])
        result = {'status': 'no_related_runtime_observed', 'fixture_probe': True,
                  'old_cleanup_reconstructed': False, 'runtime_signals_sent': False}
        journal.data.setdefault('runtime_observations', []).append(result)
        journal.save()
        return result

    def build(self, journal, stage, argv, cwd, env, timeout):
        self.calls.append(stage)
        self.assertEqual(stage, 'build')
        self.assertEqual(argv[1:], ['node_modules/next/dist/bin/next', 'build'])
        self.assertTrue(json.loads(journal.saved.path.read_bytes())['build_attempted'])
        self.assertEqual(self.runtime_phases[-1], 'immediately_before_fresh_build')
        build = self.local / '.next'
        (build / 'server').mkdir(parents=True, exist_ok=True)
        (build / 'BUILD_ID').write_text('fixture-build')
        routes = {route: 'fixture-%d.js' % i for i, route in enumerate(S.ROUTES)}
        (build / 'server/app-paths-manifest.json').write_text(json.dumps(routes))
        for path in routes.values():
            (build / 'server' / path).write_text('compiled fixture')
        (build / 'node_modules').mkdir(exist_ok=True)
        link = build / 'node_modules/sharp-fixture'
        if not link.is_symlink():
            link.symlink_to('../../node_modules/sharp')
        raw = b'Next.js 16.4.6\nCompiled successfully\n'
        journal.data['commands'].append({'stage': stage, 'status': 'ok', 'exit_code': 0,
            'cleanup': 'confirmed', 'cleanup_status': 'confirmed', 'stdout_complete': True,
            'stderr_complete': True, 'stdout_sha256': S.sha(raw), 'stderr_sha256': S.sha(b''),
            'process_completion': {'child_reaped': True, 'group_check': 'no_live_members_observed',
                                   'stream_close': 'confirmed', 'errors': []}})
        journal.save()
        return raw

    def run_build(self, execute=None, runtime=None):
        with patch.object(C, 'command', execute or self.build), \
             patch.object(C, 'check_current_runtime', runtime or self.runtime_clear), patch('builtins.print'):
            self.verification.run()

    def run_workflow(self, execute=None, runtime=None):
        real_guard = W.GitGuard
        def guarded(target, env, journal, manifest):
            return real_guard(target, self.env, journal, manifest, allowed_origins=(str(self.origin),))
        def report(saved, downloads, prefix, possibly_stale=False):
            result = R.publish_report(saved, downloads, prefix, possibly_stale, reveal=False)
            self.reports.append((result, json.loads(Path(result['path']).read_bytes())))
        with patch.object(W.sys, 'platform', 'darwin'), patch.object(W.sys, 'argv', ['jatka.py', '--publish']), \
             patch.object(W.Path, 'home', return_value=self.home), patch.object(W, 'GitGuard', guarded), \
             patch.object(W, 'publish_report', report), patch.object(C, 'command', execute or self.build), \
             patch.object(W, 'check_current_runtime', runtime or self.runtime_clear), \
             patch.object(C, 'check_current_runtime', runtime or self.runtime_clear), patch('builtins.print'):
            return W.main(self.continuation_manifest, self.release_id, self.manifest)

    def test_import_keeps_unknown_command_historical_and_reuses_checks(self):
        self.open_continuation()
        self.assertEqual(self.new.data['commands'], self.old_data['commands'][:136])
        old = self.new.data['continuation']['historical_unknown_build']
        self.assertEqual(old['command'], self.old_data['commands'][136])
        self.assertEqual((old['outcome'], old['cleanup']), ('unknown', 'unknown'))
        self.run_build(); self.run_build(); self.open_continuation(); self.run_build()
        self.assertEqual(self.calls, ['build'])
        self.assertFalse(self.new.data['tests_rerun'])
        self.assertFalse(self.new.data['handoff_rerun'])
        self.assertEqual(self.new.data['checks']['tests'], self.old_data['checks']['tests'])

    def test_current_runtime_blocks_new_build_before_intent(self):
        self.open_continuation()
        with self.assertRaisesRegex(S.Stop, 'CURRENT_REPOSITORY_RUNTIME_PRESENT'):
            self.run_build(runtime=lambda *args: (_ for _ in ()).throw(S.Stop('CURRENT_REPOSITORY_RUNTIME_PRESENT')))
        self.assertFalse(self.new.data['build_attempted'])
        self.assertEqual(self.calls, [])
        self.assertFalse((self.local / '.next').exists())

    def test_runtime_gate_precedes_repository_commands_in_workflow(self):
        def present(*args):
            raise S.Stop('CURRENT_REPOSITORY_RUNTIME_PRESENT')
        self.assertEqual(self.run_workflow(runtime=present), 1)
        data = self.reports[-1][1]
        self.assertEqual(len(data['commands']), 136)
        self.assertFalse(data['build_attempted'])
        self.assertEqual(F.git(self.origin, 'rev-parse', 'main'), self.base)

    def test_source_dependencies_and_environment_changes_preserve_checks(self):
        self.open_continuation()
        for path in (self.local / 'app.txt', self.dependency):
            raw = path.read_bytes(); path.write_bytes(raw + b'changed')
            try:
                with self.assertRaises(S.Stop):
                    self.run_build()
            finally:
                path.write_bytes(raw)
        info = self.environment_file.stat()
        os.utime(self.environment_file, ns=(info.st_atime_ns, info.st_mtime_ns + 1000000))
        with self.assertRaisesRegex(S.Stop, 'SOURCE_OR_DEPENDENCIES_CHANGED'):
            self.run_build()
        self.assertEqual(self.calls, [])
        self.assertEqual(self.new.data['checks'], self.old_data['checks'])

    def test_uncertain_fresh_build_is_never_repeated(self):
        self.open_continuation()
        def lost(*args):
            self.build(*args)
            raise S.Stop('SIMULATED_BUILD_ACK_LOST')
        with self.assertRaisesRegex(S.Stop, 'SIMULATED_BUILD_ACK_LOST'):
            self.run_build(lost)
        self.open_continuation()
        with self.assertRaisesRegex(S.Stop, 'BUILD_NOT_CONFIRMED_NO_AUTOMATIC_RETRY'):
            self.run_build()
        self.assertEqual(self.calls, ['build'])
        self.assertFalse(self.new.data['push_attempted'])

    def test_new_build_requires_complete_streams_and_process_evidence(self):
        self.open_continuation(); self.run_build()
        index = self.new.data['checks']['build']['command_index']
        row = self.new.data['commands'][index]
        for key, value in (('stdout_complete', False), ('cleanup_status', 'unconfirmed')):
            previous = row[key]; row[key] = value
            try:
                with self.assertRaisesRegex(S.Stop, 'NEW_BUILD_COMMAND_NOT_CONFIRMED'):
                    self.verification.require_proof('build')
            finally:
                row[key] = previous
        row['process_completion']['child_reaped'] = False
        with self.assertRaisesRegex(S.Stop, 'NEW_BUILD_COMMAND_NOT_CONFIRMED'):
            self.verification.require_proof('build')

    def test_unconfirmed_new_command_stops_reentry_without_runtime_or_build(self):
        self.open_continuation()
        self.new.data['commands'].append({'stage': 'build', 'status': 'running', 'cleanup': 'pending'})
        self.new.save(); self.close_continuation()
        self.assertEqual(self.run_workflow(), 1)
        self.assertEqual(self.reports[-1][1]['last_stop'], 'PREVIOUS_PROCESS_NOT_CONFIRMED')
        self.assertEqual(self.calls, [])
        self.assertEqual(self.runtime_phases, [])

    def test_original_hash_bytes_command_binding_and_unknown_shape_are_required(self):
        for key, value in (('original_report_sha256', 'f' * 64), ('original_report_bytes', 1)):
            changed = dict(self.continuation_manifest, **{key: value})
            with self.assertRaisesRegex(S.Stop, 'ORIGINAL_CHECKPOINT_CHANGED'):
                P.PriorRelease(self.home, changed, self.manifest)
        for mutation in ('command', 'input_hash', 'test_count', 'invented_exit'):
            data = copy.deepcopy(self.old_data)
            if mutation == 'command':
                data['checks']['tests']['command_index'] = 109
            elif mutation == 'input_hash':
                data['inputs_sha256'] = 'f' * 64
            elif mutation == 'test_count':
                data['checks']['tests']['result']['pass'] = 77
            else:
                data['commands'][-1]['exit_code'] = 0
            with self.assertRaises(S.Stop):
                P.validate_prior(data, self.local, self.manifest, self.original_id)

    def test_original_lock_and_changed_cursor_are_respected(self):
        old = J.Journal(self.home, self.original_id, self.local, self.manifest)
        try:
            with self.assertRaisesRegex(S.Stop, 'ORIGINAL_RELEASE_ALREADY_RUNNING'):
                P.PriorRelease(self.home, self.continuation_manifest, self.manifest)
        finally:
            old.close()
        self.open_continuation()
        cursor, raw = self.prior.cursor_path, self.prior.cursor_raw
        cursor.write_bytes(raw + b' ')
        try:
            with self.assertRaisesRegex(S.Stop, 'ORIGINAL_HISTORY_CHANGED'):
                self.run_build()
        finally:
            cursor.write_bytes(raw)
        self.assertEqual(self.calls, [])

    def test_changed_artifact_refuses_push(self):
        self.open_continuation(); self.run_build()
        (self.local / '.next/server/fixture-0.js').write_text('altered output')
        with self.assertRaisesRegex(S.Stop, 'BUILD_OUTPUTS_CHANGED'):
            self.new_guard.publish(self.verification.require_all)
        self.assertFalse(self.new.data['push_attempted'])
        self.assertEqual(F.git(self.origin, 'rev-parse', 'main'), self.base)

    def test_lost_push_ack_is_read_back_without_second_push(self):
        self.open_continuation(); self.run_build()
        original, pushes = self.new_guard.git, []
        def lost_ack(*args, **kwargs):
            value = original(*args, **kwargs)
            if args[0] == 'push':
                pushes.append(args)
                raise S.Stop('SIMULATED_LOST_ACK')
            return value
        self.new_guard.git = lost_ack
        self.new_guard.publish(self.verification.require_all)
        self.new_guard.publish(self.verification.require_all)
        self.assertEqual(len(pushes), 1)
        self.assertEqual(F.git(self.origin, 'rev-parse', 'main'), self.candidate)

    def test_unconfirmed_push_is_never_repeated(self):
        self.open_continuation(); self.run_build()
        original, pushes = self.new_guard.git, []
        def failed(*args, **kwargs):
            if args[0] == 'push':
                pushes.append(args)
                raise S.Stop('SIMULATED_NETWORK_FAILURE')
            return original(*args, **kwargs)
        self.new_guard.git = failed
        for _ in range(2):
            with self.assertRaisesRegex(S.Stop, 'PUSH_NOT_CONFIRMED_NO_AUTOMATIC_RETRY'):
                self.new_guard.publish(self.verification.require_all)
        self.assertEqual(len(pushes), 1)
        self.assertEqual(F.git(self.origin, 'rev-parse', 'main'), self.base)

    def test_full_workflow_publishes_exact_commit_reports_and_reenters_without_replay(self):
        self.assertEqual(self.run_workflow(), 0)
        self.assertEqual(self.run_workflow(), 0)
        self.assertEqual(self.calls, ['build'])
        self.assertEqual(F.git(self.origin, 'rev-parse', 'main'), self.candidate)
        first, data = self.reports[-1]
        self.assertEqual(data['stage'], 'complete')
        self.assertTrue(data['original_evidence_unchanged'])
        self.assertEqual(sum(row['stage'] == 'git_push' for row in data['commands']), 1)
        self.assertFalse(data['fetch_attempted'])
        self.assertEqual(data['source_install'], 'already_present_no_writes')
        self.assertEqual(data['continuation']['original_journal_writes'], 0)
        self.assertEqual(data['continuation']['historical_unknown_build']['outcome'], 'unknown')
        self.assertIn('before_publish_or_readback_acceptance', self.runtime_phases)
        self.assertNotEqual(first['path'], self.reports[0][0]['path'])
        self.assertEqual(Path(first['path']).stat().st_mode & 0o777, 0o600)

    def test_unexpected_error_retains_errno_and_type_without_message(self):
        def failure(*args):
            raise PermissionError(13, 'private-fixture-message')
        self.assertEqual(self.run_workflow(runtime=failure), 1)
        result, data = self.reports[-1]
        self.assertEqual(data['last_stop'], 'CONTINUATION_LOCAL_ERROR')
        self.assertEqual(data['local_error'], {'type': 'PermissionError', 'errno': 13, 'message_exported': False})
        self.assertNotIn('private-fixture-message', Path(result['path']).read_text())

    def test_report_write_failure_keeps_last_checkpoint_and_marks_copy_stale(self):
        original = J.save_json
        def save(path, data):
            if isinstance(data, dict) and 'last_stop_at' in data:
                raise OSError('fixture write failure')
            return original(path, data)
        def failure(*args):
            raise PermissionError(13, 'private-fixture-message')
        with patch.object(J, 'save_json', save):
            self.assertEqual(self.run_workflow(runtime=failure), 1)
        result, data = self.reports[-1]
        self.assertTrue(result['possibly_stale'])
        self.assertNotIn('last_stop_at', data)
        self.assertEqual(S.sha(Path(result['path']).read_bytes()), result['sha256'])


if __name__ == '__main__':
    unittest.main(verbosity=2)
