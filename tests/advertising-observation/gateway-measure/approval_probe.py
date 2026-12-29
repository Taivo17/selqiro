"""Test one real review and lease in the disposable owner's database."""
from calibration import boundary
from driver_io import send, line, expect, finish
from measurement_evidence import require
from redirect_cases import REDIRECTS
from trace_trials import close_ungranted

EDITS = {'approval_changed': 'edit', 'approval_restored': 'restore'}
DENIALS = {'origin_changed', 'invalid_location', 'redirect_loop'}


class ApprovalStopped(Exception):
    """The original review no longer authorizes even the first request."""


class Approval:
    def __init__(self, mode):
        self.mode = mode
        self.history = []
        self.reason = None

    def redirect(self, trial, mode, reason):
        require(mode == self.mode and mode in REDIRECTS and reason == REDIRECTS[mode][2]
                and reason in DENIALS | {'trace_required'} and self.reason is None
                and len(self.history) == 5 and trial.stopped and trial.watch.complete
                and trial.grants == 1 and not trial.handoff and trial.received
                and trial.sample and trial.sample[0] == trial.sample[1] > 3,
                'unverified redirect')
        self.reason = reason

    def check(self, trial):
        # Each call uses a fresh, owner-only Unix socket. A replay uses the
        # original operation id. It cannot change the prior decision.
        index = len(self.history)
        require(index == trial.checks and index < 8, 'approval sequence')
        action = 'inspect'
        if index == 0:
            action = 'prepare'
        elif index == 2 and self.mode in EDITS:
            action = EDITS[self.mode]
        elif index == 5 and self.mode in REDIRECTS:
            require(self.reason is not None, 'missing redirect evidence')
            if self.reason in DENIALS:
                action = 'hold'
        elif index == 6:
            action = 'replay'
        answer = trial.control(1000, 'db-check', str(index), action)
        require(answer in ('AUTH CURRENT', 'AUTH STALE', 'AUTH HELD'), 'bad owner receipt')
        state = answer.split()[1]
        if index < 2:
            require(state == 'CURRENT', 'missing original approval')
        if index and self.history[-1] != 'CURRENT':
            require(state == self.history[-1], 'approval revived')
        if index > 2 and not trial.stopped:
            require(state == 'CURRENT', 'lost permission during work')
        self.history.append(state)
        if index in (0, 2, 5, 6, 7):
            print(f'APPROVAL_CHECK index={index} action={action} state={state}')

    def authorize(self, trial):
        # No case name or planned mutation participates in admission.
        require(len(self.history) == trial.checks == 3, 'missing pre-grant check')
        if self.history != ['CURRENT'] * 3:
            trial.stopped = True
            raise ApprovalStopped()

    def verify(self, trial):
        if self.mode in EDITS:
            count, state = 2, 'STALE'
        elif self.mode in REDIRECTS and self.reason in DENIALS:
            count, state = 5, 'HELD'
        else:
            count, state = 8, 'CURRENT'
        require(self.mode not in REDIRECTS or self.reason is not None, 'missing witness')
        require(self.history == ['CURRENT']*count + [state]*(8-count)
                and trial.checks == 8 and trial.grants == int(state != 'STALE')
                and trial.stopped == (self.mode != 'normal')
                and trial.handoff == (self.mode == 'normal'), 'wrong authorization outcome')
        print(f'APPROVAL_PASS state={state} decisions=1 lookup_jobs=1 reservations=1 '
              'new_grants=0 replayed=1 reread=1 published=0')


def close_stale(trial, mode):
    require(mode in EDITS and trial.stopped and trial.grants == 0 and not trial.handoff
            and trial.approval.history == ['CURRENT', 'CURRENT', 'STALE']
            and trial.counters() == trial.before, 'unrelated pre-grant failure')
    close_ungranted(trial, True)
    trial.owner('touch', '/tmp/key-owner/idle')
    expect(trial.server, 'ORIGIN_EMPTY tcp=0 tls=0 valid_get=0')
    finish(trial.server, 'idle server')
    for _ in range(5):
        trial.positive()
    trial.cleanup_owners()
    require(trial.watch.complete and trial.counters() == trial.before, 'work after edit')
    boundary(trial, 'post', False, send, line)
    send(trial.sensor, b'F')
    expect(trial.sensor, 'METER_EMPTY packets=0 rx=0 tx=0 drops=0')
    finish(trial.sensor, 'empty meter')
    trial.finish_canary()
    require(trial.stopped and trial.boundaries == ['pre', 'post'], 'invalid stop')
    trial.approval.verify(trial)
    print(f'APPROVAL_STOP case={mode} grants=0 tcp=0 tls=0 valid_get=0 packets=0 '
          'handoffs=0 approvals=0 retries=0')
