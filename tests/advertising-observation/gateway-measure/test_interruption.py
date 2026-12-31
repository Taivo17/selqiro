"""Interruptions count only at a proved settlement boundary."""
from pathlib import Path
import sys
import unittest
from unittest.mock import Mock, call, patch

sys.path.append(str(Path(__file__).resolve().parent))
import driver
import image_gate
from test_route_policy import verified_network
from approval_probe import ApprovalStopped
from interruption import Writer, INTERRUPTIONS


class InterruptionTests(unittest.TestCase):
    def trial(self, phase='before_commit'):
        t = driver.Trial(Path('.'), 'redirect_local', phase)
        t.control_image = t.verified_image = 'sha256:'+'a'*64
        t.watch.roots_verified = True
        verified_network(self,t)
        self.enterContext(patch.dict('os.environ',{image_gate.TICKET:image_gate.ticket(t.verified_image)}))
        t.control = Mock()
        t.ping = Mock()
        t.broker = Mock()
        t.checks, t.grants = 5, 1
        t.stopped = t.received = t.watch.complete = True
        t.sample = (17,17)
        t.approval.history = ['CURRENT']*2 + ['ARMED', 'PENDING', 'PENDING']
        p = Mock()
        p.poll.return_value = None
        p.wait.return_value = 137
        p.stdout.read.return_value = p.stderr.read.return_value = b''
        t.procs.append(p)
        t.approval.writer = Writer(p)
        t.approval.redirect(t, 'redirect_local', 'invalid_location')
        return t

    def test_exact_barrier_kill_and_restart(self):
        for stage in INTERRUPTIONS.values():
            with self.subTest(stage=stage), patch('interruption.send') as send, patch('builtins.print'):
                t = self.trial(stage)
                p = t.procs[0]
                t.approval.writer.receipt = Mock(side_effect=['WRITER before_write','WRITER before_commit'])
                t.approval.check(t)
                steps = b'DX' if stage == 'before_write' else b'DCX'
                self.assertEqual(send.call_args_list, [call(p,bytes([tag])) for tag in steps])
                t.control.assert_called_once_with(1000, 'db-restart')
                t.control.return_value = 'AUTH PENDING'
                for n in (6,7):
                    t.checks = n
                    t.approval.check(t)
                t.checks = 8
                t.approval.verify(t)
                self.assertEqual(t.control.call_args_list[1:],
                    [call(1000,'db-check','6','recover'), call(1000,'db-check','7','reread')])

    def test_wrong_boundary_unproved_exit_or_failed_restart_never_pass(self):
        for fault in ('order','exit','receipt','restart','stderr','count'):
            with self.subTest(fault=fault), patch('interruption.send'), patch('builtins.print'):
                t = self.trial()
                p = t.procs[0]
                steps = ['WRITER before_write','WRITER before_commit']
                t.approval.writer.receipt = Mock(side_effect=steps[::-1] if fault=='order' else steps)
                if fault=='exit':
                    p.wait.return_value = 0
                elif fault=='receipt':
                    p.stdout.read.return_value = b'A'
                elif fault=='stderr':
                    p.stderr.read.return_value = b'E'
                elif fault=='restart':
                    t.control.side_effect = RuntimeError('no recovery')
                elif fault=='count':
                    t.sample = (16,17)
                with self.assertRaises(RuntimeError):
                    t.approval.check(t)
                self.assertEqual(len(t.approval.history),5)
                if fault!='restart':
                    t.control.assert_not_called()

    def test_stale_ticket_or_dead_owner_never_grants(self):
        for condition in ('dead','used','missing'):
            with self.subTest(condition=condition), patch.object(driver,'send') as send:
                t = self.trial()
                t.stopped = False
                t.watch.complete = False
                t.procs.clear()
                t.boundaries = ['pre']
                t.checks, t.grants = 3, 0
                t.approval.history = t.approval.history[:3]
                if condition=='dead':
                    t.approval.writer.process.poll.return_value = 137
                elif condition=='used':
                    t.approval.writer.consumed = True
                else:
                    t.approval.writer = None
                with self.assertRaises(ApprovalStopped):
                    t.advance(b'G')
                send.assert_not_called()

    def test_first_and_second_read_must_both_be_pending(self):
        for index in (6,7):
            for answer in ('AUTH CURRENT','AUTH STALE','AUTH HELD','AUTH ARMED',None):
                t = self.trial()
                t.checks = index
                t.approval.history += ['INTERRUPTED'] + ['PENDING']*(index-6)
                t.control.return_value = answer
                with self.assertRaises(RuntimeError):
                    t.approval.check(t)

    def test_no_interruption_on_a_release(self):
        t = self.trial()
        with patch('interruption.send') as send, self.assertRaises(RuntimeError):
            t.approval.writer.settle(t, False, 'before_write')
        send.assert_not_called()

    def test_unarmed_owner_cannot_settle(self):
        t = self.trial()
        t.approval.writer = None
        with self.assertRaises(RuntimeError):
            t.approval.check(t)


if __name__ == '__main__':
    unittest.main()
