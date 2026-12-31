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
import layer_witness as provenance
from image_layers import fingerprint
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
        return audit.check_raw(self.raw,self.added,self.expected)

    def test_denial_unchanged(self):
        before = deepcopy(self.raw)
        self.assertTrue(self.check_raw())
        self.assertEqual(self.raw,before)
        with self.assertRaisesRegex(image_gate.Stop,'layer_12'):
            image_gate.compare(self.raw,self.expected)

    def test_exact_still_compares_every_layer(self):
        added = [{k:v for k,v in row.items() if not k.startswith('opt/repeat')}
                 for row in self.added]
        self.assertFalse(audit.check_raw(self.expected,added,self.expected))
        added[0]['x']=regular()
        with self.assertRaises(image_gate.Stop):
            audit.check_raw(self.expected,added,self.expected)

    def test_a_clean_build_can_verify_only_the_same_path_and_record(self):
        path = 'test'
        expected = {fingerprint(path):fingerprint([path,regular()])}
        lower = {path:(1,regular())}
        self.assertEqual(provenance.replay(2,lower,expected),1)
        for previous in [{},{'else':(1,regular())},{path:(1,regular(b'two'))},
                         {path:(2,regular())}]:
            with self.assertRaises(image_gate.Stop):
                provenance.replay(2,previous,expected)

    def test_summary_cannot_silently_drop_a_change(self):
        vis = dict.fromkeys(audit.DELTA, 'test')
        scopes = {i:12 if i==16 else 0 for i in audit.DELTA}
        entries = [dict(layer=i,differences=[]) for i,v in audit.DELTA.items()
                   for _ in range(v-scopes[i])]
        entries[0]['differences']=['new']
        result = audit.explain(True,entries,scopes,vis)
        self.assertEqual((result['raw'],result['different'],result['repeated']),('denied',1,13))
        with self.assertRaisesRegex(image_gate.Stop,'unaccounted'):
            audit.explain(True,entries[:-1],scopes,vis)

    def test_complete_row_comparison_and_fixed_common_set(self):
        p = 'opt/file'
        common = 'opt/other'
        rows = {p:regular(),common:regular()}
        self.enterContext(patch.dict(provenance.ORDINARY,{12:[fingerprint(p)]}))
        self.enterContext(patch.dict(provenance.COMMON,{12:fingerprint(
            [fingerprint(common)+fingerprint([common,rows[common]])])}))
        def diff(lower):
            return provenance.copies(12,rows,lower,True)[0]['differences']
        self.assertEqual(diff({}),['new'])
        self.assertEqual(diff({p:(10,regular())}),[])
        self.assertEqual(diff({p:(10,regular(b'two'))}),['content'])
        other = regular()
        other[3] = 0o400
        self.assertEqual(diff({p:(10,other)}),['mode'])
        rows[common] = regular(b'two')
        with self.assertRaisesRegex(image_gate.Stop,'common_records'):
            diff({p:(10,regular())})

    def test_projection_cannot_hide_a_lower_file_or_alter_headers(self):
        targets = ['files/item'+str(i) for i in range(12)]
        newdirs = ['usr/new'+str(i) for i in range(12)]
        deletions = ['files/.wh.'+p.split('/')[1] for p in targets]
        opaque = [p+'/.wh..wh..opq' for p in newdirs]
        rows = {p:regular(b'') for p in deletions+opaque}
        rows.update({p:directory() for p in newdirs})
        rows[deletions[0]][5] = 'unused'
        original = deepcopy(rows)
        lower = {p:(1,regular()) for p in targets}
        self.enterContext(patch.object(provenance,'DELETIONS',
                          fingerprint(sorted(map(fingerprint,deletions)))))
        self.enterContext(patch.object(provenance,'OPAQUE',
                          fingerprint(sorted(map(fingerprint,opaque)))))
        scope,num = provenance.deletion_scope(16,rows,lower,True)
        self.assertEqual(rows,original)
        self.assertEqual(num,12)
        self.assertNotEqual(scope,original)
        for key in [newdirs[0],newdirs[0]+'/hidden']:
            with self.assertRaisesRegex(image_gate.Stop,'hidden_lower'):
                provenance.deletion_scope(16,rows,{**lower,key:(1,regular())},True)
        rows[deletions[0]] = regular(b'new')
        with self.assertRaisesRegex(image_gate.Stop,'marker_bytes'):
            provenance.deletion_scope(16,rows,lower,True)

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
