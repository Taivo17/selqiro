"""Offline release fixtures: synthetic Git blobs and no hosted/process operations."""
import copy
from contextlib import contextmanager, ExitStack, redirect_stdout
import io
from pathlib import Path
import sys
import types
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[2]
RUNTIME = ROOT / 'scripts/releases/mobile_layout'
PREFIX = 'selqiro_mobile_layout_'
REUSED_PREFIX = 'selqiro_my_area_management_'
SUPERVISOR_PREFIX = 'selqiro_profile_announcements_'


def load(name, data=None, prefix=PREFIX, path=None):
    value = types.ModuleType(prefix + name)
    value.__file__ = str(path or RUNTIME / (name + '.py'))
    sys.modules[value.__name__] = value
    exec(compile(data if data is not None else Path(value.__file__).read_bytes(), value.__file__, 'exec'), value.__dict__)
    return value


SETTINGS, P = load('settings'), load('package')
S = load('support', prefix=REUSED_PREFIX, path=ROOT / 'scripts/releases/my_area_management/support.py')
for _key in ('BASE', 'BRANCH', 'PREFIX', 'FORMAT', 'TEST_FILES', 'ROUTES'):
    setattr(S, _key, getattr(SETTINGS, _key))
sys.modules[SUPERVISOR_PREFIX + 'support'] = S
for _name in P.SUPERVISOR:
    load(_name, prefix=SUPERVISOR_PREFIX, path=ROOT / 'scripts/releases/profile_announcements' / (_name + '.py'))
M = {'support': S, 'settings': SETTINGS}
for _name in P.REUSED[1:]:
    M[_name] = load(_name, prefix=REUSED_PREFIX, path=ROOT / 'scripts/releases/my_area_management' / (_name + '.py'))
M['accepted_verification'] = M['verification']
for _name in P.MODULES[1:]:
    M[_name] = load(_name)


@contextmanager
def isolated_modules():
    prefixes = (PREFIX, REUSED_PREFIX, SUPERVISOR_PREFIX)
    original = {key: value for key, value in sys.modules.items() if key.startswith(prefixes)}
    try:
        yield
    finally:
        for key in list(sys.modules):
            if key.startswith(prefixes):
                del sys.modules[key]
        sys.modules.update(original)


class CommittedSource:
    """All package reads resolve immutable fixture blobs, never a worktree."""
    def __init__(self):
        self.commit, self.tree, self.parents = 'a' * 40, 'b' * 40, [P.BASE]
        paths = [P.DIRECTORY + name + '.py' for name in (*P.MODULES, 'bootstrap')]
        paths += [P.DIRECTORY + 'README.txt']
        for names, directory in ((P.REUSED, 'scripts/releases/my_area_management/'),
                                 (P.SUPERVISOR, 'scripts/releases/profile_announcements/')):
            paths.extend(directory + name + '.py' for name in names)
        self.candidate = {name: (ROOT / name).read_bytes() for name in paths}
        self.base = {name: raw for name, raw in self.candidate.items()
                     if not name.startswith(P.DIRECTORY)}
        for name in P.TEST_FILES:
            self.candidate[name] = b'// Existing focused test in the synthetic committed tree.\n'
        self.calls = []

    def git(self, repo, *args):
        self.calls.append(args)
        if args == ('rev-parse', '--verify', '--end-of-options', 'candidate^{commit}'):
            return (self.commit + '\n').encode()
        if args == ('rev-list', '--parents', '-n', '1', self.commit):
            return (' '.join([self.commit, *self.parents]) + '\n').encode()
        if args == ('rev-parse', '--verify', self.commit + '^{tree}'):
            return (self.tree + '\n').encode()
        if args[0] in ('show', 'cat-file'):
            ref, name = args[-1].split(':', 1)
            table = self.candidate if ref == self.commit else self.base if ref == P.BASE else {}
            if name not in table:
                raise ValueError('PACKAGE_READ_ONLY_GIT_FAILED')
            return table[name] if args[0] == 'show' else b''
        raise AssertionError('Unexpected Git operation: ' + repr(args))

    def manifest(self, count=17):
        return {'format': 'selqiro-mobile-layout-package-v1', 'base_commit': P.BASE,
                'candidate_commit': self.commit, 'candidate_tree': self.tree,
                'candidate_branch': P.BRANCH, 'test_count': count, 'files': {}}


def record(journal, stage, raw=b'', exit_code=0):
    journal.data['commands'].append({'stage': stage, 'status': 'ok' if exit_code == 0 else 'failed',
        'exit_code': exit_code, 'cleanup': 'confirmed', 'cleanup_status': 'confirmed',
        'stdout_sha256': S.sha(raw), 'stdout_complete': True, 'stderr_complete': True,
        'process_completion': {'child_reaped': True, 'group_check': 'no_live_members_observed',
                               'stream_close': 'confirmed', 'errors': []}})
    journal.save()


class ReleaseHarness:
    """Real adapter, proof methods and journal; mocked commands/remote/runtime."""
    def __init__(self, home):
        self.home = Path(home).resolve()
        (self.home / 'selqiro').mkdir()
        (self.home / 'Downloads').mkdir(mode=0o700)
        self.manifest = CommittedSource().manifest()
        self.release_id = 'e' * 64
        self.remote, self.events, self.pushes = P.BASE, [], []
        self.journal, self.fail_stage, self.lost_push_ack = None, None, False
        self.journal_hook = None
        self.inputs = {'source': {'head': self.manifest['candidate_commit']},
                       'node': '/fixture/node', 'dependencies': {'files': 1, 'sha256': 'c' * 64}}
        self.outputs = {'format': 'fixture-build-proof', 'sha256': 'd' * 64}
        self.output = io.StringIO()
        owner = self

        class Guard(M['git_guard'].GitGuard):
            def install(self):
                owner.events.append('install')
                self.journal.data.update(source_intent=self.manifest['candidate_commit'], source=owner.inputs['source'])
                self.journal.save()
                return owner.inputs['source']

            def remote(self):
                return owner.remote

            def git(self, *args, **kwargs):
                if args != ('push', '--porcelain', '--no-follow-tags', 'origin',
                            self.manifest['candidate_commit'] + ':refs/heads/main'):
                    raise AssertionError('Unexpected Git mutation: ' + repr(args))
                owner.events.append('push')
                owner.pushes.append(args)
                owner.remote = self.manifest['candidate_commit']
                record(self.journal, 'git_push')
                if owner.lost_push_ack:
                    raise S.Stop('SIMULATED_LOST_ACK')
                return b''

        self.guard_class = Guard

    def journal_factory(self, *args):
        self.journal = M['journal'].Journal(*args)
        if self.journal_hook:
            self.journal_hook(self.journal)
        return self.journal

    def input_snapshot(self, guard):
        return copy.deepcopy(self.inputs), S.sha(S.canonical(self.inputs))

    def runtime(self, journal, target, home):
        self.events.append('runtime:' + journal.data['runtime_check_phase'])
        result = {'status': 'fixture_no_runtime'}
        journal.data.setdefault('runtime_observations', []).append(result)
        journal.save()
        return result

    def command(self, journal, stage, argv, cwd, env, timeout=60):
        self.events.append(stage)
        if stage == self.fail_stage:
            record(journal, stage, exit_code=1)
            raise S.Stop('SIMULATED_' + stage.upper() + '_FAILURE')
        if stage == 'tests':
            assert argv == ['/fixture/node', '--test', '--test-reporter=tap', *P.TEST_FILES]
            count = self.manifest['test_count']
            raw = ('TAP version 13\n# tests %s\n# suites 0\n# pass %s\n# fail 0\n# cancelled 0\n# skipped 0\n# todo 0\n' % (count, count)).encode()
        elif stage == 'handoff':
            assert argv == [sys.executable, '-I', '-B', 'scripts/continuity/render_current_handoff.py', '--check']
            raw = b'HANDOFF_CHECK=PASS\n'
        elif stage == 'build':
            assert argv == ['/fixture/node', 'node_modules/next/dist/bin/next', 'build']
            assert journal.data['build_attempted'] and journal.data['build_intent']['inputs_sha256']
            raw = b'Next.js 16.4.6\nCompiled successfully\n'
        else:
            raise AssertionError('Unexpected process: ' + stage)
        record(journal, stage, raw)
        return raw

    def run(self, arguments=('--publish',), platform='darwin'):
        workflow, verification, accepted = M['workflow'], M['verification'], M['accepted_verification']
        with ExitStack() as stack:
            stack.enter_context(patch.object(workflow.sys, 'platform', platform))
            stack.enter_context(patch.object(workflow.sys, 'argv', ['uuenda.py', *arguments]))
            stack.enter_context(patch.object(workflow.Path, 'home', return_value=self.home))
            stack.enter_context(patch.object(workflow, 'Journal', self.journal_factory))
            stack.enter_context(patch.object(workflow, 'GitGuard', self.guard_class))
            stack.enter_context(patch.object(workflow, 'check_current_runtime', self.runtime))
            stack.enter_context(patch.object(workflow, 'publish_report',
                lambda saved, downloads, prefix, **kwargs: M['reporting'].publish_report(saved, downloads, prefix, reveal=False, **kwargs)))
            stack.enter_context(patch.object(verification, 'command', self.command))
            for module in (verification, accepted):
                stack.enter_context(patch.object(module, 'input_snapshot', self.input_snapshot))
                stack.enter_context(patch.object(module, 'build_outputs', lambda *args: copy.deepcopy(self.outputs)))
            stack.enter_context(redirect_stdout(self.output))
            return workflow.main(self.manifest, self.release_id)
