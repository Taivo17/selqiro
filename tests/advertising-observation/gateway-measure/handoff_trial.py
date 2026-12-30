"""C3. Interrupt the broker before TLS or the gateway after the first GET."""
from calibration import boundary
from driver_io import docker, expect, finish, line, send
from ledger import audit
from measurement_evidence import client_queue, packet_check, require, snapshot
from role_trace import HANDOFF_EXITS, PENDING_EXITS


ORIGIN = 'HANDOFF_ORIGIN tcp=1 eof=1 bytes=0'
STOP = 'HANDOFF_STOP broker_exit=137 grants=1 tcp=1 tls=0 http=0 released_results=0 retries=0'
HELD = 'HELD_PENDING valid_get=1 http_bytes=0 in_flight_checks=4'
PENDING_ORIGIN = 'PENDING_ORIGIN tcp=1 tls=1 valid_get=1 http_bytes=0 retries=0'
PENDING_STOP = 'PENDING_STOP gateway_exit=137 grants=1 tcp=1 tls=1 http=1 released_results=0 retries=0'


def meter_receipt(sample):
    count, kernel = sample
    require(5 <= count == kernel <= 2048, 'handoff count mismatch')
    return (f'METER_HANDOFF syn=1 forbidden=0 unexpected=0 packets={count} '
            f'rx={count} tx={count} drops=0 payload=0')


def check_exits(t, codes):
    for uid, code in codes.items():
        p = t.roles[uid]
        require(p.wait(timeout=10) == code and not p.stdout.read(1), 'handoff exit')


def close(t, mode):
    t.cleanup_owners()
    audit(t, mode)
    boundary(t, 'post', False, send, line)
    send(t.sensor, b'F')
    row = line(t.sensor, 'interrupted meter')
    finish(t.sensor, 'interrupted meter')
    if mode == 'permit_handoff':
        require(row == meter_receipt(t.sample), 'handoff final count')
        print(row)
    else:
        packet_check(row, t.sample)
    t.finish_canary()
    require(t.stopped and t.boundaries == ['pre', 'post'] and not t.released
            and not t.injected and t.grants == 1, 'interruption controls')
    t.approval.verify(t)


def interrupt(t):
    require(t.approval is not None and t.checks == 3 and not t.grants and not t.stopped
            and not t.waiting and t.boundaries == ['pre'] and t.sample is None, 'handoff start')
    t.advance(b'H')
    # Broker waits here only after the receiving gateway verified the same
    # socket cookie. Require both supervisors to witness the transfer too.
    expect(t.broker, 'FD_HELD')
    t.ping()
    _, state, unread = client_queue(t.owner('cat', '/proc/net/tcp'))
    require(state == '01' and unread == 0, 'handoff not established')
    t.watch.check_all(t, 1, in_transfer=True)
    broker = t.watch.snapshots[12001][0][1]
    require(broker > 1 and t.grants == 1 and not t.handoff, 'handoff broker')
    t.stopped = True
    docker('exec', '--user', '12001:12001', t.cid, '/bin/sh', '-ec',
           'kill -KILL "$1"', 'interrupt', str(broker))
    check_exits(t, HANDOFF_EXITS)
    t.watch.check_all(t, 1, final=True, in_transfer=True)

    # Keep both the listener and the independent meter active through all
    # post-crash owner checks. No request command is sent after the grant.
    for _ in range(5):
        t.positive()
    send(t.server, b'F')
    expect(t.server, ORIGIN)
    finish(t.server, 'handoff server')
    t.origin_verified = True
    print(ORIGIN)

    t.sequence += 1
    send(t.sensor, b'H')
    row = line(t.sensor, 'handoff sample', 2)
    t.sample = snapshot(row, t.sequence, t.before, t.counters())
    meter_receipt(t.sample)
    require(t.sensor.poll() is None, 'handoff observer lost')
    count, kernel = t.sample
    print(f'COUNT_CHECK live=1 packets={count} kernel={kernel} interface={kernel} drops=0')
    close(t, 'permit_handoff')
    print(STOP)


def pending(t):
    # A distinct case interrupts the gateway once a real GET has arrived.
    # No response, application handoff, or second grant may be released.
    require(t.approval is not None and t.checks == 5 and t.grants == 1
            and t.waiting and not t.stopped and not t.released and not t.handoff
            and t.boundaries == ['pre'] and t.sample is None, 'pending start')
    send(t.server, b'P')
    expect(t.server, 'HELD_PENDING valid_get=1 http_bytes=0')
    print(HELD)
    t.ping()
    t.stopped = True
    t.cancel_gateway()
    expect(t.server, 'HELD_CLOSED http_bytes=0')
    check_exits(t, PENDING_EXITS)
    t.watch.check_all(t, 2, final=True)
    for _ in range(3):
        t.positive()
    t.owner('/bin/sh', '-ec', 'test -f /tmp/key-owner/request && '
            'test ! -e /tmp/key-owner/release && test ! -e /tmp/key-owner/stop')
    send(t.server, b'F')
    expect(t.server, 'HELD_PASS tcp=1 tls=1 valid_get=1 http_bytes=0 retries=0')
    finish(t.server, 'pending server')
    t.origin_verified = True
    print(PENDING_ORIGIN)
    t.measure_work()
    close(t, 'permit_pending')
    print(PENDING_STOP)
