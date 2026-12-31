"""Verify the admission boundary independently of the SQL integration trials."""
from pathlib import Path
import sys
import unittest
from unittest.mock import Mock, patch

sys.path.append(str(Path(__file__).resolve().parent))
import driver
import image_gate
from test_route_policy import verified_network
from approval_probe import ApprovalStopped, EDITS


class ApprovalTests(unittest.TestCase):
    def trial(self, mode):
        t = driver.Trial(Path('.'), mode)
        t.control_image = t.verified_image = 'sha256:'+'a'*64
        t.watch.roots_verified = True
        verified_network(self,t)
        self.enterContext(patch.dict('os.environ',{image_gate.TICKET:image_gate.ticket(t.verified_image)}))
        t.boundaries = ['pre']
        t.broker = Mock()
        t.ping = Mock()
        t.control = Mock()
        return t

    def feed(self, t, state):
        t.control.return_value = 'AUTH '+state
        with patch('builtins.print'):
            t.approval.check(t)
        t.checks += 1

    def test_real_grant_depends_on_actual_receipt_not_case(self):
        for mode in ('normal', *EDITS, 'redirect_origin'):
            for state in ('ARMED', 'CURRENT', 'PENDING', 'STALE', 'HELD'):
                with self.subTest(mode=mode, state=state), patch.object(driver, 'send') as send:
                    t = self.trial(mode)
                    t.approval.history = ['CURRENT','CURRENT',state]
                    t.checks = 3
                    t.approval.writer = Mock(consumed=False)
                    t.approval.writer.process.poll.return_value = None
                    if state == 'ARMED':
                        t.advance(b'G')
                        send.assert_called_once_with(t.broker,b'G')
                        self.assertEqual(t.grants,1)
                    else:
                        with self.assertRaises(ApprovalStopped):
                            t.advance(b'G')
                        self.assertTrue(t.stopped)
                        self.assertEqual(t.grants,0)
                        send.assert_not_called()

    def test_missing_and_malformed_receipts_cannot_grant(self):
        for answer in ('OK', None, 'AUTH CURRENT extra', 'AUTH HELD\nAUTH CURRENT'):
            with self.subTest(answer=answer), patch.object(driver, 'send') as send:
                t = self.trial('approval_changed')
                self.feed(t,'CURRENT')
                self.feed(t,'CURRENT')
                t.control.return_value = answer
                with self.assertRaises(RuntimeError):
                    t.approval.check(t)
                with self.assertRaises(RuntimeError):
                    t.advance(b'G')
                send.assert_not_called()

    def test_replay_does_not_restore_authority(self):
        for state in ('HELD', 'STALE'):
            t = self.trial('redirect_origin' if state == 'HELD' else 'approval_changed')
            t.stopped = True
            t.checks = 6
            t.approval.history = ['CURRENT'] * 2 + [state] * 4
            with self.assertRaisesRegex(RuntimeError,'revived'):
                self.feed(t,'CURRENT')
            t.control.assert_called_once_with(1000,'db-check','6','replay')

    def test_no_hold_without_exact_measured_refusal(self):
        for bad in ('trace','count','reason','handoff','stop'):
            t = self.trial('redirect_origin')
            t.checks = 5
            t.approval.history = ['CURRENT']*2 + ['ARMED', 'PENDING', 'PENDING']
            t.approval.writer = Mock()
            t.grants = 1
            t.stopped = bad != 'stop'
            t.received = True
            t.watch.complete = bad != 'trace'
            t.handoff = bad == 'handoff'
            t.sample = (16,17) if bad == 'count' else (17,17)
            with self.assertRaises(RuntimeError):
                t.approval.redirect(t,'redirect_origin',
                                    'invalid_location' if bad == 'reason' else 'origin_changed')
            with self.assertRaises(RuntimeError):
                t.approval.check(t)
            t.control.assert_not_called()


if __name__ == '__main__':
    unittest.main()
