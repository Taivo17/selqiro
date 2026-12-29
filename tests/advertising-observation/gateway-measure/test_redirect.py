"""The offline test must reject missing, wrong or extra evidence."""
from io import BytesIO
from pathlib import Path
import sys
import unittest
from unittest.mock import Mock, patch

sys.path.append(str(Path(__file__).resolve().parent))
import redirect_trial as flow


class StopTests(unittest.TestCase):
    def trial(self):
        t = Mock(grants=1, boundaries=['pre'], stopped=False, waiting=True, released=False,
                 handoff=False, received=False, cancelled=False, origin_verified=False)
        t.roles = {uid: Mock(stdout=BytesIO(), wait=Mock(return_value=code))
                   for uid, code in flow.REDIRECT_EXITS.items()}
        t.procs = [Mock(poll=Mock(return_value=None))]
        t.sample = (20, 20)
        def finish(mode):
            t.boundaries.append('post')
            t.origin_verified = True
        t.close_completed.side_effect = finish
        return t

    def test_exact_exits_and_no_remaining_output(self):
        flow.verify_exits(self.trial())
        for uid in flow.REDIRECT_EXITS:
            for fault in ('code', 'output'):
                t = self.trial()
                if fault == 'code':
                    t.roles[uid].wait.return_value = 1
                else:
                    t.roles[uid].stdout = BytesIO(b'unexpected')
                with self.subTest(uid=uid, fault=fault), self.assertRaises(RuntimeError):
                    flow.verify_exits(t)

    def test_cannot_pass_without_each_witness(self):
        for fault in ('origin', 'gateway', 'trace', 'sample', 'post', 'handoff', 'stopped', 'grant'):
            t = self.trial()
            effects = [None, None]
            if fault in ('origin', 'gateway'):
                effects[int(fault == 'gateway')] = RuntimeError('missing receipt')
            if fault == 'trace':
                t.watch.complete = False
            if fault == 'sample':
                t.sample = (19, 20)
            finish = t.close_completed.side_effect
            def change(mode):
                finish(mode)
                if fault == 'post':
                    t.boundaries.pop()
                if fault == 'handoff':
                    t.handoff = True
                if fault == 'stopped':
                    t.stopped = False
                if fault == 'grant':
                    t.grants += 1
            t.close_completed.side_effect = change
            with self.subTest(fault=fault), patch.object(flow, 'expect', side_effect=effects), \
                    patch('builtins.print') as output:
                with self.assertRaises(RuntimeError):
                    flow.reject_redirect(t, 'redirect_local')
                self.assertFalse(any(c.args[0].startswith('REDIRECT_STOP') for c in output.call_args_list))


if __name__ == '__main__':
    unittest.main()
