"""Exercise exact preflight-stop continuation, source lineage and write-once recovery."""
import copy
import fcntl
import importlib.util
import json
import os
from pathlib import Path
import tempfile
import types
import unittest
from unittest.mock import patch
import zipfile

HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('selqiro_featured_recovery_fixtures', HERE / 'recovery_helpers.py')
H = importlib.util.module_from_spec(spec)
spec.loader.exec_module(H)
P = H.P


class FeaturedRecovery(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix='selqiro-featured-recovery-')
        self.home = Path(self.temp.name).resolve()
        self.source = H.Source(self.home)
        self.modules = H.isolated_modules()
        self.modules.__enter__()

    def tearDown(self):
        self.modules.__exit__(None, None, None)
        self.temp.cleanup()

    def build(self, name='recovery.zip'):
        with self.source.sealer():
            return P.build(self.home, 'candidate', self.source.report_path, self.home / name)

    def harness(self):
        return H.Harness(self.source, self.build())

    def test_production_binding_is_exact_and_fixture_reconstructs_original_manifest(self):
        self.assertEqual(P.S.ORIGINAL_REPORT, 'd8a2d9c0fb5bb9cdd0f01c9c821701646cce609587fceb843e612c65f4822f77')
        self.assertEqual(P.S.ORIGINAL_BYTES, 382219)
        self.assertEqual(H.sha(self.source.original_raw), P.S.ORIGINAL_MANIFEST)
        self.assertEqual(self.source.original_manifest['candidate_commit'], P.S.BASE)
        self.assertEqual(self.source.original_manifest['test_count'], 84)

    def test_seal_pins_parent_remote_exact_delta_runtime_and_original_package(self):
        proof, repeat = self.build(), self.build('same.zip')
        self.assertEqual(proof['sha256'], repeat['sha256'])
        self.assertEqual(proof['verified_original_runtime_sources'], 16)
        self.assertEqual(proof['new_candidate_tests'], 84)
        self.assertEqual(proof['new_candidate_build_limit'], 1)
        self.assertEqual(proof['database_write_limit'], 1)
        self.assertTrue(proof['independent_readback_required'])
        with zipfile.ZipFile(proof['file']) as sealed:
            prefix = P.S.PREFIX + '/'
            manifest = json.loads(sealed.read(prefix + 'manifest.json'))
            self.assertEqual(manifest['base_commit'], P.S.BASE)
            self.assertEqual(manifest['remote_base_commit'], P.S.REMOTE_BASE)
            self.assertEqual(manifest['original_entry_sha256'], H.sha(self.source.original_files['uuenda.py']))
            self.assertEqual(manifest['original_report_sha256'], H.sha(self.source.report_raw))
            for name, digest in manifest['files'].items():
                self.assertEqual(H.sha(sealed.read(prefix + name)), digest)
            for row in manifest['delta']:
                old, new = self.source.base.get(row['path']), self.source.candidate[row['path']]
                self.assertEqual(row['old_sha256'], None if old is None else H.sha(old))
                self.assertEqual(row['new_sha256'], H.sha(new))
                self.assertEqual(row['new_blob'], H.blob(new))
            for name in P.ACCEPTED:
                self.assertEqual(sealed.read(prefix + 'accepted/' + name + '.py'), self.source.original_files[name + '.py'])
            for name in (*('runtime/' + item + '.py' for item in P.REUSED),
                         *('supervisor_runtime/' + item + '.py' for item in P.SUPERVISOR)):
                self.assertEqual(sealed.read(prefix + name), self.source.original_files[name])
            self.assertNotIn(prefix + 'activate.py', sealed.namelist())
        self.assertTrue(all(call[0] in ('rev-parse', 'rev-list', 'diff-tree', 'show') for call in self.source.calls))

    def test_unreviewed_app_dependency_config_or_helper_delta_cannot_be_sealed(self):
        for path in ('app/page.tsx', 'app/globals.css', 'package.json', 'package-lock.json',
                     'postcss.config.mjs', 'tests/discovery-location-v1/frontend-hook-harness.cjs'):
            self.source.candidate[path] = b'changed\n'
            with self.subTest(path=path), self.assertRaisesRegex(ValueError, 'UNREVIEWED_RECOVERY_PATH'):
                self.build()
            self.source.candidate.pop(path)
        self.assertFalse((self.home / 'recovery.zip').exists())

    def test_wrong_parent_original_lineage_or_report_refuses_package(self):
        for parents in ([], ['f' * 40], [P.S.BASE, 'f' * 40]):
            self.source.parents = parents
            with self.subTest(parents=parents), self.assertRaisesRegex(ValueError, 'PACKAGE_EXACT_TWO_COMMIT_LINEAGE_REQUIRED'):
                self.build()
        self.source.parents = [P.S.BASE]
        self.source.base_parents = ['e' * 40]
        with self.assertRaisesRegex(ValueError, 'PACKAGE_EXACT_TWO_COMMIT_LINEAGE_REQUIRED'):
            self.build()
        self.source.base_parents = [P.S.REMOTE_BASE]
        self.source.report_path.write_bytes(self.source.report_raw[:-1] + b' ')
        with self.assertRaisesRegex(ValueError, 'ORIGINAL_REPORT_CHANGED'):
            self.build()

    def test_bootstrap_refuses_tampered_runtime_or_symlink_before_execution(self):
        proof = self.build()
        with zipfile.ZipFile(proof['file']) as sealed:
            sealed.extractall(self.home)
        root = self.home / P.S.PREFIX
        entry = H.load(H.PREFIX + 'entry_bad', raw=(root / 'jatka.py').read_bytes())
        path = root / 'source.py'
        original = path.read_bytes()
        path.write_bytes(original + b'\n# tampered\n')
        with self.assertRaisesRegex(ValueError, 'PACKAGE_FILE_CHANGED'):
            entry.load_verified(root)
        path.write_bytes(original)
        db = root / 'database/apply.sql'
        external = self.home / 'same-apply.sql'
        external.write_bytes(db.read_bytes())
        db.unlink()
        db.symlink_to(external)
        with self.assertRaisesRegex(ValueError, 'PACKAGE_FILE_INVALID'):
            entry.load_verified(root)
        self.assertNotIn(H.PREFIX + 'workflow', __import__('sys').modules)

    def test_original_lock_contention_and_cursor_or_package_change_are_blocked(self):
        harness = self.harness()
        fd = os.open(harness.original_journal / 'release.lock', os.O_RDONLY)
        try:
            fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
            with self.assertRaisesRegex(harness.support.Stop, 'ORIGINAL_RELEASE_ALREADY_RUNNING'):
                harness.prior_module.PriorRelease(self.home, harness.manifest, harness.original)
        finally:
            os.close(fd)
        prior = harness.prior_module.PriorRelease(self.home, harness.manifest, harness.original)
        try:
            cursor = harness.original_journal / 'cursor.json'
            raw = cursor.read_bytes()
            cursor.write_bytes(raw + b' ')
            with self.assertRaisesRegex(harness.support.Stop, 'ORIGINAL_HISTORY_OR_PACKAGE_CHANGED'):
                prior.require_unchanged()
            cursor.write_bytes(raw)
        finally:
            prior.close()
        path = harness.package / 'database.py'
        path.write_bytes(path.read_bytes() + b'\n# changed\n')
        with self.assertRaisesRegex(harness.support.Stop, 'ORIGINAL_PACKAGE_CHANGED'):
            harness.prior_module.PriorRelease(self.home, harness.manifest, harness.original)

    def test_fresh_checks_apply_readback_publish_preserve_old_evidence(self):
        harness = self.harness()
        before = {path: path.read_bytes() for root in (harness.package, harness.original_journal)
                  for path in root.rglob('*') if path.is_file()}
        self.assertEqual(harness.run(), 0, harness.output.getvalue())
        self.assertEqual(harness.events, ['fetch', 'merge', 'tests', 'handoff', 'build',
            'database_preflight', 'database_apply', 'database_verify', 'push'])
        report = harness.latest()
        self.assertEqual(report['checks']['tests']['result']['pass'], 84)
        self.assertEqual(report['inputs']['source']['head'], self.source.commit)
        self.assertNotEqual(report['inputs_sha256'], self.source.report['inputs_sha256'])
        self.assertEqual(report['continuation']['original_checks'], self.source.report['checks'])
        self.assertEqual(report['continuation']['attribution'], 'historical_original_candidate_only')
        self.assertEqual(report['continuation']['original_build_outputs'], self.source.report['build_outputs'])
        self.assertEqual(harness.build_calls, 1)
        self.assertEqual(harness.apply_calls, 1)
        self.assertEqual(harness.remote, self.source.commit)
        self.assertTrue(report['original_evidence_unchanged'])
        self.assertTrue(report['database_commit_confirmation']['separate_read_only_request'])
        self.assertEqual(before, {path: path.read_bytes() for path in before})

    def test_changed_original_dependency_index_or_build_blocks_before_source_write(self):
        # Each variant gets its own independent fixture/journal.
        for kind in ('dependencies', 'index', 'build'):
            with tempfile.TemporaryDirectory(prefix='selqiro-recovery-input-') as name, H.isolated_modules():
                source = H.Source(Path(name).resolve())
                with source.sealer():
                    proof = P.build(source.home, 'candidate', source.report_path, source.home / 'r.zip')
                harness = H.Harness(source, proof)
                if kind == 'dependencies':
                    harness.dependencies['sha256'] = '8' * 64
                elif kind == 'index':
                    harness.index = '8' * 64
                else:
                    harness.outputs['sha256'] = '8' * 64
                self.assertEqual(harness.run(), 1)
                self.assertEqual(harness.events, [], kind)
                self.assertEqual(harness.apply_calls, 0)
                self.assertEqual(harness.head, P.S.BASE)

    def test_wrong_local_head_remote_or_unproven_existing_child_refuse_mutation(self):
        harness = self.harness()
        harness.head = '8' * 40
        self.assertEqual(harness.run(), 1)
        self.assertEqual(harness.latest()['last_stop'], 'UNEXPECTED_LOCAL_HEAD')
        harness.head, harness.remote = P.S.BASE, P.S.BASE
        self.assertEqual(harness.run(), 1)
        self.assertEqual(harness.latest()['last_stop'], 'REMOTE_MAIN_CHANGED')
        harness.head, harness.remote, harness.index = self.source.commit, P.S.REMOTE_BASE, 'f' * 64
        self.assertEqual(harness.run(), 1)
        self.assertEqual(harness.latest()['last_stop'], 'UNRELATED_LOCAL_UPDATE_PRESERVED')
        self.assertEqual(harness.events, [])

    def test_fetch_ack_loss_never_refetches_and_requires_exact_fetch_head(self):
        harness = self.harness()
        harness.fail_fetch = True
        self.assertEqual(harness.run(), 1)
        self.assertEqual(harness.events, ['fetch'])
        harness.fetch_head = '9' * 40
        self.assertEqual(harness.run(), 1)
        self.assertEqual(harness.latest()['last_stop'], 'FETCH_NOT_CONFIRMED_NO_AUTOMATIC_RETRY')
        self.assertEqual(harness.events, ['fetch'])
        harness.fetch_head, harness.fail_fetch = self.source.commit, False
        self.assertEqual(harness.run(), 0, harness.output.getvalue())
        self.assertEqual(harness.events.count('fetch'), 1)

    def test_lost_merge_ack_adopts_only_journaled_exact_child_then_runs_new_checks(self):
        harness = self.harness()
        harness.fail_merge = True
        self.assertEqual(harness.run(), 1)
        self.assertEqual(harness.events, ['fetch', 'merge'])
        self.assertEqual(harness.head, self.source.commit)
        harness.fail_merge = False
        self.assertEqual(harness.run(), 0, harness.output.getvalue())
        self.assertEqual(harness.events.count('merge'), 1)
        self.assertEqual(harness.build_calls, 1)

    def test_new_candidate_input_drift_after_build_never_reaches_database(self):
        harness = self.harness()
        harness.change_after_build = 'dependencies'
        self.assertEqual(harness.run(), 1)
        self.assertEqual(harness.latest()['last_stop'], 'SOURCE_OR_DEPENDENCIES_CHANGED')
        self.assertEqual(harness.build_calls, 1)
        self.assertEqual(harness.apply_calls, 0)
        self.assertNotIn('database_preflight', harness.events)
        harness.dependencies = copy.deepcopy(self.source.report['inputs']['dependencies'])
        harness.change_after_build = None
        self.assertEqual(harness.run(), 1)
        self.assertEqual(harness.latest()['last_stop'], 'BUILD_NOT_CONFIRMED_NO_AUTOMATIC_RETRY')
        self.assertEqual(harness.build_calls, 1)

    def test_uncertain_apply_and_failed_readback_resume_with_read_only_verification(self):
        harness = self.harness()
        harness.lost_ack, harness.verify_state = True, 'before'
        self.assertEqual(harness.run(), 1)
        self.assertEqual(harness.latest()['last_stop'], 'DATABASE_READBACK_NOT_CONFIRMED_NO_WRITE_RETRY')
        self.assertEqual(harness.apply_calls, 1)
        self.assertEqual(harness.remote, P.S.REMOTE_BASE)
        harness.verify_state = None
        self.assertEqual(harness.run(), 0, harness.output.getvalue())
        self.assertEqual(harness.apply_calls, 1)
        self.assertEqual(harness.build_calls, 1)
        self.assertEqual(harness.events.count('tests'), 1)
        self.assertEqual(harness.events.count('database_preflight'), 1)
        self.assertEqual(harness.events.count('database_verify'), 2)

    def test_uncertain_push_is_read_back_without_a_second_push(self):
        harness = self.harness()
        harness.lost_push_ack, harness.push_commits = True, False
        self.assertEqual(harness.run(), 1)
        self.assertEqual(harness.latest()['last_stop'], 'PUSH_NOT_CONFIRMED_NO_AUTOMATIC_RETRY')
        self.assertEqual(harness.push_calls, 1)
        harness.remote = self.source.commit  # Independent subsequent read sees the exact intended commit.
        self.assertEqual(harness.run(), 0, harness.output.getvalue())
        self.assertEqual(harness.push_calls, 1)
        self.assertEqual(harness.apply_calls, 1)
        self.assertEqual(harness.build_calls, 1)

    def test_remote_candidate_without_push_intent_cannot_authorize_completion(self):
        harness = self.harness()
        harness.remote = self.source.commit
        journal = types.SimpleNamespace(data={'push_attempted': False}, save=lambda: None)
        guard = harness.guard(self.home / 'selqiro', {}, journal, harness.manifest, None)
        with self.assertRaisesRegex(harness.support.Stop, 'REMOTE_CANDIDATE_WITHOUT_LOCAL_PROOF'):
            guard.publish(lambda: None)
        self.assertEqual(harness.push_calls, 0)

    def test_completed_replay_reports_same_checkpoint_without_any_command_or_write(self):
        harness = self.harness()
        self.assertEqual(harness.run(), 0, harness.output.getvalue())
        report = harness.latest()
        events = list(harness.events)
        journal = self.home / 'Library/Application Support/Selqiro/profile-news-20261215' / harness.proof['manifest_sha256']
        originals = {path: path.read_bytes() for path in journal.glob('state-*.json')}
        cursor = (journal / 'cursor.json').read_bytes()
        self.assertEqual(harness.run(), 0, harness.output.getvalue())
        self.assertEqual(harness.latest(), report)
        self.assertEqual(harness.events, events)
        self.assertEqual((journal / 'cursor.json').read_bytes(), cursor)
        self.assertEqual({path: path.read_bytes() for path in journal.glob('state-*.json')}, originals)
        self.assertEqual(harness.apply_calls, 1)
        self.assertEqual(harness.push_calls, 1)
        self.assertEqual(harness.build_calls, 1)


if __name__ == '__main__':
    unittest.main(verbosity=2)
