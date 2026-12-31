"""Join private packet counts to live socket owners in the offline test only."""
import re
from typing import NamedTuple

from driver_io import line

ORIGIN = 18443
CLIENT, SERVER = 19473, 18447
CONTROL = 12012


class Unbound(RuntimeError):
    """Fixed reasons. No raw fields or socket identifiers in diagnostics."""


def check(ok, reason):
    if not ok:
        raise Unbound(reason)


class Process(NamedTuple):
    namespace: int
    group: int
    birth: int
    client: int
    server: int


class Socket(NamedTuple):
    local: int
    remote: int
    uid: int
    inode: int


class Evidence(NamedTuple):
    helper: Process
    sockets: tuple


class Reference(NamedTuple):
    namespace: int
    index: int
    group: int
    roots: tuple
    client: int


def reference(t, client):
    watch = t.watch
    check(watch.roots_verified and t.grants == 1 and tuple(t.roles) == (12001,12002,12003,12004),
          'roles')
    # check_all has already verified the sole ALLOW and the descriptor transfer,
    # including the broker and gateway's matching kernel socket cookie.
    roots = []
    for uid in t.roles:
        stream = watch.snapshots[uid]
        pid = stream[0][1]
        roots.append((uid, pid, stream.births[pid]))
    check(all(pid > 1 and birth > 0 for _, pid, birth in roots)
          and len({pid for _, pid, _ in roots}) == 4, 'roots')
    check(1023 < client <= 65535 and client not in (ORIGIN, CLIENT, SERVER), 'port')
    return Reference(watch.namespace, t.interfaces.last['lo'].index, watch.cgroup,
                     tuple(roots), client)


def tcp(table):
    rows = table.splitlines()
    check(rows and rows[0].split()[:4] == ['sl','local_address','rem_address','st'], 'table')
    result = []
    for row in rows[1:]:
        fields = row.split()
        check(len(fields) >= 10, 'table')
        if fields[3] in ('0A','06'):  # Listeners and expired control endpoints.
            continue
        check(fields[3] == '01', 'state')
        check(all(re.fullmatch(r'0100007F:[0-9A-F]{4}', addr) for addr in fields[1:3]),
              'endpoint')
        check(all(re.fullmatch('[1-9][0-9]{0,19}', fields[k]) for k in (7,9)), 'owner')
        result.append(Socket(int(fields[1][-4:],16), int(fields[2][-4:],16),
                             int(fields[7]), int(fields[9])))
    return tuple(sorted(result))


def bind(ref, evidence):
    helper, sockets = evidence
    check(helper and len(sockets) >= 4, 'missing')
    check(0 < helper.group < 2**64 and helper.group != ref.group, 'group')
    check(helper.namespace == ref.namespace and 0 < helper.birth < 2**64, 'process')
    # The opener created the gateway socket. The locked gateway now holds it.
    expected = {(ref.client,ORIGIN):12002, (ORIGIN,ref.client):12010,
                (CLIENT,SERVER):CONTROL, (SERVER,CLIENT):CONTROL}
    check(len(sockets) == 4 and len({s.inode for s in sockets}) == 4 and
          all(0 < s.inode < 2**64 for s in sockets), 'duplicate')
    check({(s.local,s.remote):s.uid for s in sockets} == expected, 'owner')
    actual = {s.local:s.inode for s in sockets}
    check((actual[CLIENT],actual[SERVER]) == (helper.client,helper.server), 'descriptor')


def split(row, seq, ref, sample):
    match = re.fullmatch(r'SPLIT ' + str(seq) + r'((?: [1-9][0-9]{0,19}){9})', row)
    check(match, 'receipt')
    ns, index, client, origin, left, right, gateway, management, total = map(int, match[1].split())
    check((ns,index,client,origin,left,right) ==
          (ref.namespace,ref.index,ref.client,ORIGIN,CLIENT,SERVER), 'mapping')
    check(3 < gateway and 5 <= management <= 32 and gateway+management == total <= 2048
          and (total,total) == sample, 'packets')
    return gateway, management, total


class Attribution:
    def __init__(self):
        self.ref = self.first = self.second = self.counts = None
        self.rejected = self.confirmed = self.audited = False

    def observe(self, trial, evidence):
        bind(self.ref, evidence)
        check(reference(trial,self.ref.client) == self.ref, 'roles')
        if self.first is None:
            self.first = evidence
        else:
            check(self.second is None and self.first == evidence, 'changed')
            self.second = evidence

    def evidence(self):
        return self.second

    def verify(self, t, *, final=False):
        try:
            check(not self.audited and final == (self.counts is not None), 'order')
            row = line(t.sensor, 'private split', 2)
            result = split(row, t.sequence, self.ref, t.sample)
            if final:
                check(self.counts == result and t.watch.complete, 'changed')
                self.audited = True
                # A cancelled trial may consume the last counts for teardown only.
                if self.rejected:
                    check(t.stopped and t.cancelled and not t.handoff, 'revived')
                    return
            else:
                self.counts = result
            check(not t.stopped and not self.rejected and t.handoff == final, 'order')
            check(reference(t,self.ref.client) == self.ref, 'roles')
            current = self.evidence()
            check(self.first and current, 'missing')
            bind(self.ref,current)
            check(current == self.first, 'changed')
            self.confirmed = final
        except Exception:
            self.rejected = t.stopped = True
            raise
