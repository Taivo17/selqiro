"""Sealed continuation checks with a real temporary Git tree and original ZIP."""
import ast
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import types
import unittest
from unittest.mock import patch
import zipfile

ROOT = Path(__file__).resolve().parents[1]
RUNTIME = ROOT / 'scripts/releases/announcement_readability_continue'


def load_file(name, filename):
    value = types.ModuleType(name)
    value.__file__ = str(filename)
    exec(compile(Path(filename).read_bytes(), str(filename), 'exec'), value.__dict__)
    return value


PACKAGE = load_file('continuation_package_fixture', RUNTIME / 'package.py')


def git(where, *args):
    result = subprocess.run(['/usr/bin/git', '-C', str(where), '-c', 'core.hooksPath=/dev/null',
        '-c', 'core.fsmonitor=false', *args], capture_output=True, timeout=30, check=True,
        env={**os.environ, 'GIT_TERMINAL_PROMPT': '0'})
    return result.stdout.decode().strip()


class PackageTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp = tempfile.TemporaryDirectory(prefix='selqiro-readability-package-')
        cls.home = Path(cls.temp.name).resolve()
        original_builder = load_file('original_package_fixture',
            ROOT / 'scripts/releases/announcement_readability/package.py')
        cls.original = cls.home / 'original.zip'
        original_builder.build(ROOT, PACKAGE.CANDIDATE, 78, cls.original)
        if hashlib.sha256(cls.original.read_bytes()).hexdigest() != PACKAGE.ORIGINAL_ZIP:
            raise AssertionError('The original ZIP must be reproduced byte-for-byte from its commit')
        cls.repo = cls.home / 'source'
        git(cls.home, 'clone', '--shared', '--no-checkout', str(ROOT), str(cls.repo))
        git(cls.repo, 'update-ref', 'HEAD', PACKAGE.CANDIDATE)
        git(cls.repo, 'read-tree', PACKAGE.CANDIDATE)
        git(cls.repo, 'config', 'user.name', 'Package fixture')
        git(cls.repo, 'config', 'user.email', 'fixture@example.invalid')
        destination = cls.repo / PACKAGE.DIRECTORY
        destination.mkdir(parents=True)
        names = [name + '.py' for name in PACKAGE.MODULES] + ['bootstrap.py', 'README.txt']
        for name in names:
            (destination / name).write_bytes((RUNTIME / name).read_bytes())
        git(cls.repo, 'add', '--', PACKAGE.DIRECTORY)
        git(cls.repo, 'commit', '-m', 'Fixture continuation runtime')
        cls.source = git(cls.repo, 'rev-parse', 'HEAD')
        cls.archive = cls.home / 'continuation.zip'
        cls.proof = PACKAGE.build(cls.repo, cls.source, cls.original, cls.archive)
        cls.archive_raw = cls.archive.read_bytes()

    @classmethod
    def tearDownClass(cls):
        cls.temp.cleanup()

    def setUp(self):
        self.case = tempfile.TemporaryDirectory(prefix='selqiro-sealed-case-')
        self.case_root = Path(self.case.name).resolve()
        with zipfile.ZipFile(self.archive) as archive:
            archive.extractall(self.case_root)
        self.package_root = self.case_root / PACKAGE.PREFIX
        self.loader = load_file('continuation_bootstrap_fixture', self.package_root / 'jatka.py')

    def tearDown(self):
        self.case.cleanup()

    def rewrite_manifest(self, change):
        path = self.package_root / 'manifest.json'
        data = json.loads(path.read_bytes())
        change(data)
        raw = json.dumps(data, sort_keys=True, indent=2).encode() + b'\n'
        path.write_bytes(raw)
        self.loader.MANIFEST_SHA256 = hashlib.sha256(raw).hexdigest()

    def test_exact_package_preserves_original_and_mature_source_bytes(self):
        self.assertEqual(self.proof['archive_files'], 23)
        self.assertEqual(self.proof['candidate_commit'], PACKAGE.CANDIDATE)
        self.assertEqual(self.proof['candidate_tree'], PACKAGE.TREE)
        self.assertEqual(self.proof['runtime_source_tree'], git(self.repo, 'rev-parse', self.source + '^{tree}'))
        self.assertEqual(self.proof['application_tests_to_repeat'], 0)
        manifest = json.loads((self.package_root / 'manifest.json').read_bytes())
        self.assertEqual(manifest['original_report_bytes'], 69006)
        for name, raw in PACKAGE.original_files(self.original).items():
            self.assertEqual((self.package_root / name).read_bytes(), raw)
        for name in PACKAGE.SUPERVISOR_MODULES:
            expected = subprocess.check_output(['/usr/bin/git', '-C', str(ROOT), 'show',
                PACKAGE.CANDIDATE + ':' + PACKAGE.SUPERVISOR_DIRECTORY + name + '.py'])
            self.assertEqual((self.package_root / 'supervisor_runtime' / (name + '.py')).read_bytes(), expected)
        for name, digest in manifest['files'].items():
            self.assertEqual(hashlib.sha256((self.package_root / name).read_bytes()).hexdigest(), digest)

    def test_loader_binds_all_commands_before_returning_workflow(self):
        with patch('subprocess.Popen', side_effect=AssertionError('loader must not execute a command')):
            manifest, old_manifest, workflow = self.loader.load_verified(self.package_root)
        supervision = sys.modules['selqiro_announcement_readability_continue_supervision']
        for suffix in ('support', 'git_guard', 'verification'):
            self.assertIs(sys.modules['selqiro_announcement_readability_' + suffix].command,
                          supervision.command)
        self.assertEqual(manifest['candidate_commit'], old_manifest['candidate_commit'])
        self.assertTrue(callable(workflow.main))

    def test_tampered_supervisor_rejected_before_any_import(self):
        path = self.package_root / 'supervisor_runtime/transport.py'
        path.write_bytes(path.read_bytes() + b'\n# changed\n')
        with patch.object(self.loader, '_load') as imported:
            with self.assertRaisesRegex(ValueError, 'PACKAGE_FILE_CHANGED'):
                self.loader.load_verified(self.package_root)
        imported.assert_not_called()

    def test_symlinked_runtime_rejected_before_any_import(self):
        path = self.package_root / 'supervision.py'
        saved = self.case_root / 'outside.py'
        path.rename(saved)
        path.symlink_to(saved)
        with patch.object(self.loader, '_load') as imported:
            with self.assertRaisesRegex(ValueError, 'PACKAGE_FILE_INVALID'):
                self.loader.load_verified(self.package_root)
        imported.assert_not_called()

    def test_symlinked_runtime_directory_rejected(self):
        path = self.package_root / 'supervisor_runtime'
        saved = self.case_root / 'outside-directory'
        path.rename(saved)
        path.symlink_to(saved, target_is_directory=True)
        with self.assertRaisesRegex(ValueError, 'PACKAGE_DIRECTORY_INVALID'):
            self.loader.load_verified(self.package_root)

    def test_wrong_report_size_or_candidate_rejected_despite_resealed_manifest(self):
        for key, value in (('original_report_bytes', 69007), ('candidate_commit', '0' * 40),
                           ('test_count', True)):
            with self.subTest(key=key):
                original = (self.package_root / 'manifest.json').read_bytes()
                old_digest = self.loader.MANIFEST_SHA256
                self.rewrite_manifest(lambda data: data.update({key: value}))
                with self.assertRaisesRegex(ValueError, 'PACKAGE_RELEASE_BINDING_INVALID'):
                    self.loader.load_verified(self.package_root)
                (self.package_root / 'manifest.json').write_bytes(original)
                self.loader.MANIFEST_SHA256 = old_digest

    def test_missing_or_added_manifest_scope_rejected(self):
        self.rewrite_manifest(lambda data: data['files'].update({'extra.py': '0' * 64}))
        with self.assertRaisesRegex(ValueError, 'PACKAGE_FILE_SCOPE_CHANGED'):
            self.loader.load_verified(self.package_root)

    def test_original_zip_mutation_and_output_overwrite_refused(self):
        changed = self.case_root / 'changed.zip'
        changed.write_bytes(self.original.read_bytes() + b'changed')
        target = self.case_root / 'output.zip'
        with self.assertRaisesRegex(ValueError, 'ORIGINAL_ZIP_CHANGED'):
            PACKAGE.build(self.repo, self.source, changed, target)
        self.assertFalse(target.exists())
        target.write_bytes(b'keep existing')
        with self.assertRaisesRegex(ValueError, 'PACKAGE_OUTPUT_ALREADY_EXISTS'):
            PACKAGE.build(self.repo, self.source, self.original, target)
        self.assertEqual(target.read_bytes(), b'keep existing')

    def test_builder_reads_committed_tree_and_is_deterministic(self):
        path = self.repo / PACKAGE.DIRECTORY / 'README.txt'
        old = path.read_bytes()
        try:
            path.write_bytes(b'uncommitted working copy change\n')
            target = self.case_root / 'again.zip'
            proof = PACKAGE.build(self.repo, self.source, self.original, target)
            self.assertEqual(target.read_bytes(), self.archive_raw)
            self.assertEqual(proof['sha256'], self.proof['sha256'])
        finally:
            path.write_bytes(old)

    def test_mature_supervisor_drift_is_refused(self):
        path = self.repo / PACKAGE.SUPERVISOR_DIRECTORY / 'transport.py'
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text('# accidental mature supervisor change\n')
        git(self.repo, 'add', '--', str(path.relative_to(self.repo)))
        git(self.repo, 'commit', '-m', 'Fixture supervisor drift')
        drift = git(self.repo, 'rev-parse', 'HEAD')
        try:
            with self.assertRaisesRegex(ValueError, 'MATURE_SUPERVISOR_SOURCE_CHANGED'):
                PACKAGE.build(self.repo, drift, self.original, self.case_root / 'drift.zip')
        finally:
            git(self.repo, 'update-ref', 'HEAD', self.source)
            git(self.repo, 'read-tree', self.source)
            path.unlink()

    def test_all_sealed_python_is_39_compatible_and_regular(self):
        with zipfile.ZipFile(self.archive) as archive:
            for entry in archive.infolist():
                self.assertEqual(entry.external_attr >> 16, 0o100644)
                if entry.filename.endswith('.py'):
                    ast.parse(archive.read(entry).decode(), feature_version=(3, 9))


if __name__ == '__main__':
    unittest.main()
