"""Private append-only News checkpoints; never replay a durable apply intent."""
import fcntl
import json
import os
from pathlib import Path

from selqiro_my_area_management_support import FORMAT, directory, read_file, require, sha, now, Stop, strict_json
from selqiro_my_area_management_reporting import save_json, SavedReport


def validate_state(data):
    requests = data.get('database_requests')
    require(type(requests) is list and len(requests) <= 5, 'DATABASE_REQUEST_JOURNAL_INVALID')
    require(all(type(row) is dict and row.get('stage') in ('preflight', 'apply', 'verify')
                for row in requests), 'DATABASE_REQUEST_JOURNAL_INVALID')
    for stage, limit in (('preflight', 2), ('apply', 1), ('verify', 2)):
        require(sum(row['stage'] == stage for row in requests) <= limit,
                'DATABASE_REQUEST_JOURNAL_INVALID')
    count, intent = data.get('database_apply_count'), data.get('database_apply_intent')
    require(type(count) is int and count in (0, 1), 'DATABASE_APPLY_COUNT_INVALID')
    require((count == 0 and intent is None and not any(row['stage'] == 'apply' for row in requests))
            or (count == 1 and type(intent) is dict
                and intent.get('binding') == data.get('database_release')
                and type(intent.get('binding')) is dict), 'DATABASE_APPLY_JOURNAL_INVALID')


class Journal:
    def __init__(self, home, release_id, target, manifest):
        self.lock_fd, self.saved, self.save_failed, self.sequence = None, None, False, 0
        parent = Path(home)
        for part in ('Library', 'Application Support', 'Selqiro', 'profile-news-20261215', release_id):
            parent /= part
            parent.mkdir(mode=0o700, exist_ok=True)
            directory(parent)
        directory(parent, private=True)
        self.directory, self.cursor = parent, parent / 'cursor.json'
        try:
            self.lock_fd = os.open(parent / 'release.lock', os.O_RDWR | os.O_CREAT | os.O_NOFOLLOW, 0o600)
            require(not os.fstat(self.lock_fd).st_mode & 0o077, 'PRIVATE_LOCK_REQUIRED')
            try:
                fcntl.flock(self.lock_fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
            except BlockingIOError:
                raise Stop('RELEASE_ALREADY_RUNNING') from None
            if self.cursor.exists():
                point = strict_json(read_file(self.cursor, 4096))
                sequence = point.get('sequence')
                require(type(sequence) is int and 1 <= sequence <= 999999, 'JOURNAL_CURSOR_INVALID')
                path = parent / ('state-%06d.json' % sequence)
                raw = read_file(path, 4 * 1024 * 1024)
                require(sha(raw) == point.get('sha256') and len(raw) == point.get('bytes'), 'JOURNAL_CHECKPOINT_CHANGED')
                self.data = strict_json(raw)
                require(self.data.get('format') == FORMAT and self.data.get('manifest_sha256') == release_id
                        and self.data.get('target') == str(target) and self.data.get('manifest') == manifest,
                        'JOURNAL_RELEASE_MISMATCH')
                validate_state(self.data)
                self.sequence, self.saved = sequence, SavedReport(path, sha(raw), len(raw))
            else:
                require(not any(parent.glob('state-*.json')), 'JOURNAL_CURSOR_MISSING')
                self.data = {'format': FORMAT, 'manifest_sha256': release_id, 'manifest': manifest,
                    'target': str(target), 'stage': 'created', 'started_at': now(), 'commands': [],
                    'checks': {}, 'fetch_attempted': False, 'push_attempted': False, 'push': 'not_run',
                    'database': 'not_run', 'database_requests': [], 'database_apply_count': 0, 'storage': 'not_performed', 'dependency_install': 'not_performed',
                    'vercel': 'READY_NOT_CHECKED', 'browser': 'NOT_CHECKED'}
                self.save()
        except BaseException:
            self.close()
            raise

    def save(self):
        require(not self.save_failed, 'REPORT_SAVE_FAILED')
        try:
            validate_state(self.data)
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
