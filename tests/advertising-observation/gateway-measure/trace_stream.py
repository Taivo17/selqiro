"""Bounded snapshots of one supervisor's event stream, read on the host."""
import os
import re
import stat


class TraceError(RuntimeError):
    """Only fixed error keys may be exported. Never include a trace row."""


_ROW = re.compile(rb'([1-9][0-9]*) ([1-9][0-9]*) ([1-9][0-9]*) ([1-9][0-9]*) '
                  rb'([1-9][0-9]*) ([A-Z_]+) (0|[1-9][0-9]*)\n')
_MAX_ROWS = 8192
_MAX_BYTES = 120


def _decode(path, uid, netns):
    last_time = 0
    count = 0
    try:
        fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
        with os.fdopen(fd, 'rb') as stream:
            if not stat.S_ISREG(os.fstat(fd).st_mode):
                raise TraceError('source')
            while row := stream.readline(_MAX_BYTES + 1):
                count += 1
                if len(row) > _MAX_BYTES or count > _MAX_ROWS:
                    raise TraceError('limit')
                match = _ROW.fullmatch(row)
                if not match:
                    raise TraceError('format')
                seq, when, namespace, owner, pid, tag, value = match.groups()
                if int(when) < last_time:
                    raise TraceError('timestamp')
                if namespace.decode('ascii') != str(netns):
                    raise TraceError('namespace')
                if owner.decode('ascii') != str(uid):
                    raise TraceError('uid')
                last_time = int(when)
                yield int(seq), (last_time, int(pid), tag.decode('ascii'), int(value))
    except OSError:
        raise TraceError('source') from None
    if not count:
        raise TraceError('missing')


def read_events(path, uid, netns):
    """Require a complete, contiguous stream at each sampling barrier."""
    events = []
    for seq, event in _decode(path, uid, netns):
        if seq != len(events) + 1:
            raise TraceError('sequence')
        events.append(event)
    return events


def read_rejected(path, uid, netns):
    """Audit an already stopped omission trial. Never fill in the missing row."""
    events = []
    missing_index = None
    for seq, event in _decode(path, uid, netns):
        if not events and event[2:] != ('START', 0):
            raise TraceError('start')
        expected = len(events) + 1 + int(missing_index is not None)
        if seq > _MAX_ROWS:
            raise TraceError('limit')
        if seq != expected:
            if not events or missing_index is not None or seq != expected + 1:
                raise TraceError('sequence')
            missing_index = len(events)
        events.append(event)
    if missing_index is None:
        raise TraceError('sequence')
    return events, missing_index


def validate_tree(events, final):
    """Children can outlive their parent. DONE must account for all of them."""
    if not events or events[0][2:] != ('START', 0):
        raise TraceError('start')
    root = events[0][1]
    seen = {root}
    live = {root}
    for pos, (_, pid, tag, value) in enumerate(events[1:], 1):
        if tag == 'DONE':
            if not final or pos != len(events) - 1 or pid != root or live or value != len(seen):
                raise TraceError('done')
            return
        if tag == 'START' or pid not in live:
            raise TraceError('task')
        if tag in ('FORK', 'THREAD'):
            if value <= 0 or value in seen:
                raise TraceError('child')
            seen.add(value)
            live.add(value)
        elif tag == 'EXIT':
            if not 0 <= value <= 255:
                raise TraceError('exit')
            live.remove(pid)
    if final or root not in live:
        raise TraceError('incomplete')
