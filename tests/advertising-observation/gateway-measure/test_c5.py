"""Check fail-closed C5 orchestration, including the response-loss window."""
from pathlib import Path
import sys
import unittest
from unittest.mock import Mock, patch

sys.path.append(str(Path(__file__).resolve().parent))
import admin_trial as flow
from test_admin_evidence import AdminEvidenceTests
from test_log_guard import sample
from log_guard import approved


class AdminTests(unittest.TestCase):
    def setUp(self):
        quiet = patch('builtins.print')
        quiet.start()
        self.addCleanup(quiet.stop)

    def simulate(self,case):
        t = Mock(checks=0,stopped=False,grants=0,handoff=False,received=False,
                 boundaries=['pre'],before=[0]*16,sample=None)
        t.approval = flow.Decision(case)
        t.counters.return_value = t.before.copy()
        t.roles = {i:Mock() for i in range(4)}
        for p in (t.server,*t.roles.values()):
            p.poll.return_value = None
        writer = t.process.return_value
        writer.wait.return_value = 137
        writer.stdout.read.return_value = writer.stderr.read.return_value = b''
        state = flow.CASES[case]
        t.answers = ['AUTH PREPARED',None,'AUTH RESTRICTED','AUTH READ_'+state,'AUTH AUDIT_'+state,None,None]
        t.control.side_effect = lambda *args: t.answers.pop(0)
        def positive():
            t.approval.check(t)
            t.checks += 1
        t.positive.side_effect = positive
        return t

    def test_exactly_one_writer_then_only_reads(self):
        for case in flow.CASES:
            t = self.simulate(case)
            with patch.object(flow,'expect') as expect:
                for _ in range(8):
                    t.positive()
                expect.assert_called_once_with(t.process.return_value,'ADMIN_REQUESTED')
            t.process.assert_called_once()
            self.assertEqual(t.process.call_args.args[-1],
                             'admin_commit' if case=='admin_saved' else 'admin_abort')
            self.assertEqual([x.args[-1] for x in t.control.call_args_list[-4:]],
                             ['admin_read','admin_audit','6','7'])
            with self.assertRaises(RuntimeError):
                t.approval.authorize(t)

    def test_ambiguous_evidence_stops(self):
        for case in flow.CASES:
            for index in (0,2,3,4):
                t = self.simulate(case)
                t.answers[index] = 'AUTH CURRENT'
                with patch.object(flow,'expect'), self.assertRaises(RuntimeError):
                    for _ in range(6):
                        t.positive()
                self.assertEqual(t.process.call_count,int(index>=3))

    def test_no_retry_after_writer_failure(self):
        for fault in ('exit','reply','error','lost'):
            t = self.simulate('admin_saved')
            p = t.process.return_value
            if fault=='exit':
                p.wait.return_value = 0
            if fault=='reply':
                p.stdout.read.return_value = b'x'
            if fault=='error':
                p.stderr.read.return_value = b'x'
            with patch.object(flow,'expect',side_effect=RuntimeError() if fault=='lost' else None):
                for _ in range(3):
                    t.positive()
                for _ in range(2):
                    with self.assertRaises(RuntimeError):
                        t.positive()
                t.process.assert_called_once()
                self.assertEqual(t.checks,3)

    def test_traffic_or_absent_roles_stop_before_decision(self):
        for fault in ('packet','role','control','sensor'):
            t = self.simulate('admin_saved')
            for _ in range(3):
                t.positive()
            if fault=='packet':
                t.counters.return_value[1] += 1
            if fault=='role':
                t.roles[0].poll.return_value = 0
            if fault=='control':
                t.boundaries = []
            if fault=='sensor':
                t.ping.side_effect = RuntimeError()
            with self.assertRaises(RuntimeError):
                flow.exercise(t,'admin_saved')
            t.process.assert_not_called()

    def test_hold_needs_independent_access_and_resolution(self):
        data = sample()
        for row in (b'HELD_ACCESS users=2 detail_denied=2 admin_control=1',
                    b'CONFIRMATION_LOST requested=1 exit=137 reply=0',
                    b'RECHECK_STEP index=13 action=read_receipt state=CONFIRMED'):
            self.assertIn(row,data)
            with self.assertRaises(ValueError):
                approved(data.replace(row+b'\n',b'',1),b'',0)


if __name__ == '__main__':
    unittest.main()
