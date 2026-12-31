"""Private protocol tests. Never echo the rejected payload in a test failure."""
import contextlib
import io
from pathlib import Path
import subprocess as sp
import sys
import unittest
from unittest.mock import Mock, patch

sys.path.append(str(Path(__file__).resolve().parent))
import review_diagnostics as diag
import review_probe as probe
import log_guard as gate
import test_review
from approval_probe import Approval

BAD = probe.PRIVATE + b'\nLOG_STOP case=review_failure check=early report_withheld=1\n'
BAD += b'/review_trial.py", line 123, in review\n\xff\x00'


def result(status, out=BAD, err=b''):
    return sp.CompletedProcess([], status, out, err)


class Diagnostic(unittest.TestCase):
    def public(self, proc):
        with io.BytesIO() as raw, io.TextIOWrapper(raw, encoding='utf8') as buf, \
             contextlib.redirect_stdout(buf), contextlib.redirect_stderr(buf):
            status = gate.publish(lambda: gate.release(proc))
            buf.flush()
            self.assertEqual(status, 1)
            return raw.getvalue()

    def test_round_trip_every_code_and_failed_future(self):
        for (case, check), code in diag.STATUS.items():
            with self.assertRaises(SystemExit) as exc:
                diag.run_suite(diag.checked_child, case, result(code))
            line = self.public(result(exc.exception.code))
            self.assertTrue(line == f'LOG_STOP case={case} check={check} report_withheld=1\n'.encode())
        def stopped(image, case):
            raise diag.ReviewStop(diag.STATUS[case, 'meter'])
        with patch('review_trial.separate_run', side_effect=stopped), self.assertRaises(SystemExit) as exc:
            diag.run_suite(test_review.flow.concurrent_reviews,
                           'image', lambda: None)
        self.assertEqual(diag.CODES[exc.exception.code], ('review_confirmed', 'meter'))

    def test_wrong_replies_identify_each_real_step(self):
        suite = test_review.ReviewControl()
        for case in diag.REVIEWS:
            for i, stage in enumerate(('early','start_check','finish','inspect_check','read_receipt')):
                t = suite.trial(case)
                if i >= len(t.answers):
                    continue
                t.answers[i] = BAD.decode('latin1')
                with patch('review_trial.lose_confirmation'), self.assertRaises(SystemExit) as exc:
                    diag.run_child(lambda _, c: suite.execute(t,c), 'image', case)
                self.assertEqual(diag.CODES[exc.exception.code], (case,stage))
                self.assertEqual(t.control.call_count,i+1)

    def test_private_guard_and_confirmation_exceptions(self):
        suite = test_review.ReviewControl()
        case = probe.CASE
        for stage in ('interruption','meter','traffic','confirmation'):
            t = suite.trial(case)
            if stage == 'interruption':
                t.approval.history.clear()
            if stage == 'meter':
                t._heartbeat.side_effect = RuntimeError(BAD)
            if stage == 'traffic':
                t.counters.return_value[1] += 1
            with patch('review_trial.lose_confirmation',side_effect=RuntimeError(BAD)), \
                 self.assertRaises(SystemExit) as exc:
                diag.run_child(lambda _, c: suite.execute(t,c), 'image', case)
            self.assertEqual(diag.CODES[exc.exception.code], (case,stage))

    def test_preparation_failure_is_not_database_recovery(self):
        def prepare(_, case):
            trial = Mock(checks=0)
            trial.control.return_value = BAD
            approval = Approval('redirect_local', 'before_write')
            approval.extended = True
            approval.check(trial)
        with self.assertRaises(SystemExit) as exc:
            diag.run_child(prepare, 'image', probe.CASE)
        self.assertEqual(diag.CODES[exc.exception.code], (probe.CASE, 'approval'))

    def test_streams_and_spoofed_identity_cannot_supply_a_diagnostic(self):
        start = b'CASE review_abort\n'
        end = (diag.CLEAN+'\n').encode()
        other = diag.STATUS['review_failure','early']
        for proc, check in [(result(0,BAD),'header'), (result(0,start+BAD),'trailer'),
                            (result(0,start+BAD+end),'encoding'), (result(other),'exit'),
                            (result(1),'exit'), (result(-9),'exit'), (result(0,start+end,BAD),'stderr')]:
            with self.assertRaises(diag.ReviewStop) as exc:
                diag.checked_child(probe.CASE,proc)
            self.assertEqual(exc.exception.status,diag.STATUS[probe.CASE,check])
        line = self.public(result(other,BAD,BAD))
        self.assertTrue(line.endswith(b'LOG_STOP report_withheld=1\n'))
        self.assertTrue(b'case=' not in line and b'123' not in line and probe.PRIVATE not in line)

    def test_no_missing_or_extra_output_from_probe(self):
        for proc in (result(0,probe.EXPECTED), result(1,b''), result(1,probe.EXPECTED+b'x'),
                     result(1,probe.EXPECTED,BAD), result(1,probe.EXPECTED*2),
                     result(1,probe.EXPECTED.replace(b'early',b'meter'))):
            with patch.object(probe.sp,'run',return_value=proc), self.assertRaises(RuntimeError):
                probe.verify('image',{})

    def test_unrelated_stop_is_not_a_privacy_pass(self):
        code = diag.STATUS[probe.CASE,'early']
        for out in (b'',b'CASE review_abort\n'+probe.READY+b'\n'):
            with patch.object(probe.sp,'run',return_value=result(code,out)), self.assertRaises(RuntimeError):
                probe.collect('image')
        with patch.object(probe,'verify',return_value=None), patch.object(gate,'run') as run:
            with self.assertRaises(ValueError):
                gate.run_with_probe('image',{})
            run.assert_not_called()


if __name__ == '__main__':
    unittest.main()
