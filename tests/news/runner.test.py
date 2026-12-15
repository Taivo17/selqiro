"""Independent checks of the exact Git, SQL/readback and sealed-package boundary."""
import copy
from contextlib import ExitStack
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch
import zipfile

sys.path.insert(0, str(Path(__file__).resolve().parent))
import runner_helpers as H

S, M = H.S, H.M
D, PROTOCOL, G, V, W = [M[name] for name in ('database', 'database_protocol', 'git_guard', 'verification', 'workflow')]


class DatabaseBoundary(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix='selqiro-news-db-')
        self.home = Path(self.temp.name).resolve()
        self.journal, self.package = H.MemoryJournal(self.home), H.database_package()
        self.transport, self.stack = H.DatabaseTransport(), ExitStack()
        self.stack.enter_context(patch.object(D, 'pinned_cli', self.transport.pin))
        self.stack.enter_context(patch.object(D, 'project_link'))
        self.stack.enter_context(patch.object(D, 'process', self.transport.process))
        self.stack.enter_context(patch('builtins.print'))

    def tearDown(self):
        self.stack.close(); self.temp.cleanup()

    def run_release(self):
        D.install_and_verify(self.journal, self.home, self.home / 'selqiro', self.package, lambda: None)

    def test_apply_once_followed_by_separate_read_and_completed_rerun_is_read_only(self):
        self.run_release()
        original_intent = copy.deepcopy(self.journal.data['database_apply_intent'])
        original_requests = copy.deepcopy(self.journal.data['database_requests'])
        self.run_release()
        self.assertEqual(self.transport.events, ['database_preflight', 'database_apply', 'database_verify', 'database_verify'])
        self.assertEqual(self.transport.apply_calls, 1)
        self.assertEqual(self.journal.data['database_apply_intent'], original_intent)
        self.assertEqual(self.journal.data['database_requests'][:3], original_requests)
        D.require_verified(self.journal, self.package)

    def test_already_installed_preflight_still_requires_independent_verify(self):
        self.transport.installed = True
        self.run_release()
        self.assertEqual(self.transport.events, ['database_preflight', 'database_verify'])
        self.assertEqual(self.journal.data['database_apply_count'], 0)

    def test_lost_apply_ack_is_resolved_by_read_without_a_second_write(self):
        original = self.transport.process
        def lost(journal, stage, *args, **kwargs):
            value = original(journal, stage, *args, **kwargs)
            if stage == 'database_apply':
                raise S.Stop('SIMULATED_LOST_ACK')
            return value
        with patch.object(D, 'process', lost):
            self.run_release(); self.run_release()
        self.assertEqual(self.transport.apply_calls, 1)
        self.assertEqual(self.journal.data['database'], 'verified')
        self.assertEqual(self.journal.data['database_requests'][1]['status'], 'not_confirmed')

    def test_unconfirmed_write_never_replays_even_when_read_says_before(self):
        self.transport.behavior = lambda stage: 'before' if stage == 'verify' else None
        for _ in range(2):
            with self.assertRaisesRegex(S.Stop, 'DATABASE_READBACK_NOT_CONFIRMED_NO_WRITE_RETRY'):
                self.run_release()
        self.assertEqual(self.transport.apply_calls, 1)
        self.assertEqual(self.transport.events, ['database_preflight', 'database_apply', 'database_verify', 'database_verify'])

    def test_interruption_after_write_keeps_intent_and_resume_only_reads(self):
        original = self.transport.process
        def interrupted(journal, stage, *args, **kwargs):
            value = original(journal, stage, *args, **kwargs)
            if stage == 'database_apply':
                raise KeyboardInterrupt()
            return value
        with patch.object(D, 'process', interrupted), self.assertRaises(KeyboardInterrupt):
            self.run_release()
        self.assertEqual(self.journal.data['database_apply_count'], 1)
        self.run_release()
        self.assertEqual(self.transport.apply_calls, 1)
        self.assertEqual(self.transport.events[-1], 'database_verify')

    def test_unknown_preflight_and_changed_sealed_sql_do_not_write(self):
        self.transport.behavior = lambda stage: 'unknown'
        with self.assertRaisesRegex(S.Stop, 'DATABASE_BASELINE_NOT_RECOGNIZED'):
            self.run_release()
        self.assertEqual(self.transport.apply_calls, 0)
        self.package['database_files']['apply.sql'] += b'-- changed\n'
        with self.assertRaisesRegex(S.Stop, 'DATABASE_SQL_CONTRACT_MISMATCH'):
            self.run_release()
        self.assertEqual(self.transport.apply_calls, 0)

    def test_failed_durable_write_intent_save_prevents_database_mutation(self):
        save = self.journal.save
        def fail_intent():
            if self.journal.data.get('database') == 'apply_intent':
                self.journal.save_failed = True
                raise S.Stop('REPORT_SAVE_FAILED', report_is_stale=True)
            save()
        with patch.object(self.journal, 'save', fail_intent), self.assertRaisesRegex(S.Stop, 'REPORT_SAVE_FAILED'):
            self.run_release()
        self.assertEqual(self.transport.apply_calls, 0)

    def test_response_parser_binds_nonce_stage_hashes_types_and_closed_shape(self):
        expected = PROTOCOL.contract(self.package['database_files']['expected-contract.json'])
        nonce = '1' * 32
        good = H.response('verify', 'after', nonce)
        def parse(value):
            return PROTOCOL.parse_response(json.dumps([{'result': value}]).encode(), nonce, 'verify', expected)
        self.assertEqual(parse(good), good)
        variants = [dict(good, run_nonce='2' * 32), dict(good, stage='apply'),
            dict(good, authority_verified=1), dict(good, installed_sha256='c' * 64),
            dict(good, unexpected='private raw output'), dict(good, read_only=False)]
        for value in variants:
            with self.subTest(value=value), self.assertRaises(S.Stop):
                parse(value)
        duplicate = json.dumps([{'result': good}]).encode().replace(b'"read_only": true', b'"read_only": true, "read_only": true')
        with self.assertRaisesRegex(S.Stop, 'DUPLICATE_JSON_KEY'):
            PROTOCOL.parse_response(duplicate, nonce, 'verify', expected)

    def test_apply_response_alone_cannot_authorize_push(self):
        self.run_release()
        self.journal.data['database_commit_confirmation']['response'] = H.response('apply', 'after', 'a' * 32)
        with self.assertRaisesRegex(S.Stop, 'DATABASE_READBACK_REQUIRED'):
            D.require_verified(self.journal, self.package)

    def test_request_caps_stop_a_second_apply_and_excess_verification(self):
        self.run_release()
        with self.assertRaisesRegex(S.Stop, 'DATABASE_REQUEST_LIMIT'):
            D.query(self.journal, self.home, self.home / 'selqiro', self.package, 'apply', lambda: None)
        self.run_release()
        observed = list(self.transport.events)
        with self.assertRaisesRegex(S.Stop, 'DATABASE_REQUEST_LIMIT'):
            self.run_release()
        self.assertEqual(self.transport.events, observed)
        self.assertEqual(self.transport.apply_calls, 1)

    def test_read_only_template_and_one_nonce_are_checked_before_file_creation(self):
        before = set(self.home.iterdir())
        for invalid in (b"BEGIN; SELECT '__RUN_NONCE__'; COMMIT;",
                        b"BEGIN READ ONLY; SELECT '__RUN_NONCE__', '__RUN_NONCE__'; ROLLBACK;"):
            with self.subTest(template=invalid), self.assertRaises(S.Stop):
                D.sql_file(self.journal, 'verify', invalid, '1' * 32, 1)
        self.assertEqual(set(self.home.iterdir()), before)


class GitBoundary(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix='selqiro-news-git-')
        self.fixture = H.GitFixture(self.temp.name)
        self.command = patch.object(G, 'command', H.git_command); self.command.start()

    def tearDown(self):
        self.command.stop(); self.temp.cleanup()

    def test_exact_fast_forward_fetches_once_without_remote_mutation(self):
        f = self.fixture
        first = f.guard.install(); self.assertEqual(f.guard.install(), first)
        self.assertEqual(first['head'], f.candidate)
        self.assertEqual(H.git(f.origin, 'rev-parse', 'main'), f.base)
        self.assertEqual(sum(r['stage'] == 'git_fetch' for r in f.journal.data['commands']), 1)

    def test_staged_user_work_and_index_are_preserved_before_fetch(self):
        f = self.fixture
        (f.local / 'app.txt').write_text('user work\n'); H.git(f.local, 'add', 'app.txt')
        before = (f.local / '.git/index').read_bytes()
        with self.assertRaisesRegex(S.Stop, 'UNCOMMITTED_WORK_PRESERVED'):
            f.guard.install()
        self.assertEqual((f.local / '.git/index').read_bytes(), before)
        self.assertEqual((f.local / 'app.txt').read_text(), 'user work\n')
        self.assertFalse(f.journal.data['fetch_attempted'])

    def test_wrong_push_remote_and_hidden_index_flags_are_refused(self):
        f = self.fixture
        H.git(f.local, 'config', 'remote.origin.pushurl', str(f.home / 'unapproved.git'))
        with self.assertRaisesRegex(S.Stop, 'ORIGIN_MISMATCH'):
            f.guard.install()
        H.git(f.local, 'config', '--unset', 'remote.origin.pushurl')
        H.git(f.local, 'update-index', '--assume-unchanged', 'app.txt')
        with self.assertRaisesRegex(S.Stop, 'HIDDEN_INDEX_FLAGS_PRESERVED'):
            f.guard.install()
        self.assertFalse(f.journal.data['fetch_attempted'])

    def test_candidate_tree_change_stops_before_source_update(self):
        f = self.fixture
        f.manifest['candidate_tree'] = 'f' * 40
        with self.assertRaisesRegex(S.Stop, 'CANDIDATE_TREE_CHANGED'):
            f.guard.install()
        self.assertEqual(H.git(f.local, 'rev-parse', 'HEAD'), f.base)

    def test_wrong_local_branch_and_head_are_preserved(self):
        f = self.fixture
        H.git(f.local, 'switch', '-c', 'users-existing-work')
        with self.assertRaisesRegex(S.Stop, 'MAIN_REQUIRED'):
            f.guard.install()
        H.git(f.local, 'switch', 'main')
        H.git(f.local, 'config', 'user.name', 'Local fixture')
        H.git(f.local, 'config', 'user.email', 'fixture@example.invalid')
        (f.local / 'app.txt').write_text('unrelated committed work\n')
        H.git(f.local, 'add', '.'); H.git(f.local, 'commit', '-m', 'unrelated local commit')
        before = H.git(f.local, 'rev-parse', 'HEAD')
        with self.assertRaisesRegex(S.Stop, 'UNEXPECTED_LOCAL_HEAD'):
            f.guard.install()
        self.assertEqual(H.git(f.local, 'rev-parse', 'HEAD'), before)
        self.assertFalse(f.journal.data['fetch_attempted'])

    def test_unknown_fetch_is_never_replayed_without_exact_fetch_head(self):
        f = self.fixture
        original, calls = f.guard.git, []
        def failed(*args, **kwargs):
            if args[0] == 'fetch':
                calls.append(args); raise S.Stop('SIMULATED_FETCH_FAILURE')
            return original(*args, **kwargs)
        with patch.object(f.guard, 'git', failed):
            for _ in range(2):
                with self.assertRaises(S.Stop):
                    f.guard.install()
        self.assertEqual(len(calls), 1)
        self.assertEqual(H.git(f.local, 'rev-parse', 'HEAD'), f.base)

    def test_uncertain_push_ack_is_read_once_and_never_resent(self):
        f = self.fixture; f.guard.install()
        original, calls = f.guard.git, []
        def lost(*args, **kwargs):
            value = original(*args, **kwargs)
            if args[0] == 'push':
                calls.append(args); raise S.Stop('SIMULATED_LOST_ACK')
            return value
        with patch.object(f.guard, 'git', lost):
            f.guard.publish(lambda: f.guard.snapshot()); f.guard.publish(lambda: f.guard.snapshot())
        self.assertEqual(len(calls), 1)
        self.assertEqual(H.git(f.origin, 'rev-parse', 'main'), f.candidate)

    def test_failed_push_stays_non_replayable(self):
        f = self.fixture; f.guard.install()
        original, calls = f.guard.git, []
        def failed(*args, **kwargs):
            if args[0] == 'push':
                calls.append(args); raise S.Stop('SIMULATED_NETWORK_FAILURE')
            return original(*args, **kwargs)
        with patch.object(f.guard, 'git', failed):
            for _ in range(2):
                with self.assertRaisesRegex(S.Stop, 'PUSH_NOT_CONFIRMED_NO_AUTOMATIC_RETRY'):
                    f.guard.publish(lambda: f.guard.snapshot())
        self.assertEqual(len(calls), 1)


class WorkflowBoundary(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix='selqiro-news-workflow-')
        self.f = H.GitFixture(self.temp.name)
        self.events, self.reports, self.stack = [], [], ExitStack()
        self.transport, self.package = H.DatabaseTransport(self.events), H.database_package()
        self.release_id = 'e' * 64
        self.stack.enter_context(patch.object(G, 'command', self.git_command))
        self.stack.enter_context(patch.object(V, 'command', self.build_command))
        self.stack.enter_context(patch.object(D, 'pinned_cli', self.transport.pin))
        self.stack.enter_context(patch.object(D, 'project_link'))
        self.stack.enter_context(patch.object(D, 'process', self.transport.process))
        self.stack.enter_context(patch.object(W, 'check_current_runtime', self.runtime_check))
        self.stack.enter_context(patch.object(W, 'publish_report', self.publish_report))
        self.stack.enter_context(patch.object(W, 'GitGuard', lambda target, env, journal, manifest:
            G.GitGuard(target, env, journal, manifest, allowed_origins=(str(self.f.origin),))))
        self.stack.enter_context(patch.object(W.sys, 'platform', 'darwin'))
        self.stack.enter_context(patch.object(W.sys, 'argv', ['uuenda.py', '--publish']))
        self.stack.enter_context(patch.object(Path, 'home', return_value=self.f.home))
        self.stack.enter_context(patch('builtins.print'))

    def tearDown(self):
        self.stack.close(); self.temp.cleanup()

    def git_command(self, journal, stage, *args, **kwargs):
        if stage == 'git_push':
            self.events.append(stage)
            D.require_verified(journal, self.package)
        return H.git_command(journal, stage, *args, **kwargs)

    def build_command(self, journal, stage, *args, **kwargs):
        self.events.append(stage)
        return self.f.build_command(journal, stage, *args, **kwargs)

    def runtime_check(self, journal, target, home):
        result = {'status': 'fixture_no_runtime', 'phase': journal.data['runtime_check_phase']}
        journal.data.setdefault('runtime_observations', []).append(result); journal.save()
        return result

    def publish_report(self, saved, downloads, prefix, **kwargs):
        value = M['reporting'].publish_report(saved, downloads, prefix, reveal=False, **kwargs)
        self.reports.append(value); return value

    def invoke(self):
        return W.main(self.f.manifest, self.release_id, self.package['database_files'])

    def report(self):
        return json.loads(Path(self.reports[-1]['path']).read_bytes())

    def test_full_workflow_reads_database_before_push_and_completed_repeat_preserves_proofs(self):
        self.assertEqual(self.invoke(), 0)
        before, first_report = self.report(), Path(self.reports[-1]['path'])
        first_bytes = first_report.read_bytes()
        self.assertEqual(self.events, ['tests', 'handoff', 'build', 'database_preflight', 'database_apply', 'database_verify', 'git_push'])
        self.assertEqual(self.invoke(), 0)
        after = self.report()
        self.assertEqual(self.events[-1], 'git_push')
        self.assertEqual(self.events.count('database_verify'), 1)
        self.assertEqual(self.events.count('build'), 1)
        self.assertEqual(self.events.count('tests'), 1)
        self.assertEqual(self.events.count('git_push'), 1)
        self.assertEqual(after, before)
        self.assertEqual(after['checks'], before['checks'])
        self.assertEqual(after['build_outputs'], before['build_outputs'])
        self.assertEqual(first_report.read_bytes(), first_bytes)
        self.assertNotEqual(first_report, Path(self.reports[-1]['path']))
        self.assertEqual(Path(self.reports[-1]['path']).stat().st_mode & 0o777, 0o600)

    def test_unconfirmed_database_read_stops_push_then_recovers_read_only(self):
        self.transport.behavior = lambda stage: 'before' if stage == 'verify' else None
        self.assertEqual(self.invoke(), 1)
        self.assertEqual(H.git(self.f.origin, 'rev-parse', 'main'), self.f.base)
        self.assertNotIn('git_push', self.events)
        self.assertEqual(self.report()['last_stop'], 'DATABASE_READBACK_NOT_CONFIRMED_NO_WRITE_RETRY')
        self.transport.behavior = None
        self.assertEqual(self.invoke(), 0)
        self.assertEqual(self.transport.apply_calls, 1)
        self.assertEqual(self.events.count('build'), 1)
        self.assertEqual(self.events[-2:], ['database_verify', 'git_push'])

    def test_unknown_build_is_not_replayed_and_never_reaches_database(self):
        original = self.build_command
        def lost_build(journal, stage, *args, **kwargs):
            value = original(journal, stage, *args, **kwargs)
            if stage == 'build':
                raise S.Stop('SIMULATED_LOST_BUILD_ACK')
            return value
        with patch.object(V, 'command', lost_build):
            self.assertEqual(self.invoke(), 1)
        self.assertEqual(self.invoke(), 1)
        self.assertEqual(self.report()['last_stop'], 'BUILD_NOT_CONFIRMED_NO_AUTOMATIC_RETRY')
        self.assertEqual(self.events.count('build'), 1)
        self.assertFalse(self.transport.events and 'database_apply' in self.transport.events)

    def test_build_output_drift_blocks_database_and_push_without_rebuild(self):
        self.transport.behavior = lambda stage: 'before' if stage == 'verify' else None
        self.assertEqual(self.invoke(), 1)
        (self.f.local / '.next/server/fixture-0.js').write_text('changed artifact')
        events = list(self.events)
        self.assertEqual(self.invoke(), 1)
        self.assertEqual(self.report()['last_stop'], 'BUILD_OUTPUTS_CHANGED')
        self.assertEqual(self.events, events)


class PackageAndJournalBoundary(unittest.TestCase):
    def test_package_build_is_commit_bound_closed_and_bootstraps_proven_aliases(self):
        with tempfile.TemporaryDirectory(prefix='selqiro-news-package-') as name:
            f = H.GitFixture(name, include_runtime=True)
            destination = f.home / 'release.zip'
            # Packaging must read the reviewed commit, not newer working bytes.
            (f.seed / 'scripts/releases/profile_news/verification.py').write_text('raise RuntimeError("uncommitted source")')
            with patch.object(H.P, 'BASE', f.base):
                result = H.P.build(f.seed, f.candidate, 17, destination)
            with zipfile.ZipFile(destination) as archive:
                names = archive.namelist()
                self.assertEqual(len(names), len(set(names)))
                self.assertTrue(all(name.startswith(H.P.PREFIX + '/') and '..' not in Path(name).parts for name in names))
                archive.extractall(f.home / 'extracted')
            root = f.home / 'extracted' / H.P.PREFIX
            manifest = json.loads((root / 'manifest.json').read_bytes())
            self.assertEqual(set(names), {H.P.PREFIX + '/' + n for n in manifest['files']} | {H.P.PREFIX + '/manifest.json', H.P.PREFIX + '/uuenda.py'})
            self.assertEqual(result['candidate_commit'], f.candidate)
            saved = dict(sys.modules)
            try:
                entry = H.load('entry_test', (root / 'uuenda.py').read_bytes())
                loaded, workflow, files = entry.load_verified(root)
                self.assertEqual(loaded, manifest)
                self.assertEqual(workflow.__name__, H.PREFIX + 'workflow')
                self.assertEqual(set(files), set(H.P.DATABASE_FILES))
                self.assertIs(sys.modules[H.OLD_PREFIX + 'support'], sys.modules[H.REUSED_PREFIX + 'support'])
                for leaf in H.SUPERVISOR:
                    self.assertEqual((root / 'supervisor_runtime' / (leaf + '.py')).read_bytes(), (H.ROOT / 'scripts/releases/profile_announcements' / (leaf + '.py')).read_bytes())
                (root / 'verification.py').write_text('raise RuntimeError("must not execute")')
                with self.assertRaisesRegex(ValueError, 'PACKAGE_FILE_CHANGED'):
                    entry.load_verified(root)
            finally:
                for key in list(sys.modules):
                    if key.startswith((H.PREFIX, H.REUSED_PREFIX, H.OLD_PREFIX)):
                        if key in saved:
                            sys.modules[key] = saved[key]
                        else:
                            del sys.modules[key]

    def test_sealed_entry_rejects_sql_changes_symlinks_manifest_and_scope_before_import(self):
        with tempfile.TemporaryDirectory(prefix='selqiro-news-seal-') as name:
            f = H.GitFixture(name, include_runtime=True)
            destination = f.home / 'release.zip'
            with patch.object(H.P, 'BASE', f.base):
                H.P.build(f.seed, f.candidate, 17, destination)
            with zipfile.ZipFile(destination) as archive:
                archive.extractall(f.home / 'extracted')
            root = f.home / 'extracted' / H.P.PREFIX
            manifest_path = root / 'manifest.json'; raw = manifest_path.read_bytes()
            entry = H.load('sealed_test', (root / 'uuenda.py').read_bytes())
            sql = root / 'database/apply.sql'; original = sql.read_bytes()
            sql.write_bytes(original + b'-- changed')
            with self.assertRaisesRegex(ValueError, 'PACKAGE_FILE_CHANGED'):
                entry.load_verified(root)
            sql.unlink(); external = f.home / 'same-content.sql'; external.write_bytes(original)
            sql.symlink_to(external)
            with self.assertRaisesRegex(ValueError, 'PACKAGE_FILE_INVALID'):
                entry.load_verified(root)
            sql.unlink(); sql.write_bytes(original)
            manifest_path.write_bytes(raw + b' ')
            with self.assertRaisesRegex(ValueError, 'PACKAGE_MANIFEST_CHANGED'):
                entry.load_verified(root)
            manifest = json.loads(raw); manifest['files']['unreviewed.py'] = 'a' * 64
            changed = json.dumps(manifest).encode(); manifest_path.write_bytes(changed)
            entry.MANIFEST_SHA256 = S.sha(changed)
            with self.assertRaisesRegex(ValueError, 'PACKAGE_FILE_SCOPE_CHANGED'):
                entry.load_verified(root)

    def test_package_builder_rejects_multiple_parent_depth_and_changed_supervisor(self):
        with tempfile.TemporaryDirectory(prefix='selqiro-news-builder-') as name:
            f = H.GitFixture(name, include_runtime=True)
            supervisor = f.seed / 'scripts/releases/profile_announcements/transport.py'
            supervisor.write_bytes(supervisor.read_bytes() + b'\n# changed\n')
            H.git(f.seed, 'add', '.'); H.git(f.seed, 'commit', '--amend', '--no-edit')
            with patch.object(H.P, 'BASE', f.base), self.assertRaisesRegex(ValueError, 'ACCEPTED_RUNTIME_CHANGED'):
                H.P.build(f.seed, 'HEAD', 17, f.home / 'altered.zip')
            (f.seed / 'app.txt').write_text('second child\n')
            H.git(f.seed, 'add', '.'); H.git(f.seed, 'commit', '-m', 'second child')
            with patch.object(H.P, 'BASE', f.base), self.assertRaisesRegex(ValueError, 'PACKAGE_EXPECTED_SINGLE_PARENT_REQUIRED'):
                H.P.build(f.seed, 'HEAD', 17, f.home / 'wrong-parent.zip')

    def test_package_builder_requires_every_fixed_news_test_in_the_candidate(self):
        with tempfile.TemporaryDirectory(prefix='selqiro-news-test-scope-') as name:
            f = H.GitFixture(name, include_runtime=True)
            missing = H.SETTINGS.TEST_FILES[0]
            H.git(f.seed, 'rm', missing)
            H.git(f.seed, 'commit', '--amend', '--no-edit')
            with patch.object(H.P, 'BASE', f.base), self.assertRaisesRegex(ValueError, 'PACKAGE_TEST_FILE_MISSING'):
                H.P.build(f.seed, 'HEAD', 17, f.home / 'missing-test.zip')
            self.assertFalse((f.home / 'missing-test.zip').exists())

    def test_journal_lock_binding_and_failed_save_preserve_exact_last_report(self):
        with tempfile.TemporaryDirectory(prefix='selqiro-news-journal-') as name:
            home = Path(name).resolve(); (home / 'Downloads').mkdir(mode=0o700)
            journal = M['journal'].Journal(home, 'a' * 64, home / 'selqiro', {'candidate': 'fixture'})
            try:
                saved, original = journal.saved, journal.saved.path.read_bytes()
                with self.assertRaisesRegex(S.Stop, 'RELEASE_ALREADY_RUNNING'):
                    M['journal'].Journal(home, 'a' * 64, home / 'selqiro', {'candidate': 'fixture'})
                with patch.object(M['journal'], 'save_json', side_effect=OSError('fixture disk failure')):
                    with self.assertRaisesRegex(S.Stop, 'REPORT_SAVE_FAILED'):
                        journal.save()
                self.assertEqual(saved.path.read_bytes(), original)
                with patch('builtins.print') as printed:
                    report = M['reporting'].publish_report(saved, home / 'Downloads', S.PREFIX + '-raport', possibly_stale=True, reveal=False)
                self.assertTrue(report['possibly_stale'])
                self.assertTrue(any('TÄHELEPANU:' in str(call) for call in printed.call_args_list))
                self.assertEqual(Path(report['path']).read_bytes(), original)
            finally:
                journal.close()
            with self.assertRaisesRegex(S.Stop, 'JOURNAL_RELEASE_MISMATCH'):
                M['journal'].Journal(home, 'a' * 64, home / 'selqiro', {'candidate': 'different'})

    def test_actual_proven_supervisor_adapter_preserves_completion_evidence(self):
        with tempfile.TemporaryDirectory(prefix='selqiro-news-supervisor-') as name:
            home = Path(name).resolve(); journal = H.MemoryJournal(home)
            snapshot = sys.modules[H.OLD_PREFIX + 'process_snapshot']
            cleanup = sys.modules[H.OLD_PREFIX + 'process_cleanup']
            def linux_group_snapshot(pgid, probes):
                # Actual process metadata read; only Darwin-only ps flags change.
                output, stderr, evidence = snapshot.metadata([snapshot.PS, '-e', '-o', snapshot.PS_FIELDS], timeout=1.0)
                probes.append(evidence)
                S.require(not stderr and evidence['exit_code'] == 0, 'TEST_PROCESS_GROUP_PROBE_FAILED')
                return {pid: row for pid, row in snapshot.parse_ps(output).items() if row['pgid'] == pgid}
            with ExitStack() as stack:
                if sys.platform.startswith('linux'):
                    stack.enter_context(patch.object(cleanup, 'group_snapshot', linux_group_snapshot))
                raw = M['supervision'].process(journal, 'fixture_command', [sys.executable, '-I', '-B', '-c', 'print("fixture")'], home, S.environment(home), timeout=10)
            self.assertEqual(raw, b'fixture\n')
            row = journal.data['commands'][-1]
            self.assertEqual(row['cleanup'], row['cleanup_status'])
            self.assertEqual(row['cleanup'], 'confirmed')
            self.assertTrue(row['process_completion']['child_reaped'])
            self.assertEqual(row['process_completion']['errors'], [])


if __name__ == '__main__':
    unittest.main(verbosity=2)
