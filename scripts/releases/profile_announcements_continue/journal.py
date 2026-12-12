"""Independent append-only continuation journal; old journals are never opened here."""
import fcntl
import json
import os
import stat

from selqiro_profile_announcements_continue_support import (
    Stop, require, directory, read_regular, parse_json, sha, now,
    ORIGINAL_REPORT_SHA256, DIAGNOSTIC_REPORT_SHA256,
)
from selqiro_profile_announcements_continue_reporting import save_json, SavedReport

FORMAT = 'selqiro-profile-announcements-continuation-20261212-v1'
CURSOR_FORMAT = 'selqiro-profile-announcements-continuation-cursor-v1'
MAX_REPORT = 4 * 1024 * 1024


class Journal:
    def __init__(self, home, release_id):
        self.lock_fd, self.saved, self.sequence, self.last_raw = None, None, 0, None
        self.save_failed = False
        parent = home
        for part in ('Library', 'Application Support', 'Selqiro',
                     'profile-announcements-continue-20261212', release_id):
            parent /= part
            try:
                parent.mkdir(mode=0o700)
            except FileExistsError:
                pass
            directory(parent, 'CONTINUATION_DIRECTORY_INVALID')
        self.directory, self.cursor = parent, parent / 'cursor.json'
        require(not parent.stat().st_mode & 0o077, 'PRIVATE_CONTINUATION_DIRECTORY_REQUIRED')
        try:
            self.lock_fd = os.open(parent / 'update.lock', os.O_RDWR | os.O_CREAT | os.O_NOFOLLOW, 0o600)
            info = os.fstat(self.lock_fd)
            require(stat.S_ISREG(info.st_mode) and info.st_uid == os.getuid()
                    and not info.st_mode & 0o077, 'CONTINUATION_LOCK_INVALID')
            try:
                fcntl.flock(self.lock_fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
            except BlockingIOError:
                raise Stop('CONTINUATION_ALREADY_RUNNING') from None
            if self.cursor.exists():
                point = parse_json(read_regular(self.cursor, 4096), 4096)
                require(type(point) is dict and set(point) == {'format', 'sequence', 'name', 'sha256', 'bytes'}
                        and point['format'] == CURSOR_FORMAT and type(point['sequence']) is int
                        and 0 < point['sequence'] <= 999999
                        and point['name'] == 'state-%06d.json' % point['sequence'],
                        'CONTINUATION_CURSOR_INVALID')
                path = parent / point['name']
                require(not path.lstat().st_mode & 0o077, 'PRIVATE_CONTINUATION_REPORT_REQUIRED')
                raw = read_regular(path, MAX_REPORT)
                require(len(raw) == point['bytes'] and sha(raw) == point['sha256'],
                        'CONTINUATION_CHECKPOINT_CHANGED')
                value = parse_json(raw, MAX_REPORT)
                require(type(value) is dict and value.get('format') == FORMAT
                        and value.get('manifest_sha256') == release_id
                        and value.get('original_report_sha256') == ORIGINAL_REPORT_SHA256
                        and value.get('diagnostic_report_sha256') == DIAGNOSTIC_REPORT_SHA256
                        and value.get('target') == str(home / 'selqiro'), 'CONTINUATION_JOURNAL_MISMATCH')
                self.data, self.sequence, self.last_raw = value, point['sequence'], raw
                self.saved = SavedReport(path, point['sha256'], point['bytes'])
            else:
                require(not any(parent.glob('state-*.json')), 'CONTINUATION_CURSOR_MISSING_PRESERVED')
                self.data = {'format': FORMAT, 'manifest_sha256': release_id,
                    'original_report_sha256': ORIGINAL_REPORT_SHA256,
                    'diagnostic_report_sha256': DIAGNOSTIC_REPORT_SHA256,
                    'target': str(home / 'selqiro'), 'stage': 'created', 'started_at_utc': now(),
                    'commands': [], 'runtime_observations': [], 'local_proof': None,
                    'initial_hashes': None, 'installed_paths': [], 'handoff': None,
                    'database': 'not_performed', 'database_apply_count': 0, 'database_requests': [],
                    'commit': None, 'push': 'not_run', 'publish_requested': True,
                    'old_journal_writes': 0, 'app_tests_rerun': False, 'build_rerun': False,
                    'provider_configuration': 'not_performed', 'role_or_membership_grants': 'not_performed',
                    'storage_api_operations': 'not_performed', 'dependency_install': 'not_performed',
                    'vercel': 'READY_NOT_CHECKED', 'browser': 'NOT_CHECKED'}
                self.save()
        except BaseException:
            self.close()
            raise

    def save(self):
        if self.save_failed:
            error = Stop('CONTINUATION_REPORT_SAVE_FAILED')
            error.report_is_stale = True
            raise error
        try:
            self._save()
        except BaseException:
            self.save_failed = True
            error = Stop('CONTINUATION_REPORT_SAVE_FAILED')
            error.report_is_stale = True
            raise error from None

    def _save(self):
        raw = json.dumps(self.data, ensure_ascii=False, indent=2, allow_nan=False).encode() + b'\n'
        require(len(raw) <= MAX_REPORT, 'CONTINUATION_REPORT_TOO_LARGE')
        if raw == self.last_raw:
            return
        sequence = self.sequence + 1
        require(sequence <= 999999, 'CONTINUATION_CHECKPOINT_LIMIT')
        path = self.directory / ('state-%06d.json' % sequence)
        require(not path.exists() and not path.is_symlink(), 'CONTINUATION_ORPHAN_CHECKPOINT_PRESERVED')
        saved = save_json(path, self.data)
        save_json(self.cursor, {'format': CURSOR_FORMAT, 'sequence': sequence, 'name': path.name,
                               'sha256': saved.sha256, 'bytes': saved.bytes})
        self.saved, self.sequence, self.last_raw = saved, sequence, raw

    def close(self):
        if self.lock_fd is not None:
            fd, self.lock_fd = self.lock_fd, None
            os.close(fd)
