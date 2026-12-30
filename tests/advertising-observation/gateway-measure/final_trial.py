"""C4. A single listener counts both hosts. B gets no gateway grant."""
from approval_probe import Approval
from driver_io import docker, expect
from measurement_evidence import require
from redirect_cases import REDIRECTS

CASES = {'final_direct': 'normal', 'final_blocked': 'redirect_origin'}
CONTROL = 'FINAL_CONTROL tcp=1 tls=1 final_get=1'
COUNTS = {'final_direct': 'FINAL_COUNT baseline=1 total=2 source_get=0 final_get=1',
          'final_blocked': 'FINAL_COUNT baseline=1 total=1 source_get=1 final_get=0'}
RESULTS = {'final_direct': 'C4_PASS case=final_direct source_get=0 final_get=1 approvals=0',
           'final_blocked': 'C4_PASS case=final_blocked source_get=1 final_get=0 approvals=0'}


def probe(trial):
    # Before starting the observer or the workers. Require both the client
    # and the very same listener to finish the positive control.
    require(trial.final_case in CASES and not trial.grants and not trial.boundaries
            and trial.checks == 1 and not trial.controlled, 'invalid control window')
    result = docker('exec', '--user', '12012:12012', trial.cid,
                    '/usr/bin/env', '-i', 'LANG=C', 'TZ=UTC',
                    '/usr/local/bin/node', '/opt/fixture/final_probe.mjs')
    require(result == 'FINAL_PROBE verified=1 body=59', 'unverified final control')
    expect(trial.server, CONTROL)
    trial.controlled = True
    print(CONTROL)


def count(trial):
    require(trial.controlled and not trial.counted and trial.grants == 1
            and trial.watch.complete and trial.checks == 7, 'incomplete final measurement')
    record = COUNTS[trial.final_case]
    expect(trial.server, record)
    trial.counted = True
    print(record)


class FinalApproval(Approval):
    def __init__(self, case):
        super().__init__(CASES[case])
        require(REDIRECTS['redirect_origin'] == (301, 'https://other.example.com/offer',
                                                'origin_changed'), 'unexpected target')
        self.case = case
        self.distinct = case == 'final_blocked'
        self.receipts = {0: ('prepare_final', 'AUTH FINAL', 'CURRENT')}
        if self.distinct:
            self.receipts = {0: ('prepare_distinct', 'AUTH DISTINCT', 'CURRENT'),
                             4: ('check_distinct', 'AUTH DISTINCT_PENDING', 'PENDING'),
                             7: ('check_distinct', 'AUTH DISTINCT_HELD', 'HELD')}

    def check(self, trial):
        index = len(self.history)
        require(trial.checks == index and trial.final_case == self.case, 'incorrect fixture')
        if index not in self.receipts:
            return super().check(trial)
        if index == 4:
            require(self.history[-1] == 'PENDING' and not trial.stopped, 'missing barrier')
        elif index == 7:
            require(self.history[-2:] == ['HELD']*2 and trial.stopped, 'missing denial')
        action, expected, state = self.receipts[index]
        require(trial.control(1000, 'db-check', str(index), action) == expected,
                'wrong target or peer state')
        self.history.append(state)
        print(f'APPROVAL_CHECK index={index} action={action} state={state}')
        if self.distinct:
            print(f'FINAL_PEER index={index} distinct=1 unchanged=1 state=CURRENT')

    def verify(self, trial):
        require(trial.controlled and trial.counted and trial.origin_verified
                and self.reason == ('origin_changed' if self.distinct else None),
                'missing final evidence')
        super().verify(trial)
