"""Preserved checkpoints and one durable request intent per sealed diagnostic."""
import fcntl
import os
from pathlib import Path
import re
import stat

from selqiro_my_area_management_support import directory, regular, require, sha, now, Stop, strict_json
from selqiro_my_area_management_reporting import save_json, SavedReport

FORMAT = 'selqiro-photo-maintenance-diagnostic-report-v1'


class Journal:
    def __init__(self, home, manifest_sha256):
        self.lock_fd, self.saved, self.save_failed, self.sequence = None, None, False, 0
        require(type(manifest_sha256) is str and re.fullmatch('[0-9a-f]{64}', manifest_sha256),
                'PACKAGE_DIGEST_INVALID')
        parent = Path(home)
        for part in ('Library', 'Application Support', 'Selqiro', 'photo-maintenance-probe-20261214', manifest_sha256):
            parent /= part
            parent.mkdir(mode=0o700, exist_ok=True)
            directory(parent)
        directory(parent, private=True)
        self.directory, self.cursor = parent, parent / 'cursor.json'
        try:
            self.lock_fd = os.open(parent / 'read.lock', os.O_RDWR | os.O_CREAT | os.O_NOFOLLOW, 0o600)
            info = os.fstat(self.lock_fd)
            require(stat.S_ISREG(info.st_mode) and info.st_uid == os.getuid()
                    and not info.st_mode & 0o077, 'PRIVATE_LOCK_REQUIRED')
            try:
                fcntl.flock(self.lock_fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
            except BlockingIOError:
                raise Stop('DIAGNOSTIC_ALREADY_RUNNING') from None
            if self.cursor.exists():
                cursor = strict_json(regular(self.cursor, 4096))
                require(type(cursor) is dict and set(cursor) == {'sequence', 'sha256', 'bytes'},
                        'JOURNAL_CURSOR_INVALID')
                sequence = cursor['sequence']
                require(type(sequence) is int and 1 <= sequence <= 999999, 'JOURNAL_CURSOR_INVALID')
                path = parent / ('state-%06d.json' % sequence)
                raw = regular(path)
                require(sha(raw) == cursor['sha256'] and len(raw) == cursor['bytes'], 'JOURNAL_CHECKPOINT_CHANGED')
                self.data = strict_json(raw)
                require(type(self.data) is dict and self.data.get('format') == FORMAT
                        and self.data.get('manifest_sha256') == manifest_sha256
                        and type(self.data.get('request_count')) is int
                        and self.data['request_count'] in (0, 1), 'JOURNAL_BINDING_INVALID')
                self.sequence, self.saved = sequence, SavedReport(path, sha(raw), len(raw))
            else:
                require(not any(parent.glob('state-*.json')), 'JOURNAL_CURSOR_MISSING')
                self.data = {'format': FORMAT, 'manifest_sha256': manifest_sha256,
                    'started_at_utc': now(), 'finished_at_utc': None, 'status': 'created',
                    'request_count': 0, 'request': None, 'commands': [], 'result': None,
                    'error_code': None, 'scope': {'database_write_requested': False,
                    'storage_actions_requested': False, 'application_changes_requested': False,
                    'raw_output_exported': False, 'automatic_retry_allowed': False}}
                self.save()
        except BaseException:
            self.close()
            raise

    def save(self):
        require(not self.save_failed, 'REPORT_SAVE_FAILED')
        try:
            sequence = self.sequence + 1
            path = self.directory / ('state-%06d.json' % sequence)
            require(sequence <= 999999 and not path.exists(), 'CHECKPOINT_COLLISION_PRESERVED')
            saved = save_json(path, self.data)
            save_json(self.cursor, {'sequence': sequence, 'sha256': saved.sha256, 'bytes': saved.bytes})
            self.saved, self.sequence = saved, sequence
        except BaseException:
            self.save_failed = True
            raise Stop('REPORT_SAVE_FAILED') from None

    def close(self):
        if self.lock_fd is not None:
            os.close(self.lock_fd)
            self.lock_fd = None
