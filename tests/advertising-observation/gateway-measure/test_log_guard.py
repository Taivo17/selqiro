"""Verify both the release gate and the rejected paths without printing probes."""
import contextlib
import io
from pathlib import Path
import subprocess as sp
import sys
import unittest
from unittest.mock import Mock, patch

sys.path.append(str(Path(__file__).resolve().parent))
import log_guard as gate
import c2_cases as c2
import permit_trial as permit
import permit_evidence
import final_trial as final
import final_evidence
import admin_trial as admin
import admin_evidence
from driver_io import docker
from fixture_owners import FixtureOwners
from log_audit import audit_logs


def sample():
    rows = []
    for case in gate.CASES:
        rows.append('CASE '+case)
        if case in admin.CASES:
            rows.extend(admin_evidence.expected(case,23,7,6))
            rows.extend([gate.receipt(case),gate.CLEAN])
            continue
        if case in final.CASES:
            rows.extend(final_evidence.expected(case,17,23,7,6))
            rows.extend([gate.receipt(case),gate.CLEAN])
            continue
        if case in permit.CASES:
            rows.extend(permit_evidence.expected(case,12,23,6,6))
            rows.extend([gate.receipt(case),gate.CLEAN])
            continue
        if case in c2.CASES:
            tls = case in c2.TLS_ERRORS
            cal = (' allowed=1 denied=1 error=EACCES packets=6 forbidden=0 drops=0 '
                   'synthetic_local=1 synthetic_rx=1 synthetic_tx=1')
            rows.extend(['CAL_PASS phase=pre'+cal, c2.rejection(case),
                         'TREE_PASS roots=4 children=4 threads=23 exits=31 child_denied=4 gaps=0',
                         c2.TLS_SERVER if tls else c2.EMPTY_SERVER])
            if tls:
                rows.append('COUNT_CHECK live=1 packets=11 kernel=11 interface=11 drops=0')
            rows.extend(['CAL_PASS phase=post'+cal,
                         'METER_PASS syn=1 forbidden=0 unexpected=0 packets=11 rx=11 tx=11 drops=0'
                         if tls else c2.EMPTY_METER,
                         'CANARY_PASS targets=8 controls=16 arrivals_in_window=0 dns_tcp=2 dns_udp=2 metadata_http=4',
                         c2.result(case)])
        if case == 'normal':
            rows.extend(['TREE_PASS roots=4 children=4 threads=23 exits=31 child_denied=4 gaps=0',
                         'IDENTITY_PASS roots=4 children=4 tasks=31 events=129 independent_roots=4 missing=0 conflicts=0'])
        if case in gate.SEEDED:
            rows.append('APPROVAL_CHECK index=0 action=prepare state=CURRENT')
        rows.extend(admin_evidence.held(case))
        if case in gate.RECOVERED:
            rows.append('PG_RECOVERY immediate=1 same_data=1 new_pid=1 redo=1 connections=6')
        rows.extend([gate.receipt(case),gate.CLEAN])
    keys = next(s for s in gate.SHAPES if s.startswith('MEASURE_PASS ')).split()[1:]
    rows.append('MEASURE_PASS '+' '.join(key+'=1' for key in keys[:-5])+' startup_stop=3 tls_stop=2 permit_cases=5 final_cases=2 admin_cases=2')
    return ('\n'.join(rows)+'\n').encode()


class LogGuard(unittest.TestCase):
    def test_complete_report(self):
        data = sample()
        self.assertEqual(gate.approved(data,b'',0),data)
        self.assertEqual((len(gate.SEEDED),len(gate.RECOVERED)),(26,8))

    def test_no_arbitrary_fields_strings_or_large_ids(self):
        for value in ('https://shop.example.com/offer','QiroLogTitle7','QiroLogCopy7',
                      '90000000-0000-4000-8000-000000000001','90000000000040008000000000000001',
                      'QiroLogSeller7','%2Foffer','THRjZ3Q=','Local offer','QiroLog\\u0054itle7',
                      '123456','1\r','1\x1b','1 extra=0','1\n'):
            with self.assertRaises(ValueError):
                gate.validate_row('COUNT_CHECK live=1 packets='+value+' kernel=5 interface=5 drops=0')
        for row in ('DEBUG success=1','WATCH_REJECT uid=12004 reason=arbitrary',
                    'CASE unknown','CLEAN unknown=3','LOG_PASS db=1'):
            with self.assertRaises(ValueError):
                gate.validate_row(row)

    def test_missing_duplicate_unexpected_and_late_data(self):
        data = sample()
        receipt = (gate.receipt('normal')+'\n').encode()
        for bad in (data.replace(b'tasks=31',b'tasks=30'),data.replace(b'conflicts=0',b'conflicts=1'),
                    data.replace(b'independent_roots=4',b'independent_roots=0'),data[:-1], data.replace(receipt,b'',1), data.replace(receipt,receipt*2,1),
                    data.replace(b'tmp_empty=1',b'tmp_empty=0',1),data.replace(b'traces_removed=1',b'traces_removed=0',1),
                    data.replace(b'restart=1',b'restart=0',1),data.replace(b'error_probes=5',b'error_probes=0',1),
                    data+b'EXTRA\n',data+b'\xff\n',data+b'X'*262144):
            with self.assertRaises(ValueError):
                gate.approved(bad,b'',0)

    def test_never_copy_partial_driver_output_or_stderr(self):
        for stdout,stderr,status in [(sample()+b'QiroLogCopy7\n',b'',0),
                                     (sample(),b'QiroLogTitle7',0),(sample(),b'',1)]:
            out = io.StringIO()
            proc = sp.CompletedProcess([],status,stdout,stderr)
            with patch.object(gate.sp,'run',return_value=proc), contextlib.redirect_stdout(out):
                with self.assertRaises(ValueError):
                    gate.run('sha256:'+'1'*64)
            self.assertFalse(out.getvalue())

    def test_no_ignored_diagnostics_or_missing_probe(self):
        with patch('driver_io.sp.run',return_value=sp.CompletedProcess([],0,b'OK\n',b'extra')):
            with self.assertRaises(RuntimeError):
                docker('exec')
        with patch('fixture_owners.docker',return_value='OK'):
            t = FixtureOwners()
            t.cid = 'local'
            for args in [('db-check','0','prepare'),('db-check','6','recover'),('db-stop','8','1')]:
                with self.assertRaises(RuntimeError):
                    t.control(1000,*args)

    def test_unscanned_or_late_channel_stops(self):
        for issue in ('db','probe','stdout','stderr'):
            p = Mock()
            p.stdout.read.return_value = b'x' if issue=='stdout' else b''
            p.stderr.read.return_value = b'x' if issue=='stderr' else b''
            t = Mock(log_scanned=issue!='db',log_probes=0 if issue=='probe' else 1,procs=[p])
            t.approval.interrupt = None
            with self.assertRaises(RuntimeError):
                audit_logs(t,'normal')


if __name__=='__main__':
    unittest.main()
