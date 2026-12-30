"""C3. A receipt can authorize one network grant, including under contention."""
from approval_probe import Approval, ApprovalStopped
from calibration import boundary
from driver_io import expect, finish, line, send
from interruption import Writer
from measurement_evidence import require
from trace_trials import close_ungranted

PAIR = 'permit_race'
WITHDRAW = {'permit_cancelled': ('remove_lease', 'check_removed', 'REMOVED'),
            'permit_revoked': ('revoke_admin', 'check_revoked', 'REVOKED')}
CUTS = ('permit_handoff', 'permit_pending')
CASES = (PAIR, *WITHDRAW, *CUTS)
OVERLAP = ('PERMIT_PAIR take_waiters=2 leases=1 take_denied=1 '
           'same_lease_waiters=2 armed=1 arm_denied=1')
PAIR_OK = 'PERMIT_PASS grants=1 tcp=1 http=1 usage=1 new_grants=0 retries=0'
IDLE = 'PERMIT_IDLE tcp=0 tls=0 http=0 packets=0 drops=0'
LOST = 'PERMIT_LOST writer_exit=137 committed=0'
RECOVERED = 'PERMIT_RECOVERED fresh_clients=2 lease_unexpired=1 old_lease=0 new_grants=0 published=0'


def refusal(mode):
    return f'PERMIT_STOP case={mode} grants=0 tcp=0 http=0 old_lease=0 new_grants=0 retries=0'


class Permit(Approval):
    def __init__(self, mode):
        require(mode in CASES, 'unknown grant case')
        super().__init__(mode, mode if mode in CUTS else None)

    def check(self, t):
        idx = len(self.history)
        require(t.checks == idx < 8, 'permit sequence')
        if self.mode == PAIR:
            return self.pair(t, idx)
        if self.mode in WITHDRAW and idx >= 2:
            revoke, inspect, state = WITHDRAW[self.mode]
            action = revoke if idx == 2 else inspect
            require(t.control(1000, 'db-check', str(idx), action) == 'AUTH '+state,
                    'withdrawal evidence')
            self.history.append(state)
            if idx in (2, 7):
                print(f'APPROVAL_CHECK index={idx} action={action} state={state}')
            return
        if self.mode in CUTS and idx == 5:
            return self.lose_writer(t)
        super().check(t)

    def pair(self, t, idx):
        # Each pair adds two checked Unix clients to its owner's arrival count.
        if idx == 2:
            self.writer = Writer.arm(t, paired=True)
            action, state = 'arm_pair', 'ARMED'
            print(OVERLAP)
        elif idx == 5:
            action, state = self.settle(t)
        else:
            action = {0:'prepare_pair', 6:'replay'}.get(idx, 'inspect')
            state = 'PENDING' if idx in (3, 4) else 'CURRENT'
            receipt = 'AUTH UNIQUE' if not idx else 'AUTH '+state
            arrivals = idx + 2 * (idx > 0) + 2 * (idx > 2)
            require(t.control(1000,'db-check',str(arrivals),action) == receipt, 'pair evidence')
        self.history.append(state)
        if idx != 1:
            print(f'APPROVAL_CHECK index={idx} action={action} state={state}')

    def lose_writer(self, t):
        require(t.stopped and t.watch.complete and t.grants == 1 and not t.handoff
                and self.history == ['CURRENT']*2+['ARMED']+['PENDING']*2
                and self.writer and not self.writer.consumed, 'premature interruption')
        p = self.writer.process
        require(p.poll() is None, 'writer disappeared early')
        self.writer.consumed = True
        send(p,b'X')
        require(p.wait(timeout=8) == 137 and not p.stdout.read(1) and not p.stderr.read(1),
                'unproved owner stop')
        print(LOST)
        require(t.control(1000,'db-check','5','inspect') == 'AUTH PENDING', 'lost hold')
        t.control(1000, 'db-restart')
        print('PG_RECOVERY immediate=1 same_data=1 new_pid=1 redo=1 connections=6')
        self.history.append('INTERRUPTED')

    def verify(self, t):
        require(t.watch.complete and t.checks == 8 and t.boundaries == ['pre','post']
                and t.stopped == (self.mode != PAIR) and t.handoff == (self.mode == PAIR)
                and t.grants == int(self.mode not in WITHDRAW), 'wrong grant outcome')
        expected = ['CURRENT']*2
        if self.mode in WITHDRAW:
            require(self.history == expected+[WITHDRAW[self.mode][2]]*6
                    and self.writer is None and not t.sample, 'withdrawal did not persist')
            return
        expected.extend(['ARMED','PENDING','PENDING'])
        expected.extend(['CURRENT']*3 if self.mode == PAIR else ['INTERRUPTED','PENDING','PENDING'])
        require(self.writer and self.writer.consumed and self.history == expected
                and t.origin_verified and t.sample and t.sample[0] == t.sample[1] > 3,
                'incomplete grant evidence')
        if self.mode in CUTS:
            print(RECOVERED)


def withdrawn(t, mode):
    # Exercise the same authorization method and broker path as a real grant.
    require(mode in WITHDRAW and t.approval.history == ['CURRENT']*2+[WITHDRAW[mode][2]],
            'missing revocation')
    try:
        t.advance(b'G')
    except ApprovalStopped:
        require(t.stopped and not t.grants, 'revocation accepted')
    else:
        raise RuntimeError('revocation did not stop the request')
    close_ungranted(t, True)
    for _ in range(5):
        t.positive()
    t.owner('touch', '/tmp/key-owner/idle')
    expect(t.server, 'ORIGIN_EMPTY tcp=0 tls=0 valid_get=0')
    finish(t.server,'idle origin')
    t.cleanup_owners()
    require(t.counters() == t.before, 'withdrawn lease traffic')
    boundary(t,'post',False,send,line)
    send(t.sensor,b'F')
    expect(t.sensor,'METER_EMPTY packets=0 rx=0 tx=0 drops=0')
    finish(t.sensor,'idle meter')
    print(IDLE)
    t.finish_canary()
    t.approval.verify(t)
    print(refusal(mode))
