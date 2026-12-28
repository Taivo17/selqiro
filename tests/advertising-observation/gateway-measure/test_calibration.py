"""Exercise the real calibration gate with recorded-format inputs, without Docker."""
import sys
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import Mock, call, patch

sys.path.append(str(Path(__file__).resolve().parent))
import calibration


SYNTHETIC = ' synthetic_local=1 synthetic_rx=1 synthetic_tx=1'
DENIED = ('connect(3, {sa_family=AF_INET, sin_port=htons(18443), '
          'sin_addr=inet_addr("127.0.0.2")}, 16) = -1 EACCES (Permission denied)\n')
ALLOWED = ('connect(5, {sa_family=AF_INET, sin_port=htons(%s), '
           'sin_addr=inet_addr("127.0.0.1")}, 16) = 0\n')


class BoundaryTests(unittest.TestCase):
    def check_gate(self, phase, *, valid=False, missing=None, suffix=SYNTHETIC,
                   wrong_phase=False, mismatch=False):
        pre = phase == 'pre'
        previous = [] if pre else ['pre']
        before = [0] * 16
        before[1] = before[9] = 40
        after = before.copy()
        after[1], after[9] = 46, 45 if mismatch else 46
        sensor = SimpleNamespace(stdout=object(), poll=lambda: None)
        trial = SimpleNamespace(cid='fixture', grants=int(not pre), stopped=False,
                                boundaries=previous.copy(), sensor=sensor,
                                counters=Mock(side_effect=[before, after]))
        if not pre:
            trial.server = SimpleNamespace(poll=lambda: 0)
            trial.roles = {uid: SimpleNamespace(poll=lambda: 0) for uid in range(12001, 12005)}

        trace = '' if missing == 'denied' else DENIED
        if missing != 'allowed':
            trace += ALLOWED % ('18444' if pre else '18445')
        probe = SimpleNamespace(returncode=0, stderr=trace.encode(),
                                stdout=f'PROBE {phase} accepted=1 denied=1 bytes=0\n'.encode())
        replies = [] if pre else ['POST_READY']
        receipt_phase = ('post' if pre else 'pre') if wrong_phase else phase
        replies += [f'SAMPLED {phase}',
                    f'CAL {receipt_phase} syn=1 reply=1 packets=6 kernel=6 rx=6 tx=6 drops=0{suffix}']
        send, line = Mock(), Mock(side_effect=replies)
        timed_out = missing == 'receipt'
        ready = [] if timed_out else [sensor.stdout]
        with patch.object(calibration.sp, 'run', return_value=probe) as run, \
                patch.object(calibration.select, 'select', return_value=(ready, [], [])) as wait, \
                patch('builtins.print') as output:
            if valid:
                self.assertEqual(calibration.boundary(trial, phase, False, send, line), after)
                output.assert_called_once()
            else:
                with self.assertRaises(calibration.MissingReceipt if timed_out else RuntimeError):
                    calibration.boundary(trial, phase, False, send, line)
                output.assert_not_called()
        self.assertEqual(trial.stopped, not valid)
        self.assertEqual(trial.boundaries, previous + ([phase] if valid else []))
        self.assertEqual(trial.grants, int(not pre))
        run.assert_called_once()
        self.assertEqual(run.call_args.args[0][-1], phase)
        commands = [] if pre else [call(sensor, b'E')]
        if missing not in ('allowed', 'denied'):
            commands.append(call(sensor, b'B' if pre else b'Z'))
            wait.assert_called_once()
        else:
            wait.assert_not_called()
        self.assertEqual(send.call_args_list, commands)
        self.assertEqual(line.call_count, len(commands) + int(bool(ready) and wait.called))

    def test_complete_pair(self):
        for phase in ('pre', 'post'):
            with self.subTest(phase=phase):
                self.check_gate(phase, valid=True)

    def test_incomplete_or_inconsistent_evidence_stops_once(self):
        faults = [{'missing': item} for item in ('denied', 'allowed', 'receipt')]
        faults += [{'wrong_phase': True}, {'mismatch': True}, {'suffix': ''}]
        for field in SYNTHETIC.split():
            faults.append({'suffix': SYNTHETIC.replace(' ' + field, '')})
            faults.append({'suffix': SYNTHETIC.replace(field, field[:-1] + '0')})
        for phase in ('pre', 'post'):
            for fault in faults:
                with self.subTest(phase=phase, **fault):
                    self.check_gate(phase, **fault)


if __name__ == '__main__':
    unittest.main()
