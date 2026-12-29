"""Stop-path checks, never a fallback for an unsuccessful measurement."""
from measurement_evidence import require
from trace_stream import TraceError
from calibration import boundary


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


def stopped_trace(trial, mode, send, line, expect, finish):
    if mode == 'duplicate':
        trial.watch.open(trial)
        trial.watch.duplicate(trial)
        checks = 1
    else:
        require(mode == 'missing_trace', 'fault mode')
        try:
            trial.begin(omit=True)
        except TraceError as exc:
            require(str(exc) == 'sequence' and trial.stopped and
                    list(trial.watch.snapshots) == [12001,12002], 'unrelated trace failure')
        else:
            raise RuntimeError('missing child record accepted')
        close_ungranted(trial, False)
        checks = 2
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
    print(f'WATCH_STOP_PASS case={mode} grants=0 packets=0 valid_get=0 released_results=0 retries=0')
