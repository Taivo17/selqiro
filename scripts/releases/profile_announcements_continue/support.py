"""Fixed continuation scope and bounded file reads; no command is run here."""
import datetime
import hashlib
import json
import os
from pathlib import Path
import re
import stat

BASE = '22a9e04f7ce51d81cfaa0fe457c567945ac03148'
BASE_TREE = '721043a84053fc0f846d70b8f876ae5e88da1b9c'
SUBJECT = 'Complete profile announcements with supported storage authority'
ORIGINAL_ZIP_SHA256 = '792b7a18180609ff686ef5389365d595e1c00b36fc6d7666add625502c847202'
ORIGINAL_MANIFEST_SHA256 = 'cf1874b8e569928a5f4d0273aee343fd736845c89a93b8f2abdd52d38a9f3b5e'
ORIGINAL_REPORT_SHA256 = '492f38c0575b0d0307df7b6eb9f9e3ebd1283cd93de1a4a01332928e980c7570'
DIAGNOSTIC_ZIP_SHA256 = 'b741583b12e390198c4c7f939f1d6fdb84bab98d9ee7faa652e9a11115daf7bc'
DIAGNOSTIC_MANIFEST_SHA256 = '1b9cf52fae7c4ff8327d0b2e3c59ba2934066c6f4486db1b4dbe9157ccf5f018'
DIAGNOSTIC_ENTRY_SHA256 = 'b289673f4d930def9657b8c006b1254b7c17adcb8883ad2bc75519d307495e1e'
DIAGNOSTIC_REPORT_SHA256 = '58de97ac2481f94b67080f4bd3569ec4838f22b6d94dc5bdd23042d6d62c0d6d'
BASELINE_SQL_SHA256 = '233e70ef68e580e698738efaab9c2bf7032fc511358912d8aef9df2f4e3d5c9f'
INSTALLED_SQL_SHA256 = 'f5312f27117b9b347264ce7847c0f807465c82ac865e39c3df9e360d9942d08c'
OLD_PREFIX = 'selqiro_profile_announcements_'
DIAGNOSTIC_PREFIX = 'selqiro_announcement_diagnostic_'


def now():
    return datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='milliseconds')


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def canonical(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True,
                      separators=(',', ':'), allow_nan=False).encode('utf-8')


def blob(raw):
    return hashlib.sha1(b'blob ' + str(len(raw)).encode() + b'\0' + raw).hexdigest()


def source_path(root, name):
    require(type(name) is str and name and '\\' not in name and '\0' not in name
            and not name.startswith('/') and all(part not in ('', '.', '..', '.git',
                '.next', 'node_modules') and not part.startswith('.env')
                for part in name.split('/')), 'CONTINUATION_SOURCE_PATH_INVALID')
    value = root.joinpath(*name.split('/'))
    cursor = root
    require(root.is_absolute() and root.resolve(strict=True) == root, 'CONTINUATION_SOURCE_ROOT_INVALID')
    for part in name.split('/'):
        cursor /= part
        require(not cursor.is_symlink(), 'CONTINUATION_SOURCE_SYMLINK_REFUSED')
    return value


def non_app_delta(name):
    """Only this repair's SQL, proofs, tooling and continuity can change."""
    return (type(name) is str and Path(name).suffix in {'.py', '.md', '.txt', '.json', '.sql', '.cjs', '.mjs', '.tap'} and (name.startswith('docs/')
        or name.startswith('scripts/releases/profile_announcements_continue/')
        or name.startswith('scripts/diagnostics/profile_announcements_preflight/')
        or name.startswith('tests/profile-announcements-continue-v1/')
        or name.startswith('tests/profile-announcements-preflight-v1/')
        or name.startswith('supabase/diagnostics/profile-announcements-preflight-v1/')
        or name.startswith('tests/profile-announcements-v1/sql/')
        or name in {'supabase/releases/profile-announcements-v1/' + leaf for leaf in (
            'execution-prerequisite.sql', 'build_release.py', 'preflight.sql', 'apply.sql',
            'verify.sql', 'expected-contract.json', 'README.md')}))


class Stop(Exception):
    def __init__(self, code):
        self.code = code if type(code) is str and re.fullmatch(r'[A-Z][A-Z0-9_]{0,95}', code) else 'INVALID_STOP_CODE'
        self.report_is_stale = False
        super().__init__(self.code)


def normalized(error):
    if isinstance(error, Stop):
        return error
    code = getattr(error, 'code', None)
    if code is None and type(error) is RuntimeError:
        code = str(error)
    if type(code) is not str or not re.fullmatch(r'[A-Z][A-Z0-9_]{0,95}', code):
        code = 'INTERRUPTED' if isinstance(error, KeyboardInterrupt) else 'CONTINUATION_LOCAL_ERROR'
    result = Stop(code)
    result.report_is_stale = bool(getattr(error, 'report_is_stale', False))
    return result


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
