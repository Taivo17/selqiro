"""Private, synthetic layers for the build-only provenance check."""
from pathlib import Path
import sys
import unittest

sys.path.append(str(Path(__file__).resolve().parent))
from image_layers import Stop, digest
from layer_origin import LayerIndex


def regular(data=b'one'):
    return ['30',0,0,0o644,len(data),'',{},digest(data)]


def directory():
    return ['35',0,0,0o755,0,'',{},'']


def link(kind='32'):
    return [kind,0,0,0o777,0,'target',{},'']


class LayerOriginTests(unittest.TestCase):
    def test_latest_visible_copy_and_exact_path(self):
        index = LayerIndex()
        self.assertEqual(index.observe(1,{'first':regular(),'tree':directory()}),{})
        self.assertEqual(index.observe(2,{'second':regular(),'tree':directory()}),{'tree':1})
        expected = {'first':1,'second':2,'tree':2}
        rows = {'first':regular(),'second':regular(),'tree':directory()}
        self.assertEqual(index.observe(3,rows),expected)
        self.assertEqual(index.observe(4,rows),{p:3 for p in rows})

    def test_same_size_but_changed_content_never_matches_an_older_version(self):
        index = LayerIndex()
        for number,data in enumerate((b'one',b'two',b'one'),1):
            self.assertEqual(index.observe(number,{'item':regular(data)}),{})
        self.assertEqual(index.observe(4,{'item':regular()}),{'item':3})

    def test_content_and_metadata_have_to_match(self):
        for field,value in ((1,81),(2,82),(3,0o600),(4,4),
                            (6,{'SCHILY.xattr.user.note':'x'}),(7,digest(b'two'))):
            with self.subTest(field=field):
                index = LayerIndex()
                index.observe(1,{'item':regular()})
                changed = regular()
                changed[field] = value
                self.assertEqual(index.observe(2,{'item':changed}),{})
        index = LayerIndex()
        index.observe(1,{'item':directory()})
        self.assertEqual(index.observe(2,{'item':regular(b'')}),{})

    def test_links_and_date_normalized_credentials_are_excluded(self):
        index = LayerIndex()
        rows = {'etc':directory(),'etc/shadow':regular(),'etc/shadow-':regular(),
                'target':regular(),'symbolic':link(),'hard':link('31')}
        index.observe(1,rows)
        self.assertEqual(index.observe(2,rows),{'etc':1,'target':1})

    def test_whiteout_removes_only_the_named_subtree(self):
        index = LayerIndex()
        rows = {'a':directory(),'a/b':directory(),'a/b/child':regular(),
                'a/beta':regular(),'unrelated':regular()}
        index.observe(1,rows)
        self.assertEqual(index.observe(2,{'a/.wh.b':regular(b'')}),{})
        self.assertEqual(index.observe(3,rows),{'a':1,'a/beta':1,'unrelated':1})
        self.assertEqual(index.observe(4,{'a/b/child':regular()}),{'a/b/child':3})

    def test_reintroduced_item_is_new_regardless_of_archive_order(self):
        for reverse in (False,True):
            with self.subTest(reverse=reverse):
                index = LayerIndex()
                index.observe(1,{'item':regular(),'peer':regular()})
                entries = [('item',regular()),('.wh.item',regular(b'')),('peer',regular())]
                rows = dict(reversed(entries) if reverse else entries)
                self.assertEqual(index.observe(2,rows),{'peer':1})
                self.assertEqual(index.observe(3,{'item':regular()}),{'item':2})

    def test_opaque_directory_hides_old_children_but_preserves_new_ones(self):
        for reverse in (False,True):
            with self.subTest(reverse=reverse):
                index = LayerIndex()
                rows = {'a':directory(),'a/old':regular(),'a/sub':directory(),
                        'a/sub/deep':regular(),'ab':regular()}
                index.observe(1,rows)
                entries = [('a/.wh..wh..opq',regular(b'')),('a/old',regular())]
                self.assertEqual(index.observe(2,dict(reversed(entries) if reverse else entries)),{})
                self.assertEqual(index.observe(3,rows),{'a':1,'a/old':2,'ab':1})

    def test_replacing_a_directory_invalidates_all_older_descendants(self):
        for replacement in (regular(),link()):
            with self.subTest(kind=replacement[0]):
                index = LayerIndex()
                rows = {'a':directory(),'a/child':regular(),'other':regular()}
                index.observe(1,rows)
                self.assertEqual(index.observe(2,{'a':replacement}),{})
                self.assertEqual(index.observe(3,rows),{'other':1})
                self.assertEqual(index.observe(4,{'a/child':regular()}),{'a/child':3})

    def test_implicit_directory_is_not_resurrected(self):
        index = LayerIndex()
        index.observe(1,{'a/child':regular()})
        index.observe(2,{'a':regular()})
        index.observe(3,{'a':directory()})
        self.assertEqual(index.observe(4,{'a/child':regular()}),{})

    def test_root_opaque_marker_hides_all_prior_records(self):
        index = LayerIndex()
        rows = {'one':regular(),'dir':directory(),'dir/two':regular()}
        index.observe(1,rows)
        self.assertEqual(index.observe(2,{'one':regular(),'.wh..wh..opq':regular(b'')}),{})
        self.assertEqual(index.observe(3,rows),{'one':2})

    def test_no_repeat_through_file_or_symlink_ancestor(self):
        for ancestor in (regular(),link()):
            with self.subTest(kind=ancestor[0]):
                index = LayerIndex()
                index.observe(1,{'a':directory(),'a/child':regular()})
                self.assertEqual(index.observe(2,{'a/child':regular(),'a':ancestor}),{})
                self.assertEqual(index.observe(3,{'a/child':regular()}),{})

    def test_alt_regular_marker_still_requires_empty_content(self):
        for body in (b'',b'bad'):
            index = LayerIndex()
            index.observe(1,{'test':regular()})
            row = regular(body)
            row[0] = '00'
            if body:
                with self.assertRaises(Stop):
                    index.observe(2,{'.wh.test':row})
            else:
                index.observe(2,{'.wh.test':row})
                self.assertEqual(index.observe(3,{'test':regular()}),{})

    def test_bad_whiteout_targets_cannot_be_interpreted_as_deletions(self):
        for path in ('a/.wh.','a/.wh..','a/.wh...','a/.wh..wh.other','a/.wh.hidden/sub'):
            with self.subTest(path=path),self.assertRaises(Stop):
                LayerIndex().observe(1,{path:regular(b'')})

    def test_layer_numbers_cannot_skip_repeat_or_start_at_zero(self):
        for sequence in ((0,),(2,),(1,1),(1,3),(1,2,1)):
            with self.subTest(sequence=sequence):
                index = LayerIndex()
                for i in sequence[:-1]:
                    index.observe(i,{'a':regular()})
                with self.assertRaises(Stop):
                    index.observe(sequence[-1],{'b':regular()})

    def test_archive_root_is_never_an_extra_file(self):
        index = LayerIndex()
        layer = {'.':directory(),'item':regular()}
        self.assertEqual(index.observe(1,layer),{})
        self.assertEqual(index.observe(2,layer),{'item':1})
        self.assertIn('.',layer)
        with self.assertRaises(Stop):
            index.observe(3,{'.':regular()})

    def test_paths_must_be_unambiguous(self):
        for path in ('a//b','a/./b','a/../b','/a','a/'):
            with self.subTest(path=path),self.assertRaises(Stop):
                LayerIndex().observe(1,{path:regular()})

    def test_malformed_whiteouts_are_rejected(self):
        for path in ('.wh.x','a/.wh..wh..opq'):
            for row in (directory(),regular(),link()):
                with self.subTest(path=path,kind=row[0]),self.assertRaises(Stop):
                    LayerIndex().observe(1,{path:row})


if __name__=='__main__':
    unittest.main()
