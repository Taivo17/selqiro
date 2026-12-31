"""Synthetic records and header-only classification. No network access."""
from pathlib import Path
import subprocess as sp
import sys
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import patch

sys.path.append(str(Path(__file__).resolve().parent))
import management_binding as m
import management_probe as probe
import management_trial as trial
import log_guard


REF = m.Reference(55,1,77,(),45000)
HELPER = m.Process(55,78,100,13,14)
SOCKETS = (m.Socket(45000,m.ORIGIN,12002,11), m.Socket(m.ORIGIN,45000,12010,12),
           m.Socket(m.CLIENT,m.SERVER,m.CONTROL,13),m.Socket(m.SERVER,m.CLIENT,m.CONTROL,14))
DATA = m.Evidence(HELPER,SOCKETS)
ROW = 'SPLIT 8 55 1 45000 18443 19473 18447 20 6 26'


def table():
    return 'sl local_address rem_address st\n'+'\n'.join(
        f'{n}: 0100007F:{s.local:04X} 0100007F:{s.remote:04X} 01 0 0 0 {s.uid} 0 {s.inode}'
        for n,s in enumerate(SOCKETS))


def sample():
    book = m.Attribution()
    book.ref = REF
    book.first = book.second = DATA
    t = SimpleNamespace(stopped=False,handoff=False,sequence=8,sensor=object(),sample=(26,26),
                        watch=SimpleNamespace(complete=False),cancelled=False)
    return t,book


class Tests(unittest.TestCase):
    def test_owner_versus_holder(self):
        data = m.Evidence(HELPER,m.tcp(table()))
        m.bind(REF,data)
        with self.assertRaisesRegex(m.Unbound,'^owner$'):
            m.bind(REF,m.Evidence(HELPER,m.tcp(table().replace('12002','12003'))))

    def test_all_rows_required_and_unique(self):
        for i in range(4):
            remaining = SOCKETS[:i]+SOCKETS[i+1:]
            for rows in (remaining,remaining+(remaining[0],),SOCKETS+(SOCKETS[i],)):
                with self.assertRaises(m.Unbound):
                    m.bind(REF,m.Evidence(HELPER,rows))

    def test_both_endpoints_one_owner(self):
        fds = trial.descriptors('HOLD 4 5 13 14')
        text = 'net:[55]\n78\n100\nsocket:[13]\nsocket:[14]'
        self.assertEqual(trial.identity(text,fds),HELPER)
        for bad in (text.replace('13','14'),text+'\nextra',text.replace('100','0')):
            with self.assertRaises(m.Unbound):
                trial.identity(bad,fds)
        sp.run(['/bin/sh','-n','-c',trial.READ],check=True)

    def test_wrong_namespace_group_or_inode(self):
        for field,value in (('namespace',56),('group',77),('birth',0),('client',11),('server',13)):
            with self.assertRaises(m.Unbound):
                m.bind(REF,DATA._replace(helper=HELPER._replace(**{field:value})))

    def test_wrong_peer_and_unknown_state(self):
        for bad in (table().replace('0100007F','0200007F'),table().replace(' 01 ',' 02 '),
                    table().replace(' 11\n',' 0\n'),table()+'\nshort'):
            with self.assertRaises(m.Unbound):
                m.tcp(bad)

    def test_sum_is_insufficient(self):
        self.assertEqual(m.split(ROW,8,REF,(26,26)),(20,6,26))
        for bad in ('',ROW.replace('8 55','7 55'),ROW.replace('55','56'),
                    ROW.replace('45000','45001'),ROW.replace('18443','18447'),
                    ROW.replace('19473','19472'),ROW.replace('1 45000','2 45000'),
                    ROW.replace('20 6','6 20').replace('18447','18443'),
                    ROW.replace('20 6','19 6'),ROW.replace('20 6','26 0')):
            with self.assertRaises(m.Unbound):
                m.split(bad,8,REF,(26,26))

    def test_unavailable_evidence_cannot_be_repaired_by_retry(self):
        with patch.object(m,'line',return_value=ROW), patch.object(m,'reference',return_value=REF):
            for bad in (None, DATA._replace(helper=HELPER._replace(birth=101)),
                        DATA._replace(sockets=SOCKETS[:-1])):
                t,book=sample()
                book.second=bad
                with self.assertRaises(m.Unbound):
                    book.verify(t)
                self.assertTrue(t.stopped and book.rejected)
                book.second=DATA
                with self.assertRaises(m.Unbound):
                    book.verify(t)
                self.assertFalse(book.confirmed)

    def test_final_receipt_cannot_move_packets_between_classes(self):
        for second in (ROW, ROW.replace('20 6','19 7'),ROW.replace('20 6','6 20')):
            t,book=sample()
            with patch.object(m,'line',side_effect=[ROW,second.replace('8 55','9 55')]), \
                    patch.object(m,'reference',return_value=REF):
                book.verify(t)
                t.handoff=t.watch.complete=True
                t.sequence+=1
                if second==ROW:
                    book.verify(t,final=True)
                    self.assertTrue(book.confirmed and book.audited)
                else:
                    with self.assertRaises(m.Unbound):
                        book.verify(t,final=True)
                    self.assertTrue(t.stopped and not book.confirmed)

    def test_final_proof_required_and_no_private_fields(self):
        ok = probe.receipt(20,6,26)
        self.assertEqual(probe.validate(ok),ok)
        for data in (b'',ok+ok,ok+b'extra',ok.replace(b'total=26',b'total=27'),
                     ok.replace(b'clean=4',b'clean=3'),ok.replace(b'missing_stop=1',b'missing_stop=0')):
            with self.assertRaises(RuntimeError):
                probe.validate(data)
        with patch.object(log_guard.review_probe,'verify',return_value=log_guard.review_probe.PASS), \
                patch.object(log_guard.identity_probe,'verify',return_value=log_guard.identity_probe.PASS), \
                patch.object(log_guard.interface_probe,'verify',return_value=log_guard.interface_probe.PASS), \
                patch.object(probe,'verify',return_value=b''), patch.object(log_guard,'run') as run, \
                self.assertRaises(RuntimeError):
            log_guard.run_with_probe('image',{})
        run.assert_not_called()

    def test_unarmed_late_or_data_frames_cannot_be_management(self):
        code = r"""
#define main sensor_main
#include "meter.c"
#undef main
int main(int argc,char **argv) {
    if(argc!=2) return 1;
    struct split m={.armed=argv[1][0]!='u',.closed=argv[1][0]=='l',.gateway=20};
    if(management_frame(&m,45000,ORIGIN,SYN,0)) return 1;
    if(management_frame(&m,19472,18446,SYN,0)) return 1;
    management_frame(&m,MG_CLIENT,MG_SERVER,SYN,argv[1][0]=='d');
    management_frame(&m,MG_SERVER,MG_CLIENT,SYN|ACK,0);
    management_frame(&m,MG_CLIENT,MG_SERVER,ACK,0);
    management_frame(&m,MG_CLIENT,MG_SERVER,ACK|1,0);
    management_frame(&m,MG_SERVER,MG_CLIENT,ACK|1,0);
    management_frame(&m,MG_CLIENT,MG_SERVER,ACK,0);
    split_check(&m,26);
    return 0;
}
"""
        with tempfile.TemporaryDirectory() as tmp:
            exe = Path(tmp)/'headers'
            sp.run(['cc','-std=c11','-O2','-Wall','-Wextra','-Werror','-I',str(Path(__file__).parent),
                    '-x','c','-','-o',str(exe)],input=code.encode(),check=True)
            for name in ('valid','unarmed','late','data'):
                r=sp.run([exe,name],capture_output=True)
                self.assertEqual((r.returncode,r.stdout,r.stderr),
                                 (0,b'',b'') if name=='valid' else
                                 (70,b'',b'METER_STOP management-window\n'))


if __name__ == '__main__':
    unittest.main()
