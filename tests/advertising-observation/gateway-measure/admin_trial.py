"""C5. Two denied actors and one lost admin reply. No network grant."""
import subprocess as sp

from calibration import boundary
from driver_io import expect, finish, line, send
from measurement_evidence import require
from trace_trials import close_ungranted

CASES = {'admin_saved': 'APPROVED', 'admin_aborted': 'PENDING'}
ACCESS = ('ADMIN_ACCESS users=2 queue_denied=2 detail_denied=2 photo_denied=2 '
          'ai_denied=2 link_denied=2 approval_denied=2 owner_limited=1 peer_empty=1 admin_control=1')
LOST = 'ADMIN_LOST requested=1 exit=137 reply=0'
IDLE = 'ADMIN_IDLE tcp=0 tls=0 http=0 packets=0 drops=0'


def readback(state):
    return f'ADMIN_READ state={state} fresh_clients=2 exact_version=1 readonly_audit=1'


def result(case):
    return (f'C5_PASS case={case} admin_calls=1 saved={int(case=="admin_saved")} '
            'retries=0 grants=0 requests=0 published=0')


class Decision:
    interrupt = None

    def __init__(self, mode):
        self.mode = mode
        self.expected = CASES[mode]
        self.attempted = False
        self.history = []

    def authorize(self, t):
        raise RuntimeError('no grant for a moderation decision')

    def check(self, t):
        idx = len(self.history)
        require(t.checks == idx < 8 and not t.grants and not t.received and not t.handoff,
                'unexpected decision path')
        if idx == 0:
            answer = t.control(1000,'db-check','0','prepare_admin')
            require(answer == 'AUTH PREPARED', 'missing pending case')
            print('APPROVAL_CHECK index=0 action=prepare_admin state=PENDING')
        elif idx == 2:
            answer = t.control(1000,'db-check','2','admin_access')
            require(answer == 'AUTH RESTRICTED', 'missing access evidence')
            print(ACCESS)
        elif idx == 3:
            require(not self.attempted, 'repeated decision')
            self.attempted = True
            action = 'admin_commit' if self.mode == 'admin_saved' else 'admin_abort'
            p = t.process(1000, '/usr/bin/env', '-i', 'PATH=/usr/local/bin:/usr/bin:/bin',
                          'LANG=C', 'TZ=UTC', 'HOME=/tmp', '/usr/local/bin/node',
                          '/opt/fixture/owner.mjs', 'db-check', '3', action, err=sp.PIPE)
            expect(p, 'ADMIN_REQUESTED')
            require(p.wait(timeout=8) == 137 and not p.stdout.read(1) and not p.stderr.read(1),
                    'unverified response loss')
            answer = LOST
            print(answer)
        elif idx in (4,5):
            require(self.attempted and self.history[3] == LOST, 'missing interruption')
            action = 'admin_read' if idx == 4 else 'admin_audit'
            answer = t.control(1000,'db-check',str(idx),action)
            prefix = 'AUTH READ_' if idx == 4 else 'AUTH AUDIT_'
            require(answer == prefix+self.expected, 'decision not proved')
            if idx == 5:
                print(readback(self.expected))
        else:
            answer = t.control(1000,'db-check',str(idx))
            require(answer is None, 'unexpected owner reply')
        self.history.append(answer)


def quiet(t):
    t.ping()
    require(t.boundaries == ['pre'] and t.counters() == t.before
            and not t.stopped and not t.grants and not t.sample
            and all(p.poll() is None for p in [t.server,*t.roles.values()]),
            'unexpected activity during decision')


def exercise(t, case):
    require(t.checks == 3 and t.approval.mode == case and
            t.approval.history == ['AUTH PREPARED',None,'AUTH RESTRICTED'], 'access precondition')
    for _ in range(3):
        quiet(t)
        t.positive()
    quiet(t)
    state = CASES[case]
    require(t.approval.history[3:] == [LOST,'AUTH READ_'+state,'AUTH AUDIT_'+state],
            'missing decision history')
    t.stopped = True
    close_ungranted(t, True)
    t.positive()
    t.positive()
    t.owner('touch', '/tmp/key-owner/idle')
    expect(t.server, 'ORIGIN_EMPTY tcp=0 tls=0 valid_get=0')
    finish(t.server, 'idle origin')
    t.cleanup_owners()
    require(t.watch.complete and t.counters() == t.before and t.checks == 8
            and t.approval.attempted and not t.grants, 'incomplete decision')
    boundary(t,'post',False,send,line)
    send(t.sensor,b'F')
    expect(t.sensor,'METER_EMPTY packets=0 rx=0 tx=0 drops=0')
    finish(t.sensor,'idle meter')
    print(IDLE)
    t.finish_canary()
    require(t.boundaries == ['pre','post'], 'missing calibration')
    print(result(case))
