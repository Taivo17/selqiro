"""Focused continuation recovery checks; no network, SQL or app build is run."""
import copy
from contextlib import contextmanager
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

REPO = Path(__file__).resolve().parents[2]
RUNNER = REPO / 'scripts/releases/profile_announcements_continue'
PREFIX = 'selqiro_profile_announcements_continue_'


def load(name):
    value = types.ModuleType(PREFIX + name)
    value.__file__ = str(RUNNER / (name + '.py'))
    sys.modules[value.__name__] = value
    exec(compile(Path(value.__file__).read_bytes(), value.__file__, 'exec'), value.__dict__)
    return value


S = load('support')
REPORTING = load('reporting')
J = load('journal')
PRIOR = load('prior')
SOURCE = load('source')
DB = load('database')


class MemoryJournal:
    def __init__(self):
        self.data = {'publish_requested': True, 'database_apply_count': 0,
                     'database': 'not_performed', 'database_requests': []}
        self.save_failed = False
        self.saved = []

    def save(self):
        self.saved.append(copy.deepcopy(self.data))


class DatabaseHarness:
    def __init__(self, before='before', verify='after', lost=False, cleanup=True):
        self.events = []
        self.before, self.after, self.lost, self.cleanup = before, verify, lost, cleanup
        self.binding = {'contract': {'baseline_sha256': S.BASELINE_SQL_SHA256,
                                    'installed_sha256': S.INSTALLED_SQL_SHA256}, 'files_sha256': {}}
        self.modules = {S.OLD_PREFIX + 'database': self,
                        S.OLD_PREFIX + 'transport': self}

    def release_binding(self, _):
        return self.binding

    def require_command_cleanup(self, journal):
        S.require(self.cleanup, 'PREVIOUS_PROCESS_CLEANUP_UNCONFIRMED')

    def query(self, journal, home, target, package, stage, guard):
        guard()
        if stage == 'apply':
            self.assert_durable_intent(journal)
        self.events.append(stage)
        response = {'stage': stage, 'state': self.before if stage == 'preflight' else self.after,
                    'run_nonce': str(len(journal.data['database_requests']) + 1).zfill(32)}
        item = {'stage': stage, 'run_nonce': response['run_nonce'], 'read_only': stage != 'apply',
                'status': 'response_confirmed', 'response': response}
        journal.data['database_requests'].append(item)
        journal.save()
        if stage == 'apply' and self.lost:
            item.update(status='not_confirmed', error_code='CLI_EXECUTION_FAILED')
            item.pop('response')
            journal.save()
            error = RuntimeError('not an exposed provider message')
            error.code = 'CLI_EXECUTION_FAILED'
            raise error
        return response

    def assert_durable_intent(self, journal):
        if not any(row.get('database_apply_count') == 1 and
                   row.get('database_apply_intent', {}).get('binding') == self.binding
                   for row in journal.saved):
            raise AssertionError('Apply attempted without a durable bound intent')

    def require_verified(self, journal, package):
        S.require(journal.data['database'] == 'verified' and
                  journal.data['database_commit_confirmation']['response']['stage'] == 'verify',
                  'DATABASE_READBACK_REQUIRED')

    def run(self, journal):
        DB.install_and_verify(journal, Path('/home/test'), Path('/home/test/repo'),
                              {'publish_requested': True}, self.modules, lambda: None)


class DatabaseTests(unittest.TestCase):
    def test_apply_requires_durable_intent_then_independent_read(self):
        harness, journal = DatabaseHarness(), MemoryJournal()
        harness.run(journal)
        self.assertEqual(harness.events, ['preflight', 'apply', 'verify'])
        self.assertEqual(journal.data['database_apply_count'], 1)
        self.assertEqual(journal.data['database'], 'verified')

    def test_initial_after_cannot_be_adopted_as_own_install(self):
        harness, journal = DatabaseHarness(before='after'), MemoryJournal()
        with self.assertRaisesRegex(S.Stop, 'DATABASE_EXACT_BEFORE_REQUIRED'):
            harness.run(journal)
        self.assertEqual(harness.events, ['preflight'])
        self.assertEqual(journal.data['database_apply_count'], 0)

    def test_lost_apply_response_gets_readback_and_no_second_apply(self):
        harness, journal = DatabaseHarness(lost=True), MemoryJournal()
        harness.run(journal)
        self.assertEqual(harness.events, ['preflight', 'apply', 'verify'])
        harness.run(journal)
        self.assertEqual(harness.events, ['preflight', 'apply', 'verify', 'verify'])
        self.assertEqual(journal.data['database_apply_count'], 1)

    def test_crash_between_intent_and_request_is_not_replayed(self):
        harness, journal = DatabaseHarness(verify='before'), MemoryJournal()
        before = harness.query(journal, None, None, None, 'preflight', lambda: None)
        journal.data.update(database='apply_intent', database_apply_count=1,
            database_apply_intent={'binding': harness.binding, 'recorded_at_utc': S.now(),
                'preflight_nonce': before['run_nonce'], 'status': 'outcome_unverified'})
        journal.save()
        with self.assertRaisesRegex(S.Stop, 'DATABASE_READBACK_NOT_CONFIRMED_NO_WRITE_RETRY'):
            harness.run(journal)
        self.assertEqual(harness.events, ['preflight', 'verify'])

    def test_changed_intent_binding_refuses_all_queries(self):
        harness, journal = DatabaseHarness(), MemoryJournal()
        harness.run(journal)
        journal.data['database_apply_intent']['binding'] = {'different': True}
        harness.events.clear()
        with self.assertRaisesRegex(S.Stop, 'DATABASE_APPLY_INTENT_CHANGED'):
            harness.run(journal)
        self.assertEqual(harness.events, [])

    def test_zero_counter_cannot_hide_a_previous_apply(self):
        harness, journal = DatabaseHarness(), MemoryJournal()
        harness.run(journal)
        journal.data.update(database_apply_count=0, database='not_performed')
        journal.data.pop('database_apply_intent')
        harness.events.clear()
        with self.assertRaisesRegex(S.Stop, 'DATABASE_ZERO_APPLY_STATE_INVALID'):
            harness.run(journal)
        self.assertEqual(harness.events, [])

    def test_durable_save_failure_prevents_apply(self):
        harness, journal = DatabaseHarness(), MemoryJournal()
        normal_save = journal.save
        def fail_on_intent():
            if journal.data.get('database_apply_count') == 1:
                journal.save_failed = True
                error = S.Stop('CONTINUATION_REPORT_SAVE_FAILED')
                error.report_is_stale = True
                raise error
            normal_save()
        journal.save = fail_on_intent
        with self.assertRaisesRegex(S.Stop, 'CONTINUATION_REPORT_SAVE_FAILED'):
            harness.run(journal)
        self.assertEqual(harness.events, ['preflight'])

    def test_unconfirmed_cleanup_blocks_recovery_query(self):
        harness, journal = DatabaseHarness(cleanup=False), MemoryJournal()
        with self.assertRaisesRegex(S.Stop, 'PREVIOUS_PROCESS_CLEANUP_UNCONFIRMED'):
            harness.run(journal)
        self.assertEqual(harness.events, [])

    def test_normalization_preserves_stale_proof_barrier(self):
        old = RuntimeError('sensitive raw stdout is not exposed')
        old.code, old.report_is_stale = 'REPORT_SAVE_FAILED', True
        new = S.normalized(old)
        self.assertEqual(str(new), 'REPORT_SAVE_FAILED')
        self.assertTrue(new.report_is_stale)


class JournalTests(unittest.TestCase):
    def test_independent_journal_resume_preserves_old_tree(self):
        with tempfile.TemporaryDirectory() as name:
            home = Path(name)
            marker = home / 'old-checkpoint.json'
            marker.write_bytes(b'old accepted evidence')
            first = J.Journal(home, '1' * 64)
            first.data['database_apply_count'] = 1
            first.save()
            saved = first.saved.path.read_bytes()
            first.close()
            second = J.Journal(home, '1' * 64)
            self.assertEqual(second.data['database_apply_count'], 1)
            self.assertEqual(second.saved.path.read_bytes(), saved)
            self.assertEqual(marker.read_bytes(), b'old accepted evidence')
            second.close()

    def test_second_process_lock_is_refused_and_first_lease_survives(self):
        with tempfile.TemporaryDirectory() as name:
            first = J.Journal(Path(name), '2' * 64)
            with self.assertRaisesRegex(S.Stop, 'CONTINUATION_ALREADY_RUNNING'):
                J.Journal(Path(name), '2' * 64)
            first.data['proof'] = 'still owned'
            first.save()
            first.close()
            resumed = J.Journal(Path(name), '2' * 64)
            resumed.close()

    def test_failed_cursor_write_sets_sticky_barrier_and_orphan_is_preserved(self):
        with tempfile.TemporaryDirectory() as name:
            home = Path(name)
            first = J.Journal(home, '3' * 64)
            original_save = J.save_json
            def failing(path, value):
                if path.name == 'cursor.json':
                    raise OSError('simulated fsync failure')
                return original_save(path, value)
            first.data['next'] = True
            with patch.object(J, 'save_json', failing):
                with self.assertRaisesRegex(S.Stop, 'CONTINUATION_REPORT_SAVE_FAILED'):
                    first.save()
            self.assertTrue(first.save_failed)
            with self.assertRaisesRegex(S.Stop, 'CONTINUATION_REPORT_SAVE_FAILED'):
                first.save()
            first.close()
            second = J.Journal(home, '3' * 64)
            second.data['cannot overwrite orphan'] = True
            with self.assertRaisesRegex(S.Stop, 'CONTINUATION_REPORT_SAVE_FAILED'):
                second.save()
            second.close()

    def test_changed_checkpoint_is_rejected(self):
        with tempfile.TemporaryDirectory() as name:
            home = Path(name)
            first = J.Journal(home, '4' * 64)
            first.saved.path.write_bytes(b'{}\n')
            first.close()
            with self.assertRaisesRegex(S.Stop, 'CONTINUATION_CHECKPOINT_CHANGED'):
                J.Journal(home, '4' * 64)


class SourceTests(unittest.TestCase):
    def test_delta_scope_rejects_build_types_configuration_and_app_code(self):
        for path in ('docs/new.ts', 'docs/new.tsx', 'docs/new.mts', 'docs/new.css',
                     'app/new.py', 'src/new.json', 'components/new.md', 'package.json',
                     'package-lock.json', 'next.config.ts', 'tests/profile-announcements-v1/server.test.cjs'):
            with self.subTest(path=path):
                self.assertFalse(S.non_app_delta(path))
        self.assertTrue(S.non_app_delta('supabase/releases/profile-announcements-v1/execution-prerequisite.sql'))
        self.assertTrue(S.non_app_delta('scripts/releases/profile_announcements_continue/workflow.py'))

    def test_pure_tree_hash_matches_git_object_format_and_ordering(self):
        with tempfile.TemporaryDirectory() as name:
            root = Path(name)
            subprocess.run(['/usr/bin/git', 'init', '-q', str(root)], check=True)
            for path, content in {'a.txt': b'a', 'a/z.txt': b'b', 'a0': b'c'}.items():
                target = root / path
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(content)
            subprocess.run(['/usr/bin/git', '-C', str(root), 'add', '--all'], check=True)
            tree = subprocess.check_output(['/usr/bin/git', '-C', str(root), 'write-tree']).decode().strip()
            files = {path: {'mode': '100644', 'blob': S.blob(content), 'sha256': S.sha(content)}
                     for path, content in {'a.txt': b'a', 'a/z.txt': b'b', 'a0': b'c'}.items()}
            self.assertEqual(SOURCE.tree_hash(files), tree)

    def test_cleared_index_after_staged_pin_is_not_accepted(self):
        with tempfile.TemporaryDirectory() as name:
            root = Path(name)
            (root / '.git').mkdir()
            (root / '.git/HEAD').write_bytes(b'ref: refs/heads/main\n')
            journal = MemoryJournal()
            journal.data.update(initial_hashes={'docs/new.md': None}, commit=None,
                stage_intent={'tree': 'a' * 40, 'paths': ['docs/new.md']},
                staged_index_sha256='f' * 64)
            obj = object.__new__(SOURCE.SourceGuard)
            obj.target, obj.env, obj.journal = root, {}, journal
            obj.plan = {'base': {}, 'after': {'docs/new.md': {'mode': '100644', 'sha256': 'x'}},
                        'commit_scope': ['docs/new.md'], 'target_tree': 'a' * 40}
            obj.initial_hashes = {'docs/new.md': None}
            obj.base_entries, obj.final_entries = {}, {'docs/new.md': ['100644', 'b' * 40]}
            helpers = types.SimpleNamespace(full_index=lambda *args: {'entries': {}, 'sha256': '0' * 64},
                changes=lambda *args: ({'docs/new.md'}, set()))
            obj.prior = types.SimpleNamespace(check_unchanged=lambda: None,
                original=types.SimpleNamespace(report={'initial_index': {'sha256': '0' * 64}}),
                modules={S.OLD_PREFIX + 'transport': types.SimpleNamespace(require_command_cleanup=lambda _: None),
                         S.OLD_PREFIX + 'git_checks': helpers})
            obj.git = lambda *args: S.BASE_TREE if args[-1] == 'HEAD^{tree}' else S.BASE
            obj._files = lambda complete: {'docs/new.md': {'mode': '100644', 'sha256': 'x'}}
            with self.assertRaisesRegex(S.Stop, 'ORIGINAL_INDEX_CHANGED'):
                obj.verify(complete=True)

    def test_paths_reject_escapes_and_symlink_parents(self):
        with tempfile.TemporaryDirectory() as name:
            root = Path(name)
            for path in ('../escape', '/absolute', 'a/../b', 'a//b', '.git/config', 'a/.env.local'):
                with self.subTest(path=path), self.assertRaises(S.Stop):
                    S.source_path(root, path)
            (root / 'docs').symlink_to('/tmp')
            with self.assertRaisesRegex(S.Stop, 'CONTINUATION_SOURCE_SYMLINK_REFUSED'):
                S.source_path(root, 'docs/file.md')


class EntryTests(unittest.TestCase):
    def test_help_and_no_arguments_do_not_load_package_or_create_files(self):
        with tempfile.TemporaryDirectory() as name:
            root = Path(name)
            path = root / 'jatka.py'
            path.write_bytes((RUNNER / 'bootstrap.py').read_bytes())
            for args, code, message in ((['--help'], 0, 'Käivita:'),
                                        ([], 1, 'USE_EXACT_PUBLISH_COMMAND'),
                                        (['--publish'], 1, 'TAIVO_MAC_ARM64_REQUIRED')):
                result = subprocess.run([sys.executable, '-I', '-B', str(path), *args],
                    capture_output=True, timeout=5)
                self.assertEqual(result.returncode, code)
                self.assertIn(message, result.stdout.decode())
                self.assertEqual(list(root.iterdir()), [path])


if __name__ == '__main__':
    unittest.main()
