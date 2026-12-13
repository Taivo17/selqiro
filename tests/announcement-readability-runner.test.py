"""Real Git fixture checks for the small UI-only Mac release boundary."""
import copy
import hashlib
import json
import os
from pathlib import Path
import shutil
import shlex
import subprocess
import sys
import tempfile
import types
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
RUNTIME = ROOT / 'scripts/releases/announcement_readability'
PREFIX = 'selqiro_announcement_readability_'


def load(name, data=None):
    module = types.ModuleType(PREFIX + name)
    module.__file__ = str(RUNTIME / (name + '.py'))
    sys.modules[module.__name__] = module
    exec(compile(data or Path(module.__file__).read_bytes(), module.__file__, 'exec'), module.__dict__)
    return module


S = load('support')
REPORTING = load('reporting')
JOURNAL = load('journal')
G = load('git_guard')
B = load('build_outputs')
V = load('verification')
W = load('workflow')


def git(where, *args):
    value = subprocess.run(['/usr/bin/git', '-C', str(where), '-c', 'core.hooksPath=/dev/null',
        *args], capture_output=True, check=True, env={**os.environ, 'GIT_TERMINAL_PROMPT': '0'})
    return value.stdout.decode().strip()


class MemoryJournal:
    def __init__(self):
        self.data = {'commands': [], 'checks': {}, 'fetch_attempted': False,
                     'push_attempted': False, 'push': 'not_run'}
        self.save_failed = False
        self.saved_states = []

    def save(self):
        self.saved_states.append(copy.deepcopy(self.data))


class Fixture(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory(prefix='selqiro-ui-runner-')
        self.home = Path(self.temporary.name).resolve()
        self.origin, self.seed, self.local = [self.home / x for x in ('origin.git', 'seed', 'selqiro')]
        self.origin.mkdir(); self.seed.mkdir()
        git(self.origin, 'init', '--bare', '--initial-branch=main')
        git(self.seed, 'init', '--initial-branch=main')
        git(self.seed, 'config', 'user.name', 'Fixture')
        git(self.seed, 'config', 'user.email', 'fixture@example.invalid')
        (self.seed / '.gitignore').write_text('node_modules/\n.next/\n.env*\n')
        (self.seed / 'app.txt').write_text('before\n')
        (self.seed / 'package.json').write_text('{"scripts":{"build":"next build"}}\n')
        git(self.seed, 'add', '.'); git(self.seed, 'commit', '-m', 'base')
        self.base = git(self.seed, 'rev-parse', 'HEAD')
        git(self.seed, 'remote', 'add', 'origin', str(self.origin))
        git(self.seed, 'push', 'origin', 'main')
        git(self.home, 'clone', str(self.origin), str(self.local))
        git(self.seed, 'switch', '-c', S.BRANCH)
        (self.seed / 'app.txt').write_text('after\n')
        git(self.seed, 'add', '.'); git(self.seed, 'commit', '-m', 'candidate')
        self.candidate = git(self.seed, 'rev-parse', 'HEAD')
        self.tree = git(self.seed, 'rev-parse', 'HEAD^{tree}')
        git(self.seed, 'push', 'origin', S.BRANCH)
        self.manifest = {'base_commit': self.base, 'candidate_commit': self.candidate,
                         'candidate_tree': self.tree, 'candidate_branch': S.BRANCH, 'test_count': 43}
        self.journal = MemoryJournal()
        self.guard = G.GitGuard(self.local, S.environment(self.home), self.journal,
                                self.manifest, allowed_origins=(str(self.origin),))

    def tearDown(self):
        self.temporary.cleanup()

    def assert_preserved(self):
        self.assertEqual(git(self.local, 'rev-parse', 'HEAD'), self.base)
        self.assertFalse(self.journal.data['fetch_attempted'])

    def test_exact_feature_fast_forward_preserves_remote_and_fetches_once(self):
        value = self.guard.install()
        self.assertEqual(value['head'], self.candidate)
        self.assertEqual(git(self.origin, 'rev-parse', 'main'), self.base)
        self.assertEqual((self.local / 'app.txt').read_text(), 'after\n')
        self.assertEqual(self.guard.install(), value)
        self.assertEqual(sum(r['stage'] == 'git_fetch' for r in self.journal.data['commands']), 1)

    def test_dirty_tracked_file_is_preserved_before_fetch(self):
        (self.local / 'app.txt').write_text('user work\n')
        with self.assertRaisesRegex(S.Stop, 'UNCOMMITTED_WORK_PRESERVED'):
            self.guard.install()
        self.assert_preserved()
        self.assertEqual((self.local / 'app.txt').read_text(), 'user work\n')

    def test_untracked_file_is_preserved_before_fetch(self):
        (self.local / 'draft.txt').write_text('user draft\n')
        with self.assertRaisesRegex(S.Stop, 'UNCOMMITTED_WORK_PRESERVED'):
            self.guard.install()
        self.assert_preserved()

    def test_staged_file_is_preserved_before_fetch(self):
        (self.local / 'app.txt').write_text('staged work\n')
        git(self.local, 'add', 'app.txt')
        before = (self.local / '.git/index').read_bytes()
        with self.assertRaisesRegex(S.Stop, 'UNCOMMITTED_WORK_PRESERVED'):
            self.guard.install()
        self.assert_preserved()
        self.assertEqual((self.local / '.git/index').read_bytes(), before)

    def test_assume_unchanged_cannot_hide_worktree_edits(self):
        git(self.local, 'update-index', '--assume-unchanged', 'app.txt')
        (self.local / 'app.txt').write_text('hidden user work\n')
        with self.assertRaisesRegex(S.Stop, 'HIDDEN_INDEX_FLAGS_PRESERVED'):
            self.guard.install()
        self.assert_preserved()

    def test_merge_marker_stops_before_fetch(self):
        (self.local / '.git/MERGE_HEAD').write_text(self.candidate + '\n')
        with self.assertRaisesRegex(S.Stop, 'GIT_OPERATION_IN_PROGRESS'):
            self.guard.install()
        self.assert_preserved()

    def test_wrong_push_destination_stops_before_fetch(self):
        git(self.local, 'config', 'remote.origin.pushurl', str(self.home / 'elsewhere.git'))
        with self.assertRaisesRegex(S.Stop, 'ORIGIN_MISMATCH'):
            self.guard.install()
        self.assert_preserved()

    def test_remote_main_moved_stops_before_fetch(self):
        git(self.seed, 'switch', 'main')
        (self.seed / 'newer.txt').write_text('newer\n')
        git(self.seed, 'add', '.'); git(self.seed, 'commit', '-m', 'newer main')
        git(self.seed, 'push', 'origin', 'main')
        with self.assertRaisesRegex(S.Stop, 'REMOTE_MAIN_CHANGED'):
            self.guard.install()
        self.assert_preserved()

    def test_feature_moved_stops_before_fetch(self):
        (self.seed / 'app.txt').write_text('unreviewed\n')
        git(self.seed, 'add', '.'); git(self.seed, 'commit', '-m', 'unreviewed')
        git(self.seed, 'push', 'origin', S.BRANCH)
        with self.assertRaisesRegex(S.Stop, 'FEATURE_BRANCH_MOVED'):
            self.guard.install()
        self.assert_preserved()

    def test_wrong_parent_stops_before_local_source_update(self):
        (self.seed / 'app.txt').write_text('second\n')
        git(self.seed, 'add', '.'); git(self.seed, 'commit', '-m', 'second child')
        git(self.seed, 'push', 'origin', S.BRANCH)
        self.manifest.update(candidate_commit=git(self.seed, 'rev-parse', 'HEAD'),
                             candidate_tree=git(self.seed, 'rev-parse', 'HEAD^{tree}'))
        with self.assertRaisesRegex(S.Stop, 'CANDIDATE_PARENT_CHANGED'):
            self.guard.install()
        self.assertEqual(git(self.local, 'rev-parse', 'HEAD'), self.base)

    def test_uncertain_push_ack_is_resolved_by_readback_once(self):
        self.guard.install()
        original = self.guard.git

        def lost_ack(*args, **kwargs):
            value = original(*args, **kwargs)
            if args[0] == 'push':
                raise S.Stop('SIMULATED_LOST_RESPONSE')
            return value

        self.guard.git = lost_ack
        verify = lambda: self.assertEqual(self.guard.snapshot()['head'], self.candidate)
        self.guard.publish(verify)
        self.guard.publish(verify)
        self.assertEqual(self.journal.data['push'], 'verified')
        self.assertEqual(sum(r['stage'] == 'git_push' for r in self.journal.data['commands']), 1)

    def test_existing_pre_push_hook_runs_normally(self):
        self.guard.install()
        marker = self.local / '.git/pre-push-ran'
        hook = self.local / '.git/hooks/pre-push'
        hook.write_text('#!/bin/sh\nprintf authorized > ' + shlex.quote(str(marker)) + '\n')
        hook.chmod(0o700)
        verify = lambda: self.assertEqual(self.guard.snapshot()['head'], self.candidate)
        self.guard.publish(verify)
        self.assertEqual(marker.read_text(), 'authorized')

    def test_unconfirmed_failed_push_is_never_retried(self):
        self.guard.install()
        original, calls = self.guard.git, []

        def failed_push(*args, **kwargs):
            if args[0] == 'push':
                calls.append(args)
                raise S.Stop('SIMULATED_NETWORK_FAILURE')
            return original(*args, **kwargs)

        self.guard.git = failed_push
        verify = lambda: self.assertEqual(self.guard.snapshot()['head'], self.candidate)
        for _ in range(2):
            with self.assertRaisesRegex(S.Stop, 'PUSH_NOT_CONFIRMED_NO_AUTOMATIC_RETRY'):
                self.guard.publish(verify)
        self.assertEqual(len(calls), 1)
        self.assertEqual(git(self.origin, 'rev-parse', 'main'), self.base)

    def test_completed_verification_reuses_checks_but_rejects_build_and_dependency_drift(self):
        self.guard.install()
        (self.local / 'node_modules').mkdir()
        dependency = self.local / 'node_modules/library.js'; dependency.write_text('fixture')
        calls = []

        def fake_build_command(journal, stage, argv, cwd, env, timeout):
            calls.append(stage)
            if stage == 'tests':
                raw = b'TAP version 13\n# tests 43\n# suites 0\n# pass 43\n# fail 0\n# cancelled 0\n# skipped 0\n# todo 0\n'
            elif stage == 'handoff':
                raw = b'HANDOFF_CHECK=PASS\n'
            else:
                raw = b'Next.js 16.4.6\nCompiled successfully\n'
                build = self.local / '.next'; (build / 'server').mkdir(parents=True)
                (build / 'BUILD_ID').write_text('fixture-build')
                routes = {route: 'fixture-%d.js' % i for i, route in enumerate(S.ROUTES)}
                (build / 'server/app-paths-manifest.json').write_text(json.dumps(routes))
                for path in routes.values():
                    (build / 'server' / path).write_text('compiled fixture')
            journal.data['commands'].append({'stage': stage, 'status': 'ok', 'exit_code': 0,
                'cleanup': 'confirmed', 'stdout_sha256': S.sha(raw)})
            return raw

        verification = V.Verification(self.guard)
        with patch.object(V, 'command', fake_build_command), patch('builtins.print'):
            verification.run()
            verification.run()
        self.assertEqual(calls, ['tests', 'handoff', 'build'])
        artifact = self.local / '.next/server/fixture-0.js'
        artifact.write_text('changed build')
        with self.assertRaisesRegex(S.Stop, 'BUILD_OUTPUTS_CHANGED'):
            verification.require_all()
        artifact.write_text('compiled fixture')
        verification.require_all()
        dependency.write_text('changed dependency')
        with self.assertRaisesRegex(S.Stop, 'SOURCE_OR_DEPENDENCIES_CHANGED'):
            verification.require_all()


class ProofAndReport(unittest.TestCase):
    def test_command_preserves_auth_helpers_and_drops_arbitrary_git_overrides(self):
        values = {'GIT_ASKPASS': '/fixture/askpass', 'VSCODE_GIT_ASKPASS_MAIN': '/fixture/main.js',
                  'VSCODE_GIT_IPC_HANDLE': '/fixture/ipc', 'GIT_DIR': '/fixture/wrong-repository',
                  'GIT_CONFIG_COUNT': '1', 'GIT_INDEX_FILE': '/fixture/wrong-index'}
        with tempfile.TemporaryDirectory() as name, patch.dict(os.environ, values):
            home = Path(name).resolve()
            environment = S.environment(home)
            script = 'import os,json; print(json.dumps({k:os.environ.get(k) for k in ' + repr(list(values)) + '}))'
            result = json.loads(S.command(MemoryJournal(), 'environment_fixture',
                [sys.executable, '-I', '-B', '-c', script], home, environment))
            for key in ('GIT_ASKPASS', 'VSCODE_GIT_ASKPASS_MAIN', 'VSCODE_GIT_IPC_HANDLE'):
                self.assertEqual(result[key], values[key])
            for key in ('GIT_DIR', 'GIT_CONFIG_COUNT', 'GIT_INDEX_FILE'):
                self.assertIsNone(result[key])

    def test_changed_dependency_and_external_symlink_are_detected(self):
        with tempfile.TemporaryDirectory() as name:
            root = Path(name).resolve() / 'node_modules'; root.mkdir()
            file = root / 'library.js'; file.write_text('first')
            before = S.folder_fingerprint(root)
            file.write_text('second')
            self.assertNotEqual(before, S.folder_fingerprint(root))
            (root / 'outside').symlink_to('/usr/bin/python3')
            with self.assertRaisesRegex(S.Stop, 'EXTERNAL_INPUT_SYMLINK_REFUSED'):
                S.folder_fingerprint(root)

    def test_test_summary_requires_exact_count_no_skips(self):
        raw = b'TAP version 13\n# tests 43\n# suites 0\n# pass 43\n# fail 0\n# cancelled 0\n# skipped 0\n# todo 0\n'
        self.assertEqual(V.parse_result('tests', raw, 43)['pass'], 43)
        for bad in (raw.replace(b'# pass 43', b'# pass 42'), raw.replace(b'# skipped 0', b'# skipped 1')):
            with self.assertRaises(S.Stop):
                V.parse_result('tests', bad, 43)

    def test_failed_report_save_keeps_exact_last_checkpoint_and_marks_stale(self):
        with tempfile.TemporaryDirectory() as name:
            home = Path(name).resolve(); (home / 'Downloads').mkdir(mode=0o700)
            journal = JOURNAL.Journal(home, 'a' * 64, home / 'selqiro', {'candidate': 'fixture'})
            saved = journal.saved
            try:
                with patch.object(JOURNAL, 'save_json', side_effect=OSError('disk error')):
                    with self.assertRaisesRegex(S.Stop, 'REPORT_SAVE_FAILED'):
                        journal.save()
                self.assertTrue(journal.save_failed)
                self.assertEqual(journal.saved.path, saved.path)
                with patch('builtins.print') as printed:
                    result = REPORTING.publish_report(saved, home / 'Downloads', S.PREFIX + '-raport',
                                                      possibly_stale=True, reveal=False)
                self.assertTrue(any('TÄHELEPANU:' in str(call) for call in printed.call_args_list))
                self.assertTrue(result['possibly_stale'])
                self.assertEqual(hashlib.sha256(Path(result['path']).read_bytes()).hexdigest(), saved.sha256)
                self.assertEqual(Path(result['path']).stat().st_mode & 0o777, 0o600)
            finally:
                journal.close()

    def test_sealed_package_refuses_changed_runtime_before_execution(self):
        with tempfile.TemporaryDirectory() as name:
            root = Path(name).resolve()
            names = ('support', 'reporting', 'journal', 'git_guard', 'build_outputs', 'verification', 'workflow')
            files = {leaf + '.py': (RUNTIME / (leaf + '.py')).read_bytes() for leaf in names}
            files['README.txt'] = (RUNTIME / 'README.txt').read_bytes()
            manifest = {'format': 'selqiro-announcement-readability-package-v1',
                'base_commit': S.BASE, 'candidate_commit': 'b' * 40, 'candidate_tree': 'c' * 40,
                'candidate_branch': S.BRANCH, 'test_count': 43,
                'files': {n: hashlib.sha256(b).hexdigest() for n, b in files.items()}}
            raw = json.dumps(manifest).encode()
            for leaf, value in files.items():
                (root / leaf).write_bytes(value)
            (root / 'manifest.json').write_bytes(raw)
            entry = (RUNTIME / 'bootstrap.py').read_bytes().replace(b'@MANIFEST_SHA256@', hashlib.sha256(raw).hexdigest().encode())
            bootstrap = load('bootstrap', entry)
            # Hash rejection happens before any package module is executed.
            (root / 'verification.py').write_text('raise RuntimeError("must not execute")')
            with self.assertRaisesRegex(ValueError, 'PACKAGE_FILE_CHANGED'):
                bootstrap.load_verified(root)


if __name__ == '__main__':
    unittest.main(verbosity=2)
