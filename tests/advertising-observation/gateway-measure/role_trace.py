"""Independent per-role checks. Only fixed labels and aggregate counts can leave the host."""
import re
from collections import Counter

from trace_stream import TRACE_LIMIT, read_events, validate_tree, TraceError
from measurement_evidence import require
from c2_cases import PRECHECK
from runtime_rights import RightsError, verify_roles

ROLES = (12001, 12002, 12003, 12004)
HANDOFF_EXITS = {12001:137, 12002:0, 12003:78, 12004:78}
PENDING_EXITS = {12001:78, 12002:0, 12003:137, 12004:79}
FAULTS = {'missing_trace':(12003, 'omit'), 'missing_mid':(12003, 'omit_close'),
          'missing_end':(12004, 'omit_end')}


def check(ok, reason):
    if not ok:
        raise TraceError(reason)


def verify_role(events, uid, rounds, granted, final, code, received, rejected=None, in_transfer=False):
    validate_tree(events, final)
    root = events[0][1]
    forks = [value for _, pid, tag, value in events if tag == 'FORK' and pid == root]
    check(len(forks) == 1, 'child count')
    probe = forks[0]
    child_events = [(tag, v) for _, pid, tag, v in events if pid == probe]
    check([(i,pid,v) for i,(_,pid,tag,v) in enumerate(events) if tag=='INHERIT']
          == [(1,root,0),(3,probe,0)] and events[2][1:]==(root,'FORK',probe), 'inheritance')
    check(child_events == [('INHERIT', 0), ('CHILD_TCP', 0), ('PROBE', 13), ('EXIT', 0)], 'child probe')
    check(sum(tag == 'FORK' for _, _, tag, _ in events) == 1, 'foreign fork')
    check(any(tag == 'THREAD' for _, _, tag, _ in events), 'missing Node threads')
    if final:
        check([v for _, pid, tag, v in events if tag == 'EXIT' and pid == root] == [code],
              'different process exit')
        check(all(v in (0, code) for _, pid, tag, v in events if tag == 'EXIT' and pid != root),
              'thread exit')

    stream = [(tag, v) for _, pid, tag, v in events if pid == root]
    tags = Counter(tag for tag, _ in stream)
    def values(name):
        return [v for tag, v in stream if tag == name]

    # Fixed join channels plus the denied database connection, before exec.
    check(values('EXEC') == [0] * (3 if uid == 12002 else 2) and values('DB') == [0], 'startup')
    check(values('BIND') == {12001:[1, 2], 12003:[3]}.get(uid, []), 'server channels')
    check(values('LISTEN') == values('ACCEPT') == [0] * tags['BIND'], 'channel setup')
    check(values('IPC') == {12002:[1], 12003:[2], 12004:[3]}.get(uid, []), 'client channels')
    check(all(v in values('IPC') for v in values('RETRY')) and tags['RETRY'] <= 500, 'ipc retry')
    check(tags['LOCAL'] == 1 + tags['BIND'] + tags['IPC'] + tags['RETRY'] +
          values('LOCAL').count(1), 'unix sockets')
    if rejected is not None:
        check(rejected in PRECHECK and uid == 12003 and not granted and final
              and code == 78 and rounds == 1 and not received, 'wrong rejection path')
    before_install = rejected in ('missing_guard', 'bad_env')
    checks = 0 if before_install else rounds+1
    check(values('GUARD') == ([42, 49, 50, 46, 47] if not before_install and uid in (12001, 12003) else []),
          'guard checks')
    check(values('V_SIX') == ([] if before_install else [1]), 'ipv6')
    if uid == 12002:
        check(values('UDP') == [1] * (1 + int(granted)), 'udp denials')
        check(values('TCP') == [0] * (8 if granted else 0), 'opener sockets')
        check(values('DENY') == (list(range(1, 8)) if granted else []) and
              values('ALLOW') == ([8] if granted else []), 'opener connections')
        plan = [(tag, v) for tag, v in stream if tag in ('UDP', 'DENY', 'ALLOW')]
        target = [('UDP', 1)]
        if granted:
            target += [('DENY', i) for i in range(1, 6)] + [('UDP', 1), ('DENY', 6),
                                                           ('DENY', 7), ('ALLOW', 8)]
        check(plan == target, 'opener order')
    else:
        check(values('TCP') == values('UDP') == [1] * checks, 'locked socket checks')
        check(not tags['ALLOW'] and not tags['DENY'], 'unexpected attempt')
    check(values('LOCAL').count(1) == checks, 'unix denials')

    if uid in (12001, 12002):
        check(1 in values('CONTROL') or (uid==12002 and not granted), 'missing control')
    else:
        check(not tags['CONTROL'], 'unexpected control')
    check(values('SEND') == ({12001:[4], 12002:[3]}.get(uid, []) if granted else []),
          'descriptor send')
    check(values('RECEIVE') == ([1] if granted and uid == 12003 else
                                [0] if final and not granted and uid == 12003 and not rejected else []),
          'descriptor receive')
    check(values('COOKIE') == ([0] if granted and uid in (12001, 12003) else []), 'socket identity')
    if in_transfer:
        # The gateway has accepted the descriptor but not the instruction
        # to start TLS. Kernel teardown on exit closes the descriptor.
        check(granted and not received and rounds == 1 and rejected is None
              and (not final or code == HANDOFF_EXITS[uid]), 'wrong transfer stop')
    if uid == 12003 and granted and not in_transfer:
        check(tags['WIRE_TX'] and tags['WIRE_RX'], 'missing TLS traffic')
    else:
        check(not tags['WIRE_TX'] and not tags['WIRE_RX'], 'misattributed TLS')
    closed = [0] if uid == 12003 and received else []
    check(values('WIRE_CLOSE') == values('WIRE_END') == closed, 'wire lifetime')
    legal = {'START','INHERIT','FORK','THREAD','EXIT','DONE','EXEC','CHILD_TCP','PROBE','DB',
             'IPC','BIND','LISTEN','ACCEPT','RETRY','LOCAL','TCP','UDP','V_SIX','GUARD',
             'DENY','ALLOW','SEND','RECEIVE','COOKIE','CONTROL','WIRE_RX','WIRE_TX','WIRE_CLOSE','WIRE_END','RING'}
    for _, pid, tag, v in events:
        check(tag in legal, 'unexplained event')
        check(pid == root or tag in ('THREAD','EXIT','RING') or
              (pid == probe and tag in ('INHERIT','CHILD_TCP','PROBE')), 'unexpected descendant traffic')
    return root


class Observation:
    def __init__(self, path):
        self.path = path
        self.snapshots = {}
        self.complete = False
        self.roots_verified = False

    def open(self, trial):
        try:
            ns = trial.owner('readlink', '/proc/self/ns/net')
            check(re.fullmatch(r'net:\[([1-9]\d*)\]', ns), 'network namespace')
            self.namespace = int(ns[5:-1])
            # Independently pin the target container's unified, private root.
            group = trial.owner('stat', '-c', '%i', '/sys/fs/cgroup')
            check(trial.owner('cat', '/proc/self/cgroup') == '0::/' and
                  re.fullmatch('[1-9][0-9]{0,19}', group) and int(group) < 2**64, 'cgroup')
            self.cgroup = int(group)
        except Exception:
            trial.stopped = True
            raise TraceError('identity reference') from None

    def launch(self, trial, uid, action):
        with (self.path/str(uid)).open('xb') as err:
            return trial.process(uid, '/opt/watch', action, err=err)

    def read(self, uid):
        path = self.path/str(uid)
        # Report only the supervisor's fixed failure location, never raw input.
        if path.stat().st_size < TRACE_LIMIT:
            failure = re.search(rb'^WATCH_STOP (\d{5}) (\d{1,4})$', path.read_bytes(), re.M)
            if failure and int(failure[1]) == uid:
                raise TraceError('observer stopped at check '+failure[2].decode())
        events = read_events(path, uid, self.namespace, self.cgroup)
        old = self.snapshots.get(uid)
        check(old is None or events.extends(old), 'changed history')
        self.snapshots[uid] = events
        return events

    def verify_roots(self, trial, roots):
        # A separate, non-role reader sees the four live roots at the first
        # barrier. Only numeric ticks leave this command, never process names.
        files = [f'/proc/{roots[uid]}/{field}' for uid in ROLES for field in ('stat','cgroup')]
        script = r"""
            FNR != 1 {exit 1}
            NR % 2 {
                if (!sub(/^.*[)] /,"") || $20 !~ /^[1-9][0-9]*$/) exit 1
                print $20
                next
            }
            $0 != "0::/" {exit 1}
            END {if (NR != 8) exit 1}
        """
        ticks = trial.owner('awk', script, *files).splitlines()
        check(ticks == [str(self.snapshots[uid].births[roots[uid]]) for uid in ROLES], 'birth')
        verify_roles(trial, roots)
        self.roots_verified = True

    def identity_counts(self):
        check(self.complete and self.roots_verified, 'incomplete identity')
        tasks = sum(len(events.births) for events in self.snapshots.values())
        lifecycle = {'START','INHERIT','FORK','THREAD','EXIT','DONE','EXEC'}
        events = sum(tag not in lifecycle for stream in self.snapshots.values()
                     for _, _, tag, _ in stream)
        check(tasks >= 12 and events >= 8, 'identity coverage')
        return tasks, events

    def check_all(self, trial, rounds, final=False, rejected=None, *, in_transfer=False):
        roots, tasks, counts = {}, set(), Counter()
        uid = 0
        try:
            check(not self.complete and tuple(trial.roles) == ROLES, 'role set')
            for uid in ROLES:
                events = self.read(uid)
                process = trial.roles[uid]
                check((process.poll() is not None) == final, 'observer lifetime')
                roots[uid] = verify_role(events, uid, rounds, bool(trial.grants),
                                         final, process.returncode, trial.received or trial.tls_rejected,
                                         rejected if uid == 12003 else None, in_transfer)
                ids = {roots[uid]} | {v for _, _, tag, v in events if tag in ('FORK','THREAD')}
                check(ids == set(events.births), 'birth')
                check(tasks.isdisjoint(ids), 'reused task id')
                tasks |= ids
                counts.update(tag for _, _, tag, _ in events)
            if not final and not trial.grants:
                self.verify_roots(trial, roots)
            if trial.grants:
                # The sender's syscall may return after its peer wakes. The
                # connected socket must exist before either cookie is read.
                opened, = [t for t, _, tag, _ in self.snapshots[12002] if tag=='ALLOW']
                check(all(t >= opened for uid in (12001, 12003)
                          for t, _, tag, _ in self.snapshots[uid] if tag=='COOKIE'), 'handoff time')
            trial.gateway_pid = str(roots[12003])
        except RightsError:
            trial.stopped = True
            raise
        except TraceError as exc:
            trial.stopped = True
            print(f'WATCH_REJECT uid={uid} reason={exc}', flush=True)
            raise
        except Exception:
            trial.stopped = True
            raise TraceError('observation unavailable') from None
        if final:
            self.complete = True
            print(f'TREE_PASS roots=4 children=4 threads={counts["THREAD"]} '
                  f'exits={counts["EXIT"]} child_denied=4 gaps=0')
            if trial.grants:
                print('TRACE_PASS tcp_attempts=8 denied=7 errno=EACCES allowed=1 '
                      'dns_tcp=53 dns_udp_socket=EPERM metadata_tcp=80,18443')
                print('TRANSFER_PASS opener_rights=1 broker_forward=1 gateway_receive=1 '
                      f'cookie_checks=2 tls_directions={0 if in_transfer else 2}')
        else:
            print(f'WATCH_PASS rounds={rounds} roles=4 child_denied=4 grants={trial.grants}')

    def duplicate(self, trial):
        # The real observer sees the second connect before dispatch and the
        # controlled child must be terminated before the role's first exec.
        proc = self.launch(trial, 12004, 'duplicate')
        trial.roles = {12004:proc}
        rc = proc.wait(timeout=8)
        trial.stopped = True
        require(rc == 87 and not proc.stdout.read(1), 'duplicate did not stop')
        events = self.read(12004)
        validate_tree(events, True)
        root, child = events[0][1], events[2][3]
        check([(pid, tag, v) for _, pid, tag, v in events] == [
            (root,'START',0), (root,'INHERIT',0), (root,'FORK',child),
            (child,'INHERIT',0), (child,'CHILD_TCP',0),
            (child,'PROBE',13), (child,'UNEXPECTED',2), (child,'EXIT',137),
            (root,'EXIT',87), (root,'DONE',2)], 'unexpected stop reason')


def diagnose(path):
    # No raw stderr in Actions. Limit this to known counters and check numbers.
    for uid in ROLES:
        p = path/str(uid)
        if not p.exists() or p.stat().st_size>TRACE_LIMIT:
            continue
        data = p.read_bytes()
        stop = re.search(rb'^WATCH_STOP (\d{5}) (\d{1,4})$', data, re.M)
        reason = int(stop[2]) if stop and int(stop[1]) == uid else 0
        counts = Counter(re.findall(rb' ([A-Z_]+) \d+$', data, re.M))
        allowed = 'START INHERIT EXEC THREAD FORK PROBE EXIT DONE LOCAL TCP UDP V_SIX GUARD DB DENY ALLOW SEND RECEIVE COOKIE WIRE_RX WIRE_TX'
        summary = ' '.join(f'{key}={counts[key.encode()]}' for key in allowed.split())
        print(f'WATCH_DIAGNOSTIC role={uid} check={reason} {summary}', flush=True)
