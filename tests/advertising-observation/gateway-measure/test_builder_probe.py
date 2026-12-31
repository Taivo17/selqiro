"""Build-control regression tests. No daemon needed."""
from pathlib import Path
import sys
import unittest

sys.path.append(str(Path(__file__).resolve().parent))
from builder_probe import ROOT, Stop, classify, short
from test_layer_origin import regular, directory


def fixture(kept):
    setup = {ROOT+k:regular(b'same') for k in ('a','b')}
    result = [setup,{ROOT+'state':regular(b'control')}]
    for key,folder,old,state in [('a','one','x',b'first'),('b','two','y',b'second')]:
        row = {ROOT+'state':regular(state),ROOT+folder:directory(),ROOT+'.wh.'+old:regular(b'')}
        if kept:
            row[ROOT+key] = regular(b'same')
            row[ROOT+folder+'/.wh..wh..opq'] = regular(b'')
        result.append(row)
    return result


class Controls(unittest.TestCase):
    def test_two_encodings_are_observable(self):
        for kept in (0,1):
            self.assertEqual(classify(fixture(kept)),
                             dict(control=[0,0,0],rewrite_a=[kept,kept,1],
                                  rewrite_b=[kept,kept,1],changed=3,unexpected_peer=0))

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


if __name__=='__main__':
    unittest.main()
