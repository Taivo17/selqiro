"""Build audit controls. Use the actual raw gate with synthetic layer records."""
from contextlib import redirect_stdout
from copy import deepcopy
import io
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

sys.path.append(str(Path(__file__).resolve().parent))
import image_gate
import layer_audit as audit
from layer_origin import LayerIndex
from test_layer_origin import regular,directory


class Comparison(unittest.TestCase):
    def setUp(self):
        rows = [{} for _ in range(20)]
        extra = {}
        for n,count in audit.DELTA.items():
            rows[n-1]['opt/keep'+str(n)] = regular()
            extra[n] = {'opt/repeat'+str(n)+'_'+str(k):regular() if k%2==0 else directory()
                        for k in range(count)}
            rows[0].update(deepcopy(extra[n]))
        self.expected = {'layers':[audit.summary(r) for r in rows],'history':'fixed'}
        for n,items in extra.items():
            rows[n-1].update(items)
        self.rows = rows
        self.added = rows[8:]
        self.raw = dict(self.expected,layers=[audit.summary(r) for r in rows])
        self.enterContext(patch.object(audit,'HISTORICAL',audit.sample(self.added)))
        self.enterContext(patch.object(audit,'COUNTS',{n:{'opt':count+1}
                                                      for n,count in audit.DELTA.items()}))
        self.enterContext(redirect_stdout(io.StringIO()))

    def check_raw(self):
        index = LayerIndex()
        matches = {n:index.observe(n,r) for n,r in enumerate(self.rows,1)}
        return audit.examine(self.raw,self.added,matches,self.expected)

    def test_denial_does_not_change_with_a_complete_explanation(self):
        before = deepcopy(self.raw)
        result = self.check_raw()
        self.assertEqual(self.raw,before)
        self.assertEqual((result['state'],result['raw'],result['extra']),('repeated','denied',26))
        self.assertEqual(sum(r['files']+r['dirs'] for r in result['layers']),26)
        with self.assertRaisesRegex(image_gate.Stop,'layer_12'):
            image_gate.compare(self.raw,self.expected)

    def test_clean_build_cannot_explain_earlier_drift(self):
        added = [{k:v for k,v in row.items() if not k.startswith('opt/repeat')}
                 for row in self.added]
        result = audit.examine(self.expected,added,{},self.expected)
        self.assertEqual((result['state'],result['extra']),('clean',0))

    def test_same_size_change_and_changed_rights_fail(self):
        original = deepcopy(self.rows[15])
        for column,value in ((3,0o600),(7,regular(b'two')[7])):
            self.rows[15]['opt/repeat16_0'][column] = value
            self.raw['layers'][15] = audit.summary(self.rows[15])
            with self.assertRaises(image_gate.Stop):
                self.check_raw()
            self.rows[15].update(deepcopy(original))

    def test_matching_extras_cannot_conceal_another_change(self):
        self.rows[15]['opt/keep16'] = regular(b'two')
        self.raw['layers'][15] = audit.summary(self.rows[15])
        with self.assertRaisesRegex(image_gate.Stop,'layer_16'):
            self.check_raw()

    def test_configuration_must_match_too(self):
        self.raw['history'] = 'another'
        with self.assertRaisesRegex(image_gate.Stop,'inventory'):
            self.check_raw()

    def test_wrong_pattern_and_missing_source_are_rejected(self):
        with patch.object(audit,'HISTORICAL','other'), self.assertRaisesRegex(image_gate.Stop,'sample'):
            self.check_raw()
        with patch.object(audit,'DELTA',{12:1}), self.assertRaisesRegex(image_gate.Stop,'pattern'):
            self.check_raw()
        self.added.pop()
        with self.assertRaisesRegex(image_gate.Stop,'length'):
            self.check_raw()


if __name__=='__main__':
    unittest.main()
