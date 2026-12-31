"""Measurement-branch integration checks. No Docker or gateway execution."""
import json
import os
from pathlib import Path
import subprocess as sp
import sys
import unittest
from unittest.mock import Mock, patch

sys.path.append(str(Path(__file__).resolve().parent))
import builder_check as check
import builder_receipt as receipt
import image_gate
from image_layers import Stop, fingerprint


def line(key,data):
    return key+' '+json.dumps(data,sort_keys=True,separators=(',',':'))


def fixture(allowed):
    catalog = image_gate.policy()
    env = line('BUILD_ENV',check.PROFILE if allowed else check.BLOCKED)
    sample = check.SAMPLE if allowed else check.BLOCKED_SAMPLE
    control = check.CONTROL if allowed else check.NATIVE
    data = [env,'BUILD_SAMPLE '+sample,line('BUILD_CONTROL',control),env]
    count = 2 if allowed else 0
    for i in range(count):
        image = 'sha256:'+str(i)*64
        chain = str(i+2)*64
        data.extend([env,env,'MEASURE_IMAGE '+image,'RAW_REVIEW '+fingerprint(catalog)+' 1 0 1'])
        data.extend(WITNESS)
        data.append(line('LAYER_AUDIT',dict(raw='exact',inventory=fingerprint(catalog),
                    catalog=image_gate.PIN,entries=39086,chain=chain,visible=VISIBLE,
                    extra=0,repeated=0,different=0,opaque=0,common_deletions=12,
                    historical_sample=None,grants=0,role_starts=0)))
        data.append(line('BUILD_RECHECK',dict(image=image,chain=chain,checks=5,grants=0)))
    data.extend([env,line('BUILD_RESULT',dict(outcome='exact_pair' if allowed else 'blocked_native',
                builds=count,context=catalog['context'],rejection_checks=count*5,
                grants=0,role_starts=0))])
    return data


# The transcript tests use private placeholders for the two historical commitments.
WITNESS = ['comparison '+str(i) for i in range(15)]
VISIBLE = {'example':'projection'}


def validate(rows):
    with patch.object(receipt,'WITNESS',fingerprint(sorted(WITNESS))), \
         patch.object(receipt,'VISIBLE',fingerprint(VISIBLE)):
        return receipt.verify('\n'.join(rows)+'\n')


class Measurement(unittest.TestCase):
    def test_only_one_explicit_mode(self):
        script = Path(__file__).with_name('container.sh')
        for args in ([],['--layers'],['--layers-only',''],['--layers-only --other']):
            r = sp.run(['/bin/bash',script,*args],env={'PATH':'/nonexistent'},capture_output=True)
            self.assertEqual((r.returncode,r.stdout,r.stderr),(2,b'',b''))
        r = sp.run(['/bin/bash',script,'--layers-only'],
                   env={'PATH':'/nonexistent',image_gate.TICKET:''},capture_output=True)
        self.assertEqual((r.returncode,r.stdout,r.stderr),(2,b'',b''))

    def test_no_inherited_ticket(self):
        execute = Mock()
        with patch.dict(os.environ,{image_gate.TICKET:'unexpected'}),self.assertRaises(Stop):
            check.compare(None,None,check.PROFILE,check.CONTROL,check.SAMPLE,execute)
        execute.assert_not_called()

    def test_complete_sample_required_before_build(self):
        execute = Mock()
        for env,data,wrong in ((check.PROFILE,check.CONTROL,check.BLOCKED_SAMPLE),
                               (check.BLOCKED,check.NATIVE,check.SAMPLE)):
            for sample in (wrong,'',None,'0'*64):
                with self.assertRaises(Stop):
                    check.compare(None,None,env,data,sample,execute)
        execute.assert_not_called()

    def test_no_incomplete_readback(self):
        report = dict(chain='1'*64,entries=39086)
        for value in (None,b'',b'A2_PASS\n',b'control_grants=0\n'):
            with self.assertRaises(Stop):
                check.check_readback(value,report)

    def test_both_outcomes(self):
        self.assertEqual(validate(fixture(True)),'exact_pair')
        self.assertEqual(validate(fixture(False)),'blocked_native')

    def test_missing_and_duplicate_events(self):
        for allowed in (False,True):
            rows = fixture(allowed)
            for i in range(len(rows)):
                for change in (rows[:i]+rows[i+1:],rows[:i]+[rows[i]]+rows[i:]):
                    with self.assertRaises(Stop):
                        validate(change)

    def test_wrong_result_and_unexpected_work(self):
        for allowed in (False,True):
            rows = fixture(allowed)
            for row in ('MEASURE_PASS','MEASURE_IMAGE sha256:'+'1'*64,'A2_LIVE','BUILD_CLASS exact_pair'):
                with self.assertRaises(Stop):
                    validate(rows+[row])
            for key in ('grants','role_starts','builds','context','rejection_checks'):
                item = json.loads(rows[-1].split(' ',1)[1])
                item[key] = 1
                with self.assertRaises(Stop):
                    validate(rows[:-1]+[line('BUILD_RESULT',item)])
            with self.assertRaises(Stop):
                validate(rows[:-1]+[rows[-1].replace('{"builds":','{"grants":0,"builds":')])

    def test_reuse_cross_binding_and_mutation(self):
        rows = fixture(True)
        for before,after in (('sha256:'+'0'*64,'sha256:'+'1'*64),('2'*64,'3'*64),
                             ('"checks":5','"checks":4'),('"raw":"exact"','"raw":"denied"'),
                             ('"entries":39086','"entries":39112'),('"extra":0','"extra":26'),
                             (image_gate.PIN,'f'*64)):
            changed = [s.replace(before,after) for s in rows]
            self.assertNotEqual(changed,rows)
            with self.assertRaises(Stop):
                validate(changed)
        a,b = [i for i,row in enumerate(rows) if row.startswith('BUILD_RECHECK ')]
        rows[a],rows[b] = rows[b],rows[a]
        with self.assertRaises(Stop):
            validate(rows)


if __name__=='__main__':
    unittest.main()
