"""Small fixed-code failures and bounded reads for the catalog diagnostic."""
import hashlib
import json
import os
from pathlib import Path
import re
import stat


class Stop(Exception):
    def __init__(self, code):
        self.code = code if type(code) is str and re.fullmatch(r'[A-Z][A-Z0-9_]{0,95}', code) else 'INVALID_STOP_CODE'
        super().__init__(self.code)


def require(condition, code):
    if not condition:
        raise Stop(code)


def directory(path, code='LOCAL_DIRECTORY_INVALID'):
    path = Path(path)
    try:
        info = path.lstat()
        require(path.is_absolute() and path.resolve(strict=True) == path
                and stat.S_ISDIR(info.st_mode) and info.st_uid == os.getuid()
                and not info.st_mode & 0o022, code)
    except OSError:
        raise Stop(code) from None
    return path


def fingerprint(path, maximum, *, keep_bytes=False, executable=False, code='LOCAL_FILE_INVALID'):
    """No symlink, other owner, writable sharing or changed file during hashing."""
    path = Path(path)
    fd = None
    try:
        info = path.lstat()
        require(path.is_absolute() and path.resolve(strict=True) == path
                and stat.S_ISREG(info.st_mode) and info.st_uid == os.getuid()
                and not info.st_mode & 0o022 and 0 <= info.st_size <= maximum, code)
        require(not executable or (info.st_mode & 0o111 and os.access(path, os.X_OK)), code)
        fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW)
        opened = os.fstat(fd)
        identity = lambda value: (value.st_dev, value.st_ino, value.st_size,
                                  value.st_mtime_ns, value.st_ctime_ns, value.st_mode)
        require(identity(info) == identity(opened), code)
        digest, count, first, chunks = hashlib.sha256(), 0, b'', []
        while True:
            block = os.read(fd, min(1024 * 1024, maximum - count + 1))
            if not block:
                break
            count += len(block)
            require(count <= maximum, code)
            digest.update(block)
            if len(first) < 16:
                first += block[:16 - len(first)]
            if keep_bytes:
                chunks.append(block)
        require(count == info.st_size and identity(os.fstat(fd)) == identity(info)
                and identity(path.lstat()) == identity(info), code)
        result = {'bytes': count, 'sha256': digest.hexdigest(), 'first_16_bytes_hex': first.hex()}
        if keep_bytes:
            result['raw'] = b''.join(chunks)
        return result
    except OSError:
        raise Stop(code) from None
    finally:
        if fd is not None:
            os.close(fd)


def read_regular(path, maximum, code='LOCAL_FILE_INVALID'):
    return fingerprint(path, maximum, keep_bytes=True, code=code)['raw']


def parse_json(raw, maximum, code='LOCAL_JSON_INVALID'):
    require(type(raw) is bytes and len(raw) <= maximum, code)
    def unique(pairs):
        value = {}
        for key, item in pairs:
            require(key not in value, code)
            value[key] = item
        return value

    def invalid(_):
        raise Stop(code)

    try:
        return json.loads(raw.decode('utf-8'),
                          object_pairs_hook=unique, parse_constant=invalid)
    except (UnicodeError, ValueError, RecursionError):
        raise Stop(code) from None
