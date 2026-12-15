"""Private immutable checkpoints; a durable write intent can never be replayed."""
import fcntl
import os
from pathlib import Path
import re
import stat

from selqiro_my_area_management_support import directory, regular, require, sha, now, Stop, strict_json
from selqiro_my_area_management_reporting import save_json, SavedReport

FORMAT = 'selqiro-photo-cleanup-summary-report-v1'


def validate_journal(data, manifest_sha256):
    require(type(data) is dict and data.get('format') == FORMAT
            and data.get('manifest_sha256') == manifest_sha256
            and type(data.get('database_requests')) is list
            and len(data['database_requests']) <= 5
            and type(data.get('database_apply_count')) is int
            and data['database_apply_count'] in (0, 1), 'SUMMARY_JOURNAL_BINDING_INVALID')
    requests = data['database_requests']
    require(all(type(row) is dict and row.get('stage') in ('preflight', 'apply', 'verify')
                for row in requests), 'SUMMARY_REQUEST_JOURNAL_INVALID')
    require(sum(row['stage'] == 'preflight' for row in requests) <= 2
            and sum(row['stage'] == 'apply' for row in requests) <= 1
            and sum(row['stage'] == 'verify' for row in requests) <= 2,
            'SUMMARY_REQUEST_JOURNAL_INVALID')
    count, intent = data['database_apply_count'], data.get('database_apply_intent')
    require((count == 0 and intent is None and not any(row['stage'] == 'apply' for row in requests))
            or (count == 1 and type(intent) is dict
                and intent.get('manifest_sha256') == manifest_sha256),
            'SUMMARY_APPLY_JOURNAL_INVALID')


class Journal:
    def __init__(self, home, manifest_sha256):
        self.lock_fd, self.saved, self.save_failed, self.sequence = None, None, False, 0
        require(type(manifest_sha256) is str and re.fullmatch('[0-9a-f]{64}', manifest_sha256),
                'PACKAGE_DIGEST_INVALID')
        parent = Path(home)
        for part in ('Library', 'Application Support', 'Selqiro', 'photo-cleanup-summary-20261214', manifest_sha256):
            parent /= part
            parent.mkdir(mode=0o700, exist_ok=True)
            directory(parent)
        directory(parent, private=True)
        self.directory, self.cursor = parent, parent / 'cursor.json'
        try:
            self.lock_fd = os.open(parent / 'repair.lock', os.O_RDWR | os.O_CREAT | os.O_NOFOLLOW, 0o600)
            info = os.fstat(self.lock_fd)
            require(stat.S_ISREG(info.st_mode) and info.st_uid == os.getuid()
                    and not info.st_mode & 0o077, 'PRIVATE_LOCK_REQUIRED')
            try:
                fcntl.flock(self.lock_fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
            except BlockingIOError:
                raise Stop('SUMMARY_REPAIR_ALREADY_RUNNING') from None
            if self.cursor.exists():
                cursor = strict_json(regular(self.cursor, 4096))
                require(type(cursor) is dict and set(cursor) == {'sequence', 'sha256', 'bytes'},
                        'JOURNAL_CURSOR_INVALID')
                sequence = cursor['sequence']
                require(type(sequence) is int and 1 <= sequence <= 999999, 'JOURNAL_CURSOR_INVALID')
                path = parent / ('state-%06d.json' % sequence)
                raw = regular(path)
                require(sha(raw) == cursor['sha256'] and len(raw) == cursor['bytes'],
                        'JOURNAL_CHECKPOINT_CHANGED')
                self.data = strict_json(raw)
                validate_journal(self.data, manifest_sha256)
                self.sequence, self.saved = sequence, SavedReport(path, sha(raw), len(raw))
            else:
                require(not any(parent.glob('state-*.json')), 'JOURNAL_CURSOR_MISSING')
                self.data = {'format': FORMAT, 'manifest_sha256': manifest_sha256,
                    'started_at_utc': now(), 'finished_at_utc': None, 'status': 'created',
                    'database_requests': [], 'database_apply_count': 0, 'database_apply_intent': None,
                    'database_verified': False, 'commands': [], 'result': None, 'error_code': None,
                    'scope': {'database_write_requested': True, 'database_write_request_limit': 1,
                    'storage_actions_requested': False, 'application_changes_requested': False,
                    'git_writes_requested': False, 'raw_output_exported': False,
                    'automatic_write_retry_allowed': False}}
                self.save()
        except BaseException:
            self.close()
            raise

    def save(self):
        require(not self.save_failed, 'REPORT_SAVE_FAILED')
        try:
            validate_journal(self.data, self.data['manifest_sha256'])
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
