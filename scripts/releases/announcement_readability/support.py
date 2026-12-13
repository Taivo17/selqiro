"""Small local release primitives; reports contain hashes, never command output."""
import datetime
import hashlib
import json
import os
from pathlib import Path
import signal
import stat
import subprocess
import tempfile
import time

BASE = '3b8b44432ec798912f04593b110615999787e270'
BRANCH = 'work/teadete-loetavus-20261213'
PREFIX = 'selqiro-teadete-loetavus-20261213'
FORMAT = 'selqiro-announcement-readability-release-v1'
ORIGINS = ('https://github.com/Taivo17/selqiro', 'https://github.com/Taivo17/selqiro.git',
           'git@github.com:Taivo17/selqiro.git', 'ssh://git@github.com/Taivo17/selqiro.git')
TEST_FILES = ('tests/public-photo-gallery.test.cjs',
              'tests/profile-announcements-v1/ui-public-card.test.cjs',
              'tests/profile-announcements-v1/ui-text-disclosure.test.cjs',
              'tests/profile-announcements-v1/ui-session.test.cjs',
              'tests/profile-announcements-v1/ui-owner-hook.test.cjs',
              'tests/profile-announcements-v1/ui-owner-photo-preview.test.cjs',
              'tests/profile-announcements-v1/ui-public-reader.test.cjs',
              'tests/profile-announcements-v1/ui-transport.test.cjs',
              'tests/public-media-loading-v1/frontend.test.cjs')
ROUTES = ('/v2/profile/[slug]/page', '/v2/my-area/page',
          '/v2/my-area/announcements/new/page',
          '/v2/my-area/announcements/[announcementId]/page',
          '/api/v2/announcements/[action]/route',
          '/api/v2/announcements/media/[announcementId]/[assetId]/route')


class Stop(Exception):
    pass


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


def _kill_group(process):
    try:
        os.killpg(process.pid, signal.SIGTERM)
    except ProcessLookupError:
        pass
    try:
        process.wait(timeout=3)
    except subprocess.TimeoutExpired:
        pass
    try:
        os.killpg(process.pid, signal.SIGKILL)
    except ProcessLookupError:
        pass
    process.wait(timeout=3)
    deadline = time.monotonic() + 3
    while True:
        try:
            os.killpg(process.pid, 0)
        except ProcessLookupError:
            return
        require(time.monotonic() < deadline, 'PROCESS_CLEANUP_UNCONFIRMED')
        time.sleep(0.05)


def command(journal, stage, argv, cwd, env, timeout=60, allowed=(0,)):
    """Bound output, time and child cleanup. No shell, output text or environment in JSON."""
    row = {'stage': stage, 'status': 'starting', 'started_at': now(), 'cleanup': 'pending'}
    journal.data['commands'].append(row)
    journal.save()
    process = None
    try:
        with tempfile.TemporaryFile() as out, tempfile.TemporaryFile() as err:
            process = subprocess.Popen(argv, cwd=cwd, env=env, stdin=subprocess.DEVNULL,
                stdout=out, stderr=err, start_new_session=True)
            row.update(status='running', pid=process.pid)
            journal.save()
            started, heartbeat = time.monotonic(), time.monotonic()
            failure = None
            while process.poll() is None:
                if time.monotonic() - started > timeout:
                    failure = 'COMMAND_TIMEOUT'; break
                if max(os.fstat(out.fileno()).st_size, os.fstat(err.fileno()).st_size) > 8 * 1024 * 1024:
                    failure = 'COMMAND_OUTPUT_LIMIT'; break
                if time.monotonic() - heartbeat > 20:
                    print('Ootan kontrolli tulemust…', flush=True)
                    heartbeat = time.monotonic()
                time.sleep(0.02)
            if failure:
                _kill_group(process)
            code = process.wait(timeout=3)
            # A background child is not allowed to continue changing build inputs.
            try:
                os.killpg(process.pid, 0)
            except ProcessLookupError:
                pass
            else:
                _kill_group(process)
                failure = failure or 'BACKGROUND_CHILD_STOPPED'
            out.seek(0); err.seek(0)
            stdout, stderr = out.read(8 * 1024 * 1024 + 1), err.read(8 * 1024 * 1024 + 1)
            failure = failure or ('COMMAND_OUTPUT_LIMIT' if max(len(stdout), len(stderr)) > 8 * 1024 * 1024 else None)
            row.update(status='ok' if code in allowed and not failure else 'failed',
                       exit_code=code, stdout_sha256=sha(stdout), stderr_sha256=sha(stderr),
                       stdout_bytes=len(stdout), stderr_bytes=len(stderr), cleanup='confirmed',
                       finished_at=now())
            journal.save()
            require(not failure, failure or 'COMMAND_FAILED')
            require(code in allowed, stage.upper() + '_FAILED')
            return stdout
    except BaseException:
        if process is not None and process.poll() is None:
            _kill_group(process)
        if row['status'] in ('starting', 'running') and not journal.save_failed:
            gone = process is None
            if process is not None:
                try:
                    os.killpg(process.pid, 0)
                except ProcessLookupError:
                    gone = True
            row.update(status='interrupted', cleanup='confirmed' if gone else 'unconfirmed')
            journal.save()
        raise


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
