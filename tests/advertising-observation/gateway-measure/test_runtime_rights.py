"""Private configuration and process-status fixtures. No Docker or network."""
import json
from pathlib import Path
import subprocess as sp
import sys
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import Mock, patch

sys.path.append(str(Path(__file__).resolve().parent))
import runtime_rights as rr
from network_setup import SETUP
import interface_probe as interface
import management_trial as management


CID = 'a'*64
TARGET = 'b'*64
IMAGE = 'sha256:'+'c'*64
ROOTS = {uid:i for i,uid in enumerate(rr.ROLES,25)}


def record(role):
    target = role in ('target','storage','interface')
    user, executable, arguments, caps, mib, pids = {
        'target': ('1000:1000','/usr/bin/sleep',['300'],[],1024,128),
        'storage': ('1000:1000','/bin/sleep',['180'],[],1024,128),
        'interface': ('1000:1000','/usr/bin/sleep',['300'],[],128,32),
        'management': ('12012:12012','/opt/calibration',['management'],[],64,16),
        'link_create': ('0:0','/bin/sh',['-eu','-c',interface.CREATE+'\nprintf OK'],['NET_ADMIN'],128,32),
        'link_remove': ('0:0','/bin/sh',['-eu','-c',interface.REMOVE+'\nprintf OK'],['NET_ADMIN'],128,32),
        'setup': ('0:0','/bin/bash',['-ec',SETUP],['NET_ADMIN'],64,16),
        'meter': ('0:0','/opt/meter',[],['NET_RAW'],64,4)
    }[role]
    host = dict(NetworkMode='none' if target else 'container:'+TARGET,LogConfig={'Type':'none'},
                ReadonlyRootfs=True,Privileged=False,PublishAllPorts=False,PidMode='',UTSMode='',
                UsernsMode='',IpcMode='private',CgroupnsMode='private',CapDrop=['ALL'],CapAdd=caps,
                SecurityOpt=['no-new-privileges'],Memory=mib*1024*1024,PidsLimit=pids,
                Ulimits=[{'Name':'core','Soft':0,'Hard':0}])
    if role in ('target','storage'):
        host.update(ShmSize=128*1024*1024,Sysctls={'net.ipv4.ip_unprivileged_port_start':'53'},
                    Tmpfs={'/tmp':'rw,noexec,nosuid,nodev,size=384m,mode=1777'})
    if role=='target':
        host['Sysctls'].update({'net.ipv4.ip_forward':'0','net.ipv6.conf.all.forwarding':'0'})
    return [CID,IMAGE,'created',user,executable,arguments,[],host]


def inspect(role, data):
    with patch.object(rr,'docker',return_value=json.dumps(data)) as read:
        rr.check_container(IMAGE,CID,role,None if role in ('target','storage','interface') else TARGET)
        read.assert_called_once_with('inspect','--type','container','-f',rr.FORMAT,CID)


def trial(contents):
    snapshots = {uid: SimpleNamespace(births={pid:pid+80}) for uid,pid in ROOTS.items()}
    return SimpleNamespace(owner=Mock(return_value=contents), watch=SimpleNamespace(snapshots=snapshots),
                           stopped=False,grants=0)


def fixture():
    # Execute the real reader, substituting only the fixed /proc input files.
    with tempfile.TemporaryDirectory() as tmp:
        base = Path(tmp)/'baseline'
        base.write_text('Seccomp_filters:\t1\n')
        args = [str(base)]
        for uid,pid in ROOTS.items():
            status = Path(tmp)/str(pid)
            fields = [
                'Name:\tprivate','Tgid:\t'+str(pid),'Pid:\t'+str(pid),
                'Uid:'+('\t'+str(uid))*4,'Gid:'+('\t'+str(uid))*4,
                'Groups:\t'+(str(uid) if uid%2 else ''),
                *(name+':\t'+'0'*16 for name in ('CapInh','CapPrm','CapEff','CapBnd','CapAmb')),
                'NoNewPrivs:\t1','Seccomp:\t2','Seccomp_filters:\t2'
            ]
            status.write_text('\n'.join(fields)+'\n')
            stat = status.with_suffix('.stat')
            stat.write_text(f'{pid} (private ) name) S '+('0 '*18)+str(pid+80)+' 0\n')
            args.extend((str(status),str(stat)))
        return sp.check_output(['awk',rr.STATUS,*args],text=True).strip()


class RuntimeTests(unittest.TestCase):
    def test_exact_profiles_and_management_meter(self):
        for role in rr.PROFILES:
            inspect(role,record(role))
        data = record('meter')
        data[5] = ['management']
        data[6] = None
        data[-1]['CapAdd'] = ['CAP_NET_RAW']
        inspect('meter',data)

    def test_exact_setup_script_and_forwarding(self):
        for changed in ('setup','net.ipv4.ip_forward','net.ipv6.conf.all.forwarding'):
            role = 'setup' if changed=='setup' else 'target'
            data = record(role)
            if role=='setup':
                data[5][-1]+='\ntrue'
            else:
                data[-1]['Sysctls'][changed]='1'
            with self.assertRaises(rr.RightsError):
                inspect(role,data)

    def test_only_pinned_link_scripts(self):
        for role,other in [('link_create','link_remove'), ('link_remove','link_create')]:
            with self.assertRaises(rr.RightsError):
                inspect(role,record(other))
            data=record(role)
            data[5][2]+='\ntrue'
            with self.assertRaises(rr.RightsError):
                inspect(role,data)

    def test_interface_helper_failure_cleans_both_before_helper_start(self):
        seen=[]
        def command(verb,*args):
            seen.append((verb,args[-1]))
            if verb=='create':
                return TARGET if args[-1]==IMAGE else CID
            if verb=='inspect':
                return IMAGE+' none none true 0'
            return ''
        with patch.object(interface,'label',return_value='selqiro.offline='+'1'*32), \
                patch.object(interface,'docker',side_effect=command), \
                patch.object(interface,'check_container',side_effect=[None,rr.RightsError('control')]), \
                self.assertRaises(rr.RightsError):
            with interface.isolated(IMAGE):
                self.fail('unexpected control admission')
        self.assertEqual([x for k,x in seen if k=='start'],[TARGET])
        self.assertEqual([x for k,x in seen if k=='rm'],[CID,TARGET])

    def test_management_failure_does_not_launch(self):
        t = SimpleNamespace(control_image=IMAGE,cid=TARGET)
        with patch.object(management,'label',return_value='selqiro.offline='+'1'*32), \
                patch.object(management,'docker',side_effect=[CID,'','']) as calls, \
                patch.object(management,'check_container',side_effect=rr.RightsError('control')), \
                patch.object(management,'launch') as launch, self.assertRaises(rr.RightsError):
            with management.helper(t):
                self.fail('unexpected helper admission')
        launch.assert_not_called()
        self.assertEqual([c.args[0] for c in calls.call_args_list],['create','rm','ps'])

    def test_wrong_image_identity_entrypoint_or_order(self):
        for i,value in enumerate([TARGET,'sha256:'+'d'*64,'running','0:0','/bin/sh',['301'],
                                  [{'Type':'bind','Destination':'/tmp'}]]):
            data = record('target')
            data[i] = value
            with self.assertRaises(rr.RightsError):
                inspect('target',data)

    def test_rights_or_resource_change(self):
        alterations = dict(Privileged=True,ReadonlyRootfs=False,CapDrop=[],SecurityOpt=[],
                           GroupAdd=['0'],NetworkMode='bridge',PidMode='host',IpcMode='host',
                           UTSMode='host',UsernsMode='host',CgroupnsMode='host',LogConfig={'Type':'json-file'},
                           PortBindings={'80/tcp':[]},PublishAllPorts=True,Memory=0,PidsLimit=-1,
                           Ulimits=[],Devices=[{}],Mounts=[{}],Binds=['/tmp:/tmp'],VolumesFrom=[CID],
                           DeviceRequests=[{}],DeviceCgroupRules=['a *:* rwm'])
        for role in rr.PROFILES:
            for key, value in alterations.items():
                data = record(role)
                data[-1][key] = value
                with self.subTest(role=role,key=key), self.assertRaises(rr.RightsError):
                    inspect(role,data)

    def test_only_required_capabilities_on_correct_network(self):
        for role, extra in [('target',['NET_RAW']),('setup',['NET_RAW']),('meter',['NET_ADMIN']),
                            ('meter',['NET_RAW','NET_ADMIN']),('meter',[])]:
            data = record(role)
            data[-1]['CapAdd'] = extra
            with self.assertRaises(rr.RightsError):
                inspect(role,data)
        for role in ('setup','meter'):
            data = record(role)
            data[-1]['NetworkMode'] = 'container:'+CID
            with self.assertRaises(rr.RightsError):
                inspect(role,data)

    def test_temporary_storage_and_namespace(self):
        for key,val in [('Tmpfs',{'/tmp':'rw,exec'}),('Tmpfs',{}),('CgroupnsMode','host'),
                        ('ShmSize',0),('Sysctls',{})]:
            data = record('target')
            data[-1][key] = val
            with self.assertRaises(rr.RightsError):
                inspect('target',data)

    def test_inspection_failure_is_private(self):
        with patch.object(rr,'docker',side_effect=RuntimeError('private')), \
                self.assertRaisesRegex(rr.RightsError,'^container inspection$'):
            rr.check_container(IMAGE,CID,'target')
        with self.assertRaisesRegex(rr.RightsError,'^container inspection$'):
            inspect('meter',{'private':'unknown'})

    def test_live_reader_uses_all_four_roots(self):
        data = fixture()
        self.assertNotIn('private',data)
        t = trial(data)
        rr.verify_roles(t,ROOTS)
        self.assertFalse(t.stopped)
        files = [f'/proc/{pid}/{key}' for pid in ROOTS.values() for key in ('status','stat')]
        t.owner.assert_called_once_with('awk',rr.STATUS,'/proc/self/status',*files)

    def test_every_missing_field_or_duplicate_stops(self):
        rows = fixture().splitlines()
        for i,row in enumerate(rows):
            for bad in (rows[:i]+rows[i+1:],rows+[row]):
                t = trial('\n'.join(bad))
                with self.assertRaises(rr.RightsError):
                    rr.verify_roles(t,ROOTS)
                self.assertTrue(t.stopped)

    def test_role_changes_fail_closed(self):
        data = fixture()
        for row in data.splitlines()[1:]:
            bad = row.split()
            if bad[1].startswith('Cap'):
                bad[2:] = ['0000000000002000']
            elif bad[1] in ('Uid:', 'Gid:'):
                bad[3] = '0'
            else:
                bad[2:] = ['1' if bad[1] == 'Seccomp_filters:' else '0']
            t = trial(data.replace(row,' '.join(bad)))
            with self.assertRaises(rr.RightsError):
                rr.verify_roles(t,ROOTS)
            self.assertTrue(t.stopped)
        t = trial(data)
        t.owner.side_effect = RuntimeError('private')
        with self.assertRaisesRegex(rr.RightsError,'^role inspection$'):
            rr.verify_roles(t,ROOTS)
        self.assertTrue(t.stopped)


if __name__ == '__main__':
    unittest.main()
