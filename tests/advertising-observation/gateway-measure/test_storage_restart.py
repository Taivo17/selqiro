"""Simulate lifecycle receipts. These tests never talk to a Docker daemon."""
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

sys.path.append(str(Path(__file__).resolve().parent))
import storage_restart as trial


IMAGE = 'sha256:' + 'a'*64
CID = 'b'*64
LABEL = 'selqiro.offline=' + 'c'*32
BEFORE = '2026-12-30T09:30:01.123456Z'
AFTER = '2026-12-30T09:30:03.123456Z'


class StorageRestart(unittest.TestCase):
    def exercise(self, fault=None):
        self.events = []
        self.starts = 0

        def command(verb, *args, **kwargs):
            self.events.append(verb)
            if verb == 'create':
                self.assertEqual(args[-4:], ('--entrypoint', '/bin/sleep', IMAGE, '180'))
                for opt, value in [('--network','none'), ('--label',LABEL), ('--user','1000:1000'),
                                   ('--cap-drop','ALL'), ('--log-driver','none')]:
                    self.assertEqual(args[args.index(opt)+1], value)
                return CID
            if verb == 'exec':
                self.assertEqual(args[2], CID)
                self.events[-1] = args[-2] if args[-1]=='0' else args[-1]
                return 'OK'
            if verb == 'ps':
                self.assertEqual(args[-1], 'id='+CID)
                return CID if fault=='leftover' else ''
            self.assertEqual(args[-1], CID)
            if verb == 'start':
                self.starts += 1
            elif verb == 'inspect':
                if 'OOMKilled' in args[-2]:
                    return f'{CID} exited 137 {"true" if fault=="oom" else "false"} {BEFORE}'
                second = self.starts == 2
                cid = 'd'*64 if second and fault=='replaced' else CID
                stamp = AFTER if second and fault!='same_start' else BEFORE
                pid = '123' if second and fault!='same_pid' else '122'
                flag = ' extra' if fault=='mount' else ''
                return f'{cid} {IMAGE} {LABEL.split("=")[1]} 1000:1000 none none true running {pid} {stamp}{flag}'
            elif verb == 'kill':
                self.assertEqual(args, ('--signal','KILL',CID))
            elif verb == 'wait':
                return '0' if fault=='clean_exit' else '137'
            elif verb == 'rm':
                self.assertEqual(args, ('-fv',CID))
            else:
                self.fail('unexpected Docker operation')
            return CID

        def check(name,cid):
            self.assertEqual(cid,CID)
            self.events.append(name)
            if fault == name:
                raise RuntimeError('invalid contents')

        def rights(image,cid,role):
            self.assertEqual((image,cid,role),(IMAGE,CID,'storage'))
            check('rights',cid)

        with patch.object(trial,'check_container',rights), \
             patch.object(trial,'docker',command), patch('fixture_owners.docker',command), \
             patch.object(trial,'verify_empty',lambda cid:check('empty'+str(self.starts),cid)), \
             patch.object(trial,'verify_seeded',lambda cid:check('seeded',cid)):
            return trial.verify_restart(IMAGE,LABEL)

    def test_same_target_without_cleanup_between_boots(self):
        self.assertIs(self.exercise(),True)
        self.assertEqual(self.events, ['create','rights','start','inspect','empty1','/opt/fixture/cert.sh',
            'db-start','key-check','db-check','seeded','kill','wait','inspect',
            'start','inspect','empty2','rm','ps'])

    def test_reject_incomplete_evidence_and_always_remove(self):
        for fault in ('rights','empty1','seeded','empty2','oom','same_start','same_pid','replaced',
                      'mount','clean_exit','leftover'):
            with self.subTest(fault=fault):
                with self.assertRaises(RuntimeError):
                    self.exercise(fault)
                self.assertEqual(self.events[-2:], ['rm','ps'])

    def test_invalid_scope_never_creates_target(self):
        with patch.object(trial,'docker') as command:
            for image,label in [('latest',LABEL),(IMAGE,''),(IMAGE,LABEL+'0')]:
                with self.assertRaises(RuntimeError):
                    trial.verify_restart(image,label)
            command.assert_not_called()


if __name__ == '__main__':
    unittest.main()
