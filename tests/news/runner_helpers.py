"""Isolated release fixtures; no real user repository, CLI or remote service."""
import copy
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import types

ROOT = Path(__file__).resolve().parents[2]
RUNTIME = ROOT / 'scripts/releases/profile_news'
PREFIX = 'selqiro_profile_news_'
REUSED_PREFIX = 'selqiro_my_area_management_'
OLD_PREFIX = 'selqiro_profile_announcements_'
SUPERVISOR = ('process_snapshot', 'process_cleanup', 'error_summary', 'transport', 'runtime_check')
REUSED = ('support', 'supervision', 'reporting', 'git_guard', 'build_outputs', 'verification', 'cli')
MODULES = ('settings', 'journal', 'verification', 'database_protocol', 'database', 'workflow')


def load(name, data=None, prefix=PREFIX, path=None):
    value = types.ModuleType(prefix + name)
    value.__file__ = str(path or RUNTIME / (name + '.py'))
    sys.modules[value.__name__] = value
    exec(compile(data if data is not None else Path(value.__file__).read_bytes(), value.__file__, 'exec'), value.__dict__)
    return value


SETTINGS = load('settings')
S = load('support', prefix=REUSED_PREFIX, path=ROOT / 'scripts/releases/my_area_management/support.py')
for _key in ('BASE', 'BRANCH', 'PREFIX', 'FORMAT', 'TEST_FILES', 'ROUTES'):
    setattr(S, _key, getattr(SETTINGS, _key))
sys.modules[OLD_PREFIX + 'support'] = S
for _name in SUPERVISOR:
    load(_name, prefix=OLD_PREFIX, path=ROOT / 'scripts/releases/profile_announcements' / (_name + '.py'))
M = {'support': S, 'settings': SETTINGS}
for _name in REUSED[1:]:
    M[_name] = load(_name, prefix=REUSED_PREFIX, path=ROOT / 'scripts/releases/my_area_management' / (_name + '.py'))
for _name in MODULES[1:]:
    M[_name] = load(_name)
P = load('package')


def record(journal, stage, raw=b'', exit_code=0):
    journal.data['commands'].append({'stage': stage, 'status': 'ok' if exit_code == 0 else 'failed',
        'exit_code': exit_code, 'cleanup': 'confirmed', 'cleanup_status': 'confirmed',
        'stdout_sha256': S.sha(raw), 'stdout_complete': True, 'stderr_complete': True,
        'process_completion': {'child_reaped': True, 'group_check': 'no_live_members_observed',
                               'stream_close': 'confirmed', 'errors': []}})
    journal.save()


def git(where, *args):
    result = subprocess.run(['/usr/bin/git', '-C', str(where), '-c', 'core.hooksPath=/dev/null', *args],
        stdin=subprocess.DEVNULL, capture_output=True, timeout=30, check=True,
        env={**os.environ, 'GIT_TERMINAL_PROMPT': '0'})
    return result.stdout.decode().strip()


def git_command(journal, stage, argv, cwd, env, timeout=60, allowed=(0,)):
    """Use actual local Git; process supervision has a separate real subprocess test."""
    result = subprocess.run(argv, cwd=cwd, env=env, stdin=subprocess.DEVNULL,
                            capture_output=True, timeout=30, check=False)
    record(journal, stage, result.stdout, result.returncode)
    if result.returncode not in allowed:
        raise S.Stop('FIXTURE_GIT_FAILED')
    # Git's absent optional config exits 1 but is an explicitly accepted result.
    journal.data['commands'][-1]['status'] = 'ok'
    return result.stdout


class MemoryJournal:
    def __init__(self, directory):
        self.directory = Path(directory)
        self.data = {'commands': [], 'checks': {}, 'fetch_attempted': False, 'push_attempted': False,
                     'push': 'not_run', 'publish_requested': True, 'database': 'not_run',
                     'database_requests': [], 'database_apply_count': 0}
        self.save_failed, self.saved, self.saved_states = False, None, []

    def save(self):
        self.saved_states.append(copy.deepcopy(self.data))


def database_package():
    files = {stage + '.sql': (("BEGIN;\n" if stage == 'apply' else "BEGIN READ ONLY;\n")
             + "SELECT '__RUN_NONCE__';\n" + ("COMMIT;\n" if stage == 'apply' else "ROLLBACK;\n")).encode()
             for stage in ('preflight', 'apply', 'verify')}
    expected = {'format': 'selqiro-profile-news-release-contract-v1',
                'baseline_sha256': 'a' * 64, 'installed_sha256': 'b' * 64,
                'sql_sha256': {name: S.sha(raw) for name, raw in files.items()}}
    files['expected-contract.json'] = json.dumps(expected).encode()
    files['cli-pin.json'] = (ROOT / 'supabase/releases/owner-content-removal-v1/cli-pin.json').read_bytes()
    return {'database_files': files}


def response(stage, state, nonce):
    return {'format': 'selqiro-profile-news-release-v1', 'run_nonce': nonce,
            'stage': stage, 'state': state, 'recognized': state != 'unknown',
            'news_verified': state == 'after', 'authority_verified': state == 'after',
            'read_only': stage != 'apply', 'baseline_sha256': 'a' * 64,
            'installed_sha256': 'b' * 64 if state == 'after' else None}


class DatabaseTransport:
    def __init__(self, events=None):
        self.events = [] if events is None else events
        self.installed, self.apply_calls, self.behavior = False, 0, None

    @staticmethod
    def pin(home, raw):
        return {'entrypoint': Path(home) / 'fixture-cli', 'sidecar': Path(home) / 'fixture-go',
                'version': '2.117.0', 'files': {}}

    def process(self, journal, label, argv, cwd, env, **kwargs):
        stage = label.removeprefix('database_')
        self.events.append(label)
        nonce = journal.data['database_requests'][-1]['run_nonce']
        sql_path = Path(argv[-1])
        assert argv[-2] == '--file' and nonce.encode() in sql_path.read_bytes()
        assert sql_path.stat().st_mode & 0o777 == 0o600
        assert argv[argv.index('--project-ref') + 1] == M['cli'].PROJECT
        assert env['SUPABASE_GO_BINARY'].endswith('fixture-go')
        assert journal.saved_states[-1]['database_requests'][-1]['status'] == 'intent_recorded' if hasattr(journal, 'saved_states') else True
        if stage == 'apply':
            assert journal.data['database_apply_count'] == 1
            assert journal.data['database_apply_intent']['status'] == 'outcome_unverified'
            self.apply_calls += 1
            self.installed = True
        override = self.behavior(stage) if self.behavior else None
        raw = json.dumps([{'result': response(stage, override or ('after' if self.installed else 'before'), nonce)}]).encode()
        record(journal, label, raw)
        return raw


class GitFixture:
    def __init__(self, home, include_runtime=False):
        self.home = Path(home).resolve()
        self.origin, self.seed, self.local = [self.home / name for name in ('origin.git', 'seed', 'selqiro')]
        self.origin.mkdir(); self.seed.mkdir()
        (self.home / 'Downloads').mkdir(mode=0o700)
        git(self.origin, 'init', '--bare', '--initial-branch=main')
        git(self.seed, 'init', '--initial-branch=main')
        git(self.seed, 'config', 'user.name', 'Local fixture')
        git(self.seed, 'config', 'user.email', 'fixture@example.invalid')
        (self.seed / '.gitignore').write_text('node_modules/\n.next/\n.env*\nsupabase/.temp/\n')
        (self.seed / 'app.txt').write_text('before\n')
        (self.seed / 'package.json').write_text('{"scripts":{"build":"next build"}}\n')
        if include_runtime:
            for names, prefix in ((SUPERVISOR, 'scripts/releases/profile_announcements'),
                                  (REUSED, 'scripts/releases/my_area_management')):
                for name in names:
                    relative = Path(prefix) / (name + '.py')
                    (self.seed / relative).parent.mkdir(parents=True, exist_ok=True)
                    (self.seed / relative).write_bytes((ROOT / relative).read_bytes())
            pin = self.seed / 'supabase/releases/owner-content-removal-v1/cli-pin.json'
            pin.parent.mkdir(parents=True, exist_ok=True)
            pin.write_bytes((ROOT / 'supabase/releases/owner-content-removal-v1/cli-pin.json').read_bytes())
        git(self.seed, 'add', '.'); git(self.seed, 'commit', '-m', 'fixture base')
        self.base = git(self.seed, 'rev-parse', 'HEAD')
        git(self.seed, 'remote', 'add', 'origin', str(self.origin)); git(self.seed, 'push', 'origin', 'main')
        git(self.home, 'clone', str(self.origin), str(self.local))
        git(self.seed, 'switch', '-c', S.BRANCH)
        (self.seed / 'app.txt').write_text('after\n')
        if include_runtime:
            for name in (*MODULES, 'bootstrap', 'package'):
                relative = Path('scripts/releases/profile_news') / (name + '.py')
                (self.seed / relative).parent.mkdir(parents=True, exist_ok=True)
                data = (RUNTIME / (name + '.py')).read_bytes().replace(S.BASE.encode(), self.base.encode())
                (self.seed / relative).write_bytes(data)
            (self.seed / 'scripts/releases/profile_news/README.txt').write_bytes((RUNTIME / 'README.txt').read_bytes())
            for name in SETTINGS.TEST_FILES:
                test = self.seed / name
                test.parent.mkdir(parents=True, exist_ok=True)
                test.write_text('// Offline fixture: the real News suite is tested separately.\n')
            for name, raw in database_package()['database_files'].items():
                path = self.seed / 'supabase/releases/profile-news-v1' / name
                path.parent.mkdir(parents=True, exist_ok=True); path.write_bytes(raw)
        git(self.seed, 'add', '.'); git(self.seed, 'commit', '-m', 'fixture candidate')
        self.candidate, self.tree = git(self.seed, 'rev-parse', 'HEAD'), git(self.seed, 'rev-parse', 'HEAD^{tree}')
        git(self.seed, 'push', 'origin', S.BRANCH)
        self.manifest = {'format': 'selqiro-profile-news-package-v1', 'base_commit': self.base,
            'candidate_commit': self.candidate, 'candidate_tree': self.tree, 'candidate_branch': S.BRANCH,
            'test_count': 17, 'files': {}}
        self.journal = MemoryJournal(self.home)
        self.guard = M['git_guard'].GitGuard(self.local, S.environment(self.home), self.journal,
            self.manifest, allowed_origins=(str(self.origin),))
        (self.local / 'node_modules').mkdir()
        (self.local / 'node_modules/library.js').write_text('fixture dependency\n')

    def build_command(self, journal, stage, argv, cwd, env, timeout=60):
        if stage == 'tests':
            count = self.manifest['test_count']
            raw = ('TAP version 13\n# tests %s\n# suites 0\n# pass %s\n# fail 0\n# cancelled 0\n# skipped 0\n# todo 0\n' % (count, count)).encode()
        elif stage == 'handoff':
            raw = b'HANDOFF_CHECK=PASS\n'
        else:
            raw = b'Next.js 16.4.6\nCompiled successfully\n'
            build = self.local / '.next'
            (build / 'server').mkdir(parents=True, exist_ok=True)
            (build / 'BUILD_ID').write_text('fixture-build')
            routes = {route: 'fixture-%d.js' % i for i, route in enumerate(S.ROUTES)}
            (build / 'server/app-paths-manifest.json').write_text(json.dumps(routes))
            for path in routes.values():
                (build / 'server' / path).write_text('compiled fixture')
        record(journal, stage, raw)
        return raw
