"""Admission never falls back to empty route data or a previous success."""
import json
import os
from pathlib import Path
import subprocess as sp
import sys
import unittest
from unittest.mock import Mock,patch

sys.path.append(str(Path(__file__).resolve().parent))
import driver
import image_gate
from network_setup import SETUP
import route_policy as policy
import route_probe
from route_policy import RouteStop
from test_inheritance import verified_inheritance


def tables():
    rows = dict(first='net:[727]',last='net:[727]',devices='lo',forward='0\n0\n0\n0')
    for section,expected in policy.EXPECTED.items():
        if section.endswith('_addresses'):
            expected = [{'ifindex':1,'ifname':'lo','flags':['LOOPBACK','UP','LOWER_UP'],
                         'addr_info':expected}]
        rows[section] = json.dumps(expected)
    return rows


def frame(raw):
    return ''.join('@'+k+'\n'+raw[k]+'\n' for k in policy.COMMANDS)+'@end'


def verified_network(case,t):
    t.cid = 'b'*64
    t.filter_namespace = t.watch.namespace = 727
    read = case.enterContext(patch.object(policy,'read_tables',side_effect=lambda trial:tables()))
    policy.record(t)
    verified_inheritance(case,t)
    return read


class RouteTests(unittest.TestCase):
    def test_setup_and_framing(self):
        sp.run(['/bin/bash','-n'],input=SETUP,text=True,check=True)
        compile(SETUP.split("<<'PY'\n")[1].split('\nPY\n')[0],'registry','exec')
        sp.run(['/bin/bash','-n'],input=policy.SCRIPT,text=True,check=True)
        self.assertEqual(policy.setup_receipt('LOOPBACK_READY\nFILTER_EMPTY net:[727]'),727)
        for reply in ('','LOOPBACK_READY','LOOPBACK_READY\nFILTER_EMPTY net:[0]',
                      'LOOPBACK_READY\nFILTER_EMPTY net:[727]\nextra'):
            with self.assertRaises(RouteStop):
                policy.setup_receipt(reply)
        t = Mock()
        data = frame(tables())
        t.owner.return_value = data
        self.assertEqual(policy.validate(policy.read_tables(t)),727)
        t.owner.assert_called_once_with('/bin/bash','-ec',policy.SCRIPT)
        for bad in (data[:-1],data+'\nextra',data.replace('@v4_rules','@v6_rules'),
                    data.replace('@first',''),data.replace('@end','@end@end')):
            t.owner.return_value = bad
            with self.assertRaises(RouteStop):
                policy.read_tables(t)

    def test_missing_empty_duplicate_and_corrupt_evidence(self):
        for key in policy.COMMANDS:
            wrong = tables()
            del wrong[key]
            with self.subTest(key=key),self.assertRaises(RouteStop):
                policy.validate(wrong)
            for value in ('','null','[',None,'[]','{}',' '):
                with self.subTest(key=key,value=value),self.assertRaises(RouteStop):
                    policy.validate(dict(tables(),**{key:value}))
        with self.assertRaises(RouteStop):
            policy.validate(dict(tables(),extra='true'))
        v6 = tables()['v6_routes']
        for value in (v6.replace('"metric": 0','"metric": 4, "metric": 0'),
                      v6.replace('"metric": 0','"metric": false')):
            with self.assertRaises(RouteStop):
                policy.validate(dict(tables(),v6_routes=value))

    def test_only_exact_policy_including_other_tables(self):
        for key in policy.EXPECTED:
            expected = json.loads(tables()[key])
            for bad in (expected[1:],expected+expected[:1],[dict(expected[0],table='other'),*expected[1:]]
                        if 'addresses' not in key else [dict(expected[0],master='other')]):
                with self.subTest(key=key),self.assertRaises(RouteStop):
                    policy.validate(dict(tables(),**{key:json.dumps(bad)}))
        for family in ('v4','v6'):
            key = family+'_rules'
            originals = json.loads(tables()[key])
            for changes in (dict(uid_start=12000),dict(uid_end=12005),dict(action='lookup'),
                            dict(priority=0),dict(fwmark='0x1'),dict(iif='lo')):
                altered = [dict(originals[0],**changes),*originals[1:]]
                with self.assertRaises(RouteStop):
                    policy.validate(dict(tables(),**{key:json.dumps(altered)}))
            with self.assertRaises(RouteStop):
                policy.validate(dict(tables(),**{key:json.dumps(originals[::-1])}))
            key = family+'_routes'
            routes = json.loads(tables()[key])
            for changes in (dict(dst='default'),dict(dev='other'),dict(gateway='other'),
                            dict(nexthops=[{}]),dict(flags=['linkdown'])):
                altered = [dict(routes[0],**changes),*routes[1:]]
                with self.assertRaises(RouteStop):
                    policy.validate(dict(tables(),**{key:json.dumps(altered)}))

    def test_forwarding_extra_interface_or_wrong_namespace(self):
        for field in range(4):
            flags = ['0']*4
            flags[field] = '1'
            with self.assertRaisesRegex(RouteStop,'forward'):
                policy.validate(dict(tables(),forward='\n'.join(flags)))
        for bad in (dict(last='net:[728]'),dict(first='net:[0]'),dict(devices='lo\nanother')):
            with self.assertRaises(RouteStop):
                policy.validate(dict(tables(),**bad))

    def trial(self,tag):
        t = driver.Trial(Path('.'),'permit_handoff' if tag==b'H' else 'normal')
        t.control_image = t.verified_image = 'sha256:'+'1'*64
        self.enterContext(patch.dict(os.environ,{image_gate.TICKET:image_gate.ticket(t.verified_image)}))
        t.watch.roots_verified = True
        t.ping,t.broker,t.approval.authorize = Mock(),Mock(),Mock()
        t.boundaries = ['pre']
        return t,verified_network(self,t)

    def test_new_read_on_both_channels_before_authorization(self):
        for tag in (b'G',b'H'):
            t,reader = self.trial(tag)
            with patch.object(driver,'send') as send:
                t.advance(tag)
            self.assertEqual(reader.call_count,2)
            t.approval.authorize.assert_called_once_with(t)
            send.assert_called_once_with(t.broker,tag)
            self.assertEqual(t.grants,1)

    def test_all_six_faults_prevent_both_grants(self):
        for tag in (b'G',b'H'):
            for case in route_probe.CASES:
                t,reader = self.trial(tag)
                reader.side_effect = lambda _:route_probe.damage(tables(),case)
                with self.subTest(tag=tag,case=case),patch.object(driver,'send') as send:
                    with self.assertRaisesRegex(RouteStop,'^'+case.removeprefix('omit_')+'$'):
                        t.advance(tag)
                    reader.side_effect = lambda _:tables()
                    with self.assertRaisesRegex(image_gate.Stop,'role_receipt'):
                        t.advance(tag)
                    t.approval.authorize.assert_not_called()
                    send.assert_not_called()
                    self.assertTrue(t.stopped)
                    self.assertEqual(t.grants,0)

    def test_stale_reference_or_failed_reader(self):
        for change in ('cid','baseline','filter','watch','reader'):
            t,reader = self.trial(b'G')
            if change=='cid':
                t.cid = 'c'*64
            elif change=='baseline':
                t.network_reference = None
            elif change=='filter':
                t.filter_namespace += 1
            elif change=='watch':
                t.watch.namespace += 1
            else:
                reader.side_effect = RuntimeError('private')
            with self.subTest(change=change),patch.object(driver,'send') as send:
                with self.assertRaises(RouteStop) as caught:
                    t.advance(b'G')
                self.assertNotIn('private',str(caught.exception))
                self.assertTrue(t.stopped)
                send.assert_not_called()
                t.approval.authorize.assert_not_called()

    def test_start_passes_restrictions_to_all_three_containers(self):
        image = 'sha256:'+'1'*64
        cid,setup,meter = [c*64 for c in 'abc']
        created = []
        def docker(verb,*args):
            if verb=='create':
                created.append(args)
                return (cid,setup,meter)[len(created)-1]
            if verb=='inspect':
                if args[1]=='{{.State.Status}} {{.State.ExitCode}}':
                    return 'exited 0'
                network = 'none' if args[-1]==cid else 'container:'+cid
                return image+' none '+network+' true'
            if verb=='start' and args[-1]==setup:
                return 'LOOPBACK_READY\nFILTER_EMPTY net:[727]'
            return ''
        t = driver.Trial(Path('.'),'routes')
        t.process,t.control,t.positive,t.ping = Mock(),Mock(),Mock(),Mock()
        t.owner = Mock(return_value='OK')
        self.enterContext(patch.dict(os.environ,{image_gate.TICKET:image_gate.ticket(image)}))
        self.enterContext(patch.object(policy,'read_tables',return_value=tables()))
        for name in ('check_container','label','verify_empty','verify_seeded','expect','launch','boundary'):
            self.enterContext(patch.object(driver,name))
        with patch.object(driver,'docker',docker),patch('builtins.print'):
            t.start(image)
        self.assertEqual(len(created),3)
        for args in created:
            self.assertIn('--read-only',args)
            self.assertEqual(args[args.index('--cap-drop')+1],'ALL')
            self.assertEqual(args[args.index('--security-opt')+1],'no-new-privileges')
        self.assertEqual(created[2][created[2].index('--cap-add')+1],'NET_RAW')
        self.assertEqual(t.network_reference,(cid,727))

    def test_failed_initial_read_is_final(self):
        t = driver.Trial(Path('.'),'normal')
        t.cid,t.filter_namespace = 'c'*64,727
        with patch.object(policy,'read_tables',return_value={}):
            with self.assertRaises(RouteStop):
                policy.record(t)
        with patch.object(policy,'read_tables',return_value=tables()):
            with self.assertRaises(RouteStop):
                policy.record(t)
        self.assertTrue(t.stopped)
        self.assertIsNone(t.network_reference)


if __name__=='__main__':
    unittest.main()
