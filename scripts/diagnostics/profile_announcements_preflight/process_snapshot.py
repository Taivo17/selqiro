"""Bounded fixed-system metadata reads; never inspect/export args or environment."""
from contextlib import contextmanager
import hashlib
import os
import re
import selectors
import signal
import subprocess
import threading
import time

from selqiro_announcement_diagnostic_support import Stop, require

PS = '/bin/ps'
LSOF = '/usr/sbin/lsof'
META_ENV = {'PATH': '/usr/bin:/bin:/usr/sbin', 'LC_ALL': 'C', 'LANG': 'C',
            'COMMAND_MODE': 'unix2003'}
PS_FIELDS = 'pid=,ppid=,pgid=,uid=,stat='
MAX_ROWS = 4096


@contextmanager
def defer_spawn_interrupt():
    require(threading.current_thread() is threading.main_thread(), 'CLI_MAIN_THREAD_REQUIRED')
    pending = False
    def remember(signum, frame):
        nonlocal pending
        pending = True
    previous = signal.signal(signal.SIGINT, remember)
    try:
        yield
    finally:
        signal.signal(signal.SIGINT, previous)
        if pending:
            raise KeyboardInterrupt


def errno_record(stage, error):
    number = getattr(error, 'errno', None)
    return {'stage': stage, 'errno': number if type(number) is int else None,
            'type': type(error).__name__ if isinstance(error, (OSError, subprocess.SubprocessError)) else 'local_error'}


def metadata(argv, *, timeout=2.0, maximum=512 * 1024):
    """Run ps or lsof -O (no helper forks), bounded; raw output stays in memory."""
    require(type(argv) is list and argv and argv[0] in (PS, LSOF), 'PROCESS_PROBE_COMMAND_INVALID')
    require(argv[0] != LSOF or '-O' in argv, 'PROCESS_PROBE_NO_FORK_REQUIRED')
    child = None
    streams = {'stdout': bytearray(), 'stderr': bytearray()}
    complete = dict.fromkeys(streams, False)
    started = time.monotonic()
    details = {'status': 'pending', 'pid': None, 'exit_code': None, 'error': None,
               'cleanup': 'not_started', 'timeout_seconds': timeout}
    error = None
    try:
        with defer_spawn_interrupt():
            child = subprocess.Popen(argv, cwd='/', env=META_ENV, stdin=subprocess.DEVNULL,
                                     stdout=subprocess.PIPE, stderr=subprocess.PIPE, close_fds=True)
            details['pid'] = child.pid
        with selectors.DefaultSelector() as selector:
            for name in streams:
                selector.register(getattr(child, name), selectors.EVENT_READ, name)
            while selector.get_map():
                remaining = timeout - (time.monotonic() - started)
                require(remaining > 0, 'PROCESS_PROBE_TIMEOUT')
                for key, _ in selector.select(min(0.1, remaining)):
                    name = key.data
                    block = os.read(key.fileobj.fileno(), min(65536, maximum - len(streams[name]) + 1))
                    if not block:
                        complete[name] = True
                        selector.unregister(key.fileobj)
                    else:
                        streams[name].extend(block)
                        require(len(streams[name]) <= maximum, 'PROCESS_PROBE_OUTPUT_LIMIT')
        child.wait(timeout=max(0.001, timeout - (time.monotonic() - started)))
    except BaseException as failure:
        error = failure
        details['error'] = {'code': getattr(failure, 'code', 'PROCESS_PROBE_INTERRUPTED' if isinstance(failure, KeyboardInterrupt)
                                          else 'PROCESS_PROBE_FAILED'), **errno_record('probe', failure)}
    finally:
        previous = signal.signal(signal.SIGINT, signal.SIG_IGN)
        cleanup = True
        if child is not None:
            try:
                if child.returncode is None:
                    child.kill()  # This exact unreaped ps/lsof process only; never a group.
                    child.wait(timeout=2)
            except (OSError, subprocess.SubprocessError) as failure:
                cleanup = False
                details['cleanup_error'] = errno_record('metadata_child_reap', failure)
            for name in streams:
                try:
                    getattr(child, name).close()
                except OSError as failure:
                    cleanup = False
                    details['cleanup_error'] = errno_record('metadata_' + name + '_close', failure)
            details.update(exit_code=child.returncode, cleanup='confirmed' if cleanup else 'unconfirmed')
        signal.signal(signal.SIGINT, previous)
    details['status'] = 'ok' if error is None and cleanup else 'failed'
    details['elapsed_seconds'] = round(time.monotonic() - started, 3)
    for name, raw in streams.items():
        details[name + '_bytes'] = len(raw)
        details[name + '_sha256'] = hashlib.sha256(raw).hexdigest()
        details[name + '_complete'] = complete[name]
    if error is not None or not cleanup:
        failure = Stop('PROCESS_PROBE_TERMINATION_UNCONFIRMED' if not cleanup else 'PROCESS_PROBE_UNAVAILABLE')
        failure.probe_evidence = details
        raise failure from None
    return bytes(streams['stdout']), bytes(streams['stderr']), details


def parse_ps(raw, *, names=False, real_uid=False):
    """Group rows use uid; runtime rows explicitly carry ruid then uid."""
    try:
        lines = raw.decode('utf-8', errors='strict').splitlines()
        require(len(lines) <= MAX_ROWS, 'PROCESS_SNAPSHOT_LIMIT')
        rows = {}
        numbers = 5 if real_uid else 4
        fields = numbers + 1 + int(names)
        for line in lines:
            if not line.strip():
                continue
            parts = line.split(None, fields - 1)
            require(len(parts) == fields and all(re.fullmatch(r'[0-9]{1,10}', v)
                    for v in parts[:numbers]), 'PROCESS_SNAPSHOT_INVALID')
            values = list(map(int, parts[:numbers]))
            pid, ppid, pgid = values[:3]
            uid = values[4] if real_uid else values[3]
            # ps pads a final state column to its display width. Only horizontal
            # display padding is removed; non-whitespace contents stay strict.
            state = parts[numbers].rstrip(' \t')
            require(pid > 0 and pgid > 0 and pid not in rows and re.fullmatch(r'(?:[A-Za-z+<>-]{1,16}|\?[A-Za-z+<>-]{0,15})', state),
                    'PROCESS_SNAPSHOT_INVALID')
            rows[pid] = {'pid': pid, 'ppid': ppid, 'pgid': pgid, 'uid': uid, 'stat': state}
            if real_uid:
                rows[pid]['ruid'] = values[3]
            if names:
                require(0 < len(parts[-1]) <= 256 and '\0' not in parts[-1], 'PROCESS_SNAPSHOT_INVALID')
                rows[pid]['ucomm'] = parts[-1]
        return rows
    except (ValueError, UnicodeError):
        raise Stop('PROCESS_SNAPSHOT_INVALID') from None


def group_snapshot(pgid, probes):
    raw, stderr, evidence = metadata([PS, '-x', '-g', str(pgid), '-o', PS_FIELDS], timeout=1.0)
    probes.append(evidence)
    require(not stderr and evidence['exit_code'] in (0, 1), 'PROCESS_GROUP_PROBE_FAILED')
    rows = parse_ps(raw)
    require(evidence['exit_code'] == 0 or not rows, 'PROCESS_GROUP_PROBE_FAILED')
    require(all(v['pgid'] == pgid for v in rows.values()), 'PROCESS_GROUP_SCOPE_MISMATCH')
    return rows
