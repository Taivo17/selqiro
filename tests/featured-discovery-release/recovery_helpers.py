"""Offline recovery fixtures: actual sealed runtime, synthetic command boundaries."""
import copy
from contextlib import contextmanager, ExitStack, redirect_stdout
from functools import lru_cache
import hashlib
import importlib.util
import io
import json
import os
from pathlib import Path
import subprocess
import sys
import types
from unittest.mock import patch
import zipfile

ROOT = Path(__file__).resolve().parents[2]
PREFIX = 'selqiro_featured_discovery_recovery_'


def load(name, raw=None, path=None):
    value = types.ModuleType(name)
    value.__file__ = str(path or Path(name + '.py'))
    sys.modules[name] = value
    exec(compile(raw if raw is not None else path.read_bytes(), value.__file__, 'exec'), value.__dict__)
    return value


P = load('selqiro_recovery_packager_test', path=ROOT / 'scripts/releases/featured_discovery_recovery/package.py')
OLD = load('selqiro_old_featured_packager_test', path=ROOT / 'scripts/releases/featured_discovery/package.py')


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def canonical(value):
    return json.dumps(value, sort_keys=True, separators=(',', ':'), allow_nan=False).encode()


def blob(raw):
    return hashlib.sha1(b'blob ' + str(len(raw)).encode() + b'\0' + raw).hexdigest()


@lru_cache(None)
def committed(path):
    # Read-only fixture capture from the pinned parent; never contact a remote.
    result = subprocess.run(['/usr/bin/git', '--no-pager', '--no-replace-objects', '-C', str(ROOT),
        'show', P.S.BASE + ':' + path], stdin=subprocess.DEVNULL, capture_output=True, check=False)
    return result.stdout if result.returncode == 0 else None


@contextmanager
def isolated_modules():
    prefixes = (PREFIX, 'selqiro_profile_news_', 'selqiro_my_area_management_', 'selqiro_profile_announcements_')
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


def record(journal, stage, raw=b''):
    journal.data['commands'].append(command_row(stage, raw))
    journal.save()


def command_row(stage, raw=b''):
    return {'stage': stage, 'status': 'ok', 'exit_code': 0, 'cleanup': 'confirmed',
        'cleanup_status': 'confirmed', 'stdout_sha256': sha(raw),
        'stdout_complete': True, 'stderr_complete': True,
        'process_completion': {'child_reaped': True, 'group_check': 'no_live_members_observed',
                               'stream_close': 'confirmed', 'errors': []}}


class Source:
    def __init__(self, home):
        self.home = Path(home)
        self.commit, self.tree, self.parents = '1' * 40, '2' * 40, [P.S.BASE]
        self.base_parents = [P.S.REMOTE_BASE]
        paths = {OLD.ACCEPTED_DIRECTORY + name + '.py' for name in (*OLD.MODULES[1:], 'bootstrap')}
        for names, directory in ((OLD.REUSED, 'scripts/releases/my_area_management/'),
                                 (OLD.SUPERVISOR, 'scripts/releases/profile_announcements/')):
            paths.update(directory + name + '.py' for name in names)
        paths.update(OLD.DATABASE + name for name in OLD.DATABASE_FILES)
        paths.update(OLD.DIRECTORY + name for name in ('settings.py', 'README.txt', 'package.py'))
        paths.update(P.S.TEST_FILES)
        paths.update(P.S.ALLOWED_DELTA)
        self.base = {path: raw for path in paths if (raw := committed(path)) is not None}
        self.candidate = dict(self.base)
        for path in P.S.ALLOWED_DELTA:
            if (ROOT / path).is_file():
                self.candidate[path] = (ROOT / path).read_bytes()
        self.original_files = {'settings.py': self.base[OLD.DIRECTORY + 'settings.py'],
                               'README.txt': self.base[OLD.DIRECTORY + 'README.txt']}
        for name in OLD.MODULES[1:]:
            self.original_files[name + '.py'] = OLD.adapt_display_text(name, self.base[OLD.ACCEPTED_DIRECTORY + name + '.py'])
        for names, directory, target in ((OLD.REUSED, 'scripts/releases/my_area_management/', 'runtime/'),
                (OLD.SUPERVISOR, 'scripts/releases/profile_announcements/', 'supervisor_runtime/')):
            for name in names:
                self.original_files[target + name + '.py'] = self.base[directory + name + '.py']
        for name in OLD.DATABASE_FILES:
            self.original_files['database/' + name] = self.base[OLD.DATABASE + name]
        self.original_manifest = {'format': 'selqiro-profile-news-package-v1',
            'base_commit': P.S.REMOTE_BASE, 'candidate_commit': P.S.BASE, 'candidate_tree': P.S.BASE_TREE,
            'candidate_branch': OLD.BRANCH, 'test_count': P.S.TEST_COUNT,
            'files': {name: sha(raw) for name, raw in sorted(self.original_files.items())}}
        self.original_raw = json.dumps(self.original_manifest, ensure_ascii=False, sort_keys=True, indent=2).encode() + b'\n'
        assert sha(self.original_raw) == P.S.ORIGINAL_MANIFEST
        self.original_files['manifest.json'] = self.original_raw
        self.original_files['uuenda.py'] = self.base[OLD.ACCEPTED_DIRECTORY + 'bootstrap.py'].replace(
            b'@MANIFEST_SHA256@', P.S.ORIGINAL_MANIFEST.encode())
        self.report = self.make_report()
        self.report_raw = json.dumps(self.report, sort_keys=True, indent=2).encode() + b'\n'
        self.report_path = self.home / 'fixture-stopped-report.json'
        self.report_path.write_bytes(self.report_raw)
        settings = (ROOT / P.DIRECTORY / 'settings.py').read_bytes()
        settings = settings.replace(P.S.ORIGINAL_REPORT.encode(), sha(self.report_raw).encode()).replace(
            ('ORIGINAL_BYTES = ' + str(P.S.ORIGINAL_BYTES)).encode(),
            ('ORIGINAL_BYTES = ' + str(len(self.report_raw))).encode())
        self.candidate[P.DIRECTORY + 'settings.py'] = settings
        self.sealer_here = self.home / 'sealer-inputs'
        self.sealer_here.mkdir()
        (self.sealer_here / 'settings.py').write_bytes(settings)
        self.calls = []

    def make_report(self):
        source = {'head': P.S.BASE, 'tree': P.S.BASE_TREE, 'files': 10,
                  'source_sha256': 'a' * 64, 'index_sha256': 'b' * 64}
        inputs = {'source': source, 'node': '/fixture/node', 'node_sha256': 'c' * 64,
                  'dependencies': {'files': 1, 'sha256': 'e' * 64}, 'environment_file_metadata': []}
        digest = sha(canonical(inputs))
        commands = [command_row('git_fixture') for _ in range(203)]
        checks = {}
        for kind, index, result in (
            ('tests', 82, {'tests': 84, 'suites': 0, 'pass': 84, 'fail': 0, 'cancelled': 0, 'skipped': 0, 'todo': 0}),
            ('handoff', 109, {'generated_handoff': 'matches_current_state'}),
            ('build', 136, {'version': '16.4.6', 'compiled_successfully': True})):
            commands[index] = command_row(kind, kind.encode())
            checks[kind] = {'status': 'passed', 'inputs_sha256': digest, 'command_index': index,
                           'stdout_sha256': sha(kind.encode()), 'result': result}
        return {'format': 'selqiro-profile-news-release-v1', 'manifest_sha256': P.S.ORIGINAL_MANIFEST,
            'manifest': self.original_manifest, 'target': str(self.home / 'selqiro'), 'stage': 'build',
            'last_stop': 'DATABASE_BASELINE_NOT_RECOGNIZED', 'database': 'not_run',
            'database_apply_count': 0, 'push_attempted': False, 'push': 'not_run', 'publish_requested': True,
            'source_intent': P.S.BASE, 'source': source, 'inputs': inputs, 'inputs_sha256': digest,
            'commands': commands, 'checks': checks, 'build_attempted': True,
            'build_outputs': {'format': 'fixture-build', 'sha256': 'd' * 64},
            'database_requests': [{'stage': 'preflight', 'read_only': True, 'status': 'response_confirmed',
                'run_nonce': '9' * 32, 'response': {'stage': 'preflight', 'state': 'unknown', 'run_nonce': '9' * 32}}]}

    def diff(self):
        rows = []
        for name in sorted(set(self.base) | set(self.candidate)):
            old, new = self.base.get(name), self.candidate.get(name)
            if old == new:
                continue
            old_mode, new_mode = ('000000' if old is None else '100644'), ('000000' if new is None else '100644')
            old_blob, new_blob = ('0' * 40 if old is None else blob(old)), ('0' * 40 if new is None else blob(new))
            status = 'A' if old is None else 'D' if new is None else 'M'
            rows.append((':%s %s %s %s %s\0%s\0' % (old_mode, new_mode, old_blob, new_blob, status, name)).encode())
        return b''.join(rows)

    def git(self, repo, *args):
        self.calls.append(args)
        if args == ('rev-parse', '--verify', '--end-of-options', 'candidate^{commit}'):
            return self.commit.encode() + b'\n'
        if args[:4] == ('rev-list', '--parents', '-n', '1'):
            ref = args[-1]
            parents = self.parents if ref == self.commit else self.base_parents
            return (' '.join([ref, *parents]) + '\n').encode()
        if args[:2] == ('rev-parse', '--verify'):
            ref = args[-1]
            if ref == self.commit + '^{tree}':
                return self.tree.encode() + b'\n'
            if ref == P.S.BASE + '^{tree}':
                return P.S.BASE_TREE.encode() + b'\n'
        if args[0] == 'diff-tree':
            return self.diff()
        if args[0] == 'show':
            ref, name = args[-1].split(':', 1)
            table = self.candidate if ref == self.commit else self.base if ref == P.S.BASE else {}
            if name in table:
                return table[name]
            raise ValueError('PACKAGE_READ_ONLY_GIT_FAILED')
        raise AssertionError('Unexpected fixture Git read: ' + repr(args))

    @contextmanager
    def sealer(self):
        with ExitStack() as stack:
            stack.enter_context(patch.object(P, 'git', self.git))
            stack.enter_context(patch.object(P, 'HERE', self.sealer_here))
            stack.enter_context(patch.object(P.S, 'ORIGINAL_REPORT', sha(self.report_raw)))
            stack.enter_context(patch.object(P.S, 'ORIGINAL_BYTES', len(self.report_raw)))
            stack.enter_context(patch('subprocess.run', side_effect=AssertionError('No real process in offline fixture')))
            yield

    def write_original(self):
        (self.home / 'selqiro').mkdir(exist_ok=True)
        package = self.home / 'Downloads' / P.S.ORIGINAL_PREFIX
        package.mkdir(parents=True, mode=0o700)
        for name, raw in self.original_files.items():
            path = package / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(raw)
        journal = self.home / 'Library/Application Support/Selqiro/profile-news-20261215' / P.S.ORIGINAL_MANIFEST
        journal.mkdir(parents=True, mode=0o700)
        (journal / 'release.lock').touch(mode=0o600)
        checkpoint = journal / 'state-000001.json'
        checkpoint.write_bytes(self.report_raw)
        checkpoint.chmod(0o600)
        cursor = journal / 'cursor.json'
        cursor.write_text(json.dumps({'sequence': 1, 'sha256': sha(self.report_raw), 'bytes': len(self.report_raw)}))
        cursor.chmod(0o600)
        return package, journal


class Harness:
    def __init__(self, source, proof):
        self.source, self.home, self.proof = source, source.home, proof
        with zipfile.ZipFile(proof['file']) as sealed:
            sealed.extractall(self.home)
        root = self.home / P.S.PREFIX
        self.bootstrap = load(PREFIX + 'bootstrap_fixture', raw=(root / 'jatka.py').read_bytes())
        self.manifest, self.workflow, self.database_files, self.original = self.bootstrap.load_verified(root)
        self.support = sys.modules['selqiro_my_area_management_support']
        self.database = sys.modules['selqiro_profile_news_database']
        self.verification = sys.modules['selqiro_profile_news_verification']
        self.accepted_verification = sys.modules['selqiro_my_area_management_verification']
        self.reporting = sys.modules['selqiro_my_area_management_reporting']
        self.prior_module = sys.modules[PREFIX + 'prior']
        self.source_module = sys.modules[PREFIX + 'source']
        self.settings = sys.modules[PREFIX + 'settings']
        self.contract = json.loads(self.database_files['expected-contract.json'])
        self.package, self.original_journal = source.write_original()
        self.events, self.reports, self.output = [], [], io.StringIO()
        self.head, self.remote, self.fetch_head = P.S.BASE, P.S.REMOTE_BASE, None
        self.outputs = copy.deepcopy(source.report['build_outputs'])
        self.dependencies = copy.deepcopy(source.report['inputs']['dependencies'])
        self.index = 'b' * 64
        self.installed, self.apply_calls, self.push_calls, self.build_calls = False, 0, 0, 0
        self.lost_ack, self.verify_state, self.lost_push_ack, self.push_commits = False, None, False, True
        self.fail_fetch, self.fail_merge, self.change_after_build = False, False, None
        self.extra_scope = False
        owner = self

        class Guard(self.source_module.RecoveryGuard):
            def snapshot(self):
                self.prior.require_bound(self.journal)
                require = owner.support.require
                require(owner.head in (P.S.BASE, self.manifest['candidate_commit']), 'UNEXPECTED_LOCAL_HEAD')
                if owner.head == self.manifest['candidate_commit']:
                    self.verify_candidate()
                return owner.current_source()

            def remote(self):
                return owner.remote

            def git(self, *args, **kwargs):
                if args[0] == 'ls-remote':
                    return (owner.source.commit + '\trefs/heads/' + owner.manifest['candidate_branch'] + '\n').encode()
                if args[0] == 'fetch':
                    owner.events.append('fetch')
                    owner.fetch_head = owner.source.commit
                    record(self.journal, 'git_fetch')
                    if owner.fail_fetch:
                        raise owner.support.Stop('FIXTURE_FETCH_ACK_LOST')
                    return b''
                if args == ('rev-parse', '--verify', 'FETCH_HEAD^{commit}'):
                    return ((owner.fetch_head or '0' * 40) + '\n').encode()
                if args[0] == 'merge':
                    owner.events.append('merge')
                    owner.head, owner.index = owner.source.commit, 'f' * 64
                    record(self.journal, 'git_merge')
                    if owner.fail_merge:
                        raise owner.support.Stop('FIXTURE_MERGE_ACK_LOST')
                    return b''
                if args[0] == 'push':
                    assert args == ('push', '--porcelain', '--no-follow-tags', 'origin',
                                    owner.source.commit + ':refs/heads/main')
                    owner.events.append('push')
                    owner.push_calls += 1
                    owner.database.require_verified(self.journal, {'database_files': owner.database_files})
                    if owner.push_commits:
                        owner.remote = owner.source.commit
                    record(self.journal, 'git_push')
                    if owner.lost_push_ack:
                        raise owner.support.Stop('FIXTURE_PUSH_ACK_LOST')
                    return b''
                return owner.source.git(owner.home, *args)

        self.guard = Guard

    def current_source(self):
        if self.head == P.S.BASE:
            value = copy.deepcopy(self.source.report['source'])
        else:
            value = {'head': self.source.commit, 'tree': self.source.tree, 'files': 20,
                     'source_sha256': '3' * 64, 'index_sha256': 'f' * 64}
        value['index_sha256'] = self.index
        return value

    def inputs(self, guard):
        self.support.require(self.head == guard.manifest['candidate_commit'], 'CANDIDATE_SOURCE_REQUIRED')
        value = copy.deepcopy(self.source.report['inputs'])
        value.update(source=self.current_source(), dependencies=copy.deepcopy(self.dependencies))
        return value, sha(canonical(value))

    def command(self, journal, stage, argv, cwd, env, timeout=60):
        self.events.append(stage)
        if stage == 'tests':
            assert argv == ['/fixture/node', '--test', '--test-reporter=tap', *self.settings.TEST_FILES]
            raw = b'TAP version 13\n# tests 84\n# suites 0\n# pass 84\n# fail 0\n# cancelled 0\n# skipped 0\n# todo 0\n'
        elif stage == 'handoff':
            assert argv[-2:] == ['scripts/continuity/render_current_handoff.py', '--check']
            raw = b'HANDOFF_CHECK=PASS\n'
        else:
            assert stage == 'build' and journal.data['build_attempted'] is True
            assert argv == ['/fixture/node', 'node_modules/next/dist/bin/next', 'build']
            self.build_calls += 1
            self.outputs = {'format': 'fixture-build', 'sha256': '4' * 64}
            raw = b'Next.js 16.4.6\nCompiled successfully\n'
        record(journal, stage, raw)
        if stage == 'build' and self.change_after_build == 'dependencies':
            self.dependencies['sha256'] = '5' * 64
        if stage == 'build' and self.change_after_build == 'index':
            self.index = '5' * 64
        return raw

    def process(self, journal, label, argv, cwd, env, **kwargs):
        stage = label.removeprefix('database_')
        self.events.append(label)
        request = journal.data['database_requests'][-1]
        nonce = request['run_nonce']
        assert Path(argv[-1]).read_bytes() == self.database_files[stage + '.sql'].replace(b'__RUN_NONCE__', nonce.encode())
        assert request['status'] == 'intent_recorded'
        if stage == 'apply':
            assert journal.data['database_apply_count'] == 1
            assert journal.data['database_apply_intent']['status'] == 'outcome_unverified'
            self.apply_calls += 1
            self.installed = True
        state = self.verify_state if stage == 'verify' and self.verify_state else ('after' if self.installed else 'before')
        result = {'format': 'selqiro-profile-news-release-v1', 'run_nonce': nonce, 'stage': stage,
            'state': state, 'recognized': state != 'unknown', 'news_verified': state == 'after',
            'authority_verified': state == 'after', 'read_only': stage != 'apply',
            'baseline_sha256': self.contract['baseline_sha256'],
            'installed_sha256': self.contract['installed_sha256'] if state == 'after' else None}
        raw = json.dumps([{'result': result}]).encode()
        record(journal, label, raw)
        if stage == 'apply' and self.lost_ack:
            raise self.support.Stop('FIXTURE_APPLY_ACK_LOST')
        return raw

    def report(self, saved, downloads, prefix, **kwargs):
        result = self.reporting.publish_report(saved, downloads, prefix, reveal=False, **kwargs)
        self.reports.append(result)
        return result

    def run(self):
        with ExitStack() as stack:
            stack.enter_context(patch.object(self.workflow.sys, 'platform', 'darwin'))
            stack.enter_context(patch.object(self.workflow.sys, 'argv', ['jatka.py', '--publish']))
            stack.enter_context(patch.object(self.workflow.Path, 'home', return_value=self.home))
            stack.enter_context(patch.object(self.workflow, 'RecoveryGuard', self.guard))
            stack.enter_context(patch.object(self.workflow, 'check_current_runtime', return_value={'status': 'fixture'}))
            stack.enter_context(patch.object(self.workflow, 'publish_report', self.report))
            stack.enter_context(patch.object(self.verification, 'command', self.command))
            for module in (self.verification, self.accepted_verification):
                stack.enter_context(patch.object(module, 'input_snapshot', self.inputs))
                stack.enter_context(patch.object(module, 'build_outputs', side_effect=lambda *args: copy.deepcopy(self.outputs)))
            stack.enter_context(patch.object(self.database, 'pinned_cli', return_value={
                'entrypoint': self.home / 'fixture-cli', 'sidecar': self.home / 'fixture-go',
                'version': '2.117.0', 'files': {}}))
            stack.enter_context(patch.object(self.database, 'project_link'))
            stack.enter_context(patch.object(self.database, 'process', self.process))
            stack.enter_context(patch('subprocess.run', side_effect=AssertionError('No process in offline fixture')))
            stack.enter_context(redirect_stdout(self.output))
            return self.workflow.main(self.manifest, self.proof['manifest_sha256'], self.database_files, self.original)

    def latest(self):
        return json.loads(Path(self.reports[-1]['path']).read_bytes())
