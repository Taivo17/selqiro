"""Boundary checks without Docker. The full cases must also run against Linux."""
import sys
import unittest
from io import BytesIO
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import Mock, patch

sys.path.append(str(Path(__file__).resolve().parent))
import calibration
import ledger
from measurement_evidence import packet_check


def counters(count):
    result = [0]*16
    result[1] = result[9] = 50+count
    return result


def report(packets=20, kernel=20, extra=0, syn=0, reply=0):
    return (f'LEDGER 7 packets={packets} kernel={kernel} rx={kernel} tx={kernel} drops=0 '
            f'extra={extra} syn={syn} reply={reply}')


def trial():
    return SimpleNamespace(
        sensor=Mock(poll=Mock(return_value=None)), before=counters(0),
        roles={i: Mock(poll=Mock(return_value=0)) for i in range(4)},
        counters=Mock(side_effect=[counters(20), counters(20)]),
        grants=1, origin_verified=True, handoff=True, boundaries=['pre'],
        sample=(20, 20), stopped=False, sequence=5, cancelled=False, received=True,
        watch=SimpleNamespace(complete=True), finish_canary=Mock())


class LedgerTests(unittest.TestCase):
    def test_decision_is_independent_of_injection(self):
        for row, count, reason in [(report(), 20, None), (report(0), 20, 'counter-reset'),
                                   (report(27, 27, 7, 1, 1), 27, 'unattributed')]:
            t = trial()
            t.counters.side_effect = [counters(20), counters(count)]
            replies = ['COUNT 6 packets=20 kernel=20 rx=20 tx=20 drops=0', row]
            with self.subTest(reason=reason), patch.object(ledger, 'line', side_effect=replies), \
                    patch.object(ledger, 'send') as send, patch('builtins.print'):
                if reason:
                    with self.assertRaisesRegex(ledger.RejectedLedger, '^'+reason+'$'):
                        ledger.audit(t, 'normal')
                else:
                    ledger.audit(t, 'normal')
                self.assertEqual(t.stopped, bool(reason))
                self.assertEqual([c.args[1] for c in send.call_args_list], [b'L', b'K'])

    def test_incomplete_or_mixed_evidence_is_never_an_expected_stop(self):
        bad = [('', 20), (report().replace('LEDGER 7', 'LEDGER 6'), 20),
               (report().replace('drops=0', 'drops=1'), 20), (report(4, 4), 4),
               (report(19), 20), (report(0), 19), (report(0, 27, 7, 1, 1), 27),
               (report(27, 27, 0), 27), (report(27, 27, 7, 1, 0), 27),
               (report(27, 27, 7, 2, 1), 27), (report(27, 27, 7, 1, 1), 20)]
        for row, count in bad:
            t = trial()
            t.counters.side_effect = [counters(20), counters(count)]
            replies = ['COUNT 6 packets=20 kernel=20 rx=20 tx=20 drops=0', row]
            with self.subTest(row=row), patch.object(ledger, 'line', side_effect=replies), \
                    patch.object(ledger, 'send'), self.assertRaises(RuntimeError):
                ledger.audit(t, 'normal')
            self.assertTrue(t.stopped)

    def test_matching_final_totals_cannot_replace_the_prior_measurement(self):
        with patch('builtins.print'):
            for count in (4, 19, 20, 21):
                row = ('METER_PASS syn=1 forbidden=0 unexpected=0 '
                       f'packets={count} rx={count} tx={count} drops=0')
                if count == 20:
                    packet_check(row, (20, 20))
                else:
                    with self.assertRaises(RuntimeError):
                        packet_check(row, (20, 20))

    def test_stray_must_really_connect_exactly_once(self):
        probe = 'PROBE stray accepted=1 denied=0 bytes=0\n'
        call = ('connect(5, {sa_family=AF_INET, sin_port=htons(18446), '
                'sin_addr=inet_addr("127.0.0.1")}, 16) = 0\n')
        with patch.object(calibration, '_probe', return_value=(probe, call)):
            calibration.stray(trial())
        for trace in ('', call+call, call.replace('18446', '18445'), call.replace('= 0', '= -1')):
            with patch.object(calibration, '_probe', return_value=(probe, trace)), \
                    self.assertRaises(RuntimeError):
                calibration.stray(trial())

    def test_requires_exact_observer_error_and_no_success_output(self):
        stop = b'METER_STOP counter-reset\n'
        for status, out, err in [(0, b'', stop), (70, b'', b''), (70, b'METER_PASS', stop),
                                 (70, b'', b'METER_STOP unattributed\n')]:
            t = trial()
            t.stopped = True
            t.sensor.wait.return_value = status
            t.sensor.stdout, t.sensor.stderr = BytesIO(out), BytesIO(err)
            with patch.object(ledger, 'boundary'), patch.object(ledger, 'send'), \
                    self.assertRaisesRegex(RuntimeError, 'wrong final observer verdict'):
                ledger.verify_stop(t, 'reset', 'counter-reset')
            t.finish_canary.assert_not_called()


if __name__ == '__main__':
    unittest.main()
