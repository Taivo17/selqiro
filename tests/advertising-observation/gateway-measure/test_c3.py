"""C3 must fail closed even if one of two callers or observers is lost."""
from pathlib import Path
import sys
import contextlib
import io
import unittest
from unittest.mock import Mock, patch

sys.path.append(str(Path(__file__).resolve().parent))
import driver
import image_gate
from test_route_policy import verified_network
import permit_evidence
import permit_trial as permit
from approval_probe import ApprovalStopped
from handoff_trial import meter_receipt
from test_log_guard import sample
from log_guard import approved


class PermitTests(unittest.TestCase):
    def ready(self, mode):
        t = driver.Trial(Path('.'),mode)
        t.control_image = t.verified_image = 'sha256:'+'a'*64
        t.watch.roots_verified = True
        verified_network(self,t)
        self.enterContext(patch.dict('os.environ',{image_gate.TICKET:image_gate.ticket(t.verified_image)}))
        t.broker, t.ping, t.control = Mock(), Mock(), Mock()
        t.boundaries = ['pre']
        t.checks = 3
        t.approval.history = ['CURRENT','CURRENT','ARMED']
        t.approval.writer = Mock(consumed=False)
        t.approval.writer.process.poll.return_value = None
        return t

    def test_live_pair_owner_brackets_role_check(self):
        # Exercise the actual controller and paired SQL receipt handling.
        # Only the container endpoints are substituted.
        t = self.ready(permit.PAIR)
        t.owner = Mock()
        t.control.return_value = 'AUTH PENDING'
        watched = 'WATCH_PASS rounds=2 roles=4 child_denied=4 grants=1'
        t.watch.check_all = Mock(side_effect=lambda *args: print(watched))
        with patch.object(driver,'send'), patch.object(driver,'expect'), \
             contextlib.redirect_stdout(io.StringIO()) as events:
            t.start_request()
        rows = events.getvalue().splitlines()
        self.assertEqual(rows, ['APPROVAL_CHECK index=3 action=inspect state=PENDING',
                                watched, 'APPROVAL_CHECK index=4 action=inspect state=PENDING'])
        required = list(permit_evidence.expected(permit.PAIR,20,23,6,6))
        i = required.index('ALL_LOCKED roles=4 traffic_before_grant=0') + 1
        self.assertEqual(required[i:i+3],rows)
        original = ('\n'.join(rows)+'\n').encode()
        swapped = ('\n'.join([rows[1],rows[0],rows[2]])+'\n').encode()
        report = sample()
        self.assertEqual(report.count(original),1)
        with self.assertRaises(ValueError):
            approved(report.replace(original,swapped),b'',0)

    def test_second_grant_and_wrong_channel_fail(self):
        for mode in (permit.PAIR,*permit.CUTS):
            t = self.ready(mode)
            good = b'H' if mode=='permit_handoff' else b'G'
            with patch.object(driver, 'send') as send:
                with self.assertRaises(RuntimeError):
                    t.advance(b'G' if good==b'H' else b'H')
                t.advance(good)
                with self.assertRaises(RuntimeError):
                    t.advance(good)
                send.assert_called_once_with(t.broker,good)
                self.assertEqual(t.grants,1)

    def test_two_access_losses_cannot_reach_broker(self):
        for mode, (_,_,reason) in permit.WITHDRAW.items():
            t = self.ready(mode)
            t.approval.history[2] = reason
            with patch.object(driver,'send') as send, self.assertRaises(ApprovalStopped):
                t.advance(b'G')
            self.assertTrue(t.stopped)
            self.assertEqual(t.grants,0)
            send.assert_not_called()

    def test_ordinary_response_is_not_a_pair(self):
        t = self.ready(permit.PAIR)
        t.approval.history.clear()
        t.checks = 0
        t.control.return_value = 'AUTH CURRENT'
        with self.assertRaises(RuntimeError):
            t.approval.check(t)
        t.checks = 2
        t.approval.history = ['CURRENT']*2
        with patch('interruption.Writer.receipt',return_value='AUTH ARMED'), \
             patch.object(t,'process'), self.assertRaises(RuntimeError):
            t.approval.check(t)
        self.assertEqual(t.grants,0)

    def test_cut_requires_dead_writer_and_new_clients(self):
        for mode in permit.CUTS:
            for failure in ('writer','hold','recovery','read'):
                t = self.ready(mode)
                p = t.approval.writer.process
                t.stopped = t.watch.complete = True
                t.checks,t.grants = 5,1
                t.approval.history.extend(['PENDING']*2)
                p.wait.return_value = 0 if failure=='writer' else 137
                p.stdout.read.return_value = p.stderr.read.return_value = b''
                t.control.side_effect = ['AUTH CURRENT' if failure=='hold' else 'AUTH PENDING',
                                         RuntimeError() if failure=='recovery' else None,'AUTH CURRENT']
                with patch('permit_trial.send'), patch('builtins.print'), self.assertRaises(RuntimeError):
                    t.approval.check(t)
                    t.checks += 1
                    t.approval.check(t)
                self.assertLessEqual(len(t.approval.history),6)

    def test_missing_or_changed_receipts(self):
        data = sample()
        for case in permit.CASES:
            chunk = data.split(('CASE '+case+'\n').encode())[1].split(b'CASE ')[0]
            for row in chunk.strip().splitlines():
                with self.subTest(case=case,kind=row.split()[0]), self.assertRaises(ValueError):
                    approved(data.replace(chunk,chunk.replace(row+b'\n',b'',1),1),b'',0)
        for before, after in [(b'same_lease_waiters=2',b'same_lease_waiters=1'),
                              (b'payload=0',b'payload=1'), (b'retries=0',b'retries=1'),
                              (b'old_lease=0',b'old_lease=1'),(b'arm_denied=1',b'arm_denied=0'),
                              (b'broker_exit=137',b'broker_exit=0'),(b'gateway_exit=137',b'gateway_exit=0')]:
            with self.assertRaises(ValueError):
                approved(data.replace(before,after,1),b'',0)

    def test_transfer_needs_real_matching_packet_counts(self):
        for pair in ((0,0),(4,4),(7,6),(6,7),(2049,2049)):
            with self.assertRaises(RuntimeError):
                meter_receipt(pair)


if __name__ == '__main__':
    unittest.main()
