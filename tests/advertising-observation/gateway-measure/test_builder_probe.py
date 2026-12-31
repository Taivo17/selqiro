"""Build-control regression tests. No daemon needed."""
from pathlib import Path
import sys
import unittest

sys.path.append(str(Path(__file__).resolve().parent))
from builder_probe import ROOT, classify, short
from image_layers import Stop
from test_layer_origin import regular, directory
from builder_check import BLOCKED, BLOCKED_SAMPLE, PROFILE, SAMPLE, CONTROL, compare


def fixture(kept):
    setup = {ROOT+k:regular(b'same') for k in ('a','b')}
    setup.update({ROOT+'state':regular(b'start'),ROOT+'x':regular(b'gone'),ROOT+'y':regular(b'gone')})
    setup.update({ROOT+'prior_'+k:directory() for k in ('a','b')})
    result = [setup,{ROOT+'state':regular(b'control')}]
    for key,folder,old,state in [('a','one','x',b'first'),('b','two','y',b'second')]:
        row = {ROOT+'state':regular(state),ROOT+folder:directory(),ROOT+'.wh.'+old:regular(b'')}
        if kept:
            row[ROOT+key] = regular(b'same')
            row[ROOT+'prior_'+key] = directory()
            row[ROOT+'prior_'+key+'/.wh..wh..opq'] = regular(b'')
        row[ROOT+'.wh.'+old][3] = 0o600 if kept else 0
        result.append(row)
    if kept:
        for layer in result:
            layer['etc'] = directory()
    return result


class Controls(unittest.TestCase):
    def test_two_encodings_are_observable(self):
        for kept in (0,1):
            self.assertEqual(classify(fixture(kept)),
                             dict(control=[0,0,0],rewrite_a=[kept,0,1],
                                  rewrite_b=[kept,0,1],changed=3,unexpected_peer=0,
                                  replaced=[kept]*2,delete_mode=[0o600*kept]*2,
                                  etc_layers=list(range(4)) if kept else []))

    def test_unexpected_peer(self):
        for i,k in ((1,'a'),(2,'b'),(3,'a')):
            rows = fixture(True)
            rows[i][ROOT+k] = regular(b'same')
            with self.assertRaises(Stop):
                classify(rows)

    def test_content_or_rights(self):
        for i,k in ((0,'a'),(2,'a'),(3,'b'),(3,'state'),(2,'.wh.x'),(3,'two/.wh..wh..opq')):
            rows = fixture(True)
            rows[i][ROOT+k] = regular(b'bad!')
            with self.assertRaises(Stop):
                classify(rows)
        rows = fixture(True)
        rows[2][ROOT+'a'][3] = 0o600
        with self.assertRaises(Stop):
            classify(rows)

    def test_partial(self):
        rows = fixture(False)
        del rows[3][ROOT+'.wh.y']
        for subset in (rows,rows[:3]):
            with self.assertRaises(Stop):
                classify(subset)

    def test_sanitized(self):
        for value in (None,'one two','v1\nBUILD_ENV text','a'*73):
            with self.assertRaises(Stop):
                short(value)


class Reproducibility(unittest.TestCase):
    def setUp(self):
        self.target = dict(PROFILE,redirect_dir='Y')
        self.calls = []

    def build(self,stage,context,env,index):
        self.calls.append(index)
        return str(index),dict(chain=str(index),inventory='checked')

    def test_require_setup(self):
        rows = fixture(False)
        del rows[0][ROOT+'x']
        with self.assertRaises(Stop):
            classify(rows)

    def test_reject_incomplete_or_contradictory(self):
        for key in self.target:
            env = self.target.copy()
            del env[key]
            with self.assertRaises(Stop):
                compare(None,None,env,CONTROL,SAMPLE,self.build)
        for key in CONTROL:
            observed = CONTROL.copy()
            del observed[key]
            with self.assertRaises(Stop):
                compare(None,None,self.target,observed,SAMPLE,self.build)
        for key in ('native','kernel','engine','runner','redirect_dir'):
            with self.assertRaises(Stop):
                compare(None,None,dict(self.target,**{key:'other'}),CONTROL,SAMPLE,self.build)
        with self.assertRaises(Stop):
            compare(None,None,self.target,classify(fixture(True)),SAMPLE,self.build)
        self.assertEqual(self.calls,[])

    def test_parent_copy_can_never_start_a_build(self):
        rows = fixture(False)
        rows[1]['etc'] = directory()
        with self.assertRaises(Stop):
            compare(None,None,self.target,classify(rows),SAMPLE,self.build)
        rows[1]['etc'][3] = 0o700
        with self.assertRaises(Stop):
            classify(rows)
        rows[1] = {ROOT+'state':regular(b'control'),'surprise':regular()}
        with self.assertRaises(Stop):
            classify(rows)
        self.assertEqual(self.calls,[])

    def test_native_blocked(self):
        env = dict(BLOCKED,redirect_dir='N')
        self.assertEqual(compare(None,None,env,classify(fixture(True)),BLOCKED_SAMPLE,self.build),
                         ('blocked_native',0))
        with self.assertRaises(Stop):
            compare(None,None,env,CONTROL,BLOCKED_SAMPLE,self.build)
        self.assertEqual(self.calls,[])

    def test_first_failure_has_no_retry(self):
        def stop(*args):
            self.calls.append(args[-1])
            raise Stop('denied')
        with self.assertRaises(Stop):
            compare(None,None,self.target,CONTROL,SAMPLE,stop)
        self.assertEqual(self.calls,[1])

    def test_pair(self):
        self.assertEqual(compare(None,None,self.target,CONTROL,SAMPLE,self.build),('exact_pair',2))
        self.assertEqual(self.calls,[1,2])
        for bad in ('image','chain','inventory'):
            def execute(a,b,c,i):
                return (1 if bad=='image' else i,
                        dict(chain=1 if bad=='chain' else i,inventory=i if bad=='inventory' else 1))
            with self.assertRaises(Stop):
                compare(None,None,self.target,CONTROL,SAMPLE,execute)


if __name__=='__main__':
    unittest.main()
