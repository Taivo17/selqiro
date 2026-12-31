"""Per-interface controls without Docker or external traffic."""
from pathlib import Path
import subprocess as sp
import sys
import unittest
from unittest.mock import Mock, patch

sys.path.append(str(Path(__file__).resolve().parent))
import driver
import interface_probe as probe
import log_guard
from interface_ledger import COLLECT, InterfaceStop, Inventory, decode


HEADER = ('Inter-|   Receive |  Transmit\n'
          ' face |bytes packets errs drop fifo frame compressed multicast|bytes packets errs drop fifo colls carrier compressed\n')
NAMES = ('lo', 'b2a', 'b2b')


def row(count, size=None):
    value = count*60 if size is None else size
    return [value,count,0,0,0,0,0,0]*2


def raw(lo=10, a=0, b=0, names=NAMES, ids=(1,2,3), override=None):
    links, stats = [], []
    for name, idx, count in zip(names, ids, (lo,a,b)):
        values = (override or {}).get(name,row(count))
        links.append(name+': '+' '.join(map(str, values)))
        stats.append(' '.join(map(str, (name, idx, idx if name == 'lo' else 5-idx,
                                        *values[:2], *values[8:10]))))
    return HEADER + '\n'.join(links) + '\nSYSFS\n' + '\n'.join(reversed(stats))


class InterfaceTests(unittest.TestCase):
    def test_collection_script(self):
        sp.run(['/bin/sh','-n','-c',COLLECT],check=True)
        self.assertEqual(list(decode(raw())['lo'].counters), row(10))

    def test_active_only_and_stable_quiet_links(self):
        monitor = Inventory(Mock(side_effect=[raw(),raw(11),raw(11)]), NAMES)
        self.assertEqual([monitor.read()[1] for _ in range(3)], [10,11,11])
        self.assertEqual(monitor.samples, 3)

    def test_inventory_must_be_complete_on_first_read(self):
        for names, reading in [(NAMES,raw(names=('lo',))), (('lo',),raw()),
                               (NAMES,raw(names=('lo','b2a','new')))]:
            with self.assertRaises(InterfaceStop):
                Inventory(Mock(return_value=reading), names).read()

    def test_incomplete_or_duplicate_readings(self):
        s = raw()
        for bad in ('', s[:-1], s+'0', s.replace('SYSFS',''), s.replace('face',''),
                    s+'\n'+s.splitlines()[-1], s.replace('b2b:', 'b2a:'),
                    s.replace('b2b 3 2','b2b 2 3'), s.replace('b2a:', 'b2a: 0'),
                    s.replace('lo 1 1','lo 1 1 0'), s.replace('lo 1 1','lo 0 0'),
                    s.replace('600','601',1), s.replace('600','-1'),
                    s.replace('600',str(2**64)), s.replace('600','0600')):
            with self.assertRaises(InterfaceStop):
                decode(bad)

    def test_reset_after_rise_and_unchanged_aggregate(self):
        for readings in ([raw(),raw(20),raw(15)], [raw(10,4,0),raw(10,3,1)]):
            m = Inventory(Mock(side_effect=readings),NAMES)
            for _ in readings[:-1]:
                m.read()
            with self.assertRaisesRegex(InterfaceStop,'^reset$'):
                m.read()

    def test_renumbering_and_disappearance(self):
        for changed, reason in [(raw(ids=(4,2,3)), 'identity'), (raw(names=('lo',)), 'missing'),
                                (raw().replace('b2a 2 3','b2a 2 4'),'identity')]:
            m = Inventory(Mock(side_effect=[raw(),changed]),NAMES)
            m.read()
            with self.assertRaisesRegex(InterfaceStop,'^'+reason+'$'):
                m.read()

    def test_unscheduled_activity_on_each_link_and_direction(self):
        for name in NAMES:
            for field in range(16):
                changed = row(10 if name == 'lo' else 0)
                changed[field] += 1
                m = Inventory(Mock(side_effect=[raw(),raw(override={name:changed})]), NAMES, None)
                m.read()
                with self.assertRaises(InterfaceStop):
                    m.read()

    def test_bytes_do_not_disappear_behind_equal_packet_totals(self):
        for reading in (row(10,601),row(11,600),row(11,599)):
            m = Inventory(Mock(side_effect=[raw(),raw(override={'lo':reading})]),NAMES)
            m.read()
            with self.assertRaises(InterfaceStop):
                m.read()

    def test_failure_is_latched_and_grant_denied(self):
        t = driver.Trial(Path('.'),'interfaces')
        owner = Mock(side_effect=[raw(),raw(b=1),raw()])
        t.interfaces = Inventory(owner,NAMES)
        t.counters()
        with self.assertRaisesRegex(InterfaceStop,'^traffic$'):
            t.counters()
        with self.assertRaisesRegex(InterfaceStop,'^stopped$'):
            t.counters()
        with self.assertRaises(driver.MeterLost):
            t.advance(b'G')
        self.assertTrue(t.stopped)
        self.assertEqual((owner.call_count,t.grants), (2,0))

    def test_missing_or_dirty_probe_prevents_report(self):
        for status, data, err in [(0,b'',b''),(0,probe.PASS+b'extra',b''),
                                  (1,probe.PASS,b''),(0,probe.PASS,b'extra')]:
            with patch.object(probe.sp,'run',return_value=sp.CompletedProcess([],status,data,err)), \
                    self.assertRaises(RuntimeError):
                probe.verify('image',{})
        with patch.object(log_guard.review_probe,'verify',return_value=log_guard.review_probe.PASS), \
                patch.object(log_guard.identity_probe,'verify',return_value=log_guard.identity_probe.PASS), \
                patch.object(probe,'verify',return_value=b''), patch.object(log_guard,'run') as run, \
                self.assertRaises(ValueError):
            log_guard.run_with_probe('image',{})
        run.assert_not_called()


if __name__ == '__main__':
    unittest.main()
