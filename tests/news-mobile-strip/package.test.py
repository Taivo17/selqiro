"""Offline binding checks for the thin News-strip adapter; no runtime duplication."""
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

P = H.load('news_strip_packager', path=ROOT / 'scripts/releases/news_mobile_strip/package.py')


class Source(H.CommittedSource):
    def __init__(self):
        super().__init__()
        self.parents = [P.BASE]
        self.candidate[P.ACCEPTED_DIRECTORY + 'package.py'] = (ROOT / P.ACCEPTED_DIRECTORY / 'package.py').read_bytes()
        self.base = dict(self.candidate)
        for name in ('settings.py', 'README.txt'):
            self.candidate[P.DIRECTORY + name] = (ROOT / P.DIRECTORY / name).read_bytes()

    def git(self, repo, *args):
        if args == ('rev-parse', '--verify', '--end-of-options', self.commit + '^{commit}'):
            self.calls.append(args)
            return (self.commit + '\n').encode()
        if args[0] in ('show', 'cat-file') and args[-1].startswith(P.BASE + ':'):
            self.calls.append(args)
            name = args[-1].split(':', 1)[1]
            if name not in self.base:
                raise ValueError('PACKAGE_READ_ONLY_GIT_FAILED')
            return self.base[name] if args[0] == 'show' else b''
        return super().git(repo, *args)


class FollowUpPackage(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix='selqiro-news-strip-package-')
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

    def build(self):
        return P.build(self.root, 'candidate', 28, self.root / 'follow-up.zip')

    def test_new_release_binding_reuses_fifteen_sources_without_copying_runtime_files(self):
        proof = self.build()
        self.assertEqual(proof['unchanged_runtime_sources'], 15)
        self.assertEqual(proof['archive_files'], 18)
        self.assertEqual(proof['test_count'], 28)
        self.assertEqual(proof['accepted_mobile_base'], P.BASE)
        self.assertEqual(proof['accepted_packager_sha256'], hashlib.sha256(self.source.base[P.ACCEPTED_DIRECTORY + 'package.py']).hexdigest())
        with zipfile.ZipFile(proof['file']) as archive:
            prefix = P.PREFIX + '/'
            manifest = json.loads(archive.read(prefix + 'manifest.json'))
            self.assertEqual(manifest['base_commit'], P.BASE)
            self.assertEqual(manifest['candidate_commit'], self.source.commit)
            self.assertEqual(manifest['candidate_branch'], P.BRANCH)
            self.assertEqual(manifest['format'], 'selqiro-mobile-layout-package-v1')
            self.assertFalse(any(name.endswith(('.sql', '/cli.py', '/cli-pin.json')) for name in archive.namelist()))
            for name in ('journal', 'verification', 'workflow'):
                self.assertEqual(archive.read(prefix + name + '.py'), self.source.base[P.ACCEPTED_DIRECTORY + name + '.py'])
            original = self.source.base[P.ACCEPTED_DIRECTORY + 'bootstrap.py']
            self.assertEqual(archive.read(prefix + 'uuenda.py'), original.replace(b'@MANIFEST_SHA256@', proof['manifest_sha256'].encode()))
            for name, digest in manifest['files'].items():
                self.assertEqual(hashlib.sha256(archive.read(prefix + name)).hexdigest(), digest)
        self.assertEqual({path.name for path in (ROOT / P.DIRECTORY).iterdir()}, {'package.py', 'settings.py', 'README.txt'})
        self.assertTrue(all(call[0] in ('rev-parse', 'rev-list', 'show', 'cat-file') for call in self.source.calls))

    def test_original_bootstrap_accepts_new_identity_and_fixed_verification_scope(self):
        proof = self.build()
        with zipfile.ZipFile(proof['file']) as archive:
            archive.extractall(self.root)
        root = self.root / P.PREFIX
        with H.isolated_modules():
            bootstrap = H.load('strip_sealed_bootstrap', data=(root / 'uuenda.py').read_bytes())
            manifest, workflow = bootstrap.load_verified(root)
            support = sys.modules[H.REUSED_PREFIX + 'support']
            self.assertEqual(workflow.PREFIX, P.PREFIX)
            self.assertEqual(support.BASE, P.BASE)
            self.assertEqual(support.BRANCH, P.BRANCH)
            self.assertEqual(support.TEST_FILES, P.TEST_FILES)
            self.assertEqual(support.ROUTES, P.ROUTES)
            self.assertEqual(manifest['candidate_commit'], self.source.commit)
            self.assertEqual(workflow.Verification.__bases__[0], sys.modules[H.REUSED_PREFIX + 'verification'].Verification)

    def test_modified_old_packager_or_mobile_runtime_is_refused_before_any_archive(self):
        for name in ('package', *P.MOBILE_RUNTIME):
            path = P.ACCEPTED_DIRECTORY + name + '.py'
            original = self.source.candidate[path]
            self.source.candidate[path] = b'raise AssertionError("changed source must not execute")\n'
            with self.subTest(name=name), self.assertRaisesRegex(ValueError, 'ACCEPTED_MOBILE_SOURCE_CHANGED'):
                self.build()
            self.source.candidate[path] = original
        self.assertFalse((self.root / 'follow-up.zip').exists())

    def test_inherited_mature_runtime_guard_remains_active(self):
        path = 'scripts/releases/my_area_management/git_guard.py'
        self.source.candidate[path] += b'\n# changed mature runtime\n'
        with self.assertRaisesRegex(ValueError, 'ACCEPTED_RUNTIME_CHANGED'):
            self.build()
        self.assertFalse((self.root / 'follow-up.zip').exists())

    def test_exact_new_parent_and_fixed_scope_cannot_drift(self):
        for parents in ([], [H.P.BASE], [P.BASE, 'f' * 40]):
            self.source.parents = parents
            with self.subTest(parents=parents), self.assertRaisesRegex(ValueError, 'PACKAGE_EXPECTED_SINGLE_PARENT_REQUIRED'):
                self.build()
        self.source.parents = [P.BASE]
        path = P.DIRECTORY + 'settings.py'
        self.source.candidate[path] = self.source.candidate[path].replace(P.TEST_FILES[0].encode(), b'tests/unreviewed.test.cjs')
        with self.assertRaisesRegex(ValueError, 'PACKAGE_VERIFICATION_SCOPE_INVALID'):
            self.build()
        self.assertFalse((self.root / 'follow-up.zip').exists())


if __name__ == '__main__':
    unittest.main(verbosity=2)
