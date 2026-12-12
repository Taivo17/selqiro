#!/usr/bin/env python3
"""Sealed loader checks with synthetic files; never invoke the Mac workflow."""
import contextlib
import hashlib
import importlib.util
import io
import json
from pathlib import Path
import sys
import tempfile
import unittest
import zipfile

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / 'scripts/releases/profile_announcements'


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def encoded(value):
    return json.dumps(value, sort_keys=True).encode()


def module(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    value = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(value)
    return value


class PackageTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.path = Path(self.temp.name)
        self.entry = module('announcements_package_entry_fixture', SOURCE / 'bootstrap.py')
        self.module_keys = {self.entry.NAMESPACE + short for short in self.entry.MODULE_FILES}
        self.old_modules = {key: sys.modules.pop(key) for key in self.module_keys if key in sys.modules}
        self.addCleanup(self.restore_modules)
        inventory = {'format': 'selqiro-accepted-source-inventory-v1', 'commit_from_report': self.entry.BASE,
            'tree_oid': self.entry.TREE, 'source_count': 1,
            'evidence_boundary': {'execution_report_sha256': self.entry.INPUT_REPORT_SHA256},
            'files': {'src/legacy.ts': {'mode': '100644', 'blob': 'b' * 40, 'sha256': 'c' * 64}}}
        checks = {'app_tests_required': True, 'test_commands': {'profile_announcements': {
            'args': ['--test', '--test-reporter=tap', 'tests/announcements.cjs'],
            'required_tests': ['synthetic'], 'all_tests': ['synthetic']}}, 'build_routes': ['/page']}
        fixed = {'accepted-inventory.json': encoded(inventory), 'accepted-dependencies.json': encoded({
            'format': 'selqiro-installed-security-dependencies-v1'}), 'local-checks.json': encoded(checks),
            'database/cli-pin.json': b'{}', 'database/expected-contract.json': encoded({
            'format': 'selqiro-profile-announcements-release-contract-v1', 'baseline_sha256': 'a' * 64,
            'installed_sha256': 'b' * 64,
            'sql_sha256': {stage + '.sql': digest(b"SELECT '__RUN_NONCE__';")
                           for stage in ('preflight', 'apply', 'verify')}}),
            **{'database/' + stage + '.sql': b"SELECT '__RUN_NONCE__';" for stage in ('preflight', 'apply', 'verify')}}
        runtimes = {short + '.py': (SOURCE / (short + '.py')).read_bytes() for short in self.entry.MODULE_FILES}
        new = b'export const announcements = true;\n'
        self.manifest = {'format': 'selqiro-profile-announcements-package-v1', 'target_tree': 'd' * 40,
            'runtime_sha256': {name: digest(raw) for name, raw in runtimes.items()},
            'fixed_sha256': {name: digest(raw) for name, raw in fixed.items()},
            'artifacts_sha256': {'README.txt': digest(b'readme')},
            'payload': [{'path': 'src/legacy.ts', 'old_sha256': ['c' * 64], 'new_sha256': None, 'mode': 0o644},
                        {'path': 'src/new.ts', 'old_sha256': [None], 'new_sha256': digest(new), 'mode': 0o644}]}
        for name, raw in {**runtimes, **fixed, 'payload/src/new.ts': new, 'README.txt': b'readme'}.items():
            target = self.path / name
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(raw)
        self.entry.RELEASE_CONFIG = {'target_tree': 'd' * 40, 'source_count': 1,
            'payload_files': ['src/legacy.ts', 'src/new.ts'], 'checks': checks}
        self.seal()

    def restore_modules(self):
        for key in self.module_keys:
            sys.modules.pop(key, None)
        sys.modules.update(self.old_modules)

    def seal(self):
        raw = encoded(self.manifest)
        (self.path / 'manifest.json').write_bytes(raw)
        self.entry.MANIFEST_SHA256 = digest(raw)

    def test_exact_package_loads_deletion_without_reading_a_missing_payload(self):
        loaded, package = self.entry.load_verified(self.path)
        self.assertIsNone(package['rows'][0][1])
        self.assertEqual(package['target_tree'], 'd' * 40)
        self.assertEqual(loaded[self.entry.NAMESPACE + 'git_checks'].BASE_INDEX_ENTRIES, 1)
        self.assertNotIn('publish_requested', package)

    def test_sql_and_runtime_tamper_are_rejected_before_execution(self):
        for name in ('database/apply.sql', 'workflow.py'):
            original = (self.path / name).read_bytes()
            (self.path / name).write_bytes(original + b'\n# changed')
            with self.assertRaisesRegex(RuntimeError, 'PACKAGE_FILE_CHANGED'):
                self.entry.load_verified(self.path)
            (self.path / name).write_bytes(original)

    def test_reviewed_sql_and_native_fixture_receipts_match_the_mac_protocol(self):
        release = ROOT / 'supabase/releases/profile-announcements-v1'
        for name in ('preflight.sql', 'apply.sql', 'verify.sql', 'expected-contract.json'):
            raw = (release / name).read_bytes()
            (self.path / 'database' / name).write_bytes(raw)
            self.manifest['fixed_sha256']['database/' + name] = digest(raw)
        self.seal()
        loaded, package = self.entry.load_verified(self.path)
        protocol = loaded[self.entry.NAMESPACE + 'database_protocol']
        expected = protocol.contract(package['database_files']['expected-contract.json'])
        receipts = json.loads((ROOT / 'tests/profile-announcements-v1/sql/receipts.json').read_bytes())
        self.assertEqual(set(receipts), {'preflight', 'apply', 'verify'})
        for stage, receipt in receipts.items():
            parsed = protocol.parse_response(encoded([{'result': receipt}]), receipt['run_nonce'], stage, expected)
            self.assertEqual(parsed['state'], 'before' if stage == 'preflight' else 'after')
            self.assertEqual(parsed['read_only'], stage != 'apply')

    def test_source_payload_tamper_cannot_be_installed(self):
        (self.path / 'payload/src/new.ts').write_bytes(b'changed source')
        with self.assertRaisesRegex(RuntimeError, 'PACKAGE_FILE_CHANGED'):
            self.entry.load_verified(self.path)

    def test_extra_fixed_file_and_deleted_unowned_path_are_rejected(self):
        self.manifest['fixed_sha256']['database/other.sql'] = 'a' * 64
        self.seal()
        with self.assertRaisesRegex(RuntimeError, 'FIXED_SCOPE_INVALID'):
            self.entry.load_verified(self.path)
        del self.manifest['fixed_sha256']['database/other.sql']
        self.manifest['payload'][0]['path'] = 'src/unrelated.ts'
        self.seal()
        with self.assertRaisesRegex(RuntimeError, 'PAYLOAD_RELEASE_SCOPE_INVALID'):
            self.entry.load_verified(self.path)

    def test_native_image_config_is_allowed_without_opening_other_root_files(self):
        for name, raw in (('next.config.ts', b'export default {outputFileTracingIncludes: {}};\n'),
                          ('package.json', b'{"changed":true}\n')):
            target = self.path / 'payload' / name
            target.write_bytes(raw)
            self.manifest['payload'].append({'path': name, 'old_sha256': [None],
                                            'new_sha256': digest(raw), 'mode': 0o644})
            self.entry.RELEASE_CONFIG['payload_files'].append(name)
        self.seal()
        with self.assertRaisesRegex(RuntimeError, 'PAYLOAD_RELEASE_SCOPE_INVALID'):
            self.entry.load_verified(self.path)
        self.manifest['payload'].pop()
        self.entry.RELEASE_CONFIG['payload_files'].pop()
        self.seal()
        _, package = self.entry.load_verified(self.path)
        self.assertIn('next.config.ts', [row['path'] for row, _ in package['rows']])

    def test_no_argument_requires_explicit_publish_before_any_workflow(self):
        old = sys.argv
        sys.argv = ['uuenda.py']
        try:
            with contextlib.redirect_stdout(io.StringIO()) as output:
                code = self.entry.main()
        finally:
            sys.argv = old
        self.assertEqual(code, 1)
        self.assertIn('STOP: USE_EXACT_PUBLISH_COMMAND', output.getvalue())

    def test_builder_recovers_accepted_following_installation_with_11_deletions(self):
        builder = module('announcements_package_builder_fixture', SOURCE / 'package.py')
        prior_zip = ROOT.parent / 'deliverables/selqiro-v2-jalgimine-20261212.zip'
        prior_report = ROOT.parent / 'upload/selqiro-v2-jalgimine-20261212-raport-20261212-094149Z-0a56522e8717.json'
        if not prior_zip.is_file() or not prior_report.is_file():
            self.skipTest('Accepted deployment artifacts are only present in the release workspace')
        inventory, dependencies = builder.accepted_inventory(ROOT, prior_zip, prior_report)
        self.assertEqual(inventory['commit_from_report'], builder.BASE)
        self.assertEqual(inventory['tree_oid'], builder.BASE_TREE)
        self.assertEqual(inventory['source_count'], 3725)
        self.assertEqual(json.loads(dependencies)['format'], 'selqiro-installed-security-dependencies-v1')
        with zipfile.ZipFile(prior_zip) as previous:
            manifest = json.loads(previous.read(builder.PRIOR_PREFIX + 'manifest.json'))
        removed = {row['path'] for row in manifest['payload'] if row['new_sha256'] is None}
        self.assertEqual(len(removed), 11)
        self.assertTrue(removed.isdisjoint(inventory['files']))


if __name__ == '__main__':
    unittest.main(verbosity=2)
