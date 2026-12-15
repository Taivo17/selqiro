"""Exercise the mobile-only package and publication adapter without Git mutations."""
import hashlib
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch
import zipfile

sys.path.insert(0, str(Path(__file__).resolve().parent))
import runner_helpers as H

P, S, M = H.P, H.S, H.M


def setUpModule():
    global NO_PROCESSES
    NO_PROCESSES = patch('subprocess.run', side_effect=AssertionError('Offline suite cannot execute a process'))
    NO_PROCESSES.start()


def tearDownModule():
    NO_PROCESSES.stop()


class PackageBoundary(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix='selqiro-mobile-package-')
        self.root = Path(self.temp.name).resolve()
        self.source = H.CommittedSource()
        self.reads = patch.object(P, 'git', self.source.git)
        self.reads.start()

    def tearDown(self):
        self.reads.stop()
        self.temp.cleanup()

    def build(self, name='release.zip', count=17):
        return P.build(self.root, 'candidate', count, self.root / name)

    def extract(self):
        proof = self.build()
        with zipfile.ZipFile(proof['file']) as archive:
            archive.extractall(self.root)
        return proof, self.root / P.PREFIX

    def test_exact_commit_package_contains_eleven_unchanged_sources_and_no_database_payload(self):
        rogue = self.root / P.DIRECTORY / 'README.txt'
        rogue.parent.mkdir(parents=True)
        rogue.write_text('Uncommitted worktree content must not be packaged.')
        proof = self.build()
        second = self.build('same-release.zip')
        self.assertEqual(proof['sha256'], second['sha256'])
        self.assertEqual(proof['unchanged_runtime_sources'], 11)
        self.assertEqual(proof['archive_files'], 18)
        self.assertEqual(proof['mac_execution'], 'not_performed')
        with zipfile.ZipFile(proof['file']) as archive:
            names = archive.namelist()
            self.assertFalse(any('/database/' in name or name.endswith(('.sql', '/cli.py', '/cli-pin.json')) for name in names))
            manifest = json.loads(archive.read(P.PREFIX + '/manifest.json'))
            self.assertEqual(manifest['candidate_commit'], self.source.commit)
            self.assertEqual(manifest['candidate_tree'], self.source.tree)
            for name, digest in manifest['files'].items():
                self.assertEqual(hashlib.sha256(archive.read(P.PREFIX + '/' + name)).hexdigest(), digest)
            self.assertEqual(archive.read(P.PREFIX + '/README.txt'), self.source.candidate[P.DIRECTORY + 'README.txt'])
            for directory, source, modules in (('runtime/', 'scripts/releases/my_area_management/', P.REUSED),
                    ('supervisor_runtime/', 'scripts/releases/profile_announcements/', P.SUPERVISOR)):
                for name in modules:
                    self.assertEqual(archive.read(P.PREFIX + '/' + directory + name + '.py'), self.source.base[source + name + '.py'])
        self.assertTrue(all(call[0] in ('rev-parse', 'rev-list', 'show', 'cat-file') for call in self.source.calls))

    def test_bootstrap_verifies_then_binds_constants_without_source_rewriting(self):
        proof, root = self.extract()
        with H.isolated_modules():
            bootstrap = H.load('sealed_bootstrap', data=(root / 'uuenda.py').read_bytes())
            manifest, workflow = bootstrap.load_verified(root)
            self.assertEqual(bootstrap.MANIFEST_SHA256, proof['manifest_sha256'])
            self.assertEqual(workflow.PREFIX, P.PREFIX)
            self.assertEqual(sys.modules[H.REUSED_PREFIX + 'support'].TEST_FILES, P.TEST_FILES)
            self.assertEqual(sys.modules[H.REUSED_PREFIX + 'support'].ROUTES, P.ROUTES)
            self.assertEqual(manifest['candidate_commit'], self.source.commit)
            self.assertTrue(issubclass(workflow.Verification, sys.modules[H.REUSED_PREFIX + 'verification'].Verification))
            self.assertNotIn(H.REUSED_PREFIX + 'cli', sys.modules)

    def test_tampered_payload_stops_before_any_runtime_import(self):
        _, root = self.extract()
        (root / 'workflow.py').write_bytes(b'raise AssertionError("must not execute")\n')
        with H.isolated_modules():
            bootstrap = H.load('sealed_bootstrap', data=(root / 'uuenda.py').read_bytes())
            original = sys.modules[H.REUSED_PREFIX + 'support']
            with self.assertRaisesRegex(ValueError, 'PACKAGE_FILE_CHANGED'):
                bootstrap.load_verified(root)
            self.assertIs(sys.modules[H.REUSED_PREFIX + 'support'], original)

    def test_manifest_hash_duplicate_keys_and_extra_payload_are_rejected(self):
        _, root = self.extract()
        manifest_path = root / 'manifest.json'
        original = manifest_path.read_bytes()
        with H.isolated_modules():
            bootstrap = H.load('sealed_bootstrap', data=(root / 'uuenda.py').read_bytes())
            manifest_path.write_bytes(original + b' ')
            with self.assertRaisesRegex(ValueError, 'PACKAGE_MANIFEST_CHANGED'):
                bootstrap.load_verified(root)
            duplicate = original.replace(b'"test_count": 17', b'"test_count": 17, "test_count": 17')
            manifest_path.write_bytes(duplicate)
            bootstrap.MANIFEST_SHA256 = S.sha(duplicate)
            with self.assertRaisesRegex(ValueError, 'PACKAGE_DUPLICATE_KEY'):
                bootstrap.load_verified(root)
            changed = json.loads(original)
            changed['files']['database/apply.sql'] = '0' * 64
            raw = json.dumps(changed).encode()
            manifest_path.write_bytes(raw)
            bootstrap.MANIFEST_SHA256 = S.sha(raw)
            with self.assertRaisesRegex(ValueError, 'PACKAGE_FILE_SCOPE_CHANGED'):
                bootstrap.load_verified(root)

    def test_payload_symlink_is_rejected_even_when_target_bytes_match(self):
        _, root = self.extract()
        target = self.root / 'external-workflow.py'
        path = root / 'workflow.py'
        target.write_bytes(path.read_bytes())
        path.unlink()
        path.symlink_to(target)
        with H.isolated_modules():
            bootstrap = H.load('sealed_bootstrap', data=(root / 'uuenda.py').read_bytes())
            with self.assertRaisesRegex(ValueError, 'PACKAGE_FILE_INVALID'):
                bootstrap.load_verified(root)

    def test_only_exact_single_parent_is_accepted(self):
        for parents in ([], ['f' * 40], [P.BASE, 'f' * 40]):
            self.source.parents = parents
            with self.subTest(parents=parents), self.assertRaisesRegex(ValueError, 'PACKAGE_EXPECTED_SINGLE_PARENT_REQUIRED'):
                self.build()
        self.assertFalse((self.root / 'release.zip').exists())

    def test_changed_accepted_runtime_and_changed_verification_scope_are_refused(self):
        path = 'scripts/releases/my_area_management/git_guard.py'
        original = self.source.candidate[path]
        self.source.candidate[path] += b'\n# changed runtime\n'
        with self.assertRaisesRegex(ValueError, 'ACCEPTED_RUNTIME_CHANGED'):
            self.build()
        self.source.candidate[path] = original
        path = P.DIRECTORY + 'settings.py'
        self.source.candidate[path] = self.source.candidate[path].replace(P.TEST_FILES[0].encode(), b'tests/unreviewed.test.cjs')
        with self.assertRaisesRegex(ValueError, 'PACKAGE_VERIFICATION_SCOPE_INVALID'):
            self.build()

    def test_missing_focused_test_invalid_count_and_existing_output_are_preserved(self):
        del self.source.candidate[P.TEST_FILES[0]]
        with self.assertRaisesRegex(ValueError, 'PACKAGE_TEST_FILE_MISSING'):
            self.build()
        for count in (True, 0, 501):
            with self.subTest(count=count), self.assertRaisesRegex(ValueError, 'PACKAGE_TEST_COUNT_INVALID'):
                self.build(count=count)
        path = self.root / 'release.zip'
        path.write_bytes(b'Existing deliverable')
        with self.assertRaisesRegex(ValueError, 'PACKAGE_OUTPUT_INVALID'):
            self.build()
        self.assertEqual(path.read_bytes(), b'Existing deliverable')


class WorkflowBoundary(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix='selqiro-mobile-workflow-')
        self.harness = H.ReleaseHarness(self.temp.name)

    def tearDown(self):
        self.temp.cleanup()

    def test_fixed_checks_fresh_build_and_durable_proof_precede_one_exact_push(self):
        h = self.harness
        self.assertEqual(h.run(), 0)
        self.assertEqual(h.events, ['runtime:before_source_install', 'install',
            'runtime:before_local_checks', 'tests', 'handoff', 'build', 'runtime:before_publish', 'push'])
        self.assertEqual(h.pushes[0][-1], h.manifest['candidate_commit'] + ':refs/heads/main')
        self.assertEqual(h.journal.data['push'], 'verified')
        self.assertEqual(h.journal.data['vercel'], 'READY_NOT_CHECKED')
        self.assertEqual(h.journal.data['browser'], 'NOT_CHECKED')
        self.assertFalse(any(key.startswith('database') for key in h.journal.data))
        report = next((h.home / 'Downloads').glob('*.json'))
        self.assertIn('SAADA SEE FAIL: ' + str(report), h.output.getvalue())
        self.assertEqual(report.read_bytes(), h.journal.saved.path.read_bytes())
        self.assertEqual(report.stat().st_mode & 0o777, 0o600)

    def test_completed_rerun_returns_same_checkpoint_without_any_new_operations(self):
        h = self.harness
        self.assertEqual(h.run(), 0)
        events, sequence, raw = list(h.events), h.journal.sequence, h.journal.saved.path.read_bytes()
        self.assertEqual(h.run(), 0)
        self.assertEqual(h.events, events)
        self.assertEqual(h.journal.sequence, sequence)
        reports = list((h.home / 'Downloads').glob('*.json'))
        self.assertEqual(len(reports), 2)
        self.assertTrue(all(path.read_bytes() == raw for path in reports))

    def test_completed_rerun_report_failure_returns_failure_without_replaying_work(self):
        h = self.harness
        self.assertEqual(h.run(), 0)
        events, sequence, raw = list(h.events), h.journal.sequence, h.journal.saved.path.read_bytes()
        with patch.object(M['reporting'], 'publish_report', side_effect=ValueError('SIMULATED_REPORT_UNAVAILABLE')):
            self.assertEqual(h.run(), 1)
        self.assertEqual(h.events, events)
        self.assertEqual(h.journal.sequence, sequence)
        self.assertEqual(h.journal.saved.path.read_bytes(), raw)
        self.assertIsNone(h.journal.lock_fd)
        self.assertIn('STOP: REPORT_HANDOFF_NOT_CONFIRMED', h.output.getvalue())
        self.assertIn('Paigaldus võib olla juba lõpetatud.', h.output.getvalue())

    def test_newly_completed_report_failure_preserves_success_evidence_and_does_not_repeat_install(self):
        h = self.harness
        with patch.object(M['reporting'], 'publish_report', side_effect=ValueError('SIMULATED_REPORT_UNAVAILABLE')):
            self.assertEqual(h.run(), 1)
        self.assertEqual(h.journal.data['stage'], 'complete')
        self.assertEqual(h.journal.data['push'], 'verified')
        self.assertEqual(h.journal.data['commit'], h.manifest['candidate_commit'])
        self.assertEqual(len(h.pushes), 1)
        self.assertIn('STOP: REPORT_HANDOFF_NOT_CONFIRMED', h.output.getvalue())
        events, sequence, raw = list(h.events), h.journal.sequence, h.journal.saved.path.read_bytes()
        self.assertEqual(h.run(), 0)
        self.assertEqual(h.events, events)
        self.assertEqual(h.journal.sequence, sequence)
        self.assertEqual(h.journal.saved.path.read_bytes(), raw)

    def test_failed_build_is_not_replayed_and_never_pushes(self):
        h = self.harness
        h.fail_stage = 'build'
        self.assertEqual(h.run(), 1)
        self.assertEqual(h.run(), 1)
        self.assertEqual(h.events.count('build'), 1)
        self.assertEqual(h.events.count('tests'), 1)
        self.assertEqual(h.events.count('handoff'), 1)
        self.assertEqual(h.pushes, [])
        self.assertIn('BUILD_NOT_CONFIRMED_NO_AUTOMATIC_RETRY', h.output.getvalue())

    def test_changed_build_output_stops_at_publication_proof(self):
        h = self.harness
        original = h.runtime
        def changed(journal, *args):
            result = original(journal, *args)
            if journal.data['runtime_check_phase'] == 'before_publish':
                h.outputs['sha256'] = 'f' * 64
            return result
        h.runtime = changed
        self.assertEqual(h.run(), 1)
        self.assertEqual(h.pushes, [])
        self.assertIn('BUILD_OUTPUTS_CHANGED', h.output.getvalue())

    def test_lost_push_ack_is_resolved_by_remote_read_and_never_resent(self):
        h = self.harness
        h.lost_push_ack = True
        self.assertEqual(h.run(), 0)
        self.assertEqual(h.run(), 0)
        self.assertEqual(len(h.pushes), 1)

    def test_failed_durable_push_intent_prevents_push_and_exports_last_checkpoint(self):
        h = self.harness
        def hook(journal):
            save = journal.save
            def failing_save():
                if journal.data['stage'] == 'pushing':
                    journal.save_failed = True
                    raise S.Stop('REPORT_SAVE_FAILED')
                save()
            journal.save = failing_save
        h.journal_hook = hook
        self.assertEqual(h.run(), 1)
        self.assertEqual(h.pushes, [])
        self.assertIn('võib see raport näidata varasemat seisu', h.output.getvalue())
        raw = h.journal.saved.path.read_bytes()
        self.assertFalse(json.loads(raw)['push_attempted'])

    def test_mac_and_publish_are_required_before_journal_or_processes(self):
        h = self.harness
        self.assertEqual(h.run(platform='linux'), 1)
        self.assertEqual(h.run(arguments=()), 1)
        self.assertIsNone(h.journal)
        self.assertEqual(h.events, [])
        self.assertFalse((h.home / 'Library').exists())


class JournalBoundary(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix='selqiro-mobile-journal-')
        self.home = Path(self.temp.name).resolve()
        self.manifest = H.CommittedSource().manifest()
        self.release_id = 'e' * 64
        self.journal = None

    def tearDown(self):
        if self.journal:
            self.journal.close()
        self.temp.cleanup()

    def open(self):
        return M['journal'].Journal(self.home, self.release_id, self.home / 'selqiro', self.manifest)

    def test_checkpoints_are_private_append_only_and_exactly_resumable(self):
        self.journal = self.open()
        first, raw = self.journal.saved.path, self.journal.saved.path.read_bytes()
        self.journal.data['stage'] = 'checked'
        self.journal.save()
        latest, sequence = self.journal.saved.path, self.journal.sequence
        self.assertEqual(first.read_bytes(), raw)
        self.assertNotEqual(first, latest)
        self.assertEqual(latest.stat().st_mode & 0o777, 0o600)
        self.journal.close()
        self.journal = self.open()
        self.assertEqual(self.journal.sequence, sequence)
        self.assertEqual(self.journal.data['stage'], 'checked')

    def test_same_release_lock_and_changed_checkpoint_are_rejected(self):
        self.journal = self.open()
        with self.assertRaisesRegex(S.Stop, 'RELEASE_ALREADY_RUNNING'):
            self.open()
        path = self.journal.saved.path
        self.journal.close()
        path.write_bytes(path.read_bytes() + b' ')
        with self.assertRaisesRegex(S.Stop, 'JOURNAL_CHECKPOINT_CHANGED'):
            self.open()

    def test_checkpoint_collision_preserves_existing_file_and_fails_closed(self):
        self.journal = self.open()
        path = self.journal.directory / 'state-000002.json'
        path.write_bytes(b'Preserve this earlier checkpoint')
        with self.assertRaisesRegex(S.Stop, 'REPORT_SAVE_FAILED'):
            self.journal.save()
        self.assertTrue(self.journal.save_failed)
        self.assertEqual(path.read_bytes(), b'Preserve this earlier checkpoint')
        self.assertEqual(self.journal.sequence, 1)


if __name__ == '__main__':
    unittest.main(verbosity=2)
