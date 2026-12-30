"""C2. Validate actual refusal before any cleanup. No proxy for the TLS verifier."""
from c2_cases import (PRECHECK, TLS_ERRORS, START_EXITS, TLS_EXITS,
                      EMPTY_SERVER, EMPTY_METER, TLS_SERVER, rejection, result)
from calibration import boundary
from driver_io import expect, finish, line, send
from ledger import audit
from measurement_evidence import packet_check, require


def exits(trial, codes):
    require(set(trial.roles) == set(codes), 'C2 role set')
    for uid, code in codes.items():
        p = trial.roles[uid]
        require(p.wait(timeout=10) == code, 'C2 exit')
        require(not p.stdout.read(1), 'C2 extra output')


def confirm_stop(t, case):
    require(t.stopped and t.origin_verified and t.watch.complete
            and t.boundaries == ['pre','post'] and not t.cancelled
            and not t.handoff and not t.received and not t.waiting
            and not t.released and not t.injected and t.approval is None
            and t.grants == int(case in TLS_ERRORS), 'C2 incomplete')
    if case in PRECHECK:
        require(t.sample is None and not t.tls_rejected, 'unexpected startup traffic')
    else:
        require(case in TLS_ERRORS and t.tls_rejected and t.sample
                and t.sample[0] == t.sample[1] > 3, 'missing TLS evidence')
    print(result(case))


def startup(t, case):
    require(case in PRECHECK and not t.stopped and t.boundaries == ['pre'], 'startup case')
    t.launch_roles(12003, case)
    # No simulated authorization: the same broker must exit without even
    # announcing ALL_LOCKED. All four launchers have provided their PRE rows.
    expect(t.roles[12003], rejection(case))
    t.stopped = True
    print(rejection(case))
    exits(t, START_EXITS)
    t.watch.check_all(t, 1, final=True, rejected=case)
    require(not t.grants and t.before == t.counters(), 'startup network')
    t.owner('touch', '/tmp/key-owner/idle')
    expect(t.server, EMPTY_SERVER)
    finish(t.server, 'C2 idle server')
    t.origin_verified = True
    print(EMPTY_SERVER)
    t.positive()
    t.verify_canary(2)
    boundary(t, 'post', False, send, line)
    send(t.sensor, b'F')
    expect(t.sensor, EMPTY_METER)
    finish(t.sensor, 'C2 empty measurement')
    print(EMPTY_METER)
    t.finish_canary()
    confirm_stop(t, case)


def tls(t, case):
    require(case in TLS_ERRORS and not t.stopped and t.boundaries == ['pre'], 'TLS case')
    # One real grant. Never send M (request received) or a delivery command.
    t.advance(b'G')
    expect(t.roles[12003], rejection(case))
    t.stopped = t.tls_rejected = True
    print(rejection(case))
    send(t.broker, b'X')
    exits(t, TLS_EXITS)
    t.watch.check_all(t, 1, final=True)
    # Independent server stays open for retries until the last worker exits.
    send(t.server, b'F')
    expect(t.server, TLS_SERVER)
    finish(t.server, 'C2 TLS server')
    t.origin_verified = True
    print(TLS_SERVER)
    t.verify_canary(2)
    t.measure_work()
    audit(t, case)
    boundary(t, 'post', False, send, line)
    send(t.sensor, b'F')
    final = line(t.sensor, 'C2 final ledger')
    finish(t.sensor, 'C2 TLS meter')
    packet_check(final, t.sample)
    t.finish_canary()
    confirm_stop(t, case)
