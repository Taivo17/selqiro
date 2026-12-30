"""Test one real review and lease in the disposable owner's database."""
from calibration import boundary
from driver_io import send, line, expect, finish
from measurement_evidence import require
from redirect_cases import REDIRECTS
from trace_trials import close_ungranted
from interruption import Writer

EDITS = {'approval_changed': 'edit', 'approval_restored': 'restore'}
DENIALS = {'origin_changed', 'invalid_location', 'redirect_loop'}


class ApprovalStopped(Exception):
    """The original review no longer authorizes even the first request."""


class Approval:
    def __init__(self, mode, interrupt=None):
        self.mode = mode
        self.history = []
        self.reason = self.writer = None
        self.interrupt = interrupt
        self.extended = self.distinct = False

    def redirect(self, trial, mode, reason):
        require(mode == self.mode and mode in REDIRECTS and reason == REDIRECTS[mode][2]
                and reason in DENIALS | {'trace_required'} and self.reason is None
                and self.history == ['CURRENT']*2 + ['ARMED', 'PENDING', 'PENDING']
                and trial.stopped and trial.watch.complete and trial.grants == 1
                and not trial.handoff and trial.received and trial.sample
                and trial.sample[0] == trial.sample[1] > 3, 'unverified redirect')
        self.reason = reason

    def settle(self, trial):
        require(self.writer is not None, 'no writer')
        if self.mode in REDIRECTS:
            require(self.reason is not None and trial.stopped and not trial.handoff,
                    'missing redirect evidence')
        else:
            require(self.mode in ('normal','permit_race') and trial.handoff and not trial.stopped,
                    'missing observation')
        deny = self.reason in DENIALS
        state = self.writer.settle(trial, deny, self.interrupt)
        # Its checked exit is part of settlement, before the final role signal.
        p = self.writer.process
        trial.procs.remove(p)
        p.stdin.close()
        p.stdout.close()
        p.stderr.close()
        return ('deny' if deny else 'release', state)

    def check(self, trial):
        index = len(self.history)
        require(index == trial.checks and index < 8, 'approval sequence')
        if index == 2 and self.mode not in EDITS:
            self.writer = Writer.arm(trial)
            action, state = 'arm', 'ARMED'
        elif index == 5 and self.mode not in EDITS:
            action, state = self.settle(trial)
        else:
            action = 'inspect'
            if index == 0:
                action = 'prepare_review' if self.extended else 'prepare'
            elif index == 2:
                action = EDITS[self.mode]
            elif index >= 6 and self.interrupt:
                require(self.history[5] == 'INTERRUPTED', 'writer not interrupted')
                action = 'recover' if index == 6 else 'reread'
            elif index == 6:
                action = 'replay'
            answer = trial.control(1000, 'db-check', str(index), action)
            require(answer in ('AUTH CURRENT', 'AUTH STALE', 'AUTH HELD', 'AUTH PENDING'),
                    'bad owner receipt')
            state = answer.split()[1]
        if index < 2:
            require(state == 'CURRENT', 'missing original approval')
        if index in (3, 4) and not trial.stopped:
            require(state == 'PENDING', 'missing durable guard')
        if index and self.history[-1] in ('STALE', 'HELD'):
            require(state == self.history[-1], 'approval revived')
        if index >= 6 and self.interrupt:
            require(state == 'PENDING', 'approval revived')
        self.history.append(state)
        if index in (0, 2, 4, 5, 6, 7):
            print(f'APPROVAL_CHECK index={index} action={action} state={state}')

    def authorize(self, trial):
        require(len(self.history) == trial.checks == 3, 'missing pre-grant check')
        if (self.history != ['CURRENT', 'CURRENT', 'ARMED'] or self.writer is None
                or self.writer.consumed or self.writer.process.poll() is not None):
            trial.stopped = True
            raise ApprovalStopped()

    def verify(self, trial):
        require(self.mode not in REDIRECTS or self.reason is not None, 'missing witness')
        expected = ['CURRENT'] * 2
        if self.mode in EDITS:
            state = 'STALE'
            expected += [state]*6
        else:
            expected += ['ARMED', 'PENDING', 'PENDING']
            require(self.writer and self.writer.consumed, 'unused ticket')
            if self.interrupt:
                require(self.reason in DENIALS, 'no denial')
                state = 'PENDING'
                expected += ['INTERRUPTED', state, state]
            else:
                state = 'HELD' if self.reason in DENIALS else 'CURRENT'
                expected += [state]*3
        require(self.history == expected and trial.checks == 8
                and trial.grants == int(state != 'STALE')
                and trial.stopped == (self.mode != 'normal')
                and trial.handoff == (self.mode == 'normal'), 'wrong authorization outcome')
        if self.interrupt:
            print(f'RECOVERY_PASS phase={self.interrupt} fresh_clients=2 lease_unexpired=1 '
                  'raw_clear=1 masked=1 old_lease=0 new_grants=0 replays=0 published=0')
        label = 'PRE_RECHECK' if self.extended else 'APPROVAL_PASS'
        ads = 2 if self.extended or self.distinct else 1
        print(f'{label} state={state} decisions={ads} lookup_jobs={ads} reservations=1 '
              f'new_grants=0 replayed={int(not self.interrupt)} reread=1 published=0')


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
