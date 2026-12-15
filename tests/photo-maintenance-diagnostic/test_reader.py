"""Offline tests of the shipped reader, its sealed imports and replay boundary."""
import copy
import hashlib
import importlib.util
import io
import json
import os
from pathlib import Path
import sys
import tempfile
import unittest
from contextlib import redirect_stdout
from unittest.mock import patch
import zipfile

REPO = Path(__file__).resolve().parents[2]
SOURCE = REPO / 'scripts/diagnostics/photo_maintenance'
SQL = REPO / 'supabase/diagnostics/photo-maintenance-20261214'
NONCE = '0123456789abcdef0123456789abcdef'


def load(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


class ReaderTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp = tempfile.TemporaryDirectory()
        cls.root = Path(cls.temp.name)
        package = load('photo_diagnostic_package', SOURCE / 'package.py')
        cls.archive = cls.root / 'reader.zip'
        cls.package_evidence = package.build(cls.archive)
        with zipfile.ZipFile(cls.archive) as z:
            z.extractall(cls.root / 'extracted')
        cls.package_root = cls.root / 'extracted' / package.NAME
        cls.bootstrap = load('photo_diagnostic_entry', cls.package_root / 'loe_seis.py')
        cls.manifest, cls.files, cls.workflow = cls.bootstrap.load_verified(cls.package_root)
        cls.parser = sys.modules['selqiro_photo_maintenance_probe_parser']
        cls.journal = sys.modules['selqiro_photo_maintenance_probe_journal']
        cls.support = sys.modules['selqiro_my_area_management_support']
        cls.expected = cls.parser.contract(cls.files['expected-contract.json'], cls.files['diagnostic.sql'])
        value = json.loads((SQL / 'proof/native-result.json').read_text())
        cls.result = value[0]['result'] if type(value) is list else value

    @classmethod
    def tearDownClass(cls):
        cls.temp.cleanup()

    def encoded(self, result=None):
        return json.dumps([{'result': result if result is not None else self.result}]).encode()

    def rejected(self, result):
        with self.assertRaises(self.support.Stop):
            self.parser.parse_response(self.encoded(result), NONCE, self.expected)

    def test_native_sql_result_accepted_exactly(self):
        self.assertEqual(self.parser.parse_response(self.encoded(), NONCE, self.expected), self.result)

    def test_native_missing_function_evidence_is_retained(self):
        value = json.loads((SQL / 'proof/native-missing-function-result.json').read_text())
        result = value[0]['result'] if type(value) is list else value
        self.assertEqual(self.parser.parse_response(self.encoded(result), NONCE, self.expected), result)

    def test_metadata_success_requires_expected_observer(self):
        value = copy.deepcopy(self.result)
        value['transaction']['observer_is_postgres'] = False
        self.rejected(value)

    def test_foreign_request_nonce_rejected(self):
        with self.assertRaises(self.support.Stop):
            self.parser.parse_response(self.encoded(), 'f' * 32, self.expected)

    def test_duplicate_envelope_key_rejected(self):
        with self.assertRaises(self.support.Stop):
            self.parser.parse_response(b'[{"result":{},"result":{}}]', NONCE, self.expected)

    def test_response_exceeding_sealed_contract_rejected(self):
        raw = self.encoded() + b' ' * self.expected['maximum_response_bytes']
        with self.assertRaises(self.support.Stop):
            self.parser.parse_response(raw, NONCE, self.expected)

    def test_nullable_enum_requires_explicit_null(self):
        with self.assertRaises(self.support.Stop):
            self.parser.validate(None, {'type': ['string', 'null'], 'enum': ['postgres']})
        self.parser.validate(None, {'type': ['string', 'null'], 'enum': ['postgres', None]})

    def test_raw_error_and_identifier_fields_rejected(self):
        for field in ('actor_id', 'object_path', 'message', 'credentials'):
            value = copy.deepcopy(self.result)
            value['observations'][0][field] = 'private-test-value'
            with self.subTest(field=field):
                self.rejected(value)

    def test_read_write_result_rejected(self):
        value = copy.deepcopy(self.result)
        value['transaction']['read_only'] = False
        self.rejected(value)

    def test_gateway_claim_rejected(self):
        value = copy.deepcopy(self.result)
        value['scope']['gateway_tested'] = True
        self.rejected(value)

    def test_extra_account_or_inconsistent_limit_rejected(self):
        for count in (4, 5):
            value = copy.deepcopy(self.result)
            value['scope']['allowed_actor_count'] = count
            self.rejected(value)

    def test_missing_or_duplicate_catalog_evidence_rejected(self):
        for replacement in ([], self.result['catalog']['functions'] * 2):
            value = copy.deepcopy(self.result)
            value['catalog']['functions'] = replacement
            self.rejected(value)

    def test_definition_mismatch_cannot_claim_executed_success(self):
        value = copy.deepcopy(self.result)
        value['catalog']['functions'][0]['definition_matches'] = False
        self.rejected(value)

    def test_duplicate_slots_rejected(self):
        value = copy.deepcopy(self.result)
        value['observations'][1]['slot'] = 1
        self.rejected(value)

    def test_success_without_summary_rejected(self):
        value = copy.deepcopy(self.result)
        value['observations'][0]['summary'] = None
        self.rejected(value)

    def test_success_with_error_rejected(self):
        value = copy.deepcopy(self.result)
        value['observations'][0]['sqlstate'] = '42501'
        self.rejected(value)

    def test_false_readiness_cannot_claim_executed_success(self):
        value = copy.deepcopy(self.result)
        value['target']['project_matches'] = False
        self.rejected(value)

    def test_sqlstate_error_is_retained_without_invented_summary(self):
        value = copy.deepcopy(self.result)
        value['observations'][0].update(status='error', sqlstate='42501', summary=None)
        self.assertEqual(self.parser.parse_response(self.encoded(value), NONCE, self.expected), value)

    def test_cancelled_observation_requires_cancellation_sqlstate(self):
        value = copy.deepcopy(self.result)
        value['observations'][0].update(status='query_canceled', sqlstate='57014', summary=None)
        self.assertEqual(self.parser.parse_response(self.encoded(value), NONCE, self.expected), value)
        value['observations'][0]['sqlstate'] = '42501'
        self.rejected(value)

    def test_sealed_module_tampering_refused_before_import(self):
        target = self.package_root / 'parser.py'
        original = target.read_bytes()
        try:
            target.write_bytes(original + b'\nraise RuntimeError("tampered")\n')
            with self.assertRaises(ValueError):
                self.bootstrap.load_verified(self.package_root)
        finally:
            target.write_bytes(original)

    def test_sql_contract_binds_exact_query_bytes(self):
        with self.assertRaises(self.support.Stop):
            self.parser.contract(self.files['expected-contract.json'], self.files['diagnostic.sql'] + b'\n')

    def test_query_is_private_nonce_bound_and_never_replaced(self):
        with tempfile.TemporaryDirectory() as temp:
            journal = self.journal.Journal(Path(temp), '1' * 64)
            try:
                path, evidence = self.workflow.prepare_query(self.files['diagnostic.sql'], journal, NONCE)
                self.assertEqual(path.stat().st_mode & 0o777, 0o600)
                self.assertEqual(evidence['executed_sql_sha256'], hashlib.sha256(path.read_bytes()).hexdigest())
                self.assertNotIn(b'__RUN_NONCE__', path.read_bytes())
                with self.assertRaises(FileExistsError):
                    self.workflow.prepare_query(self.files['diagnostic.sql'], journal, NONCE)
            finally:
                journal.close()

    def test_exclusive_journal_prevents_concurrent_reader(self):
        with tempfile.TemporaryDirectory() as temp:
            journal = self.journal.Journal(Path(temp), '2' * 64)
            try:
                with self.assertRaises(self.support.Stop):
                    self.journal.Journal(Path(temp), '2' * 64)
            finally:
                journal.close()

    def test_orphan_checkpoint_is_preserved_and_stops_before_request(self):
        with tempfile.TemporaryDirectory() as temp:
            journal = self.journal.Journal(Path(temp), '3' * 64)
            orphan = journal.directory / 'state-000002.json'
            orphan.write_text('preserved orphan')
            try:
                with self.assertRaises(self.support.Stop):
                    journal.save()
                self.assertEqual(orphan.read_text(), 'preserved orphan')
                self.assertEqual(journal.data['request_count'], 0)
            finally:
                journal.close()

    def run_case(self, mode):
        with tempfile.TemporaryDirectory() as temp:
            home = Path(temp)
            target = home / 'selqiro'
            target.mkdir(mode=0o700)
            (target / 'supabase/.temp').mkdir(parents=True)
            (target / 'supabase/.temp/project-ref').write_text(self.workflow.PROJECT)
            calls, handoffs = [], []
            pin = {'entrypoint': home / 'supabase-bin', 'sidecar': home / 'supabase-go',
                   'version': '2.117.0', 'files': {}}

            def fake_process(journal, stage, argv, cwd, env, **kwargs):
                calls.append((stage, argv))
                if stage.endswith('_root'):
                    return (str(target) + '\n').encode()
                if stage.endswith('_branch'):
                    return b'refs/heads/main\n'
                if stage.endswith('_head'):
                    return (self.workflow.BASE + '\n').encode()
                if stage.endswith('_origin'):
                    return b'https://github.com/Taivo17/selqiro.git\n'
                if stage.endswith('_status'):
                    return b'?? existing-user-note\0' if mode == 'dirty' else b''
                self.assertEqual(stage, 'photo_maintenance_read')
                self.assertEqual(journal.data['request_count'], 1)
                persisted = json.loads(journal.saved.path.read_text())
                self.assertEqual(persisted['request_count'], 1)
                sql = Path(argv[-1]).read_bytes()
                self.assertIn(b'READ ONLY;', sql)
                self.assertTrue(sql.rstrip().endswith(b'ROLLBACK;'))
                self.assertEqual(kwargs['timeout'], 50)
                self.assertEqual(kwargs['maximum'], 64 * 1024)
                if mode == 'unknown':
                    journal.data['commands'].append({'status': 'running'})
                    journal.save()
                    raise self.support.Stop('CLI_TERMINATION_NOT_CONFIRMED')
                if mode == 'failed':
                    raise self.support.Stop('CLI_EXECUTION_FAILED')
                if mode == 'interrupted':
                    raise KeyboardInterrupt
                return self.encoded()

            def handoff(saved, downloads, prefix, **kwargs):
                handoffs.append((json.loads(saved.path.read_text()), kwargs))

            with patch.object(self.workflow, 'inspect_platform', return_value=home), \
                 patch.object(self.workflow, 'pinned_cli', return_value=pin), \
                 patch.object(self.workflow, 'process', side_effect=fake_process), \
                 patch.object(self.workflow, 'publish_report', side_effect=handoff), \
                 patch.object(self.workflow.secrets, 'token_hex', return_value=NONCE), \
                 patch.object(sys, 'argv', ['loe_seis.py']), redirect_stdout(io.StringIO()):
                first = self.workflow.main(self.manifest, self.bootstrap.MANIFEST_SHA256, self.files)
                count_before_repeat = len(calls)
                second = self.workflow.main(self.manifest, self.bootstrap.MANIFEST_SHA256, self.files)
            self.assertEqual(len(calls), count_before_repeat, 'repeat must start no subprocess')
            self.assertEqual(sum(stage == 'photo_maintenance_read' for stage, _ in calls), 1)
            self.assertEqual(len(handoffs), 2)
            self.assertEqual(handoffs[0][0], handoffs[1][0])
            self.assertTrue(all('fetch' not in args and 'push' not in args for _, args in calls))
            if mode in ('ok', 'dirty'):
                self.assertEqual((first, second), (0, 0))
                self.assertEqual(handoffs[0][0]['local_before'], handoffs[0][0]['local_after'])
            else:
                self.assertEqual((first, second), (1, 1))
                self.assertIsNone(handoffs[0][0]['result'])
            if mode == 'unknown':
                self.assertFalse(any(stage.startswith('after_') for stage, _ in calls))
                self.assertFalse(handoffs[0][1]['reveal'])
                self.assertFalse(handoffs[1][1]['reveal'])

    def test_complete_run_and_repeat_issue_one_read(self):
        self.run_case('ok')

    def test_dirty_local_tree_is_preserved(self):
        self.run_case('dirty')

    def test_failed_cli_is_not_replayed(self):
        self.run_case('failed')

    def test_interrupted_cli_is_not_replayed(self):
        self.run_case('interrupted')

    def test_unknown_cleanup_prevents_subprocess_and_finder(self):
        self.run_case('unknown')


if __name__ == '__main__':
    unittest.main(verbosity=2)
