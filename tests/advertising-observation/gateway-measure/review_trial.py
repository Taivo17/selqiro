"""Direct recheck after verified writer loss, inside the same disposable DB."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import subprocess as sp
import sys
import time

from driver_io import expect
from measurement_evidence import require
from review_diagnostics import REVIEWS, STATUS, ReviewStop, checking, checked_child


def guard(t):
    with checking('interruption'):
        require(t.stopped and not t.handoff and t.received and t.origin_verified
                and t.watch.complete and t.grants == 1 and t.checks == 8
                and t.approval.reason == 'invalid_location' and t.approval.extended
                and t.approval.history == ['CURRENT']*2 + ['ARMED','PENDING','PENDING',
                                                           'INTERRUPTED','PENDING','PENDING']
                and t.sample and t.sample[0] == t.sample[1] > 3, 'unproved interruption')
    with checking('meter'):
        t._heartbeat()
    with checking('traffic'):
        counters = t.counters()
        require(counters[1]-t.before[1] == counters[9]-t.before[9] == t.sample[0],
                'additional review traffic')


def wait_window(t):
    # No timestamp updates. Allow the real one-minute window to expire.
    deadline = time.monotonic() + 60.05
    while True:
        guard(t)
        remaining = deadline - time.monotonic()
        if remaining <= 0:
            return
        time.sleep(min(5, remaining))


def lose_confirmation(t, action):
    p = t.process(1000, '/usr/bin/env', '-i', 'PATH=/usr/local/bin:/usr/bin:/bin',
                  'LANG=C', 'TZ=UTC', 'HOME=/tmp', '/usr/local/bin/node',
                  '/opt/fixture/owner.mjs', 'db-check', '12', 'review_'+action, err=sp.PIPE)
    expect(p, 'CONFIRMATION_REQUESTED')
    require(p.wait(timeout=8) == 137 and not p.stdout.read(1) and not p.stderr.read(1),
            'unexpected confirmation exit')
    print('CONFIRMATION_LOST requested=1 exit=137 reply=0')


def review(t, case):
    phase, result, outcome = REVIEWS[case]
    with checking('interruption'):
        require(t.approval.interrupt == phase, 'wrong interruption')
    def step(index, action, required):
        guard(t)
        with checking('finish' if index == 10 else action):
            answer = t.control(1000,'db-check',str(index),'review_'+action)
            expected = 'AWAITING_PRIVATE' if required=='AWAITING' else required
            require(answer == 'RECHECK '+expected, 'recheck failed')
        if required=='AWAITING':
            print('HELD_ACCESS users=2 detail_denied=2 admin_control=1')
        print(f'RECHECK_STEP index={index} action={action} state={required}')

    step(8,'early','EARLY')
    with checking('window'):
        wait_window(t)
    step(9,'start_check','PAIRED_RUNNING')
    step(10,'finish_'+result,'FINISHED')
    step(11,'inspect_check','AWAITING' if result=='clean' else outcome)
    if result=='clean':
        guard(t)
        with checking('confirmation'):
            lose_confirmation(t,'commit_confirmation' if outcome=='CONFIRMED' else 'abort_confirmation')
        # No retry or second write. Both cuts use exactly the same reader.
        step(13,'read_receipt',outcome)
    guard(t)
    return 14 if result=='clean' else 12


def report(case):
    _, result, outcome = REVIEWS[case]
    print(f'SHARED_URL_PASS case={case} reviews=2 owners=2 admins=1 same_url=1 '
          'prior_rule_accepted_b=1 recheck_b=0 approval_replay_b=1 result_masked_b=1 '
          'substituted_origin=0 old_result_on_fresh_job=0 '
          'cross_confirmations=0 hold_unchanged=1 old_results_retired=2 '
          f'cross_receipts_tested={4 if result=="clean" else 0} cross_receipts=0')
    print(f'RECHECK_PASS case={case} outcome={outcome} fresh_lookup=1 simulated=1 '
          f'held_until_confirm=1 held_final={int(outcome!="CONFIRMED")} '
          f'admin_commands={int(result=="clean")} readonly_checks={int(result=="clean")} '
          'retries=0 new_grants=0 extra_requests=0 published=0')


def separate_run(image,case):
    # One fresh Python driver per case. No shared container, route, target
    # filesystem or counter. Keep each complete case log together.
    try:
        result = sp.run([sys.executable,'-IB',str(Path(__file__).with_name('driver.py')),image,case],
                        stdin=sp.DEVNULL, capture_output=True)
    except OSError:
        raise ReviewStop(STATUS[case, 'launch']) from None
    return checked_child(case, result)


def concurrent_reviews(image, regression):
    # Bound concurrency to two waiting clients plus the original suite.
    # No future publishes a passing verdict until every controller has exited.
    with ThreadPoolExecutor(max_workers=2) as pool:
        futures = [pool.submit(separate_run,image,case) for case in REVIEWS]
        try:
            regression()
            for future in futures:
                print(future.result(),end='')
        finally:
            for future in futures:
                future.cancel()
