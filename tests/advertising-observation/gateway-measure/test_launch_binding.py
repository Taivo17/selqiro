"""No Docker operations. Exercise the exact gate in front of supervised()."""
import contextlib
import io
import os
from pathlib import Path
import subprocess as sp
import sys
import unittest
from unittest.mock import patch

sys.path.append(str(Path(__file__).resolve().parent))
import builder_receipt as receipt
import driver_io
import image_gate
import launch_binding as bind
import log_guard
import test_builder_receipt as builder
from image_layers import Stop, fingerprint


FIRST, SECOND = ('sha256:'+n*64 for n in '01')
CHAIN = '3'*64
PROOF = bind.Proof(FIRST,SECOND,CHAIN)


def transcript():
    return ['PRIVATE_LOG_UNIT_PASS invalid=67','RESTART_UNIT_PASS invalid=16','BUILD_STREAM',
            *builder.fixture(True),'BUILD_TARGET '+SECOND,
            'STAGE_REMOVED build_tree=1','BUILD_CLASS exact_pair']


def read(rows):
    with patch.object(receipt,'WITNESS',fingerprint(sorted(builder.WITNESS))), \
         patch.object(receipt,'VISIBLE',fingerprint(builder.VISIBLE)):
        return bind.parse(('\n'.join(rows)+'\n').encode())


class Launch(unittest.TestCase):
    def setUp(self):
        self.enterContext(contextlib.redirect_stdout(io.StringIO()))
        self.start = self.enterContext(patch.object(log_guard,'supervised'))
        self.same = self.enterContext(patch.object(bind,'same'))
        self.gate = self.enterContext(patch.object(image_gate,'verify'))
        self.enterContext(patch.object(sys,'argv',['log_guard','--measure']))

    def test_parser_keeps_order_and_requires_removal(self):
        data = transcript()
        self.assertEqual(read(data),(PROOF,SECOND))
        for i in [0,1,2,3,len(data)-4,len(data)-3,len(data)-2,len(data)-1]:
            with self.assertRaises(Stop):
                read(data[:i]+data[i+1:])
            with self.assertRaises(Stop):
                read(data[:i]+[data[i]]+data[i:])
        for line in ['STAGE_REMOVED build_tree=0','STAGE_REMOVED build_tree=1 extra']:
            with self.assertRaises(Stop):
                read(data[:-2]+[line,data[-1]])

    def test_no_proof_or_swapped_sibling(self):
        for proof,target in [(None,SECOND),(PROOF,FIRST),(PROOF,None),
                             (PROOF,'sha256:'+'5'*64),(PROOF,'name:tag')]:
            with patch.object(bind,'fresh',return_value=(proof,target)),self.assertRaises(Stop):
                log_guard.main()
        self.gate.assert_not_called()
        self.start.assert_not_called()

    def test_wrong_chain_incomplete_or_absent_readback(self):
        for data in (b'',None,self.receipt().replace(CHAIN.encode(),b'f'*64),
                     self.receipt().replace(b'hidden_stop=1',b'hidden_stop=0')):
            self.gate.return_value = data
            with patch.object(bind,'fresh',return_value=(PROOF,SECOND)),self.assertRaises(Stop):
                log_guard.main()
        self.start.assert_not_called()

    def test_no_direct_cli_or_inherited_authority(self):
        with patch.object(bind.sp,'run') as child:
            for args in ([],[SECOND,image_gate.policy()['context']],['--measure',SECOND]):
                with patch.object(sys,'argv',['log_guard',*args]),self.assertRaises(ValueError):
                    log_guard.main()
            with patch.dict(os.environ,{image_gate.TICKET:''}),self.assertRaises(Stop):
                log_guard.main()
            child.assert_not_called()
        self.start.assert_not_called()

    def test_failed_or_rejected_builder_cannot_start(self):
        for code,data in [(0,b''),(1,b'BUILD_CLASS exact_pair\n'),
                          (0,b'STAGE_REMOVED build_tree=1\nBUILD_CLASS blocked_native\n')]:
            with patch.object(bind.sp,'run',return_value=sp.CompletedProcess([],code,data)) as child:
                with self.assertRaises(Stop):
                    log_guard.main()
                child.assert_called_once()
        self.start.assert_not_called()
        self.gate.assert_not_called()

    def test_control_must_fail_for_the_right_reason(self):
        bind.controls(PROOF,SECOND)
        self.gate.assert_not_called()
        with patch.object(bind,'checked',side_effect=Stop('other')),self.assertRaises(Stop):
            bind.controls(PROOF,SECOND)
        with patch.object(bind,'checked',return_value=None),self.assertRaises(Stop):
            bind.controls(PROOF,SECOND)

    def test_environment_change_stops_before_supervisor(self):
        self.gate.return_value = self.receipt()
        self.same.side_effect = Stop('builder_changed')
        with patch.object(bind,'fresh',return_value=(PROOF,SECOND)),self.assertRaises(Stop):
            log_guard.main()
        self.start.assert_not_called()

    def receipt(self):
        p = image_gate.policy()
        return (f"A2_PASS layers=20 base=8 entries=39086 deb=466 npm=15 files={p['files']} "
                "missing_stop=1 changed_stop=1 unexpected_stop=1 mode_stop=1 hidden_stop=1 "
                f"control_grants=0 catalog={image_gate.PIN} chain={CHAIN}\n").encode()

    def test_exact_fresh_image_only_once(self):
        self.gate.return_value = self.receipt()
        self.start.return_value = b'controlled'
        with patch.object(bind,'fresh',return_value=(PROOF,SECOND)) as fresh:
            self.assertEqual(log_guard.main(),self.receipt()+b'controlled')
        fresh.assert_called_once()
        self.gate.assert_called_once_with(SECOND,image_gate.policy()['context'])
        self.same.assert_called_once()
        self.start.assert_called_once()
        image,callback = self.start.call_args.args
        self.assertEqual(image,SECOND)
        with self.assertRaises(ValueError):
            callback(FIRST,{})

    def test_never_pull_on_create(self):
        with patch.object(driver_io.sp,'run',return_value=sp.CompletedProcess([],0,b'ok',b'')) as child:
            driver_io.docker('create','--network','none',SECOND)
            self.assertEqual(child.call_args.args[0],
                             ['docker','create','--pull=never','--network','none',SECOND])
            driver_io.docker('volume','create','--label','private')
            self.assertEqual(child.call_args.args[0],['docker','volume','create','--label','private'])


if __name__=='__main__':
    unittest.main()
