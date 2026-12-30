"""One owner keeps the right to settle in memory. No replacement writer."""
import re
import subprocess as sp

from driver_io import finish, line, send
from measurement_evidence import require


INTERRUPTIONS = {'interrupt_before_write': 'before_write',
                 'interrupt_before_commit': 'before_commit'}


class Writer:
    def __init__(self, process):
        self.process = process
        self.consumed = False

    @classmethod
    def arm(cls, trial, paired=False):
        require(trial.checks == 2 and not trial.grants and not trial.stopped, 'arm order')
        args = ('4','arm_pair') if paired else ('2','arm')
        process = trial.process(1000, '/usr/bin/env', '-i', 'PATH=/usr/local/bin:/usr/bin:/bin',
                                'LANG=C', 'TZ=UTC', 'HOME=/tmp', '/usr/local/bin/node',
                                '/opt/fixture/owner.mjs', 'db-check', *args, err=sp.PIPE)
        owner = cls(process)
        require(owner.receipt() == ('AUTH PAIRED' if paired else 'AUTH ARMED') and process.poll() is None, 'missing arm')
        return owner

    def receipt(self):
        try:
            return line(self.process, 'approval writer')
        except RuntimeError:
            if self.process.poll() == 61:
                error = self.process.stderr.read(180)
                if re.fullmatch(rb'AUTH_STOP stage=(owner|approval|receipt|close) '
                                rb'sqlstate=([A-Z0-9]{5}|none) line=\d{1,5}\n', error):
                    raise RuntimeError(error.decode().strip()) from None
            raise

    def settle(self, trial, deny, interrupt):
        p = self.process
        require(not self.consumed and p.poll() is None and trial.checks == 5
                and trial.grants == 1 and trial.received and trial.sample
                and trial.sample[0] == trial.sample[1] > 3 and not trial.cancelled
                and (interrupt is None or deny and interrupt in INTERRUPTIONS.values()),
                'invalid settlement')
        self.consumed = True
        send(p, b'D' if deny else b'R')
        if deny:
            for stage in ('before_write', 'before_commit'):
                require(self.receipt() == 'WRITER '+stage and p.poll() is None,
                        'wrong writer barrier')
                if interrupt == stage:
                    send(p, b'X')
                    require(p.wait(timeout=8) == 137 and not p.stdout.read(1)
                            and not p.stderr.read(1), 'unverified writer interruption')
                    print(f'WRITER_STOP phase={stage} exit=137 committed=0')
                    # The target, origin and meter stay up. Only restart PG
                    # in place and use new clients without the lost ticket.
                    trial.control(1000, 'db-restart')
                    print('PG_RECOVERY immediate=1 same_data=1 new_pid=1 redo=1 connections=6')
                    return 'INTERRUPTED'
                send(p, b'C')
        answer = self.receipt()
        require(answer == ('AUTH HELD' if deny else 'AUTH CURRENT'), 'settlement result')
        finish(p, 'approval writer')
        require(not p.stderr.read(1), 'unexpected writer diagnostics')
        return answer.split()[1]
