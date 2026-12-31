"""Bounded snapshots of one supervisor's event stream, read on the host."""
import os
import re
import stat


class TraceError(RuntimeError):
    """Only fixed error keys may be exported. Never include a trace row."""


_ROW = re.compile(rb'([1-9][0-9]*) ([1-9][0-9]*) ([1-9][0-9]*) ([1-9][0-9]*) '
                  rb'([1-9][0-9]*) ([1-9][0-9]*) ([1-9][0-9]*) (0|[1-9][0-9]*) '
                  rb'([A-Z_]+) (0|[1-9][0-9]*)\n')
_MAX_ROWS = 8192
_MAX_BYTES = 160
TRACE_LIMIT = _MAX_ROWS * _MAX_BYTES


class Snapshot(list):
    # Existing role policy consumes four-tuples. Keep their verified task
    # identities alongside them so an earlier prefix cannot be relabelled.
    def __init__(self):
        super().__init__()
        self.births = {}

    def extends(self, old):
        return (self[:len(old)] == old and
                all(self.births.get(pid) == value for pid, value in old.births.items()))


def _bind(births, pid, birth, group, child_birth, tag, value, expected):
    if not (0 < group < 2**64 and group == expected):
        raise TraceError('cgroup')
    if not (1 < pid < 2**31 and 0 < birth < 2**64):
        raise TraceError('birth')
    if not births and tag == 'START':
        births[pid] = birth
    if births.get(pid) != birth:
        raise TraceError('birth')
    if tag in ('FORK', 'THREAD'):
        if not (1 < value < 2**31 and value not in births and birth <= child_birth < 2**64):
            raise TraceError('child birth')
        births[value] = child_birth
    elif child_birth:
        raise TraceError('child birth')


def _decode(path, uid, netns, cgroup, births=None):
    if births is None:
        births = {}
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
                seq, when, namespace, owner, pid, birth, group, spawned, tag, value = match.groups()
                if int(when) < last_time:
                    raise TraceError('timestamp')
                if namespace.decode('ascii') != str(netns):
                    raise TraceError('namespace')
                if owner.decode('ascii') != str(uid):
                    raise TraceError('uid')
                last_time = int(when)
                event = (last_time, int(pid), tag.decode('ascii'), int(value))
                _bind(births, event[1], int(birth), int(group), int(spawned), event[2], event[3], cgroup)
                yield int(seq), event
    except OSError:
        raise TraceError('source') from None
    if not count:
        raise TraceError('missing')


def read_events(path, uid, netns, cgroup):
    """Require a complete, contiguous stream at each sampling barrier."""
    events = Snapshot()
    for seq, event in _decode(path, uid, netns, cgroup, events.births):
        if seq != len(events) + 1:
            raise TraceError('sequence')
        events.append(event)
    return events


def read_rejected(path, uid, netns, cgroup):
    """Audit an already stopped omission trial. Never fill in the missing row."""
    events = Snapshot()
    missing_index = None
    for seq, event in _decode(path, uid, netns, cgroup, events.births):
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
