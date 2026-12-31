"""Stop-path checks, never a fallback for an unsuccessful measurement."""
from measurement_evidence import require
from trace_stream import TraceError, read_rejected, validate_tree
from role_trace import FAULTS, ROLES, verify_role
from calibration import boundary
from driver_io import send, line, expect, finish


def close_ungranted(trial, verify):
    # The broker is already waiting for its one grant. An invalid command
    # terminates it without issuing any network permission. Peers observe EOF.
    require(trial.stopped and not trial.grants and not trial.handoff, 'stop state')
    require(trial.broker.stdin.write(b'X') == 1, 'stop broker')
    for uid, code in [(12001,78), (12002,0), (12003,75), (12004,78)]:
        proc = trial.roles[uid]
        got = proc.wait(timeout=8)
        require(got == code and not proc.stdout.read(1), f'stop role {uid} code={got}')
    if verify:
        trial.watch.check_all(trial, 1, final=True)
    require(trial.counters() == trial.before, 'ungranted traffic')


def stopped_trace(trial, mode):
    if mode == 'duplicate':
        trial.watch.open(trial)
        trial.watch.duplicate(trial)
        checks = 1
    else:
        require(mode == 'missing_trace', 'fault mode')
        try:
            trial.begin(mode)
        except TraceError as exc:
            require(str(exc) == 'sequence' and trial.stopped and
                    list(trial.watch.snapshots) == [12001,12002], 'unrelated trace failure')
        else:
            raise RuntimeError('missing child record accepted')
        close_ungranted(trial, False)
        audit_rejection(trial, mode)
        checks = 2
    finish_ungranted(trial, checks)
    print(f'WATCH_STOP_PASS case={mode} grants=0 packets=0 valid_get=0 released_results=0 retries=0')


def finish_ungranted(trial, checks):
    require(trial.stopped and not trial.grants and not trial.handoff and
            trial.counters() == trial.before, 'work after rejection')
    trial.owner('touch', '/tmp/key-owner/idle')
    expect(trial.server, 'ORIGIN_EMPTY tcp=0 tls=0 valid_get=0')
    finish(trial.server, 'idle server')
    trial.verify_canary(checks)
    boundary(trial, 'post', False, send, line)
    send(trial.sensor, b'F')
    expect(trial.sensor, 'METER_EMPTY packets=0 rx=0 tx=0 drops=0')
    finish(trial.sensor, 'empty meter')
    trial.finish_canary()


def audit_rejection(trial, mode):
    """Check all exits after a latched failure. No gap is filled or authorized."""
    require(trial.stopped and not trial.watch.complete, 'not rejected')
    broken = FAULTS[mode][0]
    rounds = {'missing_trace':1, 'missing_mid':2, 'missing_end':3}[mode]
    total = set()
    for uid in ROLES:
        role = trial.roles[uid]
        require(role.poll() is not None, 'unfinished role')
        if uid != broken:
            events = trial.watch.read(uid)
            verify_role(events, uid, rounds, bool(trial.grants), True, role.returncode,
                        trial.received)
        elif mode == 'missing_end':
            events = trial.watch.read(uid)
            require(events[-1][2:] == ('EXIT', 0) and all(t != 'DONE' for _, _, t, _ in events),
                    'unexpected final evidence')
        else:
            events, gap = read_rejected(trial.watch.path/str(uid), uid, trial.watch.namespace, trial.watch.cgroup)
            old = trial.watch.snapshots.get(uid)
            require(old is None or events.extends(old), 'changed rejected history')
            validate_tree(events, True)
            if mode == 'missing_trace':
                require(gap == 3 and events[2][2:] == ('CHILD_TCP', 0) and
                        events[gap][2:] == ('EXIT', 0) and events[2][1] == events[gap][1],
                        'wrong child loss')
            else:
                require(events[gap][2:] == ('WIRE_END', 0) and events[gap][1]==events[0][1]
                        and all(t != 'WIRE_CLOSE' for _, _, t, _ in events), 'wrong close loss')
        # Check actual closures even when a summary or one network event is absent.
        live = set()
        for _, pid, tag, v in events:
            if tag == 'DONE':
                continue
            if tag != 'START':
                require(pid in live, 'untracked task')
            if tag in ('START', 'FORK', 'THREAD'):
                new = pid if tag=='START' else v
                require(new not in total, 'reused task')
                live.add(new)
                total.add(new)
            if tag == 'EXIT':
                require(v == role.returncode if pid==events[0][1] else v in (0,role.returncode),
                        'unrelated exit')
                live.remove(pid)
        require(not live, 'missing task exit')
    print(f'REJECTED_TREE case={mode} roles=4 exits={len(total)} missing=1 result=withheld')
