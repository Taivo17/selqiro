"""Private C2 evidence cannot pass via a missing witness or another failure."""
from io import BytesIO
from pathlib import Path
import sys
import unittest
from unittest.mock import Mock, patch

sys.path.append(str(Path(__file__).resolve().parent))
import c2_cases as cases
import c2_trial as flow
from driver import Trial
from log_guard import approved
from test_log_guard import sample


class C2Tests(unittest.TestCase):
    def test_exact_exit_and_no_other_output(self):
        for codes in (cases.START_EXITS, cases.TLS_EXITS):
            for uid in codes:
                t = Mock(roles={u: Mock(stdout=BytesIO(), wait=Mock(return_value=rc))
                                for u,rc in codes.items()})
                flow.exits(t,codes)
                t.roles[uid].stdout = BytesIO(b'unexpected')
                with self.assertRaises(RuntimeError):
                    flow.exits(t,codes)
                t.roles[uid].stdout = BytesIO()
                t.roles[uid].wait.return_value = 1
                with self.assertRaises(RuntimeError):
                    flow.exits(t,codes)

    def test_no_grant_before_startup_rejection(self):
        for case in cases.PRECHECK:
            t = Mock(stopped=False, boundaries=['pre'], roles={12003:Mock()})
            with patch.object(flow, 'expect',side_effect=RuntimeError()), self.assertRaises(RuntimeError):
                flow.startup(t,case)
            t.advance.assert_not_called()
            t.launch_roles.assert_called_once_with(12003,case)

    def test_wrong_certificate_reason_is_not_a_pass(self):
        for case in cases.TLS_ERRORS:
            t = Mock(stopped=False, boundaries=['pre'], roles={12003:Mock()})
            with patch.object(flow,'expect',side_effect=RuntimeError()) as expected, self.assertRaises(RuntimeError):
                flow.tls(t,case)
            t.advance.assert_called_once_with(b'G')
            expected.assert_called_once_with(t.roles[12003],cases.rejection(case))
            t.measure_work.assert_not_called()

    def test_stop_requires_all_witnesses(self):
        for case in cases.CASES:
            tls = case in cases.TLS_ERRORS
            t = Trial(Path('.'),case)
            t.grants = int(tls)
            t.stopped = t.origin_verified = t.watch.complete = True
            t.tls_rejected = tls
            t.sample = (11,11) if tls else None
            t.boundaries = ['pre','post']
            with patch('builtins.print') as output:
                flow.confirm_stop(t,case)
                output.assert_called_once_with(cases.result(case))
            for attr, bad in [('received',True),('handoff',True),('stopped',False),
                              ('grants',1-t.grants),('origin_verified',False),
                              ('boundaries',['pre']),('tls_rejected',not tls),('sample',(10,11))]:
                with patch.object(t,attr,bad), self.assertRaises(RuntimeError):
                    flow.confirm_stop(t,case)

    def test_missing_extra_and_contradictory_evidence(self):
        data = sample()
        for case in cases.CASES:
            for row in (cases.rejection(case), cases.result(case),
                        cases.TLS_SERVER if case in cases.TLS_ERRORS else cases.EMPTY_SERVER):
                raw = (row+'\n').encode()
                for bad in (b'',raw+raw):
                    with self.assertRaises(ValueError):
                        approved(data.replace(raw,bad,1),b'',0)
        for before, after in [('http=0','http=1'), ('writes=0','writes=1'), ('bytes=0','bytes=1'),
                              ('cause=bad_env','cause=missing_guard'), ('tls_stop=2','tls_stop=1'),
                              ('ERR_TLS_CERT_ALTNAME_INVALID','DEPTH_ZERO_SELF_SIGNED_CERT'),
                              ('METER_EMPTY packets=0','METER_EMPTY packets=1'),
                              ('CAL_PASS phase=post','CAL_PASS phase=pre')]:
            with self.assertRaises(ValueError):
                approved(data.replace(before.encode(),after.encode(),1),b'',0)


if __name__ == '__main__':
    unittest.main()
