"""Observe the actual fixtures before cleanup and verify absence independently."""
from contextlib import contextmanager
import os
from pathlib import Path
import re
import stat
import tempfile

from driver_io import docker
from measurement_evidence import require


CLEAN = 'CLEAN containers_removed=3 tmp_empty=1 shm_empty=1 traces_removed=1'


def label():
    tag = os.environ.get('SELQIRO_TRIAL_LABEL', '')
    require(re.fullmatch(r'selqiro\.offline=[a-f0-9]{32}', tag), 'missing run scope')
    return tag


def _check(cid, uid, script):
    # No filenames, file data or diagnostic output leave the container.
    result = docker('exec', '--user', f'{uid}:{uid}', cid, '/bin/sh', '-eu', '-c',
                    script + '\nprintf VERIFIED')
    require(result == 'VERIFIED', 'storage check')


def verify_empty(cid):
    # ls -Aq includes dot files and renders newlines as question marks. Do not treat a failed listing as empty.
    _check(cid, 1000, """
        for folder in /tmp /dev/shm; do
            test -d "$folder"
            test ! -L "$folder"
            kind=$(stat -f -c %T "$folder")
            test "$kind" = tmpfs
            contents=$(ls -Aq "$folder")
            test -z "$contents"
        done
    """)


def verify_seeded(cid):
    _check(cid, 1000, """
        cd /tmp/db-owner
        test -S .s.PGSQL.5432
        test -d data/pg_wal
        for f in data/PG_VERSION data/postmaster.pid server.log; do
            test -f "$f" && test -s "$f" || exit 1
            test ! -L "$f"
            test "$(stat -c %h "$f")" = 1
        done
    """)
    _check(cid, 12010, """
        cd /tmp/key-owner
        for f in test.pem public.pem ca.pem /tmp/fixture-ca.pem; do
            test -f "$f" && test -s "$f" || exit 1
            test ! -L "$f"
        done
        test "$(stat -c %h test.pem)" = 1
        test "$(stat -c %h ca.pem)" = 2
        test ca.pem -ef /tmp/fixture-ca.pem
    """)


def check_trace_files(path, uids):
    require({p.name for p in path.iterdir()} == {str(uid) for uid in uids}, 'trace inventory')
    for uid in uids:
        entry = (path/str(uid)).lstat()
        require(stat.S_ISREG(entry.st_mode) and entry.st_uid == os.getuid()
                and entry.st_nlink == 1 and not entry.st_mode & 0o077, 'unsafe trace')


def require_absent(path):
    try:
        path.lstat()
    except FileNotFoundError:
        return
    raise RuntimeError('leftover path')


@contextmanager
def trace_directory():
    root = Path(os.environ['TMPDIR'])
    with tempfile.TemporaryDirectory(dir=root) as tmp:
        path = Path(tmp)
        require(path.parent == root and path.stat().st_dev == Path('/dev/shm').stat().st_dev,
                'trace location')
        yield path
    # Return paths inside the trial also reach this barrier. Failed trials
    # unwind the directory without ever publishing a clean receipt.
    require_absent(path)
    print(CLEAN)
