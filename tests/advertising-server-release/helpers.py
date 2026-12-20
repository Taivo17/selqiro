"""Synthetic committed blobs and transports; no hosted service or real user files."""
import copy
from contextlib import contextmanager, ExitStack, redirect_stdout
import hashlib
import io
import json
from pathlib import Path
import sys
import types
from unittest.mock import patch
import zipfile

ROOT = Path(__file__).resolve().parents[2]
PREFIX = 'selqiro_profile_news_'
REUSED_PREFIX = 'selqiro_my_area_management_'
SUPERVISOR_PREFIX = 'selqiro_profile_announcements_'


def load(name, data=None, path=None):
    value = types.ModuleType(name)
    value.__file__ = str(path or Path(name + '.py'))
    sys.modules[name] = value
    exec(compile(data if data is not None else path.read_bytes(), value.__file__, 'exec'), value.__dict__)
    return value


P = load('selqiro_advertising_server_packager', path=ROOT / 'scripts/releases/advertising_server/package.py')


@contextmanager
def isolated_modules():
    prefixes = (PREFIX, REUSED_PREFIX, SUPERVISOR_PREFIX)
    original = {key: value for key, value in sys.modules.items() if key.startswith(prefixes)}
    for key in original:
        del sys.modules[key]
    try:
        yield
    finally:
        for key in list(sys.modules):
            if key.startswith(prefixes):
                del sys.modules[key]
        sys.modules.update(original)


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


class Source:
    """The sealer can read only immutable fixture blobs through this Git double."""
    def __init__(self):
        self.commit, self.tree, self.parents = '1' * 40, '2' * 40, [P.BASE]
        paths = [P.ACCEPTED_DIRECTORY + name + '.py' for name in (*P.MODULES[1:], 'bootstrap')]
        for names, directory in ((P.REUSED, 'scripts/releases/my_area_management/'),
                                 (P.SUPERVISOR, 'scripts/releases/profile_announcements/')):
            paths.extend(directory + name + '.py' for name in names)
        paths.append('supabase/releases/owner-content-removal-v1/cli-pin.json')
        self.base = {name: (ROOT / name).read_bytes() for name in paths}
        self.candidate = dict(self.base)
        for name in ('settings.py', 'README.txt'):
            self.candidate[P.DIRECTORY + name] = (ROOT / P.DIRECTORY / name).read_bytes()
        for name in P.TEST_FILES:
            self.candidate[name] = b'// The application suite runs separately.\n'
        sql = {stage + '.sql': (("BEGIN;\n" if stage == 'apply' else "BEGIN READ ONLY;\n")
                + "SELECT '__RUN_NONCE__';\n" + ("COMMIT;\n" if stage == 'apply' else "ROLLBACK;\n")).encode()
               for stage in ('preflight', 'apply', 'verify')}
        contract = {'format': 'selqiro-profile-news-release-contract-v1',
                    'source_base_commit': P.BASE, 'baseline_sha256': 'c' * 64,
                    'installed_sha256': 'd' * 64, 'sql_sha256': {name: sha(raw) for name, raw in sql.items()}}
        sql['expected-contract.json'] = json.dumps(contract).encode()
        sql['cli-pin.json'] = self.base[paths[-1]]
        self.candidate.update({P.DATABASE + name: raw for name, raw in sql.items()})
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

    def update_sql_hashes(self):
        path = P.DATABASE + 'expected-contract.json'
        contract = json.loads(self.candidate[path])
        contract['sql_sha256'] = {name: sha(self.candidate[P.DATABASE + name])
                                 for name in ('preflight.sql', 'apply.sql', 'verify.sql')}
        self.candidate[path] = json.dumps(contract).encode()


def record(journal, stage, raw=b''):
    journal.data['commands'].append({'stage': stage, 'status': 'ok', 'exit_code': 0,
        'cleanup': 'confirmed', 'cleanup_status': 'confirmed', 'stdout_sha256': sha(raw),
        'stdout_complete': True, 'stderr_complete': True,
        'process_completion': {'child_reaped': True, 'group_check': 'no_live_members_observed',
                               'stream_close': 'confirmed', 'errors': []}})
    journal.save()


class Harness:
    """Boot the actual sealed bytes; fake only external commands and source inputs."""
    def __init__(self, home, archive, proof):
        self.home, self.proof = Path(home), proof
        with zipfile.ZipFile(archive) as sealed:
            sealed.extractall(self.home)
        root = self.home / P.PREFIX
        bootstrap = load(PREFIX + 'advertising_server_test_bootstrap', data=(root / 'uuenda.py').read_bytes())
        self.manifest, self.workflow, self.database_files = bootstrap.load_verified(root)
        self.support = sys.modules[REUSED_PREFIX + 'support']
        self.database = sys.modules[PREFIX + 'database']
        self.verification = sys.modules[PREFIX + 'verification']
        self.accepted_verification = sys.modules[REUSED_PREFIX + 'verification']
        self.reporting = sys.modules[REUSED_PREFIX + 'reporting']
        self.contract = json.loads(self.database_files['expected-contract.json'])
        self.events, self.reports, self.output = [], [], io.StringIO()
        self.remote, self.installed, self.apply_calls = P.BASE, False, 0
        self.lost_ack, self.verify_state = False, None
        self.inputs = {'source': {'head': self.manifest['candidate_commit']},
                       'node': '/fixture/node', 'dependencies': {'files': 1, 'sha256': 'e' * 64}}
        self.outputs = {'format': 'fixture-build-proof', 'sha256': 'f' * 64}
        (self.home / 'selqiro').mkdir()
        (self.home / 'Downloads').mkdir(mode=0o700)
        owner = self
        accepted_guard = sys.modules[REUSED_PREFIX + 'git_guard'].GitGuard

        class Guard(accepted_guard):
            def install(self):
                self.journal.data.update(source_intent=self.manifest['candidate_commit'], source=owner.inputs['source'])
                self.journal.save()
                return owner.inputs['source']

            def remote(self):
                return owner.remote

            def git(self, *args, **kwargs):
                expected = ('push', '--porcelain', '--no-follow-tags', 'origin',
                            self.manifest['candidate_commit'] + ':refs/heads/main')
                assert args == expected
                owner.events.append('push')
                owner.database.require_verified(self.journal, {'database_files': owner.database_files})
                owner.remote = self.manifest['candidate_commit']
                record(self.journal, 'git_push')
                return b''

        self.guard = Guard

    def snapshot(self, guard):
        return copy.deepcopy(self.inputs), sha(self.support.canonical(self.inputs))

    def command(self, journal, stage, argv, cwd, env, timeout=60):
        self.events.append(stage)
        if stage == 'tests':
            assert argv == ['/fixture/node', '--test', '--test-reporter=tap', *P.TEST_FILES]
            count = self.manifest['test_count']
            raw = ('TAP version 13\n# tests %s\n# suites 0\n# pass %s\n# fail 0\n# cancelled 0\n# skipped 0\n# todo 0\n' % (count, count)).encode()
        elif stage == 'handoff':
            assert argv == [sys.executable, '-I', '-B', 'scripts/continuity/render_current_handoff.py', '--check']
            raw = b'HANDOFF_CHECK=PASS\n'
        else:
            assert stage == 'build' and argv == ['/fixture/node', 'node_modules/next/dist/bin/next', 'build']
            assert journal.data['build_attempted'] and journal.data['build_intent']['inputs_sha256']
            raw = b'Next.js 16.4.6\nCompiled successfully\n'
        record(journal, stage, raw)
        return raw

    def process(self, journal, label, argv, cwd, env, **kwargs):
        stage = label.removeprefix('database_')
        self.events.append(label)
        request = journal.data['database_requests'][-1]
        nonce = request['run_nonce']
        path = Path(argv[-1])
        assert argv[-2] == '--file' and path.read_bytes() == self.database_files[stage + '.sql'].replace(b'__RUN_NONCE__', nonce.encode())
        assert path.stat().st_mode & 0o777 == 0o600
        assert argv[argv.index('--project-ref') + 1] == self.database.PROJECT
        assert request['status'] == 'intent_recorded'
        if stage == 'apply':
            assert journal.data['database_apply_count'] == 1
            assert journal.data['database_apply_intent']['status'] == 'outcome_unverified'
            self.apply_calls += 1
            self.installed = True
        state = self.verify_state if stage == 'verify' and self.verify_state else ('after' if self.installed else 'before')
        result = {'format': 'selqiro-profile-news-release-v1', 'run_nonce': nonce,
                  'stage': stage, 'state': state, 'recognized': state != 'unknown',
                  'news_verified': state == 'after', 'authority_verified': state == 'after',
                  'read_only': stage != 'apply', 'baseline_sha256': self.contract['baseline_sha256'],
                  'installed_sha256': self.contract['installed_sha256'] if state == 'after' else None}
        raw = json.dumps([{'result': result}]).encode()
        record(journal, label, raw)
        if stage == 'apply' and self.lost_ack:
            raise self.support.Stop('SIMULATED_LOST_ACK')
        return raw

    def report(self, saved, downloads, prefix, **kwargs):
        assert prefix == P.PREFIX + '-raport'
        result = self.reporting.publish_report(saved, downloads, prefix, reveal=False, **kwargs)
        self.reports.append(result)
        return result

    def run(self):
        with ExitStack() as stack:
            stack.enter_context(patch.object(self.workflow.sys, 'platform', 'darwin'))
            stack.enter_context(patch.object(self.workflow.sys, 'argv', ['uuenda.py', '--publish']))
            stack.enter_context(patch.object(self.workflow.Path, 'home', return_value=self.home))
            stack.enter_context(patch.object(self.workflow, 'GitGuard', self.guard))
            stack.enter_context(patch.object(self.workflow, 'check_current_runtime', return_value={'status': 'fixture_no_runtime'}))
            stack.enter_context(patch.object(self.workflow, 'publish_report', self.report))
            stack.enter_context(patch.object(self.verification, 'command', self.command))
            for module in (self.verification, self.accepted_verification):
                stack.enter_context(patch.object(module, 'input_snapshot', self.snapshot))
                stack.enter_context(patch.object(module, 'build_outputs', return_value=self.outputs))
            stack.enter_context(patch.object(self.database, 'pinned_cli', return_value={
                'entrypoint': self.home / 'fixture-cli', 'sidecar': self.home / 'fixture-go', 'version': '2.117.0', 'files': {}}))
            stack.enter_context(patch.object(self.database, 'project_link'))
            stack.enter_context(patch.object(self.database, 'process', self.process))
            stack.enter_context(redirect_stdout(self.output))
            return self.workflow.main(self.manifest, self.proof['manifest_sha256'], self.database_files)

    def latest(self):
        return json.loads(Path(self.reports[-1]['path']).read_bytes())
