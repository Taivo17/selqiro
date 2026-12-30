"""Reject missing live receiver checks and generic database replies."""
from pathlib import Path
import sys
import unittest
from unittest.mock import Mock, patch

sys.path.append(str(Path(__file__).resolve().parent))
import driver
import final_trial as final
from test_final_evidence import FinalEvidenceTests


class FinalTrials(unittest.TestCase):
    def make(self, case):
        t = driver.Trial(Path('/unused'), final.CASES[case])
        t.cid, t.server, t.final_case = 'local', Mock(), case
        t.approval = final.FinalApproval(case)
        t.control = Mock()
        return t

    def test_control_requires_both_receipts_before_grant(self):
        for case in final.CASES:
            t = self.make(case)
            t.checks = 1
            with patch.object(final, 'docker') as client, patch.object(final, 'expect') as server:
                client.return_value = ''
                with self.assertRaises(RuntimeError):
                    final.probe(t)
                self.assertFalse(t.controlled)
                server.assert_not_called()
                client.return_value = 'FINAL_PROBE verified=1 body=59'
                server.side_effect = RuntimeError()
                with self.assertRaises(RuntimeError):
                    final.probe(t)
                self.assertFalse(t.controlled)
                server.side_effect = None
                with patch('builtins.print'):
                    final.probe(t)
                server.assert_called_with(t.server, final.CONTROL)
                with self.assertRaises(RuntimeError):
                    final.probe(t)

    def test_missing_work_count_cannot_be_zero(self):
        for case in final.CASES:
            t = self.make(case)
            t.watch.complete = t.controlled = True
            t.grants, t.checks = 1, 7
            with patch.object(final,'expect',side_effect=RuntimeError()) as read:
                with self.assertRaises(RuntimeError):
                    final.count(t)
                read.assert_called_once_with(t.server, final.COUNTS[case])
                self.assertFalse(t.counted)
                with self.assertRaises(RuntimeError):
                    t.approval.verify(t)

    def test_wrong_peer_and_lost_approval(self):
        for case in final.CASES:
            t = self.make(case)
            for index in t.approval.receipts:
                t.checks = index
                t.stopped = index == 7
                history = (['CURRENT']*2 + ['ARMED','PENDING','PENDING','HELD','HELD'])[:index]
                t.approval.history = history.copy()
                for bad in ('AUTH CURRENT','AUTH PENDING','AUTH HELD',''):
                    t.control.return_value = bad
                    with self.assertRaises(RuntimeError):
                        t.approval.check(t)
                    self.assertEqual(t.approval.history, history)

    def test_binding_forbids_case_switch(self):
        t = self.make('final_direct')
        t.final_case = 'final_blocked'
        with self.assertRaises(RuntimeError):
            t.approval.check(t)
        t.control.assert_not_called()


if __name__ == '__main__':
    unittest.main()
