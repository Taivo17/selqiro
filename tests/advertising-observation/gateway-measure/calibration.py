"""Independent loopback checks before the first role and after the last one."""
import re
import select
import subprocess as sp

from measurement_evidence import require


class MissingReceipt(Exception):
    """The observer reached its sampling barrier but did not deliver the count."""


def _probe(trial, phase):
    # A disposable uid, never a gateway uid. Only connect calls are traced.
    res = sp.run(['docker', 'exec', '--user', '12012:12012', trial.cid,
                  '/usr/bin/env', '-i', 'LANG=C', 'TZ=UTC', '/usr/bin/strace',
                  '-qq', '-e', 'trace=connect', '--', '/opt/calibration', phase],
                 capture_output=True, timeout=9)
    require(res.returncode == 0, 'control process')
    return res.stdout.decode('ascii'), res.stderr.decode('ascii')


def _connect_calls(trace):
    calls = []
    for row in trace.splitlines():
        m = re.fullmatch(r'connect\(\d+, \{sa_family=AF_INET, sin_port=htons\((\d+)\), '
                         r'sin_addr=inet_addr\("(127\.0\.0\.[12])"\)\}, 16\)\s+= '
                         r'(0|-1 EACCES \(Permission denied\))', row)
        require(m, 'unrecognized control trace')
        calls.append(m.groups())
    return calls


def stray(trial):
    """Make exactly one unrelated loopback connection outside the calibration pair."""
    probe, trace = _probe(trial, 'stray')
    require(probe == 'PROBE stray accepted=1 denied=0 bytes=0\n', 'stray probe evidence')
    require(_connect_calls(trace) == [('18446', '127.0.0.1', '0')], 'stray connection')


def check_trace(phase, probe, trace):
    require(phase in ('pre', 'post') and
            probe == f'PROBE {phase} accepted=1 denied=1 bytes=0\n', 'probe evidence')
    port = '18444' if phase == 'pre' else '18445'
    calls = _connect_calls(trace)
    require(calls == [('18443', '127.0.0.2', '-1 EACCES (Permission denied)'),
                      (port, '127.0.0.1', '0')], 'control attempt order')


def check_receipt(phase, row, before, after):
    require(phase in ('pre', 'post'), 'control phase')
    m = re.fullmatch(rf'CAL {phase} syn=1 reply=1 packets=([1-9]\d*) kernel=\1 '
                     r'rx=\1 tx=\1 drops=0 synthetic_local=1 synthetic_rx=1 synthetic_tx=1', row)
    require(m and 5 <= int(m[1]) <= 32, 'control packet evidence')
    require(len(before) == len(after) == 16 and
            all(before[k] == after[k] == 0 for k in (2, 3, 10, 11)), 'control loss')
    require(after[1]-before[1] == after[9]-before[9] == int(m[1]), 'control interface')
    return int(m[1])


def measure(trial, phase, omit, send, line):
    """No role, grant or GET is used to generate a calibration pair."""
    pre = phase == 'pre'
    require(phase in ('pre', 'post') and trial.boundaries == ([] if pre else ['pre']),
            'control order')
    sensor = trial.sensor
    if pre:
        require(not trial.grants and not hasattr(trial, 'roles'), 'late start control')
    else:
        # The post-control cannot revive a stopped trial. An empty interval
        # is valid only for a trial that was stopped before the grant.
        empty = trial.grants == 0 and trial.stopped and not omit
        require((trial.grants == 1 or empty) and
                all(p.poll() is not None for p in trial.roles.values()) and
                trial.server.poll() == 0, 'work not finished')
        send(sensor, b'N' if empty else b'E')
        require(line(sensor, 'work boundary') == 'POST_READY', 'end barrier')
    before = trial.counters()
    check_trace(phase, *_probe(trial, phase))
    command = b'B' if pre else b'Z'
    send(sensor, command.lower() if omit else command)
    require(line(sensor, 'probe barrier') == f'SAMPLED {phase}', 'missing probe barrier')
    # The barrier and the trace are not a measurement receipt.
    if not select.select([sensor.stdout], [], [], 2)[0]:
        raise MissingReceipt(phase)
    row = line(sensor, 'control count', 2)
    after = trial.counters()
    packets = check_receipt(phase, row, before, after)
    require(sensor.poll() is None, 'lost control sensor')
    trial.boundaries.append(phase)
    print(f'CAL_PASS phase={phase} allowed=1 denied=1 error=EACCES '
          f'packets={packets} forbidden=0 drops=0 synthetic_local=1 synthetic_rx=1 synthetic_tx=1')
    return after


def boundary(trial, phase, omit, send, line):
    try:
        return measure(trial, phase, omit, send, line)
    except Exception:
        trial.stopped = True
        raise


def verify_missing(trial, phase, send):
    """Only the deliberate timeout at the requested barrier qualifies."""
    pre = phase == 'pre'
    require(trial.stopped and trial.sensor.poll() is None and
            trial.boundaries == ([] if pre else ['pre']), 'control failure state')
    send(trial.sensor, b'X')
    require(trial.sensor.wait(timeout=6) == 72 and not trial.sensor.stdout.read(1),
            'unexpected control response')
    if pre:
        require(trial.grants == 0 and not hasattr(trial, 'roles') and
                trial.server.poll() is None and not trial.handoff, 'work started')
        trial.owner('test', '!', '-e', '/tmp/key-owner/request')
        trial.verify_canary(1)
    else:
        require(phase == 'post' and trial.origin_verified and trial.grants == 1 and trial.handoff and
                trial.sample and trial.sample[0] == trial.sample[1], 'incomplete work')
    trial.finish_canary()
    print(f'CAL_STOP phase={phase} missing=1 grants={trial.grants} '
          f'valid_get={int(trial.origin_verified)} released_results=0 retries=0')
