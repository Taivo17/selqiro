"""Read the exact stopped installer without resuming or changing its journal.

The original sealed loader supplies the original, read-only proof validators.
Its Journal and workflow are deliberately never instantiated or called here.
"""
from contextlib import contextmanager
import copy
import fcntl
import hashlib
import json
import os
from pathlib import Path
import re
import stat
import sys
import types

from selqiro_announcement_diagnostic_support import (
    Stop, require, directory, fingerprint, read_regular, parse_json,
)


ORIGINAL_DIRECTORY = 'selqiro-profiili-teated-20261212'
ORIGINAL_NAMESPACE = 'selqiro_profile_announcements_'
ORIGINAL_ENTRY_SHA256 = 'c5a858514795d3a9a8a59e4411e71148cdf7744e4576a755678606d46a0b2292'
ORIGINAL_MANIFEST_SHA256 = 'cf1874b8e569928a5f4d0273aee343fd736845c89a93b8f2abdd52d38a9f3b5e'
ORIGINAL_ZIP_SHA256 = '792b7a18180609ff686ef5389365d595e1c00b36fc6d7666add625502c847202'
FAILED_REPORT_SHA256 = '492f38c0575b0d0307df7b6eb9f9e3ebd1283cd93de1a4a01332928e980c7570'
FAILED_REPORT_BYTES = 661289
BASE = '22a9e04f7ce51d81cfaa0fe457c567945ac03148'
EXPECTED_TARGET = '/Users/taivo/selqiro'
CURSOR_FORMAT = 'selqiro-profile-announcements-journal-cursor-v1'
MAX_REPORT = 4 * 1024 * 1024
MAX_SOURCE = 32 * 1024 * 1024


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def canonical(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True,
                      separators=(',', ':'), allow_nan=False).encode('utf-8')


def private_directory(path):
    value = directory(path, 'ORIGINAL_JOURNAL_DIRECTORY_INVALID')
    require(not value.lstat().st_mode & 0o077, 'ORIGINAL_JOURNAL_PRIVATE_REQUIRED')
    return value


def private_read(path, maximum, code):
    raw = read_regular(path, maximum, code)
    require(not path.lstat().st_mode & 0o077, code)
    return raw


def identity(info):
    return (info.st_dev, info.st_ino, info.st_size, info.st_mtime_ns,
            info.st_ctime_ns, info.st_mode, info.st_uid)


def original_call(call, *args):
    """Normalize fixed original failure codes without exposing exception text."""
    try:
        return call(*args)
    except Stop:
        raise
    except Exception as error:
        code = getattr(error, 'code', None)
        if code is None and type(error) is RuntimeError:
            code = str(error)
        raise Stop(code if type(code) is str and re.fullmatch(
            r'[A-Z][A-Z0-9_]{0,95}', code) else 'ORIGINAL_VALIDATION_FAILED') from None


class ReadOnlySnapshot:
    def __init__(self, path, report):
        self.directory, self.data = path, copy.deepcopy(report)

    def save(self):
        raise Stop('ORIGINAL_JOURNAL_WRITE_REFUSED')


class OriginalBinding:
    def __init__(self, home):
        self.home = directory(Path(home))
        self.directory = self.home / ('Library/Application Support/Selqiro/'
                                     'profile-announcements-20261212') / ORIGINAL_MANIFEST_SHA256
        self.package_directory = self.home / 'Downloads' / ORIGINAL_DIRECTORY
        self.lock_fd = None
        self.modules, self.package = {}, None
        self._added_modules = {}
        self._source_pins = None
        self._initial_module_names = set(sys.modules)

    def open(self):
        # All paths must already exist. In particular there is no O_CREAT and
        # no call to the original Journal constructor, mkdir or save routine.
        private_directory(self.directory.parent)
        private_directory(self.directory)
        self.lock_path = self.directory / 'update.lock'
        try:
            before = self.lock_path.lstat()
            require(stat.S_ISREG(before.st_mode) and before.st_uid == os.getuid()
                    and not before.st_mode & 0o077, 'ORIGINAL_LOCK_INVALID')
            self.lock_fd = os.open(self.lock_path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
            self._lock_identity = identity(os.fstat(self.lock_fd))
            require(identity(before) == self._lock_identity, 'ORIGINAL_LOCK_CHANGED')
            try:
                fcntl.flock(self.lock_fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
            except BlockingIOError:
                raise Stop('ORIGINAL_UPDATE_IS_RUNNING') from None
            require(identity(self.lock_path.lstat()) == self._lock_identity,
                    'ORIGINAL_LOCK_CHANGED')
        except OSError:
            raise Stop('ORIGINAL_LOCK_UNAVAILABLE') from None

        self.cursor_path = self.directory / 'cursor.json'
        self._cursor_raw = private_read(self.cursor_path, 4096, 'ORIGINAL_CURSOR_INVALID')
        self._cursor_identity = identity(self.cursor_path.lstat())
        point = parse_json(self._cursor_raw, 4096, 'ORIGINAL_CURSOR_INVALID')
        require(type(point) is dict and set(point) == {
            'format', 'sequence', 'name', 'sha256', 'bytes'}, 'ORIGINAL_CURSOR_INVALID')
        require(point['format'] == CURSOR_FORMAT and type(point['sequence']) is int
                and 0 < point['sequence'] <= 999999
                and point['name'] == 'state-%06d.json' % point['sequence'],
                'ORIGINAL_CURSOR_INVALID')
        require(type(point['bytes']) is int and point['bytes'] == FAILED_REPORT_BYTES
                and point['sha256'] == FAILED_REPORT_SHA256,
                'ORIGINAL_FAILED_CHECKPOINT_REQUIRED')
        self.checkpoint_path = self.directory / point['name']
        self._report_raw = private_read(self.checkpoint_path, MAX_REPORT,
                                        'ORIGINAL_CHECKPOINT_INVALID')
        require(len(self._report_raw) == point['bytes']
                and sha(self._report_raw) == point['sha256'], 'ORIGINAL_CHECKPOINT_CHANGED')
        self._checkpoint_identity = identity(self.checkpoint_path.lstat())
        self.report = parse_json(self._report_raw, MAX_REPORT, 'ORIGINAL_REPORT_INVALID')
        self.read_cursor_pins = {'cursor_sha256': sha(self._cursor_raw),
            'checkpoint_name': point['name'], 'checkpoint_sha256': point['sha256'],
            'checkpoint_bytes': point['bytes'], 'sequence': point['sequence']}
        self._load_original()
        self._validate_report()
        self.check_unchanged()
        return self

    def _load_original(self):
        directory(self.package_directory, 'ORIGINAL_PACKAGE_DIRECTORY_INVALID')
        entry_path = self.package_directory / 'uuenda.py'
        entry_raw = read_regular(entry_path, 2 * 1024 * 1024, 'ORIGINAL_ENTRY_INVALID')
        require(sha(entry_raw) == ORIGINAL_ENTRY_SHA256, 'ORIGINAL_ENTRY_CHANGED')
        # The exact entry's __main__ block remains inactive. It first verifies
        # all package bytes and only then imports its eighteen pinned helpers.
        entry = types.ModuleType('selqiro_announcement_diagnostic_original_entry')
        entry.__file__ = str(entry_path)
        original_call(exec, compile(entry_raw, str(entry_path), 'exec'), entry.__dict__)
        require(entry.MANIFEST_SHA256 == ORIGINAL_MANIFEST_SHA256,
                'ORIGINAL_MANIFEST_BINDING_CHANGED')
        try:
            self.modules, self.package = original_call(entry.load_verified, self.package_directory)
        finally:
            self._added_modules = {name: value for name, value in tuple(sys.modules.items())
                if name.startswith(ORIGINAL_NAMESPACE) and name not in self._initial_module_names}
        manifest_path = self.package_directory / 'manifest.json'
        manifest_raw = read_regular(manifest_path, 2 * 1024 * 1024, 'ORIGINAL_MANIFEST_INVALID')
        require(sha(manifest_raw) == ORIGINAL_MANIFEST_SHA256, 'ORIGINAL_MANIFEST_CHANGED')
        manifest = parse_json(manifest_raw, 2 * 1024 * 1024, 'ORIGINAL_MANIFEST_INVALID')
        self._package_pins = {'uuenda.py': ORIGINAL_ENTRY_SHA256,
                              'manifest.json': ORIGINAL_MANIFEST_SHA256}
        for key in ('runtime_sha256', 'fixed_sha256', 'artifacts_sha256'):
            self._package_pins.update(manifest[key])
        self._package_pins.update({'payload/' + row['path']: row['new_sha256']
                                  for row in manifest['payload'] if row['new_sha256'] is not None})

    def _validate_report(self):
        value = self.report
        require(type(value) is dict and value.get('format') ==
                'selqiro-profile-announcements-update-20261212-v1'
                and value.get('scope') == 'profile_announcements'
                and value.get('target') == EXPECTED_TARGET
                and value.get('base') == BASE
                and value.get('run_id') == value.get('package_sha256') ==
                    value.get('verification_inputs_sha256') == ORIGINAL_MANIFEST_SHA256,
                'ORIGINAL_REPORT_BINDING_CHANGED')
        require(value.get('stage') == 'stopped_preserved'
                and value.get('error_code') == 'CLI_EXECUTION_FAILED'
                and value.get('database') == 'not_performed'
                and type(value.get('database_apply_count')) is int
                and value['database_apply_count'] == 0
                and 'database_apply_intent' not in value
                and value.get('commit') is None and value.get('push') == 'not_run'
                and not any(value.get(key) for key in ('stage_intent', 'commit_intent')),
                'ORIGINAL_STOPPED_STATE_REQUIRED')
        requests = value.get('database_requests')
        require(type(requests) is list and len(requests) == 1
                and requests[0].get('stage') == 'preflight'
                and requests[0].get('read_only') is True
                and requests[0].get('status') == 'not_confirmed'
                and requests[0].get('error_code') == 'CLI_EXECUTION_FAILED',
                'ORIGINAL_PREFLIGHT_FAILURE_REQUIRED')
        require(value.get('installed_dependencies') == self.package['dependencies']
                and value.get('local_check_contract') == self.package['checks']
                and value.get('database_release') == original_call(
                    self.modules[ORIGINAL_NAMESPACE + 'database'].release_binding, self.package),
                'ORIGINAL_PROOF_INPUTS_CHANGED')
        rows = [row for row, _ in self.package['rows']]
        require(type(value.get('installed_paths')) is list
                and len(value['installed_paths']) == len(rows)
                and set(value['installed_paths']) == {row['path'] for row in rows}
                and value.get('initial_hashes') == {
                    row['path']: row['old_sha256'][0] for row in rows},
                'ORIGINAL_SOURCE_INSTALLATION_INCOMPLETE')
        index = value.get('initial_index')
        require(type(index) is dict and set(index) == {
            'sha256', 'entries_sha256', 'entries_source'}
            and index['entries_source'] == sha(canonical(self.package['inventory']))
            and all(type(index[key]) is str and re.fullmatch(r'[0-9a-f]{64}', index[key])
                    for key in ('sha256', 'entries_sha256')),
            'ORIGINAL_INDEX_BINDING_CHANGED')
        snapshot = ReadOnlySnapshot(self.directory, value)
        original_call(self.modules[ORIGINAL_NAMESPACE + 'release_scope'].require_release_scope, snapshot)
        original_call(self.modules[ORIGINAL_NAMESPACE + 'local_checks'].ensure_no_running_process, snapshot)

    def _local_git(self, target):
        git_dir = directory(target / '.git', 'ORIGINAL_GIT_DIRECTORY_INVALID')
        for relative in ('index.lock', 'HEAD.lock', 'refs/heads/main.lock'):
            path = git_dir / relative
            require(not path.exists() and not path.is_symlink(), 'ORIGINAL_GIT_LOCK_PRESENT')
        head = read_regular(git_dir / 'HEAD', 256, 'ORIGINAL_GIT_HEAD_INVALID')
        require(head == b'ref: refs/heads/main\n', 'ORIGINAL_MAIN_BRANCH_REQUIRED')
        loose = git_dir / 'refs/heads/main'
        if loose.exists() or loose.is_symlink():
            ref = read_regular(loose, 128, 'ORIGINAL_MAIN_REF_INVALID')
            require(ref == (BASE + '\n').encode('ascii'), 'ORIGINAL_BASE_CHANGED')
        else:
            raw = read_regular(git_dir / 'packed-refs', 2 * 1024 * 1024, 'ORIGINAL_MAIN_REF_INVALID')
            found = [line for line in raw.splitlines() if line.endswith(b' refs/heads/main')]
            require(found == [(BASE + ' refs/heads/main').encode('ascii')], 'ORIGINAL_BASE_CHANGED')
        current = fingerprint(git_dir / 'index', MAX_SOURCE, code='ORIGINAL_GIT_INDEX_INVALID')
        require(current['sha256'] == self.report['initial_index']['sha256'], 'ORIGINAL_INDEX_CHANGED')
        return {'base': BASE, 'branch': 'main', 'index_sha256': current['sha256']}

    def _source(self, target):
        support = self.modules[ORIGINAL_NAMESPACE + 'support']
        files = {path: {'sha256': row['sha256'], 'git_mode': row['mode']}
                 for path, row in self.package['inventory']['files'].items()}
        absent, backups = [], {}
        for row, _ in self.package['rows']:
            if row['new_sha256'] is None:
                files.pop(row['path'], None)
                absent.append(row['path'])
            else:
                files[row['path']] = {'sha256': row['new_sha256'], 'mode': row['mode']}
            if row['old_sha256'][0] is not None:
                backups[row['path']] = row['old_sha256'][0]
        pins = {}
        for name, expected in sorted(files.items()):
            path = original_call(support.safe_path, target, name)
            value = fingerprint(path, MAX_SOURCE, code='ORIGINAL_SOURCE_FILE_INVALID')
            require(value['sha256'] == expected['sha256'], 'ORIGINAL_SOURCE_CHANGED')
            mode = stat.S_IMODE(path.lstat().st_mode)
            require(mode == expected['mode'] if 'mode' in expected else
                    ('100755' if mode & 0o111 else '100644') == expected['git_mode'],
                    'ORIGINAL_SOURCE_MODE_CHANGED')
            pins[name] = {'sha256': value['sha256'], 'bytes': value['bytes'], 'mode': mode}
        for name in absent:
            path = original_call(support.safe_path, target, name)
            require(not path.exists() and not path.is_symlink(), 'ORIGINAL_DELETED_SOURCE_REAPPEARED')
        for name, digest in sorted(backups.items()):
            path = original_call(support.safe_path, self.directory / 'before', name)
            raw = private_read(path, MAX_SOURCE, 'ORIGINAL_BACKUP_INVALID')
            require(sha(raw) == digest, 'ORIGINAL_BACKUP_CHANGED')
        return {'source_count': len(pins), 'source_sha256': sha(canonical(pins)),
                'payload_count': len(self.package['rows']), 'backup_count': len(backups),
                'absent_count': len(absent), **self._local_git(target)}

    def _dependency_environment(self):
        toolchain = self.package['dependencies']['toolchain']
        require(type(toolchain) is dict and set(toolchain) == {'node', 'npm'},
                'ORIGINAL_TOOLCHAIN_INVALID')
        paths = []
        for name in ('node', 'npm'):
            value = toolchain[name]['path']
            require(type(value) is str and Path(value).is_absolute()
                    and Path(value).name == name and ':' not in value
                    and '..' not in Path(value).parts, 'ORIGINAL_TOOLCHAIN_INVALID')
            parent = str(Path(value).parent)
            if parent not in paths:
                paths.append(parent)
        # installed_snapshot only resolves and hashes these executables. It
        # never starts Node/npm and receives no inherited PATH or preload vars.
        return {'PATH': os.pathsep.join(paths)}

    def verify_local(self, target=None, diagnostic_journal=None):
        """Revalidate saved source/test/build evidence using file reads only."""
        del diagnostic_journal  # This method neither creates nor saves a report.
        self.check_unchanged()
        target = self.home / 'selqiro' if target is None else Path(target)
        require(target == self.home / 'selqiro', 'ORIGINAL_TARGET_CHANGED')
        directory(target, 'ORIGINAL_TARGET_INVALID')
        before = self._source(target)
        snapshot = ReadOnlySnapshot(self.directory, self.report)
        original_call(self.modules[ORIGINAL_NAMESPACE + 'local_checks'].require_local_verification,
                      snapshot, target, self._dependency_environment())
        original_call(self.modules[ORIGINAL_NAMESPACE + 'cli'].project_link, target)
        after = self._source(target)
        require(before == after, 'ORIGINAL_SOURCE_CHANGED_DURING_VALIDATION')
        if self._source_pins is not None:
            require(after == self._source_pins, 'ORIGINAL_SOURCE_CHANGED_BETWEEN_READS')
        self._source_pins = after
        self.check_unchanged()
        return {**after, 'failed_report_sha256': FAILED_REPORT_SHA256,
            'original_manifest_sha256': ORIGINAL_MANIFEST_SHA256,
            'saved_tests': 'passed', 'saved_build': 'passed',
            'build_artifact_count': len(self.report['build_artifacts']),
            'dependencies_sha256': sha(canonical(self.package['dependencies'])),
            'build_artifacts_sha256': sha(canonical(self.report['build_artifacts'])),
            'database_apply_count': 0, 'original_journal': 'unchanged'}

    def check_unchanged(self):
        require(self.lock_fd is not None, 'ORIGINAL_LEASE_NOT_HELD')
        try:
            require(identity(os.fstat(self.lock_fd)) == self._lock_identity
                    and identity(self.lock_path.lstat()) == self._lock_identity,
                    'ORIGINAL_LOCK_CHANGED')
            private_directory(self.directory)
            require(private_read(self.cursor_path, 4096, 'ORIGINAL_CURSOR_INVALID') == self._cursor_raw
                    and identity(self.cursor_path.lstat()) == self._cursor_identity,
                    'ORIGINAL_CURSOR_CHANGED')
            require(private_read(self.checkpoint_path, MAX_REPORT,
                                 'ORIGINAL_CHECKPOINT_INVALID') == self._report_raw
                    and identity(self.checkpoint_path.lstat()) == self._checkpoint_identity,
                    'ORIGINAL_CHECKPOINT_CHANGED')
            require(canonical(self.report) == canonical(parse_json(self._report_raw, MAX_REPORT)),
                    'ORIGINAL_REPORT_VIEW_CHANGED')
            for name, digest in self._package_pins.items():
                value = fingerprint(self.package_directory / name, MAX_SOURCE,
                                    code='ORIGINAL_PACKAGE_FILE_INVALID')
                require(value['sha256'] == digest, 'ORIGINAL_PACKAGE_CHANGED')
        except OSError:
            raise Stop('ORIGINAL_STATE_UNAVAILABLE') from None
        return dict(self.read_cursor_pins)

    def close(self):
        if self.lock_fd is not None:
            descriptor, self.lock_fd = self.lock_fd, None
            os.close(descriptor)
        for name, module in self._added_modules.items():
            if sys.modules.get(name) is module:
                sys.modules.pop(name)


@contextmanager
def bind_original(home):
    binding = OriginalBinding(home)
    try:
        binding.open()
        try:
            yield binding
        finally:
            binding.check_unchanged()
    finally:
        binding.close()
