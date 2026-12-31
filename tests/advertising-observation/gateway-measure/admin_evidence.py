"""C5 requires real denials, one lost response and an idle gateway throughout."""
import re
import admin_trial as admin


def expected(case, threads, pre, post):
    def control(phase, n):
        return (f'CAL_PASS phase={phase} allowed=1 denied=1 error=EACCES packets={n} '
                'forbidden=0 drops=0 synthetic_local=1 synthetic_rx=1 synthetic_tx=1')

    yield 'POLICY_READY setup_removed=1 opener=127.0.0.1 port=18443'
    yield 'APPROVAL_CHECK index=0 action=prepare_admin state=PENDING'
    yield 'METER_READY target_network=none observer_shared_net_only=1'
    yield control('pre', pre)
    yield admin.ACCESS
    yield 'WATCH_PASS rounds=1 roles=4 child_denied=4 grants=0'
    yield 'ALL_LOCKED roles=4 traffic_before_grant=0'
    yield admin.LOST
    yield admin.readback(admin.CASES[case])
    yield f'TREE_PASS roots=4 children=4 threads={threads} exits={threads+8} child_denied=4 gaps=0'
    yield 'CANARY_ISOLATED uid=12011 gid=12011 probes=7 key=EACCES data=EACCES unix=EACCES owners=ok'
    yield control('post', post)
    yield admin.IDLE
    yield 'CANARY_PASS targets=8 controls=16 arrivals_in_window=0 dns_tcp=2 dns_udp=2 metadata_http=4'
    yield admin.result(case)


def held(name):
    if name not in ('review_confirmed','review_abort'):
        return []
    outcome = 'CONFIRMED' if name == 'review_confirmed' else 'UNPROVEN'
    return ['HELD_ACCESS users=2 detail_denied=2 admin_control=1',
            'RECHECK_STEP index=11 action=inspect_check state=AWAITING',
            'CONFIRMATION_LOST requested=1 exit=137 reply=0',
            'RECHECK_STEP index=13 action=read_receipt state='+outcome]


def validate(name, block, check):
    markers = ('HELD_ACCESS ', 'CONFIRMATION_LOST ', 'RECHECK_STEP index=13 ',
               'RECHECK_STEP index=11 action=inspect_check state=AWAITING')
    check([row for row in block if row.startswith(markers)] == held(name))
    if name not in admin.CASES:
        check(not any(row.startswith(('ADMIN_', 'C5_')) or ' case=admin_' in row or
                      ' action=prepare_admin ' in row or ' state=APPROVED' in row for row in block))
        return

    def number(pattern, low, high):
        values = [int(m[1]) for row in block if (m := re.match(pattern, row))]
        check(len(values) == 1 and low <= values[0] <= high)
        return values[0]

    threads = number(r'TREE_PASS roots=4 children=4 threads=(\d+) ', 4, 128)
    pre, post = (number(rf'CAL_PASS phase={phase} .* packets=(\d+) ', 5, 32) for phase in ('pre', 'post'))
    check(block[1:-2] == list(expected(name, threads, pre, post)))
