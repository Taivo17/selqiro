"""One read-only request per sealed diagnostic; independent of the installer journal."""
import fcntl
import hashlib
import os
import re
import stat

from selqiro_announcement_diagnostic_support import require, Stop, directory, read_regular, parse_json
from selqiro_announcement_diagnostic_reporting import save_json, SavedReport
from selqiro_announcement_diagnostic_transport import utc_now

FORMAT = 'selqiro-profile-announcements-preflight-report-20261212-v1'
INPUT_REPORT = '492f38c0575b0d0307df7b6eb9f9e3ebd1283cd93de1a4a01332928e980c7570'
CURSOR_FORMAT = 'selqiro-announcement-diagnostic-cursor-v1'
MAX_REPORT = 1024 * 1024


class Journal:
    def __init__(self, home, manifest_sha256):
        require(type(manifest_sha256) is str and re.fullmatch('[0-9a-f]{64}', manifest_sha256),
                'DIAGNOSTIC_MANIFEST_INVALID')
        self.lock_fd, self.saved, self.sequence, self.last_raw = None, None, 0, None
        parent = home
        for part in ('Library', 'Application Support', 'Selqiro',
                     'profile-announcements-preflight-20261212', manifest_sha256):
            parent = parent / part
            try:
                parent.mkdir(mode=0o700)
            except FileExistsError:
                pass
            directory(parent, 'DIAGNOSTIC_DIRECTORY_INVALID')
        self.directory = parent
        require(not parent.stat().st_mode & 0o077, 'PRIVATE_DIAGNOSTIC_DIRECTORY_REQUIRED')
        self.cursor = parent / 'cursor.json'
        try:
            self.lock_fd = os.open(parent / 'read.lock', os.O_RDWR | os.O_CREAT | os.O_NOFOLLOW, 0o600)
            info = os.fstat(self.lock_fd)
            require(stat.S_ISREG(info.st_mode) and info.st_uid == os.getuid()
                    and not info.st_mode & 0o077, 'DIAGNOSTIC_LOCK_INVALID')
            try:
                fcntl.flock(self.lock_fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
            except BlockingIOError:
                raise Stop('DIAGNOSTIC_ALREADY_RUNNING') from None
            if self.cursor.exists():
                point = parse_json(read_regular(self.cursor, 4096), 4096)
                require(type(point) is dict and set(point) == {'format', 'sequence', 'name', 'sha256', 'bytes'}
                        and point['format'] == CURSOR_FORMAT and type(point['sequence']) is int
                        and 0 < point['sequence'] < 1000
                        and point['name'] == 'report-%04d.json' % point['sequence'],
                        'DIAGNOSTIC_CURSOR_INVALID')
                path = parent / point['name']
                raw = read_regular(path, MAX_REPORT)
                require(len(raw) == point['bytes'] and hashlib.sha256(raw).hexdigest() == point['sha256'],
                        'DIAGNOSTIC_REPORT_CHANGED')
                data = parse_json(raw, MAX_REPORT)
                require(type(data) is dict and data.get('format') == FORMAT
                        and data.get('package_manifest_sha256') == manifest_sha256
                        and data.get('input_report_sha256') == INPUT_REPORT
                        and type(data.get('commands')) is list,
                        'DIAGNOSTIC_REPORT_INVALID')
                require((data.get('request') is None and data.get('request_count') == 0)
                        or (type(data.get('request')) is dict and data.get('request_count') == 1),
                        'DIAGNOSTIC_REQUEST_STATE_INVALID')
                self.data, self.sequence, self.last_raw = data, point['sequence'], raw
                self.saved = SavedReport(path, point['sha256'], point['bytes'])
            else:
                require(not any(parent.glob('report-*.json')), 'DIAGNOSTIC_CURSOR_MISSING_PRESERVED')
                self.data = {
                    'format': FORMAT, 'package_manifest_sha256': manifest_sha256,
                    'input_report_sha256': INPUT_REPORT, 'started_at_utc': utc_now(),
                    'finished_at_utc': None, 'status': 'LOCAL_CHECKS_PENDING', 'error_code': None,
                    'scope': {'read_only': True, 'database_write_requested': False,
                              'application_rows_exported': False, 'raw_command_output_exported': False,
                              'installer_journal_modified': False, 'tests_or_build_rerun': False,
                              'commit_or_push_requested': False, 'retry_allowed': False},
                    'commands': [], 'request_count': 0, 'request': None,
                    'result': None, 'result_summary': None,
                }
                self.save()
        except BaseException:
            self.close()
            raise

    def save(self):
        import json
        raw = json.dumps(self.data, ensure_ascii=False, indent=2, allow_nan=False).encode() + b'\n'
        require(len(raw) <= MAX_REPORT, 'DIAGNOSTIC_REPORT_TOO_LARGE')
        if raw == self.last_raw:
            return
        sequence = self.sequence + 1
        require(sequence < 1000, 'DIAGNOSTIC_CHECKPOINT_LIMIT')
        path = self.directory / ('report-%04d.json' % sequence)
        require(not path.exists() and not path.is_symlink(), 'DIAGNOSTIC_ORPHAN_REPORT_PRESERVED')
        saved = save_json(path, self.data)
        save_json(self.cursor, {'format': CURSOR_FORMAT, 'sequence': sequence,
                               'name': path.name, 'sha256': saved.sha256, 'bytes': saved.bytes})
        self.sequence, self.saved, self.last_raw = sequence, saved, raw

    def begin_request(self, request):
        require(self.data['request'] is None and self.data['request_count'] == 0,
                'DIAGNOSTIC_REQUEST_ALREADY_ATTEMPTED')
        require(type(request) is dict and request.get('read_only') is True, 'READ_ONLY_REQUEST_REQUIRED')
        self.data.update(request=request, request_count=1, status='READ_ONLY_REQUEST_INTENT_RECORDED')
        self.save()

    def close(self):
        if self.lock_fd is not None:
            fd, self.lock_fd = self.lock_fd, None
            os.close(fd)
