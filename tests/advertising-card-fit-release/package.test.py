"""Offline binding checks for the card image fitting adapter and unchanged release guards.

Synthetic fixture commits are used only inside these tests. They are never a
host packaging source, a user installer, or evidence of a real GitHub release.
"""
import ast
import hashlib
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch
import zipfile

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tests/mobile-layout'))
import runner_helpers as H

P = H.load('advertising_card_fit_packager', path=ROOT / 'scripts/releases/advertising_card_fit/package.py')


class Source(H.CommittedSource):
    def __init__(self):
        super().__init__()
        self.parents = [P.BASE]
        path = P.ACCEPTED_DIRECTORY + 'package.py'
        self.candidate[path] = (ROOT / path).read_bytes()
        self.base = dict(self.candidate)
        for name in ('settings.py', 'README.txt'):
            path = P.DIRECTORY + name
            self.candidate[path] = (ROOT / path).read_bytes()
        for path in P.TEST_FILES:
            self.candidate[path] = b'// Synthetic existence fixture; not a test result.\n'

    def git(self, repo, *args):
        if args == ('rev-parse', '--verify', '--end-of-options', self.commit + '^{commit}'):
            self.calls.append(args)
            return (self.commit + '\n').encode()
        if args[0] in ('show', 'cat-file') and args[-1].startswith(P.BASE + ':'):
            self.calls.append(args)
            path = args[-1].split(':', 1)[1]
            if path not in self.base:
                raise ValueError('PACKAGE_READ_ONLY_GIT_FAILED')
            return self.base[path] if args[0] == 'show' else b''
        return super().git(repo, *args)


class CardFitPackage(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix='selqiro-card-fit-package-test-')
        self.root = Path(self.temp.name).resolve()
        self.source = Source()
        self.git = patch.object(P, 'git', self.source.git)
        self.git.start()
        self.no_process = patch('subprocess.run', side_effect=AssertionError('Offline test cannot start a process'))
        self.no_process.start()

    def tearDown(self):
        self.no_process.stop()
        self.git.stop()
        self.temp.cleanup()

    def build(self, count=37, name='test-only.zip'):
        return P.build(self.root, 'candidate', count, self.root / name)

    def test_exact_commit_tree_scope_and_all_payload_bytes_are_bound(self):
        proof = self.build()
        again = self.build(name='test-only-again.zip')
        self.assertEqual(proof['sha256'], again['sha256'])
        self.assertEqual(proof['unchanged_runtime_sources'], 13)
        self.assertEqual(proof['display_only_replacements'], 4)
        self.assertEqual(proof['archive_files'], 18)
        self.assertEqual(proof['test_count'], 37)
        self.assertEqual(proof['release_scope'], 'advertising_card_per_device_image_fitting')
        self.assertEqual(proof['database_mutation'], 'none')
        self.assertEqual(proof['storage_object_mutation'], 'none')
        self.assertEqual(proof['mac_execution'], 'not_performed')
        expected = hashlib.sha256(self.source.base[P.ACCEPTED_DIRECTORY + 'package.py']).hexdigest()
        self.assertEqual(proof['accepted_packager_sha256'], expected)
        with zipfile.ZipFile(proof['file']) as sealed:
            prefix = P.PREFIX + '/'
            manifest = json.loads(sealed.read(prefix + 'manifest.json'))
            self.assertEqual(manifest['format'], 'selqiro-mobile-layout-package-v1')
            self.assertEqual(manifest['base_commit'], P.BASE)
            self.assertEqual(manifest['candidate_commit'], self.source.commit)
            self.assertEqual(manifest['candidate_tree'], self.source.tree)
            self.assertEqual(manifest['candidate_branch'], P.BRANCH)
            self.assertFalse(any(name.endswith(('.sql', '/cli.py', '/cli-pin.json', '/activate.py'))
                                 for name in sealed.namelist()))
            for name, digest in manifest['files'].items():
                self.assertEqual(hashlib.sha256(sealed.read(prefix + name)).hexdigest(), digest)
            original = self.source.base[P.ACCEPTED_DIRECTORY + 'bootstrap.py']
            self.assertEqual(sealed.read(prefix + 'uuenda.py'),
                             original.replace(b'@MANIFEST_SHA256@', proof['manifest_sha256'].encode()))
        self.assertEqual({path.name for path in (ROOT / P.DIRECTORY).iterdir()},
                         {'package.py', 'settings.py', 'README.txt'})
        self.assertTrue(all(call[0] in ('rev-parse', 'rev-list', 'show', 'cat-file')
                            for call in self.source.calls))

    def test_original_bootstrap_rebinds_owner_admin_routes_and_fixed_fit_persistence_review_suites(self):
        proof = self.build()
        with zipfile.ZipFile(proof['file']) as sealed:
            sealed.extractall(self.root)
        root = self.root / P.PREFIX
        with H.isolated_modules():
            bootstrap = H.load('card_fit_sealed_bootstrap', data=(root / 'uuenda.py').read_bytes())
            manifest, workflow = bootstrap.load_verified(root)
            support = sys.modules[H.REUSED_PREFIX + 'support']
            self.assertEqual(workflow.PREFIX, P.PREFIX)
            self.assertEqual(support.BASE, P.BASE)
            self.assertEqual(support.BRANCH, P.BRANCH)
            self.assertEqual(support.TEST_FILES, P.TEST_FILES)
            self.assertEqual(support.ROUTES, P.ROUTES)
            self.assertIn('/v2/my-area/advertising/page', support.ROUTES)
            self.assertIn('/v2/my-area/page', support.ROUTES)
            self.assertIn('tests/advertising-draft/creative.test.cjs', support.TEST_FILES)
            self.assertIn('tests/advertising-draft/presentation.test.cjs', support.TEST_FILES)
            self.assertIn('tests/advertising-card-fit/fit.test.cjs', support.TEST_FILES)
            self.assertIn('tests/advertising-draft/session.test.cjs', support.TEST_FILES)
            self.assertIn('tests/advertising-draft/server-store.test.cjs', support.TEST_FILES)
            self.assertIn('tests/advertising-mobile-image/protocol.test.cjs', support.TEST_FILES)
            self.assertIn('tests/advertising-review/protocol.test.cjs', support.TEST_FILES)
            self.assertIn('tests/advertising-review/client.test.cjs', support.TEST_FILES)
            self.assertIn('/v2/admin/advertising/page', support.ROUTES)
            self.assertEqual(len(support.TEST_FILES), 8)
            self.assertFalse(any('native' in path or 'browser' in path for path in support.TEST_FILES))
            self.assertEqual(manifest['candidate_commit'], self.source.commit)
            self.assertEqual(workflow.Verification.__bases__[0],
                             sys.modules[H.REUSED_PREFIX + 'verification'].Verification)

    def test_display_changes_are_exactly_four_literals_and_reversible(self):
        count = 0
        for filename, changes in P.DISPLAY_TEXT.items():
            original = self.source.base[P.ACCEPTED_DIRECTORY + filename]
            adapted = P.display_text(filename, original)
            before_ast, after_ast = ast.parse(original), ast.parse(adapted)
            old_values = [node.value for node in ast.walk(before_ast) if isinstance(node, ast.Constant)]
            new_values = [node.value for node in ast.walk(after_ast) if isinstance(node, ast.Constant)]
            self.assertEqual(len(old_values), len(new_values))
            self.assertEqual({(a, b) for a, b in zip(old_values, new_values) if a != b}, set(changes))
            for before, after in changes:
                adapted = adapted.replace(("'" + after + "'").encode(), ("'" + before + "'").encode())
                count += 1
            self.assertEqual(adapted, original)
            before, after = changes[0]
            literal = ("'" + before + "'").encode()
            for changed in (original.replace(literal, b"'changed message'"), original + b'\n' + literal):
                with self.assertRaisesRegex(ValueError, 'PACKAGE_DISPLAY_TEXT_SOURCE_CHANGED'):
                    P.display_text(filename, changed)
        self.assertEqual(count, 4)
        journal = self.source.base[P.ACCEPTED_DIRECTORY + 'journal.py']
        self.assertEqual(P.display_text('journal.py', journal), journal)

    def test_modified_accepted_packager_or_mobile_runtime_cannot_execute(self):
        for name in ('package', *P.MOBILE_RUNTIME):
            path = P.ACCEPTED_DIRECTORY + name + '.py'
            original = self.source.candidate[path]
            self.source.candidate[path] = b'raise AssertionError("changed source must not execute")\n'
            with self.subTest(path=path), self.assertRaisesRegex(ValueError, 'ACCEPTED_MOBILE_SOURCE_CHANGED'):
                self.build()
            self.source.candidate[path] = original
        self.assertFalse((self.root / 'test-only.zip').exists())

    def test_each_of_eleven_inherited_runtime_sources_remains_guarded(self):
        for path in self.source.base:
            if not path.startswith(('scripts/releases/my_area_management/',
                                    'scripts/releases/profile_announcements/')):
                continue
            original = self.source.candidate[path]
            self.source.candidate[path] += b'\n# synthetic rejected drift\n'
            with self.subTest(path=path), self.assertRaisesRegex(ValueError, 'ACCEPTED_RUNTIME_CHANGED'):
                self.build()
            self.source.candidate[path] = original
        self.assertFalse((self.root / 'test-only.zip').exists())

    def test_only_a_single_direct_child_of_installed_main_can_be_sealed(self):
        unrelated_parent = 'd' * 40
        for parents in ([], [unrelated_parent], [P.BASE, unrelated_parent], ['f' * 40]):
            self.source.parents = parents
            with self.subTest(parents=parents), self.assertRaisesRegex(ValueError, 'PACKAGE_EXPECTED_SINGLE_PARENT_REQUIRED'):
                self.build()
        self.assertFalse((self.root / 'test-only.zip').exists())

    def test_release_identity_tests_and_routes_cannot_drift(self):
        path = P.DIRECTORY + 'settings.py'
        original = self.source.candidate[path]
        changes = (
            (P.BASE, '0' * 40, 'PACKAGE_SETTINGS_BINDING_INVALID'),
            (P.BRANCH, 'work/other-release', 'PACKAGE_SETTINGS_BINDING_INVALID'),
            (P.PREFIX, 'different-package', 'PACKAGE_SETTINGS_BINDING_INVALID'),
            ('selqiro-mobile-layout-release-v1', 'unreviewed-v2', 'PACKAGE_SETTINGS_BINDING_INVALID'),
            (P.TEST_FILES[0], 'tests/unreviewed.test.cjs', 'PACKAGE_VERIFICATION_SCOPE_INVALID'),
            ('/v2/my-area/advertising/page', '/unreviewed/page', 'PACKAGE_VERIFICATION_SCOPE_INVALID'),
        )
        for before, after, error in changes:
            self.source.candidate[path] = original.replace(before.encode(), after.encode())
            with self.subTest(binding=before), self.assertRaisesRegex(ValueError, error):
                self.build()
        self.assertFalse((self.root / 'test-only.zip').exists())

    def test_missing_focused_test_invalid_count_or_existing_output_refuses_seal(self):
        for path in P.TEST_FILES:
            original = self.source.candidate.pop(path)
            with self.subTest(path=path), self.assertRaisesRegex(ValueError, 'PACKAGE_TEST_FILE_MISSING'):
                self.build()
            self.source.candidate[path] = original
        for count in (0, 501, True, 1.5):
            with self.subTest(count=count), self.assertRaisesRegex(ValueError, 'PACKAGE_TEST_COUNT_INVALID'):
                self.build(count=count)
        output = self.root / 'test-only.zip'
        output.write_bytes(b'preserve this existing file')
        with self.assertRaisesRegex(ValueError, 'PACKAGE_OUTPUT_INVALID'):
            self.build()
        self.assertEqual(output.read_bytes(), b'preserve this existing file')

    def test_unchanged_bootstrap_refuses_tampered_or_symlinked_payload(self):
        proof = self.build()
        with zipfile.ZipFile(proof['file']) as sealed:
            sealed.extractall(self.root)
        root = self.root / P.PREFIX
        with H.isolated_modules():
            bootstrap = H.load('card_fit_bad_bootstrap', data=(root / 'uuenda.py').read_bytes())
            path = root / 'workflow.py'
            original = path.read_bytes()
            path.write_bytes(original + b'\n# rejected tampered payload\n')
            with self.assertRaises(ValueError):
                bootstrap.load_verified(root)
            path.write_bytes(original)
            path.unlink()
            target = self.root / 'outside-workflow.py'
            target.write_bytes(original)
            path.symlink_to(target)
            with self.assertRaises(ValueError):
                bootstrap.load_verified(root)


if __name__ == '__main__':
    unittest.main(verbosity=2)
