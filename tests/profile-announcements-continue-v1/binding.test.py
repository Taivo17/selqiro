"""Exercise immutable read leases with the two delivered ZIPs and exact reports."""
import argparse
import fcntl
import hashlib
import json
import os
from pathlib import Path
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


S, PRIOR = load('support'), load('prior')
EVIDENCE = None


def private(path, raw):
    path.parent.mkdir(parents=True, mode=0o700, exist_ok=True)
    path.write_bytes(raw)
    path.chmod(0o600)


def checkpoint(directory, raw, fmt, filename):
    private(directory / filename, raw)
    private(directory / 'cursor.json', json.dumps({'format': fmt, 'sequence': 1,
        'name': filename, 'bytes': len(raw), 'sha256': S.sha(raw)}).encode())


class BindingTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.archives = {}
        for name, digest in (
            ('selqiro-profiili-teated-20261212', S.ORIGINAL_ZIP_SHA256),
            ('selqiro-profiili-teadete-eelkontroll-20261212', S.DIAGNOSTIC_ZIP_SHA256)):
            path = EVIDENCE / 'deliverables' / (name + '.zip')
            if S.sha(path.read_bytes()) != digest:
                raise AssertionError('Delivered fixture ZIP changed')
            with zipfile.ZipFile(path) as archive:
                cls.archives[name] = {item.filename: archive.read(item) for item in archive.infolist()}
        cls.old_raw = (EVIDENCE / 'upload/selqiro-profiili-teated-20261212-raport-20261212-110238Z-880a5c6f40a4.json').read_bytes()
        cls.diag_raw = (EVIDENCE / 'upload/selqiro-profiili-teadete-eelkontroll-20261212-raport-20261212-112652Z-a0094d1c805e.json').read_bytes()
        if S.sha(cls.old_raw) != S.ORIGINAL_REPORT_SHA256 or S.sha(cls.diag_raw) != S.DIAGNOSTIC_REPORT_SHA256:
            raise AssertionError('Delivered fixture report changed')

    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.home = Path(self.temporary.name)
        for values in self.archives.values():
            for name, raw in values.items():
                path = self.home / 'Downloads' / name
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(raw)
                path.chmod(0o644)
        self.old_dir = self.home / 'Library/Application Support/Selqiro/profile-announcements-20261212' / S.ORIGINAL_MANIFEST_SHA256
        self.diag_dir = self.home / 'Library/Application Support/Selqiro/profile-announcements-preflight-20261212' / S.DIAGNOSTIC_MANIFEST_SHA256
        checkpoint(self.old_dir, self.old_raw, 'selqiro-profile-announcements-journal-cursor-v1', 'state-000001.json')
        checkpoint(self.diag_dir, self.diag_raw, 'selqiro-announcement-diagnostic-cursor-v1', 'report-0001.json')
        self.old_dir.parent.chmod(0o700)
        self.diag_dir.parent.chmod(0o700)
        private(self.old_dir / 'update.lock', b'')
        private(self.diag_dir / 'read.lock', b'')
        self.original_modules = set(sys.modules)

    def tearDown(self):
        self.temporary.cleanup()
        self.assertEqual({name for name in set(sys.modules) - self.original_modules
            if name.startswith((S.OLD_PREFIX, S.DIAGNOSTIC_PREFIX))}, set())

    def state(self):
        return {str(path.relative_to(self.home)): (S.sha(path.read_bytes()),
                path.stat().st_mtime_ns, path.stat().st_mode)
                for path in self.home.rglob('*') if path.is_file()}

    def test_exact_histories_are_read_only_and_both_locks_are_released(self):
        before = self.state()
        with PRIOR.bind_prior(self.home) as value:
            self.assertEqual(value.original.report['database_apply_count'], 0)
            self.assertEqual(value.report['local_after']['build_artifact_count'], 77)
            value.check_unchanged()
            for path in (self.old_dir / 'update.lock', self.diag_dir / 'read.lock'):
                fd = os.open(path, os.O_RDONLY)
                try:
                    with self.assertRaises(BlockingIOError):
                        fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
                finally:
                    os.close(fd)
        self.assertEqual(self.state(), before)
        for path in (self.old_dir / 'update.lock', self.diag_dir / 'read.lock'):
            fd = os.open(path, os.O_RDONLY)
            try:
                fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
            finally:
                os.close(fd)

    def test_missing_diagnostic_lock_is_not_created(self):
        (self.diag_dir / 'read.lock').unlink()
        before = self.state()
        with self.assertRaisesRegex(S.Stop, 'DIAGNOSTIC_LOCK_REQUIRED'):
            with PRIOR.bind_prior(self.home):
                self.fail('missing lease accepted')
        self.assertEqual(self.state(), before)

    def test_busy_original_lease_releases_diagnostic_lease(self):
        fd = os.open(self.old_dir / 'update.lock', os.O_RDONLY)
        fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
        try:
            with self.assertRaisesRegex(S.Stop, 'ORIGINAL_UPDATE_IS_RUNNING'):
                with PRIOR.bind_prior(self.home):
                    self.fail('busy history accepted')
        finally:
            os.close(fd)
        with PRIOR.bind_prior(self.home) as value:
            value.check_unchanged()

    def test_replaced_same_bytes_diagnostic_checkpoint_is_detected(self):
        with PRIOR.bind_prior(self.home) as value:
            replacement = self.diag_dir / 'replacement.tmp'
            private(replacement, self.diag_raw)
            os.replace(replacement, self.diag_dir / 'report-0001.json')
            with self.assertRaisesRegex(S.Stop, 'DIAGNOSTIC_HISTORY_CHANGED'):
                value.check_unchanged()

    def test_original_entry_change_is_rejected_without_new_history(self):
        path = self.home / 'Downloads/selqiro-profiili-teated-20261212/uuenda.py'
        path.write_bytes(path.read_bytes() + b'\n# changed\n')
        before = self.state()
        with self.assertRaisesRegex(S.Stop, 'ORIGINAL_ENTRY_CHANGED'):
            with PRIOR.bind_prior(self.home):
                self.fail('changed immutable loader accepted')
        self.assertEqual(self.state(), before)

    def test_saved_proof_adapter_uses_read_only_snapshot_without_old_journal(self):
        before = self.state()
        with PRIOR.bind_prior(self.home) as value:
            called = []
            def validate(snapshot, target, env):
                self.assertEqual(snapshot.data, value.original.report)
                self.assertEqual(snapshot.directory, self.old_dir)
                self.assertEqual(env, {'PATH': '/usr/local/bin'})
                with self.assertRaises(Exception) as failure:
                    snapshot.save()
                self.assertEqual(failure.exception.code, 'ORIGINAL_JOURNAL_WRITE_REFUSED')
                called.append(True)
            checker = value.modules[S.OLD_PREFIX + 'local_checks']
            old_journal = value.modules[S.OLD_PREFIX + 'journal']
            with patch.object(checker, 'require_local_verification', validate), patch.object(
                    old_journal, 'Journal', side_effect=AssertionError('old journal must not run')):
                proof = value.verify_saved_proof(self.home / 'selqiro')
            self.assertEqual(called, [True])
            self.assertEqual(proof['status'], 'reused_verified')
            self.assertEqual(proof['application_tests'], 82)
            self.assertEqual(proof['original_handoff'], 'historical_only_new_handoff_checked_separately')
        self.assertEqual(self.state(), before)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--evidence-root', type=Path, required=True)
    args, rest = parser.parse_known_args()
    EVIDENCE = args.evidence_root.resolve()
    unittest.main(argv=[sys.argv[0], *rest])
