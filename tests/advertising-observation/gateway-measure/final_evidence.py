"""One calibrated, unbroken origin count and one measured grant per C4 case."""
import re
import final_trial as final


def expected(case, count, threads, pre, post):
    blocked = case == 'final_blocked'
    state = 'HELD' if blocked else 'CURRENT'
    ads = 2 if blocked else 1

    def control(phase, n):
        return (f'CAL_PASS phase={phase} allowed=1 denied=1 error=EACCES packets={n} '
                'forbidden=0 drops=0 synthetic_local=1 synthetic_rx=1 synthetic_tx=1')

    def owner(index, action, status):
        yield f'APPROVAL_CHECK index={index} action={action} state={status}'
        if blocked:
            yield f'FINAL_PEER index={index} distinct=1 unchanged=1 state=CURRENT'

    sample = f'COUNT_CHECK live=1 packets={count} kernel={count} interface={count} drops=0'
    in_flight = 'WATCH_PASS rounds=2 roles=4 child_denied=4 grants=1'
    inspect = 'check_distinct' if blocked else 'inspect'
    yield 'POLICY_READY setup_removed=1 opener=127.0.0.1 port=18443'
    yield from owner(0, 'prepare_distinct' if blocked else 'prepare_final', 'CURRENT')
    yield final.CONTROL
    yield 'METER_READY target_network=none observer_shared_net_only=1'
    yield control('pre', pre)
    yield 'APPROVAL_CHECK index=2 action=arm state=ARMED'
    yield 'WATCH_PASS rounds=1 roles=4 child_denied=4 grants=0'
    yield 'ALL_LOCKED roles=4 traffic_before_grant=0'
    yield in_flight
    yield from owner(4, inspect, 'PENDING')
    if blocked:
        yield 'REDIRECT_SENT case=redirect_origin status=301 body=59'
        yield 'REDIRECT_REJECT case=redirect_origin status=301 reason=origin_changed publishable=0 can_navigate=0'
    else:
        yield 'PREFIX_RECEIVED body=32 declared=59 tls=verified'
        yield 'TAIL_QUEUED sent=27 client_unread=1 same_socket=1'
        yield 'TAIL_RECEIVED validated=59 meter_exited=0'
        yield sample
        yield in_flight
        yield 'APPROVAL_CHECK index=5 action=release state=CURRENT'
    yield f'TREE_PASS roots=4 children=4 threads={threads} exits={threads+8} child_denied=4 gaps=0'
    yield ('TRACE_PASS tcp_attempts=8 denied=7 errno=EACCES allowed=1 '
           'dns_tcp=53 dns_udp_socket=EPERM metadata_tcp=80,18443')
    yield 'TRANSFER_PASS opener_rights=1 broker_forward=1 gateway_receive=1 cookie_checks=2 tls_directions=2'
    if blocked:
        yield sample
        yield 'APPROVAL_CHECK index=5 action=deny state=HELD'
    yield f'APPROVAL_CHECK index=6 action=replay state={state}'
    if blocked:
        yield 'REDIRECT_ORIGIN exact_request=1 extra_bytes=0'
    yield final.COUNTS[case]
    yield from owner(7, inspect, state)
    yield 'CANARY_ISOLATED uid=12011 gid=12011 probes=7 key=EACCES data=EACCES unix=EACCES owners=ok'
    yield control('post', post)
    yield f'METER_PASS syn=1 forbidden=0 unexpected=0 packets={count} rx={count} tx={count} drops=0'
    yield 'CANARY_PASS targets=8 controls=16 arrivals_in_window=0 dns_tcp=2 dns_udp=2 metadata_http=4'
    yield (f'APPROVAL_PASS state={state} decisions={ads} lookup_jobs={ads} reservations=1 '
           'new_grants=0 replayed=1 reread=1 published=0')
    yield 'ORIGIN_PASS tcp=1 tls=1 valid_get=1 canary_controls=16 canary_arrivals=0'
    if blocked:
        yield ('REDIRECT_STOP case=redirect_origin status=301 reason=origin_changed grants=1 '
               'tcp=1 tls=1 valid_get=1 extra_connections=0 extra_requests=0 '
               'analyzer_bytes=0 broker_results=0 approvals=0 retries=0')
    else:
        yield 'ROLES_PASS roles=4 checks=12 db_owner=8 key_owner=8 unexpected_db=0 grants=1'
    yield final.RESULTS[case]


def validate(name, block, check):
    if name not in final.CASES:
        check(not any(row.startswith(('FINAL_', 'C4_')) or ' case=final_' in row or
                      re.search(r' action=(prepare_final|prepare_distinct|check_distinct) ', row)
                      for row in block))
        return

    def number(pattern, low, high):
        values = [int(m[1]) for row in block if (m := re.match(pattern, row))]
        check(len(values) == 1 and low <= values[0] <= high)
        return values[0]

    threads = number(r'TREE_PASS roots=4 children=4 threads=(\d+) ', 4, 128)
    pre, post = (number(rf'CAL_PASS phase={phase} .* packets=(\d+) ', 5, 32) for phase in ('pre', 'post'))
    count = number(r'COUNT_CHECK live=1 packets=(\d+) ', 5, 2048)
    check(block[1:-2] == list(expected(name, count, threads, pre, post)))
