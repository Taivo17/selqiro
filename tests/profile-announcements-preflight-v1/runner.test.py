"""Composed diagnostic safety, protocol and package checks; no hosted requests."""
import ast
import contextlib
import copy
import hashlib
import io
import json
from pathlib import Path
import sys
import tempfile
import types
import unittest
from unittest import mock
import zipfile

REPO = Path(__file__).absolute().parents[2]
SOURCE = REPO / 'scripts/diagnostics/profile_announcements_preflight'
SQL = REPO / 'supabase/diagnostics/profile-announcements-preflight-v1'
PREFIX = 'selqiro_announcement_diagnostic_'


def load(name, path=None):
    qualified = PREFIX + name
    module = types.ModuleType(qualified)
    module.__file__ = str(path or SOURCE / (name + '.py'))
    sys.modules[qualified] = module
    exec(compile(Path(module.__file__).read_bytes(), module.__file__, 'exec'), module.__dict__)
    return module


for _name in ('support', 'reporting', 'process_snapshot', 'process_cleanup', 'error_summary',
              'transport', 'journal', 'parser', 'binding', 'workflow'):
    load(_name)
support, parser, workflow, journal = (sys.modules[PREFIX + name] for name in ('support', 'parser', 'workflow', 'journal'))
builder = load('package')
bootstrap = load('bootstrap')
FILES = {'manifest.json': b'{"diagnostic-test-package":true}',
         'expected-contract.json': (SQL / 'expected-contract.json').read_bytes(),
         'diagnostic.sql': (SQL / 'diagnostic.sql').read_bytes()}
CONTRACT = parser.load_contract(FILES['expected-contract.json'], FILES['diagnostic.sql'])
SAMPLES = json.loads((Path(__file__).parent / 'receipts.json').read_bytes())


def result(name='before'):
    value = copy.deepcopy(SAMPLES[name])
    if isinstance(value, list):
        value = value[0]['result']
    elif 'result' in value:
        value = value['result']
    return value


def raw_result(value):
    return json.dumps([{'result': value}]).encode()


class ProtocolTests(unittest.TestCase):
    def test_real_native_receipts_are_parsed_without_inventing_installation(self):
        for name in SAMPLES:
            value = result(name)
            observed = parser.parse_response(raw_result(value), value['run_nonce'], CONTRACT)
            self.assertEqual(value, observed)
            self.assertFalse(parser.summarize(observed)['installation_performed'])
        value = result('storageAuthority')
        self.assertEqual(parser.summarize(value)['checks_false'], ['storage_owner_role_usage'])
        self.assertEqual(value['catalog_state'], 'before')
        self.assertFalse(value['authority']['ok'])

    def test_rejects_replayed_nonce_extra_rows_and_unrequested_raw_content(self):
        value = result()
        with self.assertRaises(support.Stop):
            parser.parse_response(raw_result(value), 'f' * 32, CONTRACT)
        with self.assertRaises(support.Stop):
            parser.parse_response(json.dumps([{'result': value}, {'result': value}]).encode(), value['run_nonce'], CONTRACT)
        value['observation']['message'] = 'PRIVATE_CANARY_NOT_FOR_REPORT'
        with self.assertRaises(support.Stop):
            parser.parse_response(raw_result(value), value['run_nonce'], CONTRACT)

    def test_rejects_duplicate_keys_and_contradictory_state_or_marker(self):
        value = result()
        data = raw_result(value).replace(b'"read_only": true', b'"read_only": true, "read_only": false')
        with self.assertRaises(support.Stop):
            parser.parse_response(data, value['run_nonce'], CONTRACT)
        value['catalog_state'] = 'after'
        with self.assertRaises(support.Stop):
            parser.parse_response(raw_result(value), value['run_nonce'], CONTRACT)
        value = result('storageAuthority')
        value['authority']['sqlstate'] = '42601'
        with self.assertRaises(support.Stop):
            parser.parse_response(raw_result(value), value['run_nonce'], CONTRACT)


class FakeBinding:
    def __init__(self):
        self.check_count = 0
        self.local_count = 0
        self.package = {'release_id': CONTRACT['source']['manifest_sha256'],
                        'database_files': {'preflight.sql': (REPO / 'supabase/releases/profile-announcements-v1/preflight.sql').read_bytes(),
                                           'cli-pin.json': b'{}'}}
        self.pin = {'entrypoint': Path('/fixed-cli'), 'sidecar': Path('/fixed-sidecar'),
                    'version': '2.117.0', 'files': {}}
        self.modules = {'selqiro_profile_announcements_cli': types.SimpleNamespace(
            project_link=lambda path: None, pinned_cli=lambda home, raw: self.pin,
            clean_environment=lambda home, sidecar: {'PATH': '/usr/bin:/bin', 'HOME': str(home)})}

    def verify_local(self):
        self.local_count += 1
        return {'source': 'unchanged', 'tests': 82, 'build': 'passed'}

    def check_unchanged(self):
        self.check_count += 1

    def __enter__(self):
        return self

    def __exit__(self, *args):
        pass


class WorkflowTests(unittest.TestCase):
    def invoke(self, home, binding, process):
        with mock.patch.object(workflow, 'inspect_platform', return_value=home), \
             mock.patch.object(workflow, 'bind_original', return_value=binding), \
             mock.patch.object(workflow, 'process', side_effect=process), \
             mock.patch.object(workflow, 'publish_report') as handoff, \
             mock.patch.object(sys, 'argv', ['loe_seis.py']), contextlib.redirect_stdout(io.StringIO()):
            code = workflow.run(SOURCE, FILES)
        saved = handoff.call_args.args[0]
        return code, json.loads(saved.path.read_bytes())

    def test_one_successful_read_then_repeat_returns_same_report(self):
        calls = []
        binding = FakeBinding()
        def process(j, label, argv, target, env, **kwargs):
            self.assertEqual(j.data['request_count'], 1)
            self.assertTrue(j.saved.path.is_file())
            self.assertEqual(json.loads(j.saved.path.read_bytes())['request']['status'], 'intent_recorded')
            self.assertEqual(kwargs, {'timeout': 50, 'maximum': 65536})
            self.assertEqual(argv[-3], PROJECT)
            calls.append(argv)
            v = result(); v['run_nonce'] = j.data['request']['run_nonce']
            sql = Path(argv[-1]).read_bytes()
            self.assertIn(b'READ ONLY', sql)
            self.assertTrue(sql.rstrip().endswith(b'ROLLBACK;'))
            self.assertNotIn(b'__RUN_NONCE__', sql)
            return raw_result(v)
        with tempfile.TemporaryDirectory() as temp:
            home = Path(temp)
            first, data = self.invoke(home, binding, process)
            second, repeated = self.invoke(home, binding, process)
        self.assertEqual((first, second, len(calls)), (0, 0, 1))
        self.assertEqual(data, repeated)
        self.assertEqual(binding.local_count, 2)
        self.assertTrue(data['original_evidence_unchanged'])

    def test_unknown_cli_failure_is_never_replayed_or_treated_as_installed(self):
        calls = []
        binding = FakeBinding()
        def process(j, *args, **kwargs):
            calls.append(True)
            raise support.Stop('CLI_EXECUTION_FAILED')
        with tempfile.TemporaryDirectory() as temp:
            home = Path(temp)
            first, data = self.invoke(home, binding, process)
            second, repeated = self.invoke(home, binding, process)
        self.assertEqual((first, second, len(calls)), (1, 1, 1))
        self.assertEqual(data, repeated)
        self.assertEqual(data['request']['status'], 'not_confirmed')
        self.assertIsNone(data['result'])
        self.assertTrue(data['original_evidence_unchanged'])

    def test_changed_source_stops_before_request_and_invalid_response_is_not_exported(self):
        binding = FakeBinding()
        binding.verify_local = mock.Mock(side_effect=support.Stop('SOURCE_CHANGED'))
        process = mock.Mock()
        with tempfile.TemporaryDirectory() as temp:
            code, data = self.invoke(Path(temp), binding, process)
        self.assertEqual(code, 1)
        process.assert_not_called()
        self.assertEqual(data['request_count'], 0)
        binding = FakeBinding()
        with tempfile.TemporaryDirectory() as temp:
            code, data = self.invoke(Path(temp), binding, lambda *args, **kwargs: b'{"private":"PRIVATE_CANARY"}')
        self.assertEqual(code, 1)
        self.assertNotIn('PRIVATE_CANARY', json.dumps(data))
        self.assertIsNone(data['result'])


PROJECT = workflow.PROJECT


class PackageTests(unittest.TestCase):
    def test_sealed_package_contains_only_diagnostic_and_refuses_tampered_helper(self):
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / 'diagnostic.zip'
            receipt = builder.build(path)
            with zipfile.ZipFile(path) as archive:
                names = archive.namelist()
                self.assertEqual(len(names), 16)
                self.assertFalse(any('/payload/' in name or name.endswith('apply.sql') for name in names))
                archive.extractall(Path(temp))
            root = Path(temp) / builder.NAME
            files = bootstrap.verify_package(root, receipt['manifest_sha256'])
            self.assertEqual(files['diagnostic.sql'], FILES['diagnostic.sql'])
            for name in root.glob('*.py'):
                ast.parse(name.read_text(), feature_version=(3, 9))
            (root / 'workflow.py').write_text('raise RuntimeError("tampered")\n')
            with self.assertRaises(ValueError):
                bootstrap.verify_package(root, receipt['manifest_sha256'])

    def test_exclusive_journal_lock_blocks_simultaneous_diagnostic(self):
        with tempfile.TemporaryDirectory() as temp:
            one = journal.Journal(Path(temp), 'a' * 64)
            try:
                with self.assertRaises(support.Stop) as error:
                    journal.Journal(Path(temp), 'a' * 64)
                self.assertEqual(error.exception.code, 'DIAGNOSTIC_ALREADY_RUNNING')
            finally:
                one.close()


if __name__ == '__main__':
    unittest.main(verbosity=2)
