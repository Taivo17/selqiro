"""Read-only leases on the two exact completed histories; no old journal writes."""
from contextlib import contextmanager
import fcntl
import os
import stat
import sys
import types

from selqiro_profile_announcements_continue_support import (
    Stop, require, directory, read_regular, parse_json, sha, canonical, normalized,
    ORIGINAL_REPORT_SHA256, DIAGNOSTIC_MANIFEST_SHA256, DIAGNOSTIC_ENTRY_SHA256,
    DIAGNOSTIC_REPORT_SHA256, DIAGNOSTIC_PREFIX, OLD_PREFIX,
)


def identity(info):
    return (info.st_dev, info.st_ino, info.st_size, info.st_mtime_ns,
            info.st_ctime_ns, info.st_mode, info.st_uid)


class Prior:
    def __init__(self, home):
        self.home = directory(home)
        self.lock_fd, self.original_context = None, None
        self.loaded = {}
        self._initial_modules = set(sys.modules)

    def open(self):
        self.package_root = directory(self.home / 'Downloads' /
            'selqiro-profiili-teadete-eelkontroll-20261212', 'DIAGNOSTIC_PACKAGE_REQUIRED')
        entry_path = self.package_root / 'loe_seis.py'
        entry_raw = read_regular(entry_path, 16384, 'DIAGNOSTIC_ENTRY_REQUIRED')
        require(sha(entry_raw) == DIAGNOSTIC_ENTRY_SHA256, 'DIAGNOSTIC_ENTRY_CHANGED')
        entry = types.ModuleType('selqiro_profile_announcements_continue_diagnostic_entry')
        entry.__file__ = str(entry_path)
        exec(compile(entry_raw, str(entry_path), 'exec'), entry.__dict__)
        require(entry.EXPECTED_MANIFEST_SHA256 == DIAGNOSTIC_MANIFEST_SHA256,
                'DIAGNOSTIC_MANIFEST_CHANGED')
        self.package_files = entry.verify_package(self.package_root, DIAGNOSTIC_MANIFEST_SHA256)
        try:
            entry.load_modules(self.package_root, self.package_files)
        finally:
            self.loaded = {name: value for name, value in tuple(sys.modules.items())
                if name.startswith(DIAGNOSTIC_PREFIX) and name not in self._initial_modules}
        self.entry_raw, self.entry = entry_raw, entry
        self.directory = directory(self.home / 'Library/Application Support/Selqiro/'
            'profile-announcements-preflight-20261212' / DIAGNOSTIC_MANIFEST_SHA256,
            'DIAGNOSTIC_JOURNAL_REQUIRED')
        require(not self.directory.stat().st_mode & 0o077, 'PRIVATE_DIAGNOSTIC_JOURNAL_REQUIRED')
        self.lock_path = self.directory / 'read.lock'
        try:
            self.lock_fd = os.open(self.lock_path, os.O_RDONLY | os.O_NOFOLLOW)
            info = os.fstat(self.lock_fd)
            require(stat.S_ISREG(info.st_mode) and info.st_uid == os.getuid()
                    and not info.st_mode & 0o077, 'DIAGNOSTIC_LOCK_INVALID')
            self.lock_identity = identity(info)
            fcntl.flock(self.lock_fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            raise Stop('DIAGNOSTIC_IS_RUNNING') from None
        except OSError:
            raise Stop('DIAGNOSTIC_LOCK_REQUIRED') from None
        self.cursor_path = self.directory / 'cursor.json'
        self.cursor_raw = read_regular(self.cursor_path, 4096, 'DIAGNOSTIC_CURSOR_REQUIRED')
        self.cursor_identity = identity(self.cursor_path.lstat())
        require(not self.cursor_path.stat().st_mode & 0o077, 'PRIVATE_DIAGNOSTIC_CURSOR_REQUIRED')
        point = parse_json(self.cursor_raw, 4096)
        require(type(point) is dict and set(point) == {'format', 'sequence', 'name', 'sha256', 'bytes'}
                and point['format'] == 'selqiro-announcement-diagnostic-cursor-v1'
                and type(point['sequence']) is int and 0 < point['sequence'] <= 999
                and point['name'] == 'report-%04d.json' % point['sequence']
                and point['sha256'] == DIAGNOSTIC_REPORT_SHA256 and point['bytes'] == 9431,
                'EXACT_SUCCESSFUL_DIAGNOSTIC_REQUIRED')
        self.checkpoint_path = self.directory / point['name']
        self.report_raw = read_regular(self.checkpoint_path, 16384, 'DIAGNOSTIC_REPORT_REQUIRED')
        self.checkpoint_identity = identity(self.checkpoint_path.lstat())
        require(not self.checkpoint_path.stat().st_mode & 0o077
                and sha(self.report_raw) == DIAGNOSTIC_REPORT_SHA256 and len(self.report_raw) == 9431,
                'DIAGNOSTIC_REPORT_CHANGED')
        self.report = parse_json(self.report_raw, 16384)
        require(self.report.get('status') == 'READ_ONLY_DIAGNOSTIC_CAPTURED'
                and self.report.get('original_evidence_unchanged') is True
                and self.report.get('local_before') == self.report.get('local_after'),
                'DIAGNOSTIC_NOT_COMPLETE')
        module = self.loaded[DIAGNOSTIC_PREFIX + 'binding']
        self.original_context = module.bind_original(self.home)
        self.original = self.original_context.__enter__()
        self.modules = self.original.modules
        self.check_unchanged()
        return self

    def check_unchanged(self):
        require(self.lock_fd is not None
                and identity(os.fstat(self.lock_fd)) == self.lock_identity
                and identity(self.lock_path.lstat()) == self.lock_identity,
                'DIAGNOSTIC_LOCK_CHANGED')
        require(read_regular(self.cursor_path, 4096) == self.cursor_raw
                and read_regular(self.checkpoint_path, 16384) == self.report_raw
                and identity(self.cursor_path.lstat()) == self.cursor_identity
                and identity(self.checkpoint_path.lstat()) == self.checkpoint_identity,
                'DIAGNOSTIC_HISTORY_CHANGED')
        require(read_regular(self.package_root / 'loe_seis.py', 16384) == self.entry_raw,
                'DIAGNOSTIC_ENTRY_CHANGED')
        require(self.entry.verify_package(self.package_root, DIAGNOSTIC_MANIFEST_SHA256)
                == self.package_files, 'DIAGNOSTIC_PACKAGE_CHANGED')
        self.original.check_unchanged()

    def verify_original_source(self):
        result = self.original.verify_local()
        require(result == self.report['local_after'], 'ORIGINAL_SOURCE_DIFFERS_FROM_DIAGNOSTIC')
        self.check_unchanged()
        return result

    def verify_saved_proof(self, target):
        """Historical app/build proof only; continuation guards the source overlay."""
        self.check_unchanged()
        snapshot = self.loaded[DIAGNOSTIC_PREFIX + 'binding'].ReadOnlySnapshot(
            self.original.directory, self.original.report)
        self.modules[OLD_PREFIX + 'local_checks'].require_local_verification(
            snapshot, target, self.original._dependency_environment())
        report = self.original.report
        result = {'status': 'reused_verified', 'original_report_sha256': ORIGINAL_REPORT_SHA256,
            'inputs_sha256': report['verification_inputs_sha256'],
            'application_tests': 82, 'build_artifact_count': len(report['build_artifacts']),
            'build_artifacts_sha256': sha(canonical(report['build_artifacts'])),
            'dependencies_sha256': sha(canonical(report['installed_dependencies'])),
            'test_log_sha256': report['local_checks']['profile_announcements']['sha256'],
            'build_log_sha256': report['local_checks']['build']['sha256'],
            'original_handoff': 'historical_only_new_handoff_checked_separately'}
        self.check_unchanged()
        return result

    def close(self):
        try:
            if self.original_context is not None:
                context, self.original_context = self.original_context, None
                context.__exit__(None, None, None)
        finally:
            if self.lock_fd is not None:
                fd, self.lock_fd = self.lock_fd, None
                os.close(fd)
            for name, module in self.loaded.items():
                if sys.modules.get(name) is module:
                    del sys.modules[name]


@contextmanager
def bind_prior(home):
    value = Prior(home)
    try:
        yield value.open()
    except BaseException as error:
        raise normalized(error) from None
    finally:
        value.close()
