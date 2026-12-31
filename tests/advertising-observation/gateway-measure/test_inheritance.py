"""Private, synthetic supervisor streams. Exercise the real two grant paths."""
from copy import deepcopy
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import Mock, patch

sys.path.append(str(Path(__file__).resolve().parent))
import driver
import image_gate
import inheritance
import inheritance_probe
from role_trace import ROLES


def fixture(uid,ns,cgroup):
    root = 10*(ROLES.index(uid)+1)
    child = root+1
    events = [(root,'START',0),(root,'INHERIT',0),(root,'FORK',child),
              (child,'INHERIT',0),(child,'CHILD_TCP',0),(child,'PROBE',13),(child,'EXIT',0)]
    def emit(tag,value=0):
        events.append((root,tag,value))
    emit('LOCAL')
    emit('DB')
    emit('EXEC')
    for channel in {12001:[1,2],12003:[3]}.get(uid,[]):
        emit('LOCAL')
        emit('BIND',channel)
        emit('LISTEN')
        emit('ACCEPT')
    if uid!=12001:
        emit('LOCAL')
        emit('IPC',uid-12001)
    if uid in (12001,12003):
        for number in (42,49,50,46,47):
            emit('GUARD',number)
    if uid==12002:
        emit('EXEC')
    emit('EXEC')
    emit('THREAD',root+2)
    emit('V_SIX',1)
    if uid==12001:
        emit('CONTROL',1)
    for i in range(2):
        emit('LOCAL',1)
        if uid!=12002:
            emit('TCP',1)
        if not i or uid!=12002:
            emit('UDP',1)
    rows = []
    for i,(pid,tag,v) in enumerate(events,1):
        birth = 500+v if tag in ('FORK','THREAD') else 0
        rows.append(f'{i} {100+i} {ns} {uid} {pid} {500+pid} {cgroup} {birth} {tag} {v}\n')
    return ''.join(rows)


def verified_inheritance(case,t):
    # Synthetic admission tests still use the real fresh file reader and
    # validator. Do not patch either gate just to permit an unrelated test.
    watch = t.watch
    watch.cgroup = 404
    watch.path = Path(case.enterContext(tempfile.TemporaryDirectory()))
    t.roles = {uid:Mock() for uid in ROLES}
    for uid in ROLES:
        t.roles[uid].poll.return_value = None
        (watch.path/str(uid)).write_text(fixture(uid,watch.namespace,watch.cgroup))
    watch.snapshots = inheritance.read_evidence(t)


class InheritanceTests(unittest.TestCase):
    def trial(self,tag=b'G'):
        from test_route_policy import verified_network
        t = driver.Trial(Path('.'),'permit_handoff' if tag==b'H' else 'normal')
        t.control_image = t.verified_image = 'sha256:'+'1'*64
        self.enterContext(patch.dict('os.environ',{image_gate.TICKET:image_gate.ticket(t.verified_image)}))
        t.watch.roots_verified = True
        t.boundaries = ['pre']
        t.broker,t.ping,t.approval.authorize = Mock(),Mock(),Mock()
        verified_network(self,t)
        return t

    def stop(self,t,tag,reason):
        old = t.watch.snapshots
        with patch.object(driver,'send') as send:
            with self.assertRaisesRegex(inheritance.InheritanceStop,'^'+reason+'$'):
                t.advance(tag)
            self.assertTrue(t.stopped)
            self.assertIs(t.watch.snapshots,old)
            with self.assertRaisesRegex(image_gate.Stop,'role_receipt'):
                t.advance(tag)
            t.approval.authorize.assert_not_called()
            send.assert_not_called()
        self.assertEqual(t.grants,0)
        self.assertFalse(t.handoff)

    def test_reads_all_four_before_both_grants(self):
        for tag in (b'G',b'H'):
            t = self.trial(tag)
            old = t.watch.snapshots
            with patch.object(inheritance,'read_events',wraps=inheritance.read_events) as reader, \
                 patch.object(driver,'send') as send:
                t.advance(tag)
            self.assertEqual([call.args[1] for call in reader.call_args_list],list(ROLES))
            for uid in ROLES:
                self.assertIsNot(old[uid],t.watch.snapshots[uid])
                self.assertTrue(t.watch.snapshots[uid].extends(old[uid]))
            t.approval.authorize.assert_called_once_with(t)
            send.assert_called_once_with(t.broker,tag)

    def test_missing_or_conflicting_root_or_child_never_grants(self):
        for uid in ROLES:
            for index in (1,3):
                for tag,reason in ((b'G','missing'),(b'H','conflict'),(b'H','missing'),(b'G','conflict')):
                    with self.subTest(uid=uid,index=index,tag=tag,reason=reason):
                        t = self.trial(tag)
                        source = t.watch.path/str(uid)
                        rows = source.read_text().splitlines(True)
                        if reason=='missing':
                            del rows[index]
                        else:
                            rows[index] = rows[index].replace('INHERIT 0','INHERIT 1')
                        source.write_text(''.join(rows))
                        self.stop(t,tag,reason)

    def test_private_controls_do_not_modify_the_accepted_streams(self):
        for reason in inheritance_probe.CASES:
            t = self.trial()
            raw = inheritance.read_evidence(t)
            original = deepcopy(raw)
            inheritance.validate_evidence(t,raw)
            altered = inheritance_probe.damage(raw,reason)
            with patch.object(inheritance,'read_evidence',return_value=altered):
                self.stop(t,b'G',reason)
            self.assertEqual(raw,original)
            for uid in ROLES:
                self.assertEqual(raw[uid].births,original[uid].births)
            self.assertEqual(inheritance.read_evidence(t),original)

    def test_control_allows_only_the_meter_heartbeat(self):
        def finish(t,checks):
            self.assertEqual(checks,2)
            t.boundaries.append('post')
            t.watch.complete = True
        for reason in inheritance_probe.CASES:
            t = self.trial()
            t.approval = None
            t.sensor = Mock()
            t.sensor.poll.return_value = None
            del t.ping
            with patch.object(driver,'send') as send,patch.object(driver,'line',return_value='LIVE 1'), \
                 patch.object(inheritance_probe,'close_ungranted') as close, \
                 patch.object(inheritance_probe,'finish_ungranted',finish):
                inheritance_probe.reject(t,reason)
            send.assert_called_once_with(t.sensor,b'?')
            close.assert_called_once_with(t,True)
            self.assertIsNone(t.approval)

    def test_duplicate_misattributed_and_reordered_receipts(self):
        t = self.trial()
        for change in ('duplicate','misbound','reordered','type','late','birth','identity'):
            with self.subTest(change=change):
                streams = inheritance.read_evidence(t)
                rows = streams[12001]
                if change=='duplicate':
                    rows.insert(2,rows[1])
                elif change=='misbound':
                    rows[3] = (rows[3][0],*rows[1][1:])
                elif change=='reordered':
                    rows[3],rows[4] = rows[4],rows[3]
                elif change=='type':
                    rows[1] = (*rows[1][:3],False)
                elif change=='late':
                    rows.append((200,rows[0][1],'ALLOW',8))
                elif change=='birth':
                    rows.births[rows[3][1]] += 1
                else:
                    streams[12002] = rows
                with self.assertRaisesRegex(inheritance.InheritanceStop,'^conflict$'):
                    inheritance.validate_evidence(t,streams)

    def test_no_fallback_to_old_missing_or_unreadable_sources(self):
        for change in ('stale','removed','wrong_namespace','wrong_group','ended','absent','error'):
            t = self.trial()
            with self.subTest(change=change),patch.object(inheritance,'read_events',wraps=inheritance.read_events) as read:
                if change=='stale':
                    read.side_effect = lambda path,uid,ns,cgroup:t.watch.snapshots[uid]
                elif change=='removed':
                    (t.watch.path/'12003').unlink()
                elif change=='wrong_namespace':
                    (t.watch.path/'12003').write_text(fixture(12003,t.watch.namespace+1,t.watch.cgroup))
                elif change=='wrong_group':
                    t.watch.cgroup += 1
                elif change=='ended':
                    t.roles[12002].poll.return_value = 0
                elif change=='absent':
                    del t.watch.snapshots[12004]
                else:
                    read.side_effect = RuntimeError('PRIVATE')
                self.stop(t,b'G','missing' if change in ('removed','absent','error') else 'conflict')


if __name__=='__main__':
    unittest.main()
