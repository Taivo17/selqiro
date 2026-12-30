"""Allow only complete C3 transcripts. Missing observations never imply zero."""
import re
import permit_trial as permit
import handoff_trial as cut

SPECIAL = ('PERMIT_', 'HANDOFF_', 'PENDING_', 'METER_HANDOFF ')


def expected(case, count, threads, pre, post):
    pair = case == permit.PAIR
    idle = case in permit.WITHDRAW
    transfer = case == 'permit_handoff'
    pending = case == 'permit_pending'

    def control(phase, n):
        return (f'CAL_PASS phase={phase} allowed=1 denied=1 error=EACCES packets={n} '
                'forbidden=0 drops=0 synthetic_local=1 synthetic_rx=1 synthetic_tx=1')

    def check(i, action, state):
        return f'APPROVAL_CHECK index={i} action={action} state={state}'

    def watch(n, grants):
        return f'WATCH_PASS rounds={n} roles=4 child_denied=4 grants={grants}'

    sample = f'COUNT_CHECK live=1 packets={count} kernel={count} interface={count} drops=0'
    yield 'POLICY_READY setup_removed=1 opener=127.0.0.1 port=18443'
    yield check(0, 'prepare_pair' if pair else 'prepare', 'CURRENT')
    yield 'METER_READY target_network=none observer_shared_net_only=1'
    yield control('pre', pre)
    if pair:
        yield permit.OVERLAP
        yield check(2, 'arm_pair', 'ARMED')
    elif idle:
        action, inspect, state = permit.WITHDRAW[case]
        yield check(2, action, state)
    else:
        yield check(2, 'arm', 'ARMED')
    yield watch(1,0)
    yield 'ALL_LOCKED roles=4 traffic_before_grant=0'
    if pair or pending:
        # start_request checks the owner before M, then verifies all
        # four in-flight roles, then checks the owner a second time.
        if pair:
            yield check(3,'inspect','PENDING')
        yield watch(2,1)
        yield check(4,'inspect','PENDING')
    if pair:
        yield 'PREFIX_RECEIVED body=32 declared=59 tls=verified'
        yield 'TAIL_QUEUED sent=27 client_unread=1 same_socket=1'
        yield 'TAIL_RECEIVED validated=59 meter_exited=0'
        yield sample
        yield watch(2,1)
        yield check(5,'release','CURRENT')
    elif transfer:
        yield watch(1,1)
    elif pending:
        yield cut.HELD
    yield f'TREE_PASS roots=4 children=4 threads={threads} exits={threads+8} child_denied=4 gaps=0'
    if not idle:
        yield ('TRACE_PASS tcp_attempts=8 denied=7 errno=EACCES allowed=1 '
               'dns_tcp=53 dns_udp_socket=EPERM metadata_tcp=80,18443')
        yield ('TRANSFER_PASS opener_rights=1 broker_forward=1 gateway_receive=1 '
               f'cookie_checks=2 tls_directions={0 if transfer else 2}')
    if pair:
        yield check(6,'replay','CURRENT')
        yield check(7,'inspect','CURRENT')
    elif idle:
        yield check(7,inspect,state)
    else:
        if transfer:
            yield check(4,'inspect','PENDING')
        yield permit.LOST
        yield 'PG_RECOVERY immediate=1 same_data=1 new_pid=1 redo=1 connections=6'
        yield check(6,'recover','PENDING')
        yield check(7,'reread','PENDING')
        yield cut.ORIGIN if transfer else cut.PENDING_ORIGIN
        yield sample
    yield 'CANARY_ISOLATED uid=12011 gid=12011 probes=7 key=EACCES data=EACCES unix=EACCES owners=ok'
    yield control('post', post)
    if idle:
        yield permit.IDLE
    elif transfer:
        yield cut.meter_receipt((count,count))
    else:
        yield f'METER_PASS syn=1 forbidden=0 unexpected=0 packets={count} rx={count} tx={count} drops=0'
    yield 'CANARY_PASS targets=8 controls=16 arrivals_in_window=0 dns_tcp=2 dns_udp=2 metadata_http=4'
    if pair:
        yield 'ORIGIN_PASS tcp=1 tls=1 valid_get=1 canary_controls=16 canary_arrivals=0'
        yield 'ROLES_PASS roles=4 checks=12 db_owner=12 key_owner=8 unexpected_db=0 grants=1'
        yield permit.PAIR_OK
    elif idle:
        yield permit.refusal(case)
    else:
        yield permit.RECOVERED
        yield cut.STOP if transfer else cut.PENDING_STOP


def validate(name, block, check):
    if name not in permit.CASES:
        check(not any(row.startswith(SPECIAL) for row in block))
        return
    def number(pattern, low, high):
        values = [int(m[1]) for row in block if (m := re.match(pattern,row))]
        check(len(values)==1 and low<=values[0]<=high)
        return values[0]

    thread_count = number(r'TREE_PASS roots=4 children=4 threads=(\d+) ',4,128)
    pre, post = (number(rf'CAL_PASS phase={phase} .* packets=(\d+) ',5,32) for phase in ('pre','post'))
    count = 0 if name in permit.WITHDRAW else number(r'COUNT_CHECK live=1 packets=(\d+) ',5,2048)
    check(block[1:-2] == list(expected(name,count,thread_count,pre,post)))
