"""Load only the reviewed release modules for isolated offline runner tests."""
import importlib.util
import hashlib
import json
from pathlib import Path
import sys
import types

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / 'scripts/releases/profile_announcements'
PREFIX = 'selqiro_profile_announcements_'
NAMES = ('support', 'reporting', 'process_snapshot', 'process_cleanup', 'error_summary',
    'transport', 'journal', 'runtime_check', 'git_command', 'git_checks', 'dependencies',
    'release_scope', 'local_checks', 'source_stage', 'cli', 'database_protocol', 'database', 'workflow')


def load_modules():
    loaded = {}
    for short in NAMES:
        name = PREFIX + short
        module = types.ModuleType(name)
        module.__file__ = str(SOURCE / (short + '.py'))
        sys.modules[name] = module
        exec(compile(Path(module.__file__).read_bytes(), module.__file__, 'exec'), module.__dict__)
        loaded[short] = module
    return loaded


class MemoryJournal:
    def __init__(self, directory):
        self.directory, self.path, self.saved = directory, None, None
        self.durable, self.saves = False, []
        self.fail_at = None
        self.data = {'commands': [], 'publish_requested': True, 'database': 'not_performed',
                     'database_apply_count': 0, 'database_requests': []}

    def save(self):
        self.saves.append(json.loads(json.dumps(self.data)))
        if self.fail_at == len(self.saves):
            raise OSError('synthetic disk failure')

    def export(self):
        return self.data

    def close(self):
        pass


def package():
    sql = {stage + '.sql': ("select '__RUN_NONCE__';").encode()
           for stage in ('preflight', 'apply', 'verify')}
    contract = {'format': 'selqiro-profile-announcements-release-contract-v1',
                'baseline_sha256': 'a' * 64, 'installed_sha256': 'b' * 64,
                'sql_sha256': {name: hashlib.sha256(raw).hexdigest() for name, raw in sql.items()}}
    return {'publish_requested': True, 'database_files': {
        'expected-contract.json': json.dumps(contract).encode(), 'cli-pin.json': b'{}',
        **sql}}


def response(stage, state='after', nonce='c' * 32):
    return {'format': 'selqiro-profile-announcements-release-v1', 'run_nonce': nonce,
            'stage': stage, 'state': state, 'recognized': state != 'unknown',
            'announcements_verified': state == 'after', 'media_policy_verified': state == 'after',
            'read_only': stage != 'apply', 'baseline_sha256': 'a' * 64,
            'installed_sha256': 'b' * 64 if state == 'after' else None}
