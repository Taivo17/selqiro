"""Controller refuses missing receipts, wrong outcomes and a second command."""
from pathlib import Path
import sys
import unittest
from unittest.mock import Mock, patch

sys.path.append(str(Path(__file__).resolve().parent))
import review_trial as flow


class ReviewControl(unittest.TestCase):
    def trial(self, case):
        t = Mock(stopped=True, handoff=False, received=True, origin_verified=True,
                 grants=1, checks=8, sample=(17,17), before=[0]*16)
        t.counters.return_value = [0,17]+[0]*7+[17]+[0]*6
        t.watch.complete = True
        t.approval.extended = True
        t.approval.reason = 'invalid_location'
        phase, result, outcome = flow.REVIEWS[case]
        t.approval.interrupt = phase
        t.approval.history = ['CURRENT']*2 + ['ARMED','PENDING','PENDING',
                                               'INTERRUPTED','PENDING','PENDING']
        steps = ['EARLY','PAIRED_RUNNING','FINISHED']
        if result == 'clean':
            steps.append('AWAITING_PRIVATE')
        t.answers = ['RECHECK '+x for x in steps+[outcome]]
        t.control.side_effect = lambda *a: t.answers.pop(0)
        return t

    def execute(self,t,case):
        with patch.object(flow,'wait_window'), patch('builtins.print'):
            return flow.review(t,case)

    def test_only_clean_can_ask_once_and_then_only_read(self):
        for case, (_, result, outcome) in flow.REVIEWS.items():
            t = self.trial(case)
            with self.subTest(case=case), patch.object(flow,'lose_confirmation') as decide:
                self.assertEqual(self.execute(t,case),14 if result=='clean' else 12)
                self.assertFalse(t.answers)
                if result=='clean':
                    action = 'commit_confirmation' if outcome=='CONFIRMED' else 'abort_confirmation'
                    decide.assert_called_once_with(t,action)
                    self.assertEqual(t.control.call_args.args,(1000,'db-check','13','review_read_receipt'))
                else:
                    decide.assert_not_called()

    def test_single_ad_receipt_does_not_prove_isolation(self):
        for case in flow.REVIEWS:
            t = self.trial(case)
            t.answers[1] = 'RECHECK RUNNING'
            with patch.object(flow,'lose_confirmation') as decide:
                with self.assertRaises(RuntimeError):
                    self.execute(t,case)
                self.assertEqual(t.control.call_count,2)
                decide.assert_not_called()

    def test_partial_or_mismatched_results_stop_before_confirmation(self):
        for index in range(4):
            for bad in (None,'AUTH CURRENT','RECHECK CONFIRMED','RECHECK THREAT','RECHECK AWAITING'):
                t = self.trial('review_confirmed')
                t.answers[index] = bad
                with patch.object(flow,'lose_confirmation') as decide:
                    with self.assertRaises(RuntimeError):
                        self.execute(t,'review_confirmed')
                    decide.assert_not_called()

    def test_wrong_receipt_after_lost_reply_is_never_retried(self):
        for case in ('review_confirmed','review_abort'):
            t = self.trial(case)
            t.answers[-1] = 'RECHECK UNPROVEN' if case=='review_confirmed' else 'RECHECK CONFIRMED'
            with patch.object(flow,'lose_confirmation') as decide:
                with self.assertRaises(RuntimeError):
                    self.execute(t,case)
                self.assertEqual(decide.call_count,1)
                self.assertEqual(t.control.call_count,5)

    def test_anomalies_stop_before_any_recheck(self):
        for fault in ('traffic','meter','grant','history','origin','tree'):
            t = self.trial('review_confirmed')
            if fault=='traffic':
                t.counters.return_value[1] += 1
            if fault=='meter':
                t._heartbeat.side_effect = RuntimeError('missing')
            if fault=='grant':
                t.grants = 2
            if fault=='history':
                t.approval.history[-1] = 'CURRENT'
            if fault=='origin':
                t.origin_verified = False
            if fault=='tree':
                t.watch.complete = False
            with self.assertRaises(RuntimeError):
                self.execute(t,'review_confirmed')
            t.control.assert_not_called()

    def test_real_clock_and_continuous_guard_during_wait(self):
        t = self.trial('review_confirmed')
        with patch.object(flow.time,'monotonic',side_effect=[0,0,59,61]), patch.object(flow.time,'sleep') as sleep:
            flow.wait_window(t)
        self.assertEqual(t._heartbeat.call_count,3)
        self.assertEqual(sleep.call_count,2)


if __name__ == '__main__':
    unittest.main()
