#!/usr/bin/env python3
"""Read-only lease and preserved-proof checks; no command or service runs."""
import contextlib
import fcntl
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import sys
import tempfile
import unittest
from unittest import mock

sys.dont_write_bytecode = True
ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / 'scripts/releases/profile_announcements'
DIAGNOSTIC = ROOT / 'scripts/diagnostics/profile_announcements_preflight'
PREFIX = 'selqiro_announcement_diagnostic_'


def load(name):
    spec = importlib.util.spec_from_file_location(PREFIX + name, DIAGNOSTIC / (name + '.py'))
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    return module


support = load('support')
binding = load('binding')


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def encoded(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True).encode() + b'\n'


def write(path, raw, mode=0o600):
    path.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    path.write_bytes(raw)
    path.chmod(mode)


def snapshot(path):
    return {str(item.relative_to(path)): (item.read_bytes(), item.stat().st_mode & 0o777,
            item.stat().st_mtime_ns) for item in path.rglob('*') if item.is_file()}


class BindingTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory(prefix='selqiro-announcement-binding-')
        self.addCleanup(temporary.cleanup)
        self.home = Path(temporary.name).resolve() / 'home'
        self.home.mkdir(mode=0o700)
        self.package = self.home / 'Downloads' / binding.ORIGINAL_DIRECTORY
        self.target = self.home / 'selqiro'
        untouched, old, updated, new = b'unchanged source\n', b'old source\n', b'updated source\n', b'new source\n'
        inventory = {'format': 'selqiro-accepted-source-inventory-v1',
            'commit_from_report': binding.BASE, 'tree_oid': '721043a84053fc0f846d70b8f876ae5e88da1b9c',
            'source_count': 2, 'evidence_boundary': {'execution_report_sha256':
                'bb41a730d6c9a50fe28ede37313b85684a1c891846f4afe99028b7abe65ba3cd'},
            'files': {'src/untouched.ts': {'mode': '100644', 'blob': 'b' * 40, 'sha256': sha(untouched)},
                      'src/replace.ts': {'mode': '100644', 'blob': 'c' * 40, 'sha256': sha(old)}}}
        checks = {'app_tests_required': True, 'test_commands': {'profile_announcements': {
            'args': ['--test', '--test-reporter=tap', 'tests/example.cjs'],
            'required_tests': ['retained proof'], 'all_tests': ['retained proof']}},
            'build_routes': ['/page']}
        dependencies = {'format': 'selqiro-installed-security-dependencies-v1',
            'toolchain': {name: {'path': '/sealed/tools/' + name,
                                'resolved': '/sealed/tools/' + name, 'sha256': 'd' * 64}
                          for name in ('node', 'npm')}}
        sql = b"SELECT '__RUN_NONCE__';\n"
        contract = {'format': 'selqiro-profile-announcements-release-contract-v1',
            'baseline_sha256': 'a' * 64, 'installed_sha256': 'b' * 64,
            'sql_sha256': {name + '.sql': sha(sql) for name in ('preflight', 'apply', 'verify')}}
        fixed = {'accepted-inventory.json': encoded(inventory),
            'accepted-dependencies.json': encoded(dependencies), 'local-checks.json': encoded(checks),
            'database/cli-pin.json': b'{}', 'database/expected-contract.json': encoded(contract),
            **{'database/' + stage + '.sql': sql for stage in ('preflight', 'apply', 'verify')}}
        names = ('support', 'reporting', 'process_snapshot', 'process_cleanup', 'error_summary',
            'transport', 'journal', 'runtime_check', 'git_command', 'git_checks', 'dependencies',
            'release_scope', 'local_checks', 'source_stage', 'cli', 'database_protocol', 'database', 'workflow')
        runtime = {name + '.py': (SOURCE / (name + '.py')).read_bytes() for name in names}
        payload = [{'path': 'src/replace.ts', 'old_sha256': [sha(old)], 'new_sha256': sha(updated), 'mode': 0o644},
                   {'path': 'src/new.ts', 'old_sha256': [None], 'new_sha256': sha(new), 'mode': 0o644}]
        manifest = {'format': 'selqiro-profile-announcements-package-v1', 'target_tree': 'e' * 40,
            'runtime_sha256': {name: sha(raw) for name, raw in runtime.items()},
            'fixed_sha256': {name: sha(raw) for name, raw in fixed.items()},
            'artifacts_sha256': {'README.txt': sha(b'fixture readme')}, 'payload': payload}
        manifest_raw = encoded(manifest)
        self.manifest_sha = sha(manifest_raw)
        config = {'target_tree': manifest['target_tree'], 'source_count': 2,
                  'payload_files': [row['path'] for row in payload], 'checks': checks}
        entry = (SOURCE / 'bootstrap.py').read_text().replace('__MANIFEST_SHA256__', self.manifest_sha)
        entry = entry.replace("'__RELEASE_CONFIG__'", repr(config)).encode()
        for name, raw in {**runtime, **fixed, 'manifest.json': manifest_raw,
            'uuenda.py': entry, 'README.txt': b'fixture readme',
            'payload/src/replace.ts': updated, 'payload/src/new.ts': new}.items():
            write(self.package / name, raw, 0o644)
        self.journal = self.home / ('Library/Application Support/Selqiro/'
            'profile-announcements-20261212') / self.manifest_sha
        self.journal.mkdir(parents=True, mode=0o700)
        self.journal.parent.chmod(0o700)
        write(self.journal / 'update.lock', b'')
        write(self.journal / 'before/src/replace.ts', old)
        write(self.journal / 'npm-user-empty.npmrc', b'')
        write(self.journal / 'npm-global-empty.npmrc', b'')
        for name, raw in {'src/replace.ts': updated, 'src/new.ts': new, 'src/untouched.ts': untouched,
            '.git/HEAD': b'ref: refs/heads/main\n', '.git/refs/heads/main': (binding.BASE + '\n').encode(),
            '.git/index': b'synthetic unchanged index',
            'supabase/.temp/project-ref': b'vyjletlmwoiwxsnsunlm\n'}.items():
            write(self.target / name, raw, 0o644)
        build = {'.next/BUILD_ID': b'saved-build',
            '.next/server/app-paths-manifest.json': encoded({'/page': 'app/page.js'}),
            '.next/routes-manifest.json': b'{}', '.next/build-manifest.json': b'{}',
            '.next/prerender-manifest.json': b'{}', '.next/server/app/page.js': b'saved route'}
        for name, raw in build.items():
            write(self.target / name, raw, 0o644)
        logs = {'profile_announcements': b'TAP version 13\n# Subtest: retained proof\nok 1 - retained proof\n'
            b'1..1\n# tests 1\n# suites 0\n# pass 1\n# fail 0\n# cancelled 0\n# skipped 0\n# todo 0\n',
            'handoff': b'HANDOFF_CHECK=PASS\n', 'build': b'Next.js 16.4.6\nCompiled successfully\n'}
        proofs = {'profile_announcements': {'reporter': 'tap', 'required_tests': ['retained proof'],
            'unselected_pattern_skips': 0, 'tests': 1, 'suites': 0, 'pass': 1, 'fail': 0,
            'cancelled': 0, 'skipped': 0, 'todo': 0}, 'handoff': {'generated_handoff': 'matches_current_state'},
            'build': {'framework': 'Next.js', 'version': '16.4.6', 'compiled_successfully': True}}
        for name, raw in logs.items():
            write(self.journal / (name + '-passed.log'), raw)
        release_files = {name.removeprefix('database/'): raw for name, raw in fixed.items()
                         if name.startswith('database/')}
        self.report = {'format': 'selqiro-profile-announcements-update-20261212-v1',
            'scope': 'profile_announcements', 'target': binding.EXPECTED_TARGET, 'base': binding.BASE,
            'run_id': self.manifest_sha, 'package_sha256': self.manifest_sha,
            'verification_inputs_sha256': self.manifest_sha,
            'stage': 'stopped_preserved', 'error_code': 'CLI_EXECUTION_FAILED',
            'database': 'not_performed', 'database_apply_count': 0, 'commit': None, 'push': 'not_run',
            'database_requests': [{'stage': 'preflight', 'read_only': True, 'status': 'not_confirmed',
                                   'error_code': 'CLI_EXECUTION_FAILED'}],
            'installed_dependencies': dependencies, 'local_check_contract': checks,
            'database_release': {'project_ref': 'vyjletlmwoiwxsnsunlm',
                'contract': {key: contract[key] for key in ('format', 'baseline_sha256', 'installed_sha256')},
                'files_sha256': {name: sha(raw) for name, raw in release_files.items()}},
            'installed_paths': [row['path'] for row in payload],
            'initial_hashes': {row['path']: row['old_sha256'][0] for row in payload},
            'initial_index': {'sha256': sha(b'synthetic unchanged index'),
                'entries_sha256': 'f' * 64, 'entries_source': sha(binding.canonical(inventory))},
            'tests': 'passed', **{stage: 'passed' for stage in logs},
            'local_checks': {stage: {'status': 'passed', 'inputs_sha256': self.manifest_sha,
                'bytes': len(raw), 'sha256': sha(raw), 'proof': proofs[stage]} for stage, raw in logs.items()},
            'commands': [{'stage': stage, 'status': 'ok', 'exit_code': 0, 'cleanup_status': 'confirmed',
                'stdout_sha256': sha(raw)} for stage, raw in logs.items()],
            'build_artifacts': {name: sha(raw) for name, raw in build.items()},
            'npm_config_files': {'format': 'selqiro-empty-npm-config-v1', 'files': {
                name: {'sha256': sha(b''), 'bytes': 0, 'mode': 0o600}
                for name in ('npm-user-empty.npmrc', 'npm-global-empty.npmrc')}},
            **{name: 'not_performed' for name in ('storage_operations', 'storage_state',
                'storage_object_operations', 'api_operations', 'keychain_operations',
                'application_row_deletion', 'account_closure_deletion', 'smtp_auth_configuration',
                'dependency_install', 'provider_configuration', 'legacy_ad_backfill')},
            **{name: 0 for name in ('storage_update_count', 'api_request_count', 'keychain_read_count')},
            'storage_requests': [], 'api_requests': []}
        self.raw_report = encoded(self.report)
        self.cursor = {'format': binding.CURSOR_FORMAT, 'sequence': 1, 'name': 'state-000001.json',
                       'sha256': sha(self.raw_report), 'bytes': len(self.raw_report)}
        write(self.journal / self.cursor['name'], self.raw_report)
        write(self.journal / 'cursor.json', encoded(self.cursor))
        self.stack = contextlib.ExitStack()
        self.addCleanup(self.stack.close)
        for name, value in {'ORIGINAL_ENTRY_SHA256': sha(entry), 'ORIGINAL_MANIFEST_SHA256': self.manifest_sha,
                            'FAILED_REPORT_SHA256': sha(self.raw_report), 'FAILED_REPORT_BYTES': len(self.raw_report)}.items():
            self.stack.enter_context(mock.patch.object(binding, name, value))
        self.stack.enter_context(mock.patch('subprocess.Popen', side_effect=AssertionError('No command allowed')))
        self.initial = snapshot(self.home)

    def verify(self, current):
        dependencies = current.modules[binding.ORIGINAL_NAMESPACE + 'dependencies']
        with mock.patch.object(dependencies, 'installed_snapshot', return_value=self.report['installed_dependencies']) as read:
            result = current.verify_local(self.target)
        self.assertEqual(read.call_args.args[1], {'PATH': '/sealed/tools'})
        return result

    def assert_lock_available(self):
        descriptor = os.open(self.journal / 'update.lock', os.O_RDONLY)
        try:
            fcntl.flock(descriptor, fcntl.LOCK_EX | fcntl.LOCK_NB)
        finally:
            os.close(descriptor)

    def test_exact_loader_reuses_proofs_without_original_writes_or_commands(self):
        with binding.bind_original(self.home) as current:
            self.assertEqual(fcntl.fcntl(current.lock_fd, fcntl.F_GETFL) & os.O_ACCMODE, os.O_RDONLY)
            result = self.verify(current)
            self.assertEqual(result['source_count'], 3)
            self.assertEqual(result['build_artifact_count'], 6)
            self.assertEqual(result['database_apply_count'], 0)
            self.assertEqual(self.verify(current), result)
        self.assertEqual(snapshot(self.home), self.initial)
        self.assert_lock_available()
        self.assertNotIn(binding.ORIGINAL_NAMESPACE + 'workflow', sys.modules)

    def test_missing_original_lock_or_cursor_is_never_created(self):
        for name in ('update.lock', 'cursor.json'):
            path = self.journal / name
            raw = path.read_bytes()
            path.unlink()
            before = snapshot(self.home)
            with self.assertRaises(support.Stop):
                with binding.bind_original(self.home):
                    self.fail('Missing original state cannot bind')
            self.assertEqual(snapshot(self.home), before)
            self.assertFalse(path.exists())
            write(path, raw)
        self.assert_lock_available()

    def test_an_existing_updater_lease_blocks_diagnostic_without_writing(self):
        descriptor = os.open(self.journal / 'update.lock', os.O_RDONLY)
        try:
            fcntl.flock(descriptor, fcntl.LOCK_EX | fcntl.LOCK_NB)
            with self.assertRaisesRegex(support.Stop, 'ORIGINAL_UPDATE_IS_RUNNING'):
                with binding.bind_original(self.home):
                    self.fail('Concurrent installer lease must block diagnostic')
        finally:
            os.close(descriptor)
        self.assertEqual(snapshot(self.home), self.initial)
        self.assert_lock_available()

    def test_changed_cursor_is_detected_and_original_lease_is_released(self):
        with self.assertRaisesRegex(support.Stop, 'ORIGINAL_CURSOR_CHANGED'):
            with binding.bind_original(self.home) as current:
                write(self.journal / 'cursor.json', encoded({**self.cursor, 'sequence': 2}))
                current.check_unchanged()
        self.assert_lock_available()

    def test_changed_source_build_or_index_cannot_reuse_old_success(self):
        cases = [('src/new.ts', 'ORIGINAL_SOURCE_CHANGED'),
                 ('.next/server/app/page.js', 'BUILD_ARTIFACTS_CHANGED'),
                 ('.git/index', 'ORIGINAL_INDEX_CHANGED'),
                 ('.git/refs/heads/main', 'ORIGINAL_BASE_CHANGED')]
        for name, error in cases:
            path = self.target / name
            raw = path.read_bytes()
            with self.subTest(path=name):
                with binding.bind_original(self.home) as current:
                    write(path, b'changed state', 0o644)
                    with self.assertRaisesRegex(support.Stop, error):
                        self.verify(current)
                    write(path, raw, 0o644)
            self.assert_lock_available()

    def test_changed_proof_log_or_source_backup_is_refused_without_rebuild(self):
        for name, error in [('build-passed.log', 'LOCAL_CHECK_LOG_CHANGED'),
                            ('before/src/replace.ts', 'ORIGINAL_BACKUP_CHANGED')]:
            path = self.journal / name
            raw = path.read_bytes()
            with binding.bind_original(self.home) as current:
                write(path, b'changed proof')
                with self.assertRaisesRegex(support.Stop, error):
                    self.verify(current)
                write(path, raw)
        self.assert_lock_available()

    def test_tampered_entry_is_refused_before_any_original_code_executes(self):
        path = self.package / 'uuenda.py'
        write(path, b"raise AssertionError('must never execute')\n", 0o644)
        before = snapshot(self.home)
        with self.assertRaisesRegex(support.Stop, 'ORIGINAL_ENTRY_CHANGED'):
            with binding.bind_original(self.home):
                self.fail('Tampered original loader cannot run')
        self.assertEqual(snapshot(self.home), before)
        self.assert_lock_available()

    def test_preexisting_original_modules_are_refused_and_never_removed(self):
        name = binding.ORIGINAL_NAMESPACE + 'support'
        sentinel = object()
        with mock.patch.dict(sys.modules, {name: sentinel}):
            with self.assertRaisesRegex(support.Stop, 'PRELOADED_HELPER_REFUSED'):
                with binding.bind_original(self.home):
                    self.fail('Foreign runtime modules must not be used')
            self.assertIs(sys.modules[name], sentinel)
        self.assert_lock_available()

    def test_package_mutation_during_lease_is_detected_on_context_exit(self):
        with self.assertRaisesRegex(support.Stop, 'ORIGINAL_PACKAGE_CHANGED'):
            with binding.bind_original(self.home):
                write(self.package / 'README.txt', b'changed package', 0o644)
        self.assert_lock_available()

    def test_private_checkpoint_change_or_symlink_cannot_bind(self):
        path = self.journal / self.cursor['name']
        raw = path.read_bytes()
        write(path, raw + b' ')
        with self.assertRaisesRegex(support.Stop, 'ORIGINAL_CHECKPOINT_CHANGED'):
            with binding.bind_original(self.home):
                self.fail('Changed checkpoint cannot bind')
        path.unlink()
        external = self.home / 'external-report.json'
        write(external, raw)
        path.symlink_to(external)
        with self.assertRaisesRegex(support.Stop, 'ORIGINAL_CHECKPOINT_INVALID'):
            with binding.bind_original(self.home):
                self.fail('Symlink checkpoint cannot bind')
        self.assert_lock_available()


if __name__ == '__main__':
    unittest.main()
