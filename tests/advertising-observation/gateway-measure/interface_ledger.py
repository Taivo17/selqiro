"""Independent, per-link readings inside one offline network namespace."""
import re
from typing import NamedTuple


# Read both inventories in a single exec at a quiescent barrier. No names,
# addresses, raw output or exception values go to the public log.
COLLECT = r'''
export LC_ALL=C
cat /proc/net/dev
printf 'SYSFS\n'
for d in /sys/class/net/*; do
    test -d "$d"
    printf '%s' "$(basename "$d")"
    for field in ifindex iflink statistics/rx_bytes statistics/rx_packets statistics/tx_bytes statistics/tx_packets; do
        read -r value < "$d/$field"
        printf ' %s' "$value"
    done
    printf '\n'
done
'''
HEADERS = (['Inter-|', 'Receive', '|', 'Transmit'],
           'face |bytes packets errs drop fifo frame compressed multicast|bytes packets errs drop fifo colls carrier compressed'.split())
DATA = (0, 1, 8, 9)


class Link(NamedTuple):
    index: int
    peer: int
    counters: tuple


class InterfaceStop(RuntimeError):
    """Fixed reason only. A later successful read cannot undo a failure."""


def check(ok, reason):
    if not ok:
        raise InterfaceStop(reason)


def numbers(values, count):
    check(len(values) == count and all(re.fullmatch(r'0|[1-9][0-9]{0,19}', v)
                                      for v in values), 'format')
    parsed = tuple(map(int, values))
    check(max(parsed) < 2**64, 'overflow')
    return parsed


def decode(raw):
    parts = raw.split('\nSYSFS\n')
    check(len(parts) == 2, 'missing')
    rows = parts[0].splitlines()
    check(tuple(row.split() for row in rows[:2]) == HEADERS, 'header')
    proc, links, indices = {}, {}, set()
    for row in rows[2:]:
        name, sep, values = row.strip().partition(':')
        check(sep and re.fullmatch(r'[A-Za-z0-9_.-]{1,15}', name) and name not in proc, 'format')
        proc[name] = numbers(values.split(), 16)
    for row in parts[1].splitlines():
        fields = row.split()
        check(fields and fields[0] not in links, 'format')
        name = fields[0]
        index, peer, *totals = numbers(fields[1:], 6)
        check(0 < index < 2**31 and 0 < peer < 2**31 and index not in indices, 'identity')
        indices.add(index)
        check(name in proc, 'missing')
        check(totals == [proc[name][i] for i in DATA], 'conflict')
        links[name] = Link(index, peer, proc[name])
    check(links and links.keys() == proc.keys(), 'missing')
    return links


def compare(previous, current, expected, active):
    check(expected <= current.keys(), 'missing')
    check(current.keys() == expected, 'unexpected')
    if previous is not None:
        check(previous.keys() == expected, 'missing')
        for name, link in current.items():
            prior = previous[name]
            check(link[:2] == prior[:2], 'identity')
            check(all(a >= b for a, b in zip(link.counters, prior.counters)), 'reset')
    for name, link in current.items():
        values = link.counters
        check(not any(n for i, n in enumerate(values) if i not in DATA), 'loss')
        if name == 'lo':
            check(link.index == link.peer and values[:2] == values[8:10], 'loopback')
        if previous is None:
            continue
        old = previous[name].counters
        if name != active:
            check(values == old, 'traffic')
        else:
            # Packet deltas are also reconciled against the independent sensor
            # and socket statistics. A byte-only change cannot hide behind them.
            check((values[0] == old[0]) == (values[1] == old[1]), 'traffic')


class Inventory:
    def __init__(self, owner, names=('lo',), active='lo'):
        self.owner = owner
        self.names = frozenset(names)
        self.active = active
        check('lo' in self.names and len(self.names) == len(names)
              and active in (None, 'lo'), 'policy')
        self.last = None
        self.samples = 0
        self.failed = False

    def collect(self):
        return decode(self.owner('/bin/sh', '-eu', '-c', COLLECT))

    def read(self):
        check(not self.failed, 'stopped')
        try:
            current = self.collect()
            compare(self.last, current, self.names, self.active)
            self.last = current
            self.samples += 1
            return list(current['lo'].counters)
        except Exception:
            self.failed = True
            raise
