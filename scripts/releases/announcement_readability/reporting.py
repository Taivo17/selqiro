"""Private durable report and exact new Downloads handoff; old files are never selected."""
import datetime
import hashlib
import json
import os
from pathlib import Path
import re
import secrets
import stat
import subprocess
import tempfile


class SavedReport:
    def __init__(self, path, digest, size):
        self.path, self.sha256, self.bytes = Path(path), digest, size


def _directory(path):
    info = path.lstat()
    if (not path.is_absolute() or not stat.S_ISDIR(info.st_mode)
            or info.st_uid != os.getuid() or info.st_mode & 0o022):
        raise ValueError('REPORT_DIRECTORY_INVALID')


def save_json(path, data):
    path = Path(path)
    _directory(path.parent)
    raw = json.dumps(data, ensure_ascii=False, indent=2, allow_nan=False).encode('utf-8') + b'\n'
    if len(raw) > 4 * 1024 * 1024:
        raise ValueError('REPORT_TOO_LARGE')
    if path.exists() or path.is_symlink():
        info = path.lstat()
        if not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid() or info.st_mode & 0o077:
            raise ValueError('REPORT_PATH_INVALID')
    fd, temp = tempfile.mkstemp(prefix='.new-report-', dir=path.parent)
    try:
        with os.fdopen(fd, 'wb') as stream:
            os.fchmod(stream.fileno(), 0o600)
            stream.write(raw)
            stream.flush()
            os.fsync(stream.fileno())
        os.replace(temp, path)
        directory_fd = os.open(path.parent, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
        try:
            os.fsync(directory_fd)
        finally:
            os.close(directory_fd)
    finally:
        if os.path.exists(temp):
            os.unlink(temp)  # Only this invocation's exclusive temporary file.
    return SavedReport(path, hashlib.sha256(raw).hexdigest(), len(raw))


def _verified(saved):
    info = saved.path.lstat()
    if (not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid()
            or info.st_mode & 0o077 or info.st_size != saved.bytes or saved.bytes > 4 * 1024 * 1024):
        raise ValueError('REPORT_CHANGED')
    fd = os.open(saved.path, os.O_RDONLY | os.O_NOFOLLOW)
    try:
        opened = os.fstat(fd)
        if (info.st_ino, info.st_dev) != (opened.st_ino, opened.st_dev):
            raise ValueError('REPORT_CHANGED')
        with os.fdopen(fd, 'rb', closefd=False) as stream:
            raw = stream.read(saved.bytes + 1)
        if len(raw) != saved.bytes or hashlib.sha256(raw).hexdigest() != saved.sha256:
            raise ValueError('REPORT_CHANGED')
    finally:
        os.close(fd)
    return raw


def publish_report(saved, downloads_dir, name_prefix, possibly_stale=False, reveal=True):
    """Return handoff metadata; print only verified paths and fixed messages."""
    raw = _verified(saved)
    if not re.fullmatch('[a-z0-9-]{1,110}', name_prefix):
        raise ValueError('REPORT_PREFIX_INVALID')
    result = {'path': str(saved.path), 'copy_created': False, 'finder_opened': False,
              'possibly_stale': bool(possibly_stale), 'sha256': saved.sha256, 'bytes': saved.bytes}
    target = saved.path
    try:
        downloads_dir = Path(downloads_dir)
        _directory(downloads_dir)
        stamp = datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%d-%H%M%SZ')
        candidate = downloads_dir / (name_prefix + '-' + stamp + '-' + secrets.token_hex(6) + '.json')
        fd = os.open(candidate, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)
        with os.fdopen(fd, 'wb') as stream:
            stream.write(raw)
            stream.flush()
            os.fsync(stream.fileno())
        copied = SavedReport(candidate, saved.sha256, saved.bytes)
        _verified(copied)
        target = candidate
        result.update(path=str(candidate), copy_created=True)
    except Exception:
        _verified(saved)
        print('Downloads-koopia ei valminud; saadan kontrollitud originaali asukoha.', flush=True)
    if possibly_stale:
        print('TÄHELEPANU: viimase salvestuse tõrke tõttu võib see raport näidata varasemat seisu.', flush=True)
    print('SAADA SEE FAIL: ' + str(target), flush=True)
    if reveal:
        try:
            completed = subprocess.run(['/usr/bin/open', '-R', str(target)], stdin=subprocess.DEVNULL,
                stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=8, check=False)
            result['finder_opened'] = completed.returncode == 0
        except Exception:
            pass
        if result['finder_opened']:
            print('Valin selle faili Finderis.', flush=True)
        else:
            print('Finder ei avanenud. Fail asub täpselt ülal näidatud aadressil.', flush=True)
    return result
