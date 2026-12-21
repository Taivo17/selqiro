"""Synthetic continuation history and offline transports; no uploaded user report."""
import copy
from contextlib import contextmanager, ExitStack, redirect_stdout
import hashlib
import importlib.util
import io
import json
import os
from pathlib import Path
import sys
from unittest.mock import patch
import zipfile

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('mobile_continuation_shared_helpers',
    ROOT / 'tests/advertising-server-release/helpers.py')
H = importlib.util.module_from_spec(spec)
spec.loader.exec_module(H)
O = H.load('mobile_continuation_original_packager',
    path=ROOT / 'scripts/releases/advertising_mobile_image/package.py')
P = H.load('mobile_continuation_packager',
    path=ROOT / 'scripts/releases/advertising_mobile_image_continue/package.py')
NAMESPACE = 'selqiro_advertising_mobile_image_continue_'
RENDERER = 'scripts/continuity/render_current_handoff.py'
STATE = 'docs/continuity/CURRENT_STATE.json'
HANDOFF = 'docs/99_V2_HANDOFF_NEXT_CHAT.md'
sha = H.sha


def encoded(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True, indent=2).encode() + b'\n'


def canonical(value):
    return json.dumps(value, sort_keys=True, separators=(',', ':'), allow_nan=False).encode()


def blob(raw):
    return hashlib.sha1(b'blob ' + str(len(raw)).encode() + b'\0' + raw).hexdigest()


def write(path, raw, mode=0o600):
    path.parent.mkdir(parents=True, mode=0o700, exist_ok=True)
    path.write_bytes(raw)
    path.chmod(mode)


def frozen_tree(root):
    """Detect old-file content, mode, inode, or timestamp changes, and additions."""
    return {str(path.relative_to(root)): (path.read_bytes(), path.stat().st_mode,
            path.stat().st_ino, path.stat().st_size, path.stat().st_mtime_ns,
            path.stat().st_ctime_ns)
            for path in root.rglob('*') if path.is_file()}


@contextmanager
def isolated_modules():
    originals = {key: value for key, value in sys.modules.items() if key.startswith(NAMESPACE)}
    with H.isolated_modules():
        for key in originals:
            del sys.modules[key]
        try:
            yield
        finally:
            for key in list(sys.modules):
                if key.startswith(NAMESPACE):
                    del sys.modules[key]
            sys.modules.update(originals)


def state_record():
    return {'format': 'selqiro_repo_handoff_v1', 'recorded_on': '2026-12-21',
        'checkpoint': 'Synthetic installed source; no database or remote mutation.',
        'source': {'local': 'Fixture candidate'}, 'local_test': ['220 synthetic pass records'],
        'production': ['Not attempted'], 'next_action': 'Continue the documented handoff correction.',
        'stop_rule': 'Preserve old evidence.', 'archive': {'path': 'fixture.md', 'lines': 1,
        'sha256': 'a' * 64}, 'read_next': ['Fixture continuation'],
        'boundaries': ['One build; one database apply; independent readback.'],
        'environment': ['Synthetic local-only fixture.']}


def command_row(stage='git_status', raw=b'', failed=False):
    row = {'stage': stage, 'status': 'ok', 'exit_code': 0, 'cleanup': 'confirmed',
        'cleanup_status': 'confirmed', 'stdout_sha256': sha(raw), 'stdout_bytes': len(raw),
        'stderr_bytes': 0, 'stdout_complete': True, 'stderr_complete': True,
        'process_completion': {'child_reaped': True, 'group_check': 'no_live_members_observed',
                               'stream_close': 'confirmed', 'errors': []}}
    if failed:
        row.update(status='failed_no_raw_output_exported', exit_code=1,
                   error_code='CLI_EXECUTION_FAILED', raw_error_exported=False)
    return row


def taps(count=220):
    return ('TAP version 13\n# tests %s\n# suites 0\n# pass %s\n# fail 0\n'
            '# cancelled 0\n# skipped 0\n# todo 0\n' % (count, count)).encode()


class OriginalSource(H.Source):
    def __init__(self):
        with patch.object(H, 'P', O):
            super().__init__()
        self.commit, self.tree, self.parents = P.S.BASE, P.S.BASE_TREE, [P.S.REMOTE_BASE]
        name = O.ACCEPTED_PACKAGER
        self.base[name] = self.candidate[name] = (ROOT / name).read_bytes()

    def git(self, repo, *args):
        if args == ('rev-parse', '--verify', '--end-of-options', self.commit + '^{commit}'):
            return (self.commit + '\n').encode()
        with patch.object(H, 'P', O):
            return super().git(repo, *args)


class Fixture:
    """Create the original with its real sealer, then a synthetic corrected child."""
    def __init__(self, home):
        self.home = Path(home)
        self.home.chmod(0o700)
        (self.home / 'Downloads').mkdir(mode=0o700)
        (self.home / 'selqiro').mkdir()
        self.original_source = OriginalSource()
        original_zip = self.home / 'original.zip'
        with patch.object(O, 'git', self.original_source.git):
            self.original_proof = O.build(self.home, 'candidate', P.S.TEST_COUNT, original_zip)
        with zipfile.ZipFile(original_zip) as sealed:
            sealed.extractall(self.home / 'Downloads')
        self.old_package = self.home / 'Downloads' / P.S.ORIGINAL_PREFIX
        self.original_manifest = json.loads((self.old_package / 'manifest.json').read_bytes())
        self.old_inputs = {'source': {'head': P.S.BASE, 'tree': P.S.BASE_TREE,
            'files': 17, 'source_sha256': 'a' * 64, 'index_sha256': 'b' * 64},
            'node': '/fixture/node', 'node_sha256': 'c' * 64,
            'dependencies': {'files': 7, 'sha256': 'd' * 64}, 'environment_file_metadata': []}
        rows = [command_row() for _ in range(P.S.ORIGINAL_COMMAND_COUNT)]
        # Git uses exit 1 for an absent optional setting. The accepted guard
        # explicitly allows this status; it is not the failed handoff command.
        rows[3] = {**command_row('git_config'), 'exit_code': 1}
        rows[P.S.ORIGINAL_TEST_INDEX] = command_row('tests', taps())
        failure = b'HANDOFF_CHECK=STOP: Unexpected state format; do not guess missing fields.\n'
        assert len(failure) == 74 and sha(failure) == P.S.ORIGINAL_HANDOFF_STDOUT
        rows[P.S.ORIGINAL_HANDOFF_INDEX] = command_row('handoff', failure, failed=True)
        self.old = {'format': 'selqiro-profile-news-release-v1',
            'manifest_sha256': self.original_proof['manifest_sha256'],
            'manifest': self.original_manifest, 'target': str(self.home / 'selqiro'),
            'stage': 'handoff', 'last_stop': 'CLI_EXECUTION_FAILED', 'source_intent': P.S.BASE,
            'source': copy.deepcopy(self.old_inputs['source']), 'inputs': copy.deepcopy(self.old_inputs),
            'inputs_sha256': sha(canonical(self.old_inputs)), 'commands': rows,
            'checks': {'tests': {'status': 'passed', 'command_index': P.S.ORIGINAL_TEST_INDEX,
                'inputs_sha256': sha(canonical(self.old_inputs)), 'stdout_sha256': sha(taps()),
                'result': {'tests': 220, 'suites': 0, 'pass': 220, 'fail': 0,
                           'cancelled': 0, 'skipped': 0, 'todo': 0}}},
            'database': 'not_run', 'database_requests': [], 'database_apply_count': 0,
            'database_apply_intent': None, 'database_commit_confirmation': None,
            'publish_requested': True, 'fetch_attempted': True,
            'push_attempted': False, 'push': 'not_run', 'commit': None}
        raw = encoded(self.old)
        self.pins = {'ORIGINAL_MANIFEST': self.original_proof['manifest_sha256'],
                     'ORIGINAL_REPORT': sha(raw), 'ORIGINAL_BYTES': len(raw)}
        self.report = self.home / 'synthetic-prior-report.json'
        write(self.report, raw)
        self.old_journal = self.home / 'Library/Application Support/Selqiro/profile-news-20261215' / self.pins['ORIGINAL_MANIFEST']
        self.old_journal.mkdir(parents=True, mode=0o700)
        write(self.old_journal / 'release.lock', b'')
        write(self.old_journal / 'state-000001.json', raw)
        write(self.old_journal / 'cursor.json', encoded({'sequence': 1, 'sha256': sha(raw), 'bytes': len(raw)}))
        self.commit, self.tree, self.parent = '1' * 40, '2' * 40, P.S.BASE
        self.base = dict(self.original_source.candidate)
        self.base[O.DIRECTORY + 'package.py'] = (ROOT / O.DIRECTORY / 'package.py').read_bytes()
        self.base[RENDERER] = (ROOT / RENDERER).read_bytes()
        self.base[STATE] = encoded({'format': 'incompatible_synthetic_advertising_release_v1'})
        self.base[HANDOFF] = b'# Synthetic manually changed handoff\n'
        self.candidate = dict(self.base)
        renderer = H.load('mobile_continuation_fixture_renderer', data=self.base[RENDERER])
        self.candidate[STATE] = encoded(state_record())
        self.candidate[HANDOFF] = renderer.render(state_record()).encode()
        for name in P.S.ALLOWED_DELTA:
            if name in (STATE, HANDOFF):
                continue
            self.candidate[name] = ((ROOT / name).read_bytes() if (ROOT / name).is_file()
                                    else b'# Synthetic new continuation evidence.\n')
        settings = (ROOT / P.DIRECTORY / 'settings.py').read_text()
        for name, value in self.pins.items():
            settings = settings.replace(name + ' = ' + repr(getattr(P.S, name)), name + ' = ' + repr(value))
        self.settings_root = self.home / 'fixture-sealer'
        write(self.settings_root / 'settings.py', settings.encode())
        self.candidate[P.DIRECTORY + 'settings.py'] = settings.encode()
        self.calls = []

    def raw_delta(self):
        rows = []
        for name in sorted(set(self.candidate) | set(self.base)):
            before, after = self.base.get(name), self.candidate.get(name)
            if before == after:
                continue
            rows.extend([(':100644 100644 %s %s M' % (blob(before), blob(after))).encode()
                if before is not None and after is not None else
                (':000000 100644 %s %s A' % ('0' * 40, blob(after))).encode()
                if after is not None else
                (':100644 000000 %s %s D' % (blob(before), '0' * 40)).encode(), name.encode()])
        return b'\0'.join(rows) + b'\0'

    def git(self, repo, *args):
        self.calls.append(args)
        if args == ('rev-parse', '--verify', '--end-of-options', 'candidate^{commit}'):
            return (self.commit + '\n').encode()
        if args[:4] == ('rev-list', '--parents', '-n', '1'):
            return (' '.join([self.commit, self.parent] if args[-1] == self.commit
                             else [P.S.BASE, P.S.REMOTE_BASE]) + '\n').encode()
        if args[:2] == ('rev-parse', '--verify'):
            return ((self.tree if args[-1].startswith(self.commit) else P.S.BASE_TREE) + '\n').encode()
        if args[0] == 'diff-tree':
            assert args[-2:] == (P.S.BASE, self.commit)
            return self.raw_delta()
        if args[0] in ('show', 'cat-file'):
            ref, name = args[-1].split(':', 1)
            table = self.candidate if ref == self.commit else self.base if ref == P.S.BASE else {}
            if name not in table:
                raise ValueError('PACKAGE_READ_ONLY_GIT_FAILED')
            return table[name] if args[0] == 'show' else b''
        raise AssertionError('Unexpected fixture Git operation: ' + repr(args))

    @contextmanager
    def sealer(self):
        with ExitStack() as stack:
            stack.enter_context(patch.object(P, 'git', self.git))
            stack.enter_context(patch.object(P, 'HERE', self.settings_root))
            for name, value in self.pins.items():
                stack.enter_context(patch.object(P.S, name, value))
            yield

    def seal(self, name='continuation.zip'):
        with self.sealer():
            return P.build(self.home, 'candidate', self.report, self.home / name)


class Harness:
    """Real sealed lease, source state machine, proof guards and DB protocol."""
    def __init__(self, fixture, proof):
        self.fixture, self.home, self.proof = fixture, fixture.home, proof
        with zipfile.ZipFile(proof['file']) as sealed:
            sealed.extractall(self.home)
        root = self.home / P.S.PREFIX
        self.bootstrap = H.load('mobile_continuation_test_bootstrap', data=(root / 'jatka.py').read_bytes())
        self.manifest, self.workflow, self.database_files, self.original = self.bootstrap.load_verified(root)
        self.support = sys.modules[H.REUSED_PREFIX + 'support']
        self.prior_module = sys.modules[NAMESPACE + 'prior']
        self.source_module = sys.modules[NAMESPACE + 'source']
        self.database = sys.modules[H.PREFIX + 'database']
        self.verification = sys.modules[H.PREFIX + 'verification']
        self.accepted_verification = sys.modules[H.REUSED_PREFIX + 'verification']
        self.reporting = sys.modules[H.REUSED_PREFIX + 'reporting']
        self.journal_module = sys.modules[H.PREFIX + 'journal']
        self.accepted_guard = sys.modules[H.REUSED_PREFIX + 'git_guard'].GitGuard
        self.contract = json.loads(self.database_files['expected-contract.json'])
        self.events, self.reports, self.output = [], [], io.StringIO()
        self.head, self.remote = P.S.BASE, P.S.REMOTE_BASE
        self.installed, self.apply_calls, self.lost_ack = False, 0, False
        self.verify_state = None
        self.original_inputs = copy.deepcopy(fixture.old_inputs)
        self.inputs = copy.deepcopy(self.original_inputs)
        self.inputs['source'].update(head=fixture.commit, tree=fixture.tree, source_sha256='e' * 64)
        self.outputs = {'format': 'synthetic-next-build-proof', 'sha256': 'f' * 64}
        self.after_command = None
        owner = self

        class Guard(owner.source_module.RecoveryGuard):
            def snapshot(self):
                self.prior.require_bound(self.journal)
                return copy.deepcopy(owner.current_inputs()['source'])

            def remote(self):
                return owner.remote

            def git(self, *args, **kwargs):
                if args[0] == 'fetch':
                    assert args == ('fetch', '--no-tags', '--no-recurse-submodules', 'origin',
                                    'refs/heads/' + self.manifest['candidate_branch'])
                    owner.events.append('fetch')
                    H.record(self.journal, 'git_fetch')
                    return b''
                if args[0] == 'merge':
                    assert args == ('merge', '--ff-only', '--no-edit', '--no-stat', fixture.commit)
                    owner.events.append('merge')
                    owner.head = fixture.commit
                    H.record(self.journal, 'git_merge')
                    return b''
                if args[0] == 'push':
                    assert args == ('push', '--porcelain', '--no-follow-tags', 'origin',
                                    fixture.commit + ':refs/heads/main')
                    owner.database.require_verified(self.journal, {'database_files': owner.database_files})
                    owner.events.append('push')
                    owner.remote = fixture.commit
                    H.record(self.journal, 'git_push')
                    return b''
                if args[0] == 'ls-remote':
                    branch = 'refs/heads/' + self.manifest['candidate_branch']
                    assert args == ('ls-remote', '--refs', 'origin', branch)
                    return (fixture.commit + '\t' + branch + '\n').encode()
                if args == ('rev-parse', '--verify', 'FETCH_HEAD^{commit}'):
                    return (fixture.commit + '\n').encode()
                return fixture.git(owner.home, *args)

        self.guard = Guard

    def current_inputs(self):
        return self.original_inputs if self.head == P.S.BASE else self.inputs

    def snapshot(self, guard):
        # Source/index/Node/dependency metadata come from one mutable test input;
        # actual Verification.guard_inputs compares it to its immutable receipt.
        value = copy.deepcopy(self.current_inputs())
        return value, sha(self.support.canonical(value))

    def command(self, journal, stage, argv, cwd, env, timeout=60):
        self.events.append(stage)
        if stage == 'tests':
            assert argv == ['/fixture/node', '--test', '--test-reporter=tap', *P.S.TEST_FILES]
            raw = taps()
        elif stage == 'handoff':
            assert argv == [sys.executable, '-I', '-B', RENDERER, '--check']
            raw = b'HANDOFF_CHECK=PASS\n'
        else:
            assert stage == 'build' and argv == ['/fixture/node', 'node_modules/next/dist/bin/next', 'build']
            assert journal.data['build_attempted'] is True
            assert journal.data['build_intent']['inputs_sha256'] == journal.data['inputs_sha256']
            raw = b'Next.js 16.4.6\nCompiled successfully\n'
        H.record(journal, stage, raw)
        if self.after_command:
            self.after_command(stage, journal)
        return raw

    process = H.Harness.process

    def report(self, saved, downloads, prefix, **kwargs):
        assert prefix == P.S.PREFIX + '-raport'
        result = self.reporting.publish_report(saved, downloads, prefix, reveal=False, **kwargs)
        self.reports.append(result)
        return result

    def run(self):
        with ExitStack() as stack:
            stack.enter_context(patch.object(self.workflow.sys, 'platform', 'darwin'))
            stack.enter_context(patch.object(self.workflow.sys, 'argv', ['jatka.py', '--publish']))
            stack.enter_context(patch.object(self.workflow.Path, 'home', return_value=self.home))
            stack.enter_context(patch.object(self.workflow, 'RecoveryGuard', self.guard))
            stack.enter_context(patch.object(self.workflow, 'check_current_runtime', return_value={'status': 'fixture_no_runtime'}))
            stack.enter_context(patch.object(self.workflow, 'publish_report', self.report))
            stack.enter_context(patch.object(self.verification, 'command', self.command))
            for module in (self.verification, self.accepted_verification):
                stack.enter_context(patch.object(module, 'input_snapshot', self.snapshot))
                stack.enter_context(patch.object(module, 'build_outputs', return_value=self.outputs))
            stack.enter_context(patch.object(self.database, 'pinned_cli', return_value={
                'entrypoint': self.home / 'fixture-cli', 'sidecar': self.home / 'fixture-go',
                'version': '2.117.0', 'files': {}}))
            stack.enter_context(patch.object(self.database, 'project_link'))
            stack.enter_context(patch.object(self.database, 'process', self.process))
            stack.enter_context(redirect_stdout(self.output))
            return self.workflow.main(self.manifest, self.proof['manifest_sha256'], self.database_files, self.original)

    def latest(self):
        return json.loads(Path(self.reports[-1]['path']).read_bytes())

    def prior(self):
        return self.prior_module.PriorRelease(self.home, self.manifest, self.original)

    def new_journal(self):
        return self.journal_module.Journal(self.home, self.proof['manifest_sha256'],
            self.home / 'selqiro', self.manifest)
