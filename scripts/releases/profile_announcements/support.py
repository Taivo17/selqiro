"""Fixed-source updater primitives; errors never disclose process output."""
import datetime
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import re
import stat

FORMAT = 'selqiro-profile-announcements-update-20261212-v1'
SCOPE = 'profile_announcements'
COMMIT = '22a9e04f7ce51d81cfaa0fe457c567945ac03148'
TREE = '721043a84053fc0f846d70b8f876ae5e88da1b9c'
SOURCE_COUNT = 0  # Bound by the sealed accepted inventory during package loading.
REMOTE = 'https://github.com/Taivo17/selqiro.git'
HASH = re.compile(r'[0-9a-f]{64}\Z')
GIT_ENV_ALLOWED = {'GIT_ASKPASS', 'GIT_OPTIONAL_LOCKS', 'GIT_TERMINAL_PROMPT', 'GIT_PAGER'}


class Stop(Exception):
    def __init__(self, code, report_path=None, report_is_stale=False):
        self.code = code if type(code) is str and re.fullmatch('[A-Z][A-Z0-9_]{0,127}', code) else 'LOCAL_ERROR'
        super().__init__(self.code)
        self.report_path = report_path
        self.report_is_stale = report_is_stale


def require(value, code):
    if not value:
        raise Stop(code)


def now():
    return datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='milliseconds')


def sha(data):
    return hashlib.sha256(data).hexdigest()


def blob(data):
    return hashlib.sha1(b'blob ' + str(len(data)).encode() + b'\0' + data).hexdigest()


def no_symlinks(path):
    require(path.is_absolute() and '..' not in path.parts, 'ABSOLUTE_SAFE_PATH_REQUIRED')
    cursor = Path(path.anchor)
    for part in path.parts[1:]:
        cursor /= part
        require(not cursor.is_symlink(), 'SYMLINK_PATH_REJECTED')


def regular(path, maximum=4 * 1024 * 1024):
    no_symlinks(path.absolute())
    before = path.lstat()
    require(stat.S_ISREG(before.st_mode) and before.st_size <= maximum, 'REGULAR_FILE_REQUIRED')
    fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    with os.fdopen(fd, 'rb') as stream:
        opened = os.fstat(stream.fileno())
        require(stat.S_ISREG(opened.st_mode) and opened.st_size <= maximum
                and (before.st_dev, before.st_ino) == (opened.st_dev, opened.st_ino), 'FILE_CHANGED_DURING_READ')
        data = stream.read(maximum + 1)
        after = os.fstat(stream.fileno())
    require(len(data) == opened.st_size and len(data) <= maximum
            and (opened.st_size, opened.st_mtime_ns, opened.st_ctime_ns)
            == (after.st_size, after.st_mtime_ns, after.st_ctime_ns), 'FILE_CHANGED_DURING_READ')
    return data


def safe_path(root, name):
    require(type(name) is str and '\\' not in name and '\0' not in name, 'INVALID_SOURCE_PATH')
    item = PurePosixPath(name)
    require(item.parts and item.as_posix() == name and not item.is_absolute()
            and all(p not in ('.', '..', '.git', 'node_modules', '.next') and not p.startswith('.env')
                    for p in item.parts), 'INVALID_SOURCE_PATH')
    result = root.joinpath(*item.parts)
    no_symlinks(result.absolute())
    return result


def strict_json(raw):
    def unique(pairs):
        out = {}
        for key, value in pairs:
            require(key not in out, 'DUPLICATE_JSON_KEY')
            out[key] = value
        return out
    def invalid(value):
        raise Stop('INVALID_JSON_CONSTANT')
    try:
        return json.loads(raw, object_pairs_hook=unique, parse_constant=invalid)
    except (ValueError, UnicodeError, RecursionError):
        raise Stop('JSON_INVALID') from None


def git_environment():
    # Keep the already configured credential helper, never a guessed login setup.
    # Routing/debug overrides can change the target or leak secrets into traces.
    require(not any(k.startswith('GIT_') and k not in GIT_ENV_ALLOWED for k in os.environ),
            'UNSUPPORTED_GIT_ENVIRONMENT_OVERRIDE')
    env = dict(os.environ)
    env.update(GIT_OPTIONAL_LOCKS='0', GIT_TERMINAL_PROMPT='0', GIT_PAGER='cat',
               GIT_NO_REPLACE_OBJECTS='1')
    return env

SUBJECT = 'Add profile photo announcements with verified publication'
BASE_INDEX_ENTRIES = SOURCE_COUNT
ORIGINS = {REMOTE}
read_regular = regular
blob_id = blob

def file_hash(root, name):
    path = safe_path(root, name)
    return sha(regular(path, 32 * 1024 * 1024)) if path.exists() else None

def paths_from(raw):
    return {value for value in raw.split('\0') if value}
