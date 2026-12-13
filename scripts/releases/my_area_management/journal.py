"""Private append-only checkpoints and a single release lock."""
import fcntl
import json
import os
from pathlib import Path

from selqiro_my_area_management_support import FORMAT, directory, read_file, require, sha, now, Stop
from selqiro_my_area_management_reporting import save_json, SavedReport


class Journal:
    def __init__(self, home, release_id, target, manifest):
        self.lock_fd, self.saved, self.save_failed, self.sequence = None, None, False, 0
        parent = Path(home)
        for part in ('Library', 'Application Support', 'Selqiro', 'my-area-management-20261213', release_id):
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
                point = json.loads(read_file(self.cursor, 4096))
                sequence = point.get('sequence')
                require(type(sequence) is int and 1 <= sequence <= 999999, 'JOURNAL_CURSOR_INVALID')
                path = parent / ('state-%06d.json' % sequence)
                raw = read_file(path, 4 * 1024 * 1024)
                require(sha(raw) == point.get('sha256') and len(raw) == point.get('bytes'), 'JOURNAL_CHECKPOINT_CHANGED')
                self.data = json.loads(raw)
                require(self.data.get('format') == FORMAT and self.data.get('manifest_sha256') == release_id
                        and self.data.get('target') == str(target) and self.data.get('manifest') == manifest,
                        'JOURNAL_RELEASE_MISMATCH')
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
