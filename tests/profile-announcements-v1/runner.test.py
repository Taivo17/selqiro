#!/usr/bin/env python3
"""Offline failure/recovery tests; no service, Git mutation or Mac side effects."""
import contextlib
import importlib.util
import io
import json
import os
from pathlib import Path
import stat
import tempfile
import unittest
from unittest.mock import patch

HELPER = Path(__file__).with_name('runner_helpers.py')
spec = importlib.util.spec_from_file_location('announcements_runner_test_helpers', HELPER)
helper = importlib.util.module_from_spec(spec)
spec.loader.exec_module(helper)
M = helper.load_modules()
Stop = M['support'].Stop


class RunnerTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.target = self.root / 'selqiro'
        self.target.mkdir()
        self.journal_dir = self.root / 'journal'
        self.journal_dir.mkdir(mode=0o700)
        self.journal = helper.MemoryJournal(self.journal_dir)
        self.package = helper.package()
        self.calls = []

    def fake_query(self, journal, home, target, package, stage, guard):
        guard()
        self.calls.append(stage)
        if stage == 'apply':
            self.assertEqual(journal.data['database_apply_count'], 1)
            self.assertEqual(journal.saves[-1]['database_apply_intent']['status'], 'outcome_unverified')
        result = helper.response(stage, 'before' if stage == 'preflight' else 'after')
        journal.data['database_requests'].append({'stage': stage, 'read_only': stage != 'apply',
            'status': 'response_confirmed', 'response': result})
        return result

    def install(self, query=None):
        with patch.object(M['database'], 'query', query or self.fake_query), contextlib.redirect_stdout(io.StringIO()):
            M['database'].install_and_verify(self.journal, self.root, self.target, self.package, lambda: None)

    def test_guarded_apply_requires_separate_readback(self):
        self.install()
        self.assertEqual(self.calls, ['preflight', 'apply', 'verify'])
        self.assertEqual(self.journal.data['database'], 'verified')
        self.assertEqual(self.journal.data['database_apply_count'], 1)
        M['database'].require_verified(self.journal, self.package)

    def test_apply_timeout_runs_only_readback_after_the_write(self):
        def query(*args):
            if args[4] == 'apply':
                self.calls.append('apply')
                raise Stop('CLI_TIMEOUT')
            return self.fake_query(*args)
        self.install(query)
        self.assertEqual(self.calls, ['preflight', 'apply', 'verify'])
        self.assertEqual(self.journal.data['database'], 'verified')
        self.assertEqual(self.journal.data['database_apply_intent']['response_error_code'], 'CLI_TIMEOUT')

    def test_unconfirmed_apply_that_reads_before_does_not_retry_write_on_resume(self):
        def query(*args):
            stage = args[4]
            if stage == 'apply':
                self.calls.append(stage)
                raise Stop('CLI_TIMEOUT')
            value = self.fake_query(*args)
            return helper.response('verify', 'before') if stage == 'verify' else value
        with self.assertRaisesRegex(Stop, 'DATABASE_READBACK_NOT_CONFIRMED_NO_WRITE_RETRY'):
            self.install(query)
        self.calls.clear()
        self.install()
        self.assertEqual(self.calls, ['verify'])
        self.assertEqual(self.journal.data['database_apply_count'], 1)

    def test_successful_database_after_commit_or_push_interruption_only_reads_on_resume(self):
        self.install()
        self.journal.data.update(commit_intent=True, commit='d' * 40, push='attempted')
        self.calls.clear()
        self.install()
        self.assertEqual(self.calls, ['verify'])
        self.assertEqual(self.journal.data['database_apply_count'], 1)
        self.assertEqual(self.journal.data['commit'], 'd' * 40)
        self.assertEqual(self.journal.data['push'], 'attempted')

    def test_matching_preexisting_database_is_independently_read_and_never_reapplied(self):
        def query(*args):
            result = self.fake_query(*args)
            return helper.response('preflight') if args[4] == 'preflight' else result
        self.install(query)
        self.assertEqual(self.calls, ['preflight', 'verify'])
        self.assertEqual(self.journal.data['database_apply_count'], 0)

    def test_unknown_preflight_does_not_reach_apply(self):
        def query(*args):
            self.calls.append(args[4])
            return helper.response('preflight', 'unknown')
        with self.assertRaisesRegex(Stop, 'DATABASE_BASELINE_NOT_RECOGNIZED'):
            self.install(query)
        self.assertEqual(self.calls, ['preflight'])
        self.assertEqual(self.journal.data['database_apply_count'], 0)

    def test_no_followup_command_after_unconfirmed_cleanup(self):
        def query(*args):
            if args[4] == 'apply':
                self.calls.append('apply')
                self.journal.data['commands'].append({'status': 'failed', 'cleanup_status': 'unconfirmed'})
                raise Stop('CLI_TERMINATION_NOT_CONFIRMED')
            return self.fake_query(*args)
        with self.assertRaisesRegex(Stop, 'CLI_PREVIOUS_TERMINATION_UNCONFIRMED'):
            self.install(query)
        self.assertEqual(self.calls, ['preflight', 'apply'])

    def test_source_or_build_guard_failure_stops_before_database(self):
        def guard():
            raise Stop('LOCAL_VERIFICATION_NOT_PASSED')
        with patch.object(M['database'], 'query') as query, self.assertRaisesRegex(Stop, 'LOCAL_VERIFICATION_NOT_PASSED'):
            M['database'].install_and_verify(self.journal, self.root, self.target, self.package, guard)
        query.assert_not_called()
        self.assertEqual(self.journal.data['database_apply_count'], 0)

    def test_explicit_publish_required_before_database(self):
        self.journal.data['publish_requested'] = False
        with self.assertRaisesRegex(Stop, 'EXPLICIT_PUBLISH_REQUIRED'):
            self.install()
        self.assertEqual(self.calls, [])

    def test_protocol_rejects_replayed_nonce_wrong_hash_extra_rows_and_wrong_flags(self):
        expected = M['database_protocol'].contract(self.package['database_files']['expected-contract.json'])
        good = helper.response('verify')
        raw = json.dumps([{'result': good}]).encode()
        self.assertEqual(M['database_protocol'].parse_response(raw, 'c' * 32, 'verify', expected), good)
        variants = [dict(good, run_nonce='d' * 32), dict(good, installed_sha256='e' * 64),
                    dict(good, read_only=False), dict(good, media_policy_verified=False), dict(good, surprise=True)]
        for value in variants:
            with self.subTest(value=value), self.assertRaises(Stop):
                M['database_protocol'].parse_response(json.dumps([{'result': value}]).encode(), 'c' * 32, 'verify', expected)
        with self.assertRaises(Stop):
            M['database_protocol'].parse_response(json.dumps([{'result': good}, {'result': good}]).encode(), 'c' * 32, 'verify', expected)
        with self.assertRaises(Stop):
            M['database_protocol'].parse_response(b'[{"result":{},"result":{}}]', 'c' * 32, 'verify', expected)

    def test_release_errors_export_only_fixed_marker_and_sqlstate(self):
        for marker, code in (('PROFILE_ANNOUNCEMENTS_EXECUTION_AUTHORITY_REQUIRED', '42501'),
                             ('PROFILE_ANNOUNCEMENTS_RELEASE_STATE_MISMATCH', '55000')):
            raw = json.dumps({'error': {'message': marker, 'code': code,
                                       'details': 'private raw detail'}}).encode()
            result = M['error_summary'].safe_error_summary(
                {'stdout': b'', 'stderr': raw}, {'stdout': True, 'stderr': True})
            self.assertFalse(result['raw_error_exported'])
            self.assertEqual(result['safe_error']['release_marker'], marker)
            self.assertEqual(result['safe_error']['code'], code)
            self.assertNotIn('private raw detail', json.dumps(result))
        quoted = json.dumps({'message': "RAISE EXCEPTION 'PROFILE_ANNOUNCEMENTS_RELEASE_STATE_MISMATCH'"}).encode()
        result = M['error_summary'].safe_error_summary(
            {'stdout': quoted, 'stderr': b''}, {'stdout': True, 'stderr': True})
        self.assertEqual(result['safe_error']['kind'], 'unknown')
        self.assertNotIn('release_marker', result['safe_error'])

    def test_query_binds_five_file_pin_project_nonce_and_clean_environment(self):
        (self.target / 'supabase/.temp').mkdir(parents=True)
        (self.target / 'supabase/.temp/project-ref').write_text(M['cli'].PROJECT + '\n')
        self.journal.data['database_release'] = M['database'].release_binding(self.package)
        observed = {}
        def process(journal, label, argv, target, env, **limits):
            observed.update(label=label, argv=argv, env=env, limits=limits)
            sql = Path(argv[-1]).read_text()
            nonce = journal.data['database_requests'][-1]['run_nonce']
            self.assertIn(nonce, sql)
            self.assertNotIn('__RUN_NONCE__', sql)
            return json.dumps([{'result': helper.response('verify', nonce=nonce)}]).encode()
        pin = {'entrypoint': self.root / 'pinned-cli', 'sidecar': self.root / 'pinned-go', 'version': '2.117.0', 'files': {}}
        with patch.object(M['database'], 'pinned_cli', return_value=pin), patch.object(M['database'], 'process', process), patch.dict(os.environ, {'SUPABASE_ACCESS_TOKEN': 'not-exported'}):
            result = M['database'].query(self.journal, self.root, self.target, self.package, 'verify', lambda: None)
        self.assertEqual(result['state'], 'after')
        self.assertNotIn('SUPABASE_ACCESS_TOKEN', observed['env'])
        self.assertEqual(observed['limits'], {'timeout': 50, 'maximum': 64 * 1024})
        self.assertIn('--linked', observed['argv'])
        self.assertIn(M['cli'].PROJECT, observed['argv'])
        self.assertNotIn('not-exported', json.dumps(self.journal.data))

    def test_interruption_after_sql_file_before_intent_allows_unique_readback(self):
        (self.target / 'supabase/.temp').mkdir(parents=True)
        (self.target / 'supabase/.temp/project-ref').write_text(M['cli'].PROJECT + '\n')
        self.journal.data['database_release'] = M['database'].release_binding(self.package)
        orphan, _ = M['database'].sql_file(self.journal, 'verify',
            self.package['database_files']['verify.sql'], 'd' * 32, 1)
        preserved = orphan.read_bytes()
        self.assertEqual(self.journal.data['database_requests'], [])
        pin = {'entrypoint': self.root / 'pinned-cli', 'sidecar': self.root / 'pinned-go',
               'version': '2.117.0', 'files': {}}
        def process(journal, label, argv, target, env, **limits):
            new = Path(argv[-1])
            self.assertNotEqual(new, orphan)
            self.assertIn('e' * 32, new.read_text())
            return json.dumps([{'result': helper.response('verify', nonce='e' * 32)}]).encode()
        with patch.object(M['database'], 'pinned_cli', return_value=pin), patch.object(M['database'], 'process', process), patch.object(M['database'].secrets, 'token_hex', return_value='e' * 32):
            result = M['database'].query(self.journal, self.root, self.target, self.package,
                                         'verify', lambda: None)
        self.assertEqual(result['state'], 'after')
        self.assertEqual(orphan.read_bytes(), preserved)
        self.assertEqual(len(self.journal.data['database_requests']), 1)

    def rows_for_deletions(self, count=10):
        rows, originals = [], {}
        for index in range(count):
            name = 'src/legacy-%02d.ts' % index
            path = self.target / name
            path.parent.mkdir(exist_ok=True)
            raw = ('old module %02d\n' % index).encode()
            path.write_bytes(raw)
            originals[name] = M['support'].sha(raw)
            rows.append(({'path': name, 'old_sha256': [originals[name]], 'new_sha256': None, 'mode': 0o644}, None))
        self.journal.data['initial_hashes'] = originals
        return rows

    def test_exact_source_deletions_keep_exact_backups_and_resume_safely(self):
        rows = self.rows_for_deletions()
        self.journal.fail_at = 2
        with self.assertRaises(OSError):
            M['source_stage'].apply_files(self.target, rows, self.journal, lambda: None, lambda: None)
        self.assertFalse((self.target / rows[0][0]['path']).exists())
        self.journal.fail_at = None
        M['source_stage'].apply_files(self.target, rows, self.journal, lambda: None, lambda: None)
        for row, _ in rows:
            name = row['path']
            self.assertFalse((self.target / name).exists())
            self.assertEqual(M['support'].sha((self.journal_dir / 'before' / name).read_bytes()), row['old_sha256'][0])
        expected = M['git_checks'].expected_index(type('J', (), {'data': {'initial_index': {
            'entries': {row['path']: ['100644', 'a' * 40] for row, _ in rows}}}})(), rows)
        self.assertEqual(expected, {})

    def test_deleted_file_without_preserved_backup_is_not_adopted(self):
        rows = self.rows_for_deletions(1)
        (self.target / rows[0][0]['path']).unlink()
        with self.assertRaisesRegex(Stop, 'SOURCE_BACKUP_MISSING_OR_CHANGED'):
            M['source_stage'].apply_files(self.target, rows, self.journal, lambda: None, lambda: None)

    def test_modified_source_and_unrelated_files_are_preserved(self):
        rows = self.rows_for_deletions(1)
        changed = self.target / rows[0][0]['path']
        changed.write_text('user edit\n')
        unrelated = self.target / 'unrelated.txt'
        unrelated.write_text('keep me')
        with self.assertRaisesRegex(Stop, 'SOURCE_CHANGED_DURING_APPLY'):
            M['source_stage'].apply_files(self.target, rows, self.journal, lambda: None, lambda: None)
        self.assertEqual(changed.read_text(), 'user edit\n')
        self.assertEqual(unrelated.read_text(), 'keep me')

    def test_old_main_or_dirty_worktree_stops_before_source_changes(self):
        rows = self.rows_for_deletions(1)
        name = rows[0][0]['path']
        entry = ['100644', M['support'].blob((self.target / name).read_bytes())]
        previous = {'commit': M['support'].COMMIT, 'tree': {name: entry}}
        def git(journal, target, env, *args, **kwargs):
            if args == ('rev-parse', '--show-toplevel'):
                return str(self.target)
            if args == ('symbolic-ref', '--short', 'HEAD'):
                return 'main'
            if args[:2] == ('rev-parse', '--git-path'):
                return str(self.root / ('absent-' + args[-1]))
            if args == ('rev-parse', '--show-object-format'):
                return 'sha1'
            if args[:2] == ('rev-parse', '--verify'):
                return previous['commit']
            if args[0] == 'merge-base':
                return ''
            if args == ('rev-parse', 'HEAD'):
                return observed_head[0]
            self.fail('unexpected Git command ' + repr(args))
        observed_head = ['0' * 40]
        clean = (set(), set())
        with patch.object(M['git_checks'], 'git', git), patch.object(M['git_checks'], 'full_index', return_value={'sha256': 'a' * 64, 'entries': previous['tree']}), patch.object(M['git_checks'], 'head_entries', return_value=previous['tree']), patch.object(M['git_checks'], 'changes', return_value=clean), patch.object(M['git_checks'], 'BASE_INDEX_ENTRIES', 1):
            with self.assertRaisesRegex(Stop, 'EXACT_PREVIOUS_RELEASE_COMMIT_REQUIRED'):
                M['git_checks'].check_repository(self.target, {}, rows, {}, self.journal, previous)
            observed_head[0] = previous['commit']
            with patch.object(M['git_checks'], 'changes', return_value=({'unrelated.txt'}, set())), self.assertRaisesRegex(Stop, 'UNCOMMITTED_WORK_PRESERVED'):
                M['git_checks'].check_repository(self.target, {}, rows, {}, self.journal, previous)
        self.assertTrue((self.target / name).exists())
        self.assertFalse((self.journal_dir / 'before').exists())

    def test_push_lost_response_reconciles_matching_remote_without_second_push(self):
        self.journal.data.update(database='verified', commit='d' * 40, base='e' * 40, push='attempted')
        with patch.object(M['local_checks'], 'require_local_verification'), patch.object(M['source_stage'], 'check_repository', return_value='committed'), patch.object(M['source_stage'], 'remote_head', return_value='d' * 40), patch.object(M['source_stage'], 'git') as git:
            M['source_stage'].publish_commit(self.target, {}, [], {}, self.journal, {}, lambda: None)
        git.assert_not_called()
        self.assertEqual(self.journal.data['push'], 'verified')

    def test_each_report_handoff_uses_new_unique_private_downloads_path(self):
        downloads = self.root / 'Downloads'
        downloads.mkdir(mode=0o700)
        saved = M['reporting'].save_json(self.journal_dir / 'state.json', {'status': 'safe'})
        with patch.object(M['reporting'].secrets, 'token_hex', side_effect=['a' * 12, 'b' * 12]), patch.object(M['reporting'].subprocess, 'run') as finder, contextlib.redirect_stdout(io.StringIO()) as output:
            finder.return_value.returncode = 0
            one = M['reporting'].publish_report(saved, downloads, 'announcements-report')
            two = M['reporting'].publish_report(saved, downloads, 'announcements-report')
        self.assertNotEqual(one['path'], two['path'])
        for result in (one, two):
            path = Path(result['path'])
            self.assertEqual(path.parent, downloads)
            self.assertEqual(path.read_bytes(), saved.path.read_bytes())
            self.assertEqual(stat.S_IMODE(path.stat().st_mode), 0o600)
            self.assertIn('SAADA SEE FAIL: ' + str(path), output.getvalue())
        self.assertTrue(saved.path.exists())
        self.assertEqual(finder.call_args.kwargs['timeout'], 8)

    def test_report_copy_failure_names_verified_current_original(self):
        saved = M['reporting'].save_json(self.journal_dir / 'state.json', {'status': 'safe'})
        with contextlib.redirect_stdout(io.StringIO()) as output:
            result = M['reporting'].publish_report(saved, self.root / 'missing', 'announcements-report', reveal=False)
        self.assertFalse(result['copy_created'])
        self.assertEqual(result['path'], str(saved.path))
        self.assertIn('SAADA SEE FAIL: ' + str(saved.path), output.getvalue())


if __name__ == '__main__':
    unittest.main(verbosity=2)
