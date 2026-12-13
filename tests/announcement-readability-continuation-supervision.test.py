"""Bounded real commands and failure evidence for the readability continuation."""
import copy
import errno
import hashlib
import io
import json
import os
from pathlib import Path
import sys
import tempfile
import types
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
ORIGINAL = ROOT / 'scripts/releases/announcement_readability'
CONTINUATION = ROOT / 'scripts/releases/announcement_readability_continue'
MATURE = ROOT / 'scripts/releases/profile_announcements'


def load(name, path):
    module = types.ModuleType(name)
    module.__file__ = str(path)
    sys.modules[name] = module
    exec(compile(path.read_bytes(), str(path), 'exec'), module.__dict__)
    return module


S = load('selqiro_announcement_readability_support', ORIGINAL / 'support.py')
G = load('selqiro_announcement_readability_git_guard', ORIGINAL / 'git_guard.py')
load('selqiro_announcement_readability_build_outputs', ORIGINAL / 'build_outputs.py')
V = load('selqiro_announcement_readability_verification', ORIGINAL / 'verification.py')
BRIDGE = load('selqiro_profile_announcements_support', CONTINUATION / 'supervisor_support.py')
SNAPSHOT = load('selqiro_profile_announcements_process_snapshot', MATURE / 'process_snapshot.py')
CLEANUP = load('selqiro_profile_announcements_process_cleanup', MATURE / 'process_cleanup.py')
load('selqiro_profile_announcements_error_summary', MATURE / 'error_summary.py')
TRANSPORT = load('selqiro_profile_announcements_transport', MATURE / 'transport.py')
RUNTIME = load('selqiro_profile_announcements_runtime_check', MATURE / 'runtime_check.py')
SUPERVISION = load('selqiro_announcement_readability_continue_supervision', CONTINUATION / 'supervision.py')


def linux_group_snapshot(pgid, probes):
    """Test-host adapter: real metadata reads, without Darwin-only ps flags."""
    raw, stderr, evidence = SNAPSHOT.metadata(
        [SNAPSHOT.PS, '-e', '-o', SNAPSHOT.PS_FIELDS], timeout=1.0)
    probes.append(evidence)
    BRIDGE.require(not stderr and evidence['exit_code'] == 0, 'TEST_PROCESS_GROUP_PROBE_FAILED')
    return {pid: row for pid, row in SNAPSHOT.parse_ps(raw).items() if row['pgid'] == pgid}


class MemoryJournal:
    def __init__(self):
        self.data = {'commands': [], 'checks': {}}
        self.save_failed = False
        self.saved = []

    def save(self):
        self.saved.append(copy.deepcopy(self.data))


class Supervision(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory(prefix='selqiro-supervisor-')
        self.cwd = Path(self.temporary.name).resolve()
        self.journal = MemoryJournal()
        self.environment = {'PATH': '/usr/bin:/bin', 'LANG': 'C', 'LC_ALL': 'C'}
        self.original_bindings = [module.command for module in (S, G, V)]
        if sys.platform.startswith('linux'):
            adapter = patch.object(CLEANUP, 'group_snapshot', linux_group_snapshot)
            adapter.start()
            self.addCleanup(adapter.stop)

    def tearDown(self):
        for module, command in zip((S, G, V), self.original_bindings):
            module.command = command
        self.temporary.cleanup()

    def run_python(self, code, **kwargs):
        return SUPERVISION.command(self.journal, 'build',
            [sys.executable, '-I', '-B', '-c', code], self.cwd, self.environment,
            **kwargs)

    def row(self):
        return self.journal.data['commands'][-1]

    def test_bridge_preserves_original_exception_identity_and_safe_code(self):
        with self.assertRaises(S.Stop) as caught:
            BRIDGE.require(False, 'CURRENT_REPOSITORY_RUNTIME_PRESENT')
        self.assertEqual(caught.exception.code, 'CURRENT_REPOSITORY_RUNTIME_PRESENT')
        self.assertEqual(str(caught.exception), caught.exception.code)
        self.assertIs(BRIDGE.now, S.now)

    def test_all_original_command_consumers_are_rebound_before_real_git(self):
        with patch.object(S, 'command', side_effect=AssertionError('old command ran')), \
             patch.object(G, 'command', side_effect=AssertionError('old command ran')), \
             patch.object(V, 'command', side_effect=AssertionError('old command ran')):
            SUPERVISION.install_bindings()
            self.assertTrue(all(module.command is SUPERVISION.command for module in (S, G, V)))
            guard = G.GitGuard(self.cwd, self.environment, self.journal, {})
            output = guard.git('version')
        self.assertTrue(output.startswith(b'git version '))
        self.assertEqual(self.row()['cleanup'], 'confirmed')
        self.assertIn('process_completion', self.row())

    def test_missing_binding_module_stops_before_partial_rebinding(self):
        original = S.command
        with patch.dict(sys.modules, {'selqiro_announcement_readability_verification': None}):
            with self.assertRaisesRegex(S.Stop, 'SUPERVISOR_BINDING_MODULE_MISSING'):
                SUPERVISION.install_bindings()
        self.assertIs(S.command, original)

    def test_real_success_has_complete_hashes_exit_and_observed_cleanup(self):
        output = self.run_python("print('verified output')")
        row = self.row()
        self.assertEqual(output, b'verified output\n')
        self.assertEqual(row['status'], 'ok')
        self.assertEqual(row['exit_code'], 0)
        self.assertEqual(row['cleanup'], row['cleanup_status'])
        self.assertEqual(row['cleanup'], 'confirmed')
        self.assertTrue(row['stdout_complete'] and row['stderr_complete'])
        self.assertEqual(row['stdout_sha256'], hashlib.sha256(output).hexdigest())
        self.assertEqual(row['process_completion']['group_check'], 'no_live_members_observed')
        self.assertEqual(row['process_completion']['signal'], 'not_sent')
        self.assertEqual(self.journal.saved[-1]['commands'][-1], row)

    def test_real_failure_keeps_exit_without_exporting_raw_output(self):
        secret = 'fixture-private-value-please-do-not-export'
        with self.assertRaisesRegex(S.Stop, 'CLI_EXECUTION_FAILED'):
            self.run_python("import sys; print('" + secret + "', file=sys.stderr); sys.exit(7)")
        row = self.row()
        self.assertEqual(row['exit_code'], 7)
        self.assertEqual(row['error_code'], 'CLI_EXECUTION_FAILED')
        self.assertEqual(row['cleanup'], 'confirmed')
        self.assertTrue(row['stderr_complete'])
        self.assertNotIn(secret, json.dumps(self.journal.data))
        self.assertNotIn('argv', row)

    def test_allowed_nonzero_exit_still_requires_observed_cleanup(self):
        output = self.run_python("import sys; print('absent'); sys.exit(1)", allowed=(0, 1))
        self.assertEqual(output, b'absent\n')
        self.assertEqual(self.row()['exit_code'], 1)
        self.assertEqual(self.row()['status'], 'ok')
        self.assertEqual(self.row()['cleanup'], 'confirmed')

    def test_real_timeout_stops_only_its_unreaped_owned_group(self):
        with self.assertRaisesRegex(S.Stop, 'CLI_TIMEOUT'):
            self.run_python('import time; time.sleep(30)', timeout=0.15)
        row = self.row()
        self.assertEqual(row['error_code'], 'CLI_TIMEOUT')
        self.assertEqual(row['cleanup'], 'confirmed')
        self.assertTrue(row['process_completion']['child_reaped'])
        self.assertEqual(row['process_completion']['signal'], 'own_unreaped_group_sigkill')

    def test_real_stderr_bound_fails_with_prefix_evidence_and_cleanup(self):
        with self.assertRaisesRegex(S.Stop, 'CLI_OUTPUT_LIMIT'):
            self.run_python("import sys; sys.stderr.buffer.write(b'x' * (256 * 1024)); sys.stderr.flush()")
        row = self.row()
        self.assertEqual(row['stderr_bytes'], TRANSPORT.MAX_STDERR + 1)
        self.assertFalse(row['stderr_complete'])
        self.assertEqual(row['cleanup'], 'confirmed')

    def test_spawn_error_keeps_safe_errno_and_does_not_invent_cleanup(self):
        private_name = 'private-missing-executable'
        with self.assertRaisesRegex(S.Stop, 'CLI_LOCAL_EXECUTION_FAILED'):
            SUPERVISION.command(self.journal, 'build', [str(self.cwd / private_name)],
                                self.cwd, self.environment)
        row = self.row()
        self.assertEqual(row['local_error'], {'stage': 'spawn', 'errno': errno.ENOENT,
                                             'type': 'FileNotFoundError'})
        self.assertIsNone(row['exit_code'])
        self.assertEqual(row['cleanup'], 'not_started')
        self.assertNotIn(private_name, json.dumps(self.journal.data))

    def test_old_pending_active_record_is_preserved_and_prevents_spawn(self):
        for status in ('starting', 'running', 'interrupted'):
            with self.subTest(status=status):
                self.journal.data['commands'] = [{'stage': 'build', 'status': status,
                    'pid': 64605, 'cleanup': 'pending'}]
                before = copy.deepcopy(self.journal.data)
                with patch.object(TRANSPORT.subprocess, 'Popen') as spawn:
                    with self.assertRaisesRegex(S.Stop, 'CLI_PREVIOUS_TERMINATION_UNCONFIRMED'):
                        self.run_python("print('must not run')")
                spawn.assert_not_called()
                self.assertEqual(self.journal.data, before)

    def test_nested_historical_pending_record_is_not_relabeled_by_new_success(self):
        old = {'stage': 'build', 'status': 'running', 'pid': 64605, 'cleanup': 'pending'}
        self.journal.data['prior_release'] = {'unconfirmed_build': copy.deepcopy(old)}
        self.run_python("print('new observed build')")
        self.assertEqual(self.journal.data['prior_release']['unconfirmed_build'], old)
        self.assertEqual(len(self.journal.data['commands']), 1)
        self.assertEqual(self.row()['cleanup'], 'confirmed')

    def test_group_probe_failure_preserves_primary_failure_and_unknown_cleanup(self):
        with patch.object(CLEANUP, 'group_snapshot', side_effect=BRIDGE.Stop('PROCESS_PROBE_UNAVAILABLE')):
            with self.assertRaisesRegex(S.Stop, 'CLI_TERMINATION_NOT_CONFIRMED'):
                self.run_python('import sys; sys.exit(7)')
        row = self.row()
        self.assertEqual(row['exit_code'], 7)
        self.assertEqual(row['primary_error_code'], 'CLI_EXECUTION_FAILED')
        self.assertEqual(row['cleanup'], 'unconfirmed')
        self.assertEqual(row['process_completion']['group_check'], 'unavailable')
        self.assertEqual(row['process_completion']['errors'],
                         [{'stage': 'group_probe', 'code': 'PROCESS_PROBE_UNAVAILABLE'}])
        with patch.object(TRANSPORT.subprocess, 'Popen') as spawn:
            with self.assertRaisesRegex(S.Stop, 'CLI_PREVIOUS_TERMINATION_UNCONFIRMED'):
                self.run_python("print('must not run')")
        spawn.assert_not_called()

    def test_reaped_historical_pid_is_never_signalled_even_if_group_has_members(self):
        for rows, expected in (({}, 'confirmed'),
                              ({64606: {'stat': 'S'}}, 'unconfirmed')):
            with self.subTest(expected=expected):
                child = types.SimpleNamespace(pid=64605, returncode=0,
                                              stdout=io.BytesIO(), stderr=io.BytesIO())
                with patch.object(CLEANUP, 'group_snapshot', return_value=rows), \
                     patch.object(CLEANUP, 'GROUP_GRACE_SECONDS', 0), \
                     patch.object(CLEANUP.os, 'killpg') as kill, \
                     patch.object(CLEANUP.os, 'getpgid') as identity:
                    status, evidence = CLEANUP.finish(child)
                self.assertEqual(status, expected)
                self.assertEqual(evidence['signal'], 'not_sent')
                kill.assert_not_called()
                identity.assert_not_called()


class CurrentRuntime(unittest.TestCase):
    def setUp(self):
        self.journal = MemoryJournal()
        self.home = Path('/Users/runtime-check-fixture')
        self.target = self.home / 'selqiro'
        self.uid = os.getuid()
        self.node = {'pid': 64605, 'ppid': 42, 'pgid': 64605,
                     'ruid': self.uid, 'uid': self.uid, 'stat': 'S', 'ucomm': 'node'}

    def observe(self):
        return SUPERVISION.check_current_runtime(self.journal, self.target, self.home)

    def cwd_patches(self, raw, code=0):
        return (patch.object(RUNTIME, 'lsof_read_options', return_value=([], 'not_built_in_per_help')),
                patch.object(RUNTIME, 'metadata', return_value=(raw, b'', {'exit_code': code})))

    def test_present_repository_runtime_stops_without_signalling_historical_pid(self):
        raw = b'p64605\0\nfcwd\0n' + str(self.target).encode() + b'\0\n'
        options, metadata = self.cwd_patches(raw)
        with patch.object(RUNTIME, 'own_snapshot', return_value={64605: self.node}), \
             options, metadata, patch.object(os, 'killpg') as kill:
            with self.assertRaisesRegex(S.Stop, 'CURRENT_REPOSITORY_RUNTIME_PRESENT'):
                self.observe()
        kill.assert_not_called()
        result = self.journal.data['runtime_observations'][-1]
        self.assertEqual(result['status'], 'not_confirmed')
        self.assertFalse(result['old_cleanup_reconstructed'])
        self.assertFalse(result['runtime_signals_sent'])
        self.assertEqual(result['observations'][0]['related_runtime_count'], 1)
        self.assertEqual(self.journal.data['commands'], [])

    def test_live_candidate_without_cwd_is_ambiguous_and_stops(self):
        options, metadata = self.cwd_patches(b'', code=1)
        with patch.object(RUNTIME, 'own_snapshot', return_value={64605: self.node}), options, metadata:
            with self.assertRaisesRegex(S.Stop, 'CURRENT_RUNTIME_CWD_UNAVAILABLE'):
                self.observe()
        self.assertEqual(self.journal.data['runtime_observations'][-1]['status'], 'not_confirmed')

    def test_new_runtime_during_observation_is_ambiguous_and_stops(self):
        with patch.object(RUNTIME, 'own_snapshot', side_effect=[{}, {64605: self.node}]):
            with self.assertRaisesRegex(S.Stop, 'CURRENT_RUNTIME_CHANGED_DURING_CHECK'):
                self.observe()
        self.assertEqual(self.journal.data['runtime_observations'][-1]['error_code'],
                         'CURRENT_RUNTIME_CHANGED_DURING_CHECK')

    def test_two_current_quiet_observations_do_not_reconstruct_old_cleanup(self):
        old = {'pid': 64605, 'status': 'running', 'cleanup': 'pending'}
        self.journal.data['prior_release'] = copy.deepcopy(old)
        with patch.object(RUNTIME, 'own_snapshot', return_value={}) as snapshot, \
             patch.object(RUNTIME.time, 'sleep'), patch.object(os, 'killpg') as kill:
            result = self.observe()
        self.assertEqual(snapshot.call_count, 4)
        self.assertEqual(len(result['observations']), 2)
        self.assertEqual(result['status'], 'no_related_runtime_observed')
        self.assertFalse(result['old_cleanup_reconstructed'])
        self.assertFalse(result['runtime_signals_sent'])
        self.assertEqual(self.journal.data['prior_release'], old)
        kill.assert_not_called()

    def test_local_probe_failure_is_durable_and_fails_closed(self):
        with patch.object(RUNTIME, 'own_snapshot', side_effect=OSError(errno.EPERM, 'fixture secret')):
            with self.assertRaisesRegex(S.Stop, 'CURRENT_RUNTIME_LOCAL_CHECK_FAILED'):
                self.observe()
        result = self.journal.data['runtime_observations'][-1]
        self.assertEqual(result['status'], 'not_confirmed')
        self.assertEqual(result['error_code'], 'CURRENT_RUNTIME_LOCAL_CHECK_FAILED')
        self.assertNotIn('fixture secret', json.dumps(self.journal.data))
        self.assertEqual(self.journal.saved[-1], self.journal.data)


if __name__ == '__main__':
    unittest.main()
