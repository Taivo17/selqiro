"""Small local release primitives; reports contain hashes, never command output."""
import datetime
import hashlib
import json
import os
from pathlib import Path
import stat

BASE = 'a95f83b1c5ec3c902c53212fd9023d1c9dd6fb26'
BRANCH = 'work/minu-ala-haldus-20261213'
PREFIX = 'selqiro-minu-ala-haldus-20261213'
FORMAT = 'selqiro-my-area-management-release-v1'
ORIGINS = ('https://github.com/Taivo17/selqiro', 'https://github.com/Taivo17/selqiro.git',
           'git@github.com:Taivo17/selqiro.git', 'ssh://git@github.com/Taivo17/selqiro.git')
TEST_FILES = ('tests/my-area-management/announcements.test.cjs',
              'tests/my-area-management/removal-server.test.cjs',
              'tests/my-area-management/legacy-removal.test.cjs',
              'tests/my-area-management-v1/service-job-preview.test.cjs',
              'tests/my-area-management-v1/service-job-removal-hook.test.cjs',
              'tests/owner-content-deletion.test.cjs',
              'tests/owner-listing-activity.test.cjs',
              'tests/horse-my-area-parity.test.cjs')
ROUTES = ('/v2/my-area/page', '/v2/my-area/jobs/page',
          '/api/v2/owner-content-removal/[action]/route',
          '/api/v2/owner-legacy-listing-removal/[action]/route')


class Stop(Exception):
    def __init__(self, code, report_path=None, report_is_stale=False):
        super().__init__(code)
        self.code, self.report_path, self.report_is_stale = code, report_path, report_is_stale


def require(condition, code):
    if not condition:
        raise Stop(code)


def now():
    return datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='milliseconds')


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def canonical(value):
    return json.dumps(value, sort_keys=True, separators=(',', ':'), allow_nan=False).encode()


def read_file(path, maximum=32 * 1024 * 1024):
    path = Path(path)
    info = path.lstat()
    require(stat.S_ISREG(info.st_mode) and info.st_size <= maximum, 'REGULAR_FILE_REQUIRED')
    descriptor = os.open(path, os.O_RDONLY | os.O_NOFOLLOW)
    with os.fdopen(descriptor, 'rb') as stream:
        opened = os.fstat(stream.fileno())
        require((opened.st_ino, opened.st_dev) == (info.st_ino, info.st_dev), 'FILE_CHANGED_DURING_READ')
        raw = stream.read(maximum + 1)
    final = path.lstat()
    require(len(raw) <= maximum and (final.st_ino, final.st_dev, final.st_mtime_ns, final.st_size)
            == (info.st_ino, info.st_dev, info.st_mtime_ns, info.st_size),
            'FILE_CHANGED_DURING_READ')
    return raw


def directory(path, private=False):
    path = Path(path)
    require(path.is_absolute() and path.resolve() == path, 'CANONICAL_DIRECTORY_REQUIRED')
    info = path.lstat()
    require(stat.S_ISDIR(info.st_mode) and info.st_uid == os.getuid()
            and not info.st_mode & (0o077 if private else 0o022), 'PRIVATE_DIRECTORY_REQUIRED')


def environment(home):
    # Allow normal Git credential helpers/SSH agent without inspecting credentials.
    result = {key: os.environ[key] for key in ('PATH', 'USER', 'LOGNAME', 'TMPDIR',
              'LANG', 'LC_ALL', 'SSH_AUTH_SOCK', 'GIT_ASKPASS') if key in os.environ}
    result.update({key: value for key, value in os.environ.items() if key.startswith('VSCODE_GIT_')})
    result.update(HOME=str(home), GIT_TERMINAL_PROMPT='0', GIT_OPTIONAL_LOCKS='0',
                  GIT_NO_REPLACE_OBJECTS='1', NEXT_TELEMETRY_DISABLED='1', CI='1')
    return result


def command(journal, stage, argv, cwd, env, timeout=60, allowed=(0,)):
    from selqiro_my_area_management_supervision import process, MAX_STDOUT
    return process(journal, stage, argv, cwd, env, timeout=timeout, maximum=MAX_STDOUT, ok=allowed)


def folder_fingerprint(root, excluded=()):
    """Pin installed dependencies/build files; internal symlinks are pinned, not followed."""
    root = Path(root)
    require(root.is_dir() and not root.is_symlink(), 'REAL_INPUT_DIRECTORY_REQUIRED')
    rows = []
    for parent, dirs, names in os.walk(root, followlinks=False):
        dirs.sort(); names.sort()
        relative = Path(parent).relative_to(root)
        dirs[:] = [name for name in dirs if str(relative / name) not in excluded]
        for name in list(dirs) + names:
            path = Path(parent) / name
            rel = str(path.relative_to(root))
            if path.is_symlink():
                require(path.resolve().is_relative_to(root.resolve()) and path.resolve().exists(),
                        'EXTERNAL_INPUT_SYMLINK_REFUSED')
                rows.append([rel, 'link', os.readlink(path)])
                if name in dirs:
                    dirs.remove(name)
            elif path.is_file():
                rows.append([rel, 'file', sha(read_file(path, 256 * 1024 * 1024))])
            else:
                require(path.is_dir(), 'UNSUPPORTED_INPUT_FILE')
    require(rows, 'INPUT_DIRECTORY_EMPTY')
    return {'files': len(rows), 'sha256': sha(canonical(rows))}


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
