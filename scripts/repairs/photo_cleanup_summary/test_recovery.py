"""New recovery checks, not reconstructed historical native/runner tests."""
import argparse
import copy
import importlib.util
import json
from pathlib import Path
import shutil
import tempfile
import unittest

path = Path(__file__).resolve().with_name('recovery.py')
spec = importlib.util.spec_from_file_location('photo_summary_recovery', path)
recovery = importlib.util.module_from_spec(spec)
spec.loader.exec_module(recovery)


class RecoveryTests(unittest.TestCase):
    def test_exact_recovered_receipts_and_source(self):
        self.assertEqual(self.summary['manifest_payload_files'], 19)
        self.assertEqual(self.summary['installed_report']['completed_commands'], 43)
        self.assertEqual(self.summary['installed_report']['apply_requests'], 1)

    def test_archive_byte_change_rejected(self):
        raw = bytearray(self.archive.read_bytes())
        raw[len(raw) // 2] ^= 1
        with self.assertRaisesRegex(recovery.RecoveryError, 'ARCHIVE_HASH_MISMATCH'):
            recovery.archive_files(bytes(raw))

    def test_release_payload_change_rejected_before_import(self):
        with tempfile.TemporaryDirectory() as directory:
            target = Path(directory) / 'released'
            shutil.copytree(self.released, target)
            with (target / 'parser.py').open('ab') as stream:
                stream.write(b'\n# tampered recovery copy\n')
            with self.assertRaisesRegex(ValueError, 'file hash'):
                self.release['bootstrap']['load_verified'](target)

    def test_extra_file_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            target = Path(directory) / 'released'
            shutil.copytree(self.released, target)
            (target / 'unexpected.txt').write_text('unexpected')
            with self.assertRaisesRegex(recovery.RecoveryError, 'RELEASED_FILE_SET'):
                recovery.verify_copy(target, self.release['sealed'])

    def test_symlink_copy_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            target = Path(directory) / 'released'
            shutil.copytree(self.released, target)
            (target / 'parser.py').unlink()
            (target / 'parser.py').symlink_to(self.released / 'parser.py')
            with self.assertRaisesRegex(recovery.RecoveryError, 'RELEASED_SYMLINK'):
                recovery.verify_copy(target, self.release['sealed'])

    def test_exact_nonce_execution_hash_required(self):
        report = copy.deepcopy(self.report)
        report['database_requests'][1]['executed_sql_sha256'] = '0' * 64
        with self.assertRaisesRegex(recovery.RecoveryError, 'EXECUTED_SQL_MISMATCH'):
            recovery.audit_report(report, self.release)

    def test_receipt_nonce_cannot_be_substituted(self):
        request = self.report['database_requests'][2]
        with self.assertRaises(self.stop):
            self.release['parser'].parse_response(
                json.dumps([{'result': request['response']}]).encode(), '0' * 32,
                'verify', self.release['expected'])

    def test_claimed_installation_with_wrong_catalog_rejected(self):
        report = copy.deepcopy(self.report)
        report['database_requests'][1]['response']['catalog']['retained_matches'] = False
        with self.assertRaises(self.stop):
            recovery.audit_report(report, self.release)

    def test_missing_durable_apply_intent_rejected(self):
        report = copy.deepcopy(self.report)
        report['database_apply_intent'] = None
        with self.assertRaises(self.stop):
            recovery.audit_report(report, self.release)

    def test_second_apply_request_rejected(self):
        report = copy.deepcopy(self.report)
        report['database_requests'].append(copy.deepcopy(report['database_requests'][1]))
        with self.assertRaises(self.stop):
            recovery.audit_report(report, self.release)

    def test_unreaped_process_rejected(self):
        report = copy.deepcopy(self.report)
        report['commands'][0]['process_completion']['child_reaped'] = False
        with self.assertRaisesRegex(recovery.RecoveryError, 'COMMAND_PROCESS_COMPLETION'):
            recovery.audit_report(report, self.release)

    def test_changed_main_state_rejected(self):
        report = copy.deepcopy(self.report)
        report['local_after']['worktree_clean'] = False
        with self.assertRaisesRegex(recovery.RecoveryError, 'LOCAL_STATE_CHANGED'):
            recovery.audit_report(report, self.release)

    def test_duplicate_json_key_rejected(self):
        with self.assertRaisesRegex(recovery.RecoveryError, 'DUPLICATE_JSON_KEY'):
            recovery.strict_json(b'{"status":"ok","status":"error"}')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--archive', required=True, type=Path)
    parser.add_argument('--report', required=True, type=Path)
    parser.add_argument('--diagnostic', required=True, type=Path)
    parser.add_argument('--proof', type=Path)
    args = parser.parse_args()
    repo = path.parents[3]
    release, report, summary = recovery.recover(repo, args.archive, args.report, args.diagnostic)
    RecoveryTests.release, RecoveryTests.report, RecoveryTests.summary = release, report, summary
    RecoveryTests.archive = args.archive
    RecoveryTests.released = path.parent / 'released'
    RecoveryTests.stop = release['parser'].parse_response.__globals__['require'].__globals__['Stop']
    result = unittest.TextTestRunner(verbosity=2).run(unittest.defaultTestLoader.loadTestsFromTestCase(RecoveryTests))
    summary['new_recovery_tests'] = {'run': result.testsRun, 'failures': len(result.failures),
                                     'errors': len(result.errors), 'passed': result.wasSuccessful()}
    summary['limits'] = [
        'Historical native 77 / runner 33 / acceptance-audit 81 results were reported previously; their sources and proof files were not recovered or rerun.',
        'The old local-only preparation and acceptance Git objects are unavailable; this is recovered release-source parity, not commit reconstruction.',
        'Parsed receipts were re-encoded for the sealed parsers. Raw CLI stdout and stderr were not recovered; recorded stream digests were not independently reproduced. The three SQL commands each recorded 252 stderr bytes with the same digest, complete streams and exit zero; their stderr content is unknown.',
        'These are offline checks of the recovered ZIP, reports and repository sources. No database, Storage, credential, app, build or deployment operation was run.',
        'Stored query receipts establish the bounded 14 December observation, not current live state, load performance, gateway authorization or physical Storage deletion.'
    ]
    summary['recovery_source_sha256'] = {
        source.name: recovery.sha(source.read_bytes())
        for source in (path, Path(__file__).resolve())}
    if not result.wasSuccessful():
        return 1
    if args.proof:
        # Only the allowlisted summary is written; never export the input reports.
        args.proof.parent.mkdir(parents=True, exist_ok=True)
        args.proof.write_text(json.dumps(summary, indent=2, ensure_ascii=False) + '\n')
    print(json.dumps({'status': 'offline_recovery_verified', 'tests': result.testsRun,
                      'sealed_files': summary['sealed_files'], 'database_queries_performed': 0}))
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
