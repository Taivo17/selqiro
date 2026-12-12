"""Append-only private checkpoints with an exact durable cursor and an exclusive lease."""
import fcntl
import json
import os
import re
import stat
from selqiro_profile_announcements_support import FORMAT, SCOPE, Stop, require, now, no_symlinks, regular, strict_json, sha
from selqiro_profile_announcements_reporting import save_json

MAX_REPORT = 4 * 1024 * 1024


def directory(path, private=False):
    no_symlinks(path.absolute())
    if not path.exists():
        path.mkdir(mode=0o700)
    info = path.stat()
    require(stat.S_ISDIR(info.st_mode) and info.st_uid == os.getuid(), 'JOURNAL_DIRECTORY_INVALID')
    require(not info.st_mode & (0o077 if private else 0o022), 'PRIVATE_JOURNAL_DIRECTORY_REQUIRED')


class Journal:
    def __init__(self, home, release_id, inventory):
        self.inventory = inventory
        self.entries = {p: [r['mode'], r['blob']] for p, r in inventory['files'].items()}
        self.inventory_sha256 = sha((json.dumps(inventory, ensure_ascii=False, sort_keys=True, separators=(',', ':'))).encode())
        self.root = home / 'Library/Application Support/Selqiro/profile-announcements-20261212'
        self.directory = self.root / release_id
        self.path, self.saved, self.lock_fd, self.durable, self.sequence = None, None, None, False, 0
        self.last_raw = None
        for path in [home / 'Library', home / 'Library/Application Support', home / 'Library/Application Support/Selqiro']:
            directory(path)
        directory(self.root, private=True)
        directory(self.directory, private=True)
        self.cursor = self.directory / 'cursor.json'
        self.lock_fd = os.open(self.directory / 'update.lock', os.O_RDWR | os.O_CREAT | os.O_NOFOLLOW | os.O_NONBLOCK, 0o600)
        try:
            info = os.fstat(self.lock_fd)
            require(stat.S_ISREG(info.st_mode) and info.st_uid == os.getuid() and not info.st_mode & 0o077, 'PRIVATE_UPDATE_LOCK_REQUIRED')
            try:
                fcntl.flock(self.lock_fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
            except BlockingIOError:
                raise Stop('ANOTHER_UPDATE_IS_RUNNING') from None
            if self.cursor.exists():
                point = strict_json(self._read_private(self.cursor))
                require(type(point) is dict and set(point) == {'format', 'sequence', 'name', 'sha256', 'bytes'}, 'JOURNAL_CURSOR_INVALID')
                require(point['format'] == 'selqiro-profile-announcements-journal-cursor-v1' and type(point['sequence']) is int
                        and 0 < point['sequence'] <= 999999 and point['name'] == 'state-%06d.json' % point['sequence'], 'JOURNAL_CURSOR_INVALID')
                path = self.directory / point['name']
                raw = self._read_private(path)
                require(len(raw) == point['bytes'] and sha(raw) == point['sha256'], 'JOURNAL_CHECKPOINT_CHANGED')
                self.data = strict_json(raw)
                require(type(self.data) is dict and self.data.get('format') == FORMAT and self.data.get('scope') == SCOPE
                        and self.data.get('run_id') == release_id and self.data.get('target') == str(home / 'selqiro'), 'JOURNAL_MISMATCH')
                self._expand_index()
                from selqiro_profile_announcements_reporting import SavedReport
                self.saved = SavedReport(path, point['sha256'], point['bytes'])
                self.path, self.durable, self.sequence = path, True, point['sequence']
                self.last_raw = raw
            else:
                require(not any(self.directory.glob('state-*.json')), 'JOURNAL_CURSOR_MISSING_PRESERVED')
                self.data = {'format': FORMAT, 'scope': SCOPE, 'run_id': release_id, 'package_sha256': release_id,
                    'target': str(home / 'selqiro'), 'started_at_utc': now(), 'stage': 'created', 'commands': [],
                    'database': 'not_performed', 'database_apply_count': 0, 'database_requests': [],
                    'api_operations': 'not_performed', 'api_request_count': 0, 'api_requests': [],
                    'keychain_operations': 'not_performed', 'keychain_read_count': 0,
                    'tests': 'not_run', 'profile_announcements': 'not_run', 'handoff': 'not_run', 'build': 'not_run', 'commit': None, 'push': 'not_run',
                    'storage_operations': 'not_performed', 'storage_state': 'not_performed',
                    'storage_update_count': 0, 'storage_requests': [],
                    'storage_object_operations': 'not_performed',
                    'application_row_deletion': 'not_performed', 'account_closure_deletion': 'not_performed',
                    'smtp_auth_configuration': 'not_performed', 'dependency_install': 'not_performed',
                    'provider_configuration': 'not_performed', 'legacy_ad_backfill': 'not_performed',
                    'vercel': 'READY_NOT_CHECKED', 'browser': 'NOT_CHECKED'}
                self.save()
        except BaseException:
            self.close()
            raise

    def _read_private(self, path):
        info = path.lstat()
        require(stat.S_ISREG(info.st_mode) and info.st_uid == os.getuid() and not info.st_mode & 0o077, 'PRIVATE_REPORT_REQUIRED')
        return regular(path, MAX_REPORT)

    def _expand_index(self):
        initial = self.data.get('initial_index')
        if initial is not None:
            require(type(initial) is dict and initial.get('entries_source') == self.inventory_sha256
                    and 'entries' not in initial, 'JOURNAL_INDEX_SOURCE_CHANGED')
            initial.pop('entries_source')
            initial['entries'] = self.entries

    def export(self):
        value = dict(self.data)
        if 'initial_index' in value:
            initial = dict(value['initial_index'])
            require(initial.pop('entries') == self.entries, 'JOURNAL_INDEX_SOURCE_CHANGED')
            initial['entries_source'] = self.inventory_sha256
            value['initial_index'] = initial
        return value

    def save(self):
        try:
            directory(self.directory, private=True)
            value = self.export()
            raw = json.dumps(value, ensure_ascii=False, indent=2, allow_nan=False).encode() + b'\n'
            require(len(raw) <= MAX_REPORT, 'REPORT_SIZE_LIMIT')
            if self.last_raw == raw:
                return
            sequence = self.sequence + 1
            require(sequence <= 999999, 'JOURNAL_CHECKPOINT_LIMIT')
            path = self.directory / ('state-%06d.json' % sequence)
            require(not path.exists() and not path.is_symlink(), 'JOURNAL_ORPHAN_CHECKPOINT_PRESERVED')
            saved = save_json(path, value)
            require(regular(path, MAX_REPORT) == raw, 'REPORT_WRITE_VERIFICATION_FAILED')
            save_json(self.cursor, {'format': 'selqiro-profile-announcements-journal-cursor-v1', 'sequence': sequence,
                'name': path.name, 'sha256': saved.sha256, 'bytes': saved.bytes})
            self.path, self.saved, self.durable, self.sequence, self.last_raw = path, saved, True, sequence, raw
        except BaseException as error:
            code = 'INTERRUPTED' if isinstance(error, KeyboardInterrupt) else 'REPORT_WRITE_FAILED'
            raise Stop(code, self.path if self.durable else None, report_is_stale=self.durable) from None

    def close(self):
        if self.lock_fd is not None:
            descriptor, self.lock_fd = self.lock_fd, None
            os.close(descriptor)
