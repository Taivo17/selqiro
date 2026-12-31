"""Close the work interval after all role exits, before the post-control."""
import re

from calibration import boundary, stray
from driver_io import expect, line, send
from measurement_evidence import require, snapshot
from redirect_cases import REDIRECTS, REDIRECT_EXITS
from c2_cases import TLS_ERRORS, TLS_EXITS
from role_trace import HANDOFF_EXITS, PENDING_EXITS


FAULTS = {'reset': 'counter-reset', 'unattributed': 'unattributed'}


class RejectedLedger(Exception):
    """Precisely measured failure. Missing evidence is a separate hard error."""


def reconcile(record, sequence, sample, before, after):
    """Judge the evidence without knowing which trial the caller is running."""
    m = re.fullmatch(rf'LEDGER {sequence} packets=(0|[1-9]\d*) kernel=([1-9]\d*) '
                     r'rx=([1-9]\d*) tx=([1-9]\d*) drops=0 extra=(0|[1-9]\d*) '
                     r'syn=(0|[1-9]\d*) reply=(0|[1-9]\d*)', record)
    require(m and len(before) == len(after) == 16, 'missing work ledger')
    counted, kernel, rx, tx, extra, syn, reply = map(int, m.groups())
    floor, prior = sample
    require(3 < floor == prior <= 2048 and all(before[i] == after[i] == 0
            for i in (2, 3, 10, 11)), 'invalid work baseline')
    require(kernel == rx == tx == after[1]-before[1] == after[9]-before[9]
            and floor + extra == kernel <= 2048, 'inconsistent work interval')
    if counted < floor:
        require(counted == extra == syn == reply == 0, 'partial or mixed counter loss')
        raise RejectedLedger('counter-reset')
    require(counted == kernel, 'final count mismatch')
    if extra:
        require(5 <= extra <= 32 and syn == reply == 1, 'unidentified additional frames')
        raise RejectedLedger('unattributed')
    require(syn == reply == 0, 'unexplained handshake')


def audit(trial, mode):
    """Every completed observation takes the same two independent readings."""
    try:
        require(len(trial.roles) == 4 and all(p.poll() is not None for p in trial.roles.values())
                and trial.origin_verified and trial.grants == 1 and trial.boundaries == ['pre'],
                'premature final measurement')
        if mode == 'permit_handoff':
            require(trial.stopped and trial.watch.complete and not trial.tls_rejected
                    and not trial.cancelled and not trial.received and not trial.handoff
                    and {uid: p.poll() for uid, p in trial.roles.items()} == HANDOFF_EXITS,
                    'invalid interrupted transfer audit')
        elif mode == 'permit_pending':
            require(trial.stopped and trial.watch.complete and not trial.tls_rejected
                    and trial.cancelled and trial.waiting and not trial.released
                    and not trial.received and not trial.handoff
                    and {uid: p.poll() for uid, p in trial.roles.items()} == PENDING_EXITS,
                    'invalid interrupted request audit')
        elif mode in TLS_ERRORS:
            require(trial.stopped and trial.tls_rejected and trial.watch.complete
                    and not trial.received and not trial.handoff and not trial.cancelled
                    and {uid: p.poll() for uid, p in trial.roles.items()} == TLS_EXITS,
                    'invalid TLS audit')
        elif mode in REDIRECTS:
            require(trial.stopped and trial.watch.complete and trial.received
                    and not trial.cancelled and not trial.handoff and
                    {uid: p.poll() for uid, p in trial.roles.items()} == REDIRECT_EXITS,
                    'invalid redirect audit')
        elif trial.cancelled:
            require((mode == 'missing_mid' or
                     (mode in ('identity_late','management_late') and
                      trial.watch.complete and trial.received))
                    and trial.stopped and not trial.handoff,
                    'invalid cancellation audit')
        else:
            require(trial.handoff and all(p.poll() == 0 for p in trial.roles.values()),
                    'incomplete roles')
        trial.sequence += 1
        send(trial.sensor, b'L')
        row = line(trial.sensor, 'work seal', 2)
        sealed = snapshot(row, trial.sequence, trial.before, trial.counters())
        require(sealed == trial.sample and sealed[0] == sealed[1], 'changed before work seal')
        if mode in FAULTS:
            require(not trial.stopped and trial.watch.complete, 'unrelated role failure')
            if mode == 'reset':
                send(trial.sensor, b'R')
                expect(trial.sensor, 'INJECTED')
            else:
                stray(trial)
        trial.sequence += 1
        send(trial.sensor, b'K')
        row = line(trial.sensor, 'final work count', 2)
        after = trial.counters()
        require(trial.sensor.poll() is None, 'observer lost before final count')
        reconcile(row, trial.sequence, sealed, trial.before, after)
        if mode in ('management','management_late'):
            trial.management.verify(trial, final=True)
    except RejectedLedger:
        trial.stopped = True
        print(f'WORK_REJECTED floor={sealed[0]} interface={after[1]-trial.before[1]} ' + row)
        raise
    except Exception:
        trial.stopped = True
        raise


def verify_stop(trial, mode, reason):
    """Only teardown and diagnostics are permitted after a ledger rejection."""
    require(FAULTS.get(mode) == reason and trial.stopped and trial.watch.complete
            and trial.received and trial.handoff and trial.origin_verified
            and trial.grants == 1 and not trial.cancelled, 'unexpected ledger rejection')
    boundary(trial, 'post', False, send, line)
    send(trial.sensor, b'F')
    require(trial.sensor.wait(timeout=6) == 70 and not trial.sensor.stdout.read(1)
            and trial.sensor.stderr.read() == f'METER_STOP {reason}\n'.encode('ascii'),
            'wrong final observer verdict')
    require(trial.stopped and trial.boundaries == ['pre', 'post'], 'lost stop state')
    trial.finish_canary()
    print(f'B6_STOP reason={reason} observer_exit=70 roles_exit_zero=4 grants=1 '
          'valid_get=1 released_results=0 retries=0')
