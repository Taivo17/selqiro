"""Synthetic Mac runner checks. No real CLI, service, Git or Finder is invoked."""
import contextlib
import hashlib
import importlib.util
import io
import json
import os
from pathlib import Path
import sys
import tempfile
from types import SimpleNamespace
import unittest
from unittest import mock

sys.dont_write_bytecode = True
ROOT = Path(__file__).resolve().parents[2]
MODULES = ROOT / 'scripts' / 'diagnostics' / 'legacy_following'
PREFIX = 'selqiro_follow_catalog_'


def load(name):
    spec = importlib.util.spec_from_file_location(PREFIX + name, MODULES / (name + '.py'))
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    return module


support = load('support')
for _name in ('process_snapshot', 'process_cleanup', 'error_summary', 'transport'):
    load(_name)
environment = load('environment')
reporting = load('reporting')
load('parser_contract')
load('parser')
workflow = load('workflow')
QUERY = (ROOT / 'supabase' / 'releases' / 'legacy-following-audit-v1' / 'catalog-query.sql').read_bytes()
PIN = json.loads((MODULES / 'cli-pin.json').read_text())
RAW_SENTINEL = b'RAW_OUTPUT_MUST_NEVER_APPEAR_IN_REPORT'


class RunnerLocalTests(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory(prefix='selqiro-follow-runner-test-')
        self.base = Path(self.temporary.name)
        self.home = self.base / 'home'
        self.home.mkdir(mode=0o700)
        (self.home / 'Downloads').mkdir(mode=0o700)
        self.repository = self.home / 'selqiro'
        (self.repository / '.git').mkdir(parents=True, mode=0o700)
        self.link = self.repository / 'supabase' / '.temp' / 'project-ref'
        self.link.parent.mkdir(parents=True, mode=0o700)
        self.link.write_text(environment.EXPECTED_PROJECT + '\n')
        self.package = self.base / 'package'
        self.package.mkdir(mode=0o700)
        self.pin = json.loads(json.dumps(PIN))
        for index, name in enumerate(sorted(environment.PIN_FILES)):
            path = self.home / environment.PIN_CACHE / name
            path.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
            binary = name in (environment.PIN_ENTRY, environment.PIN_SIDECAR)
            raw = (bytes.fromhex('cffaedfe0c0000010000000002000000') if binary else b'{}') + str(index).encode()
            path.write_bytes(raw)
            path.chmod(0o700 if binary else 0o600)
            self.pin['files'][name] = {'bytes': len(raw), 'sha256': hashlib.sha256(raw).hexdigest()}
            if binary:
                self.pin['files'][name]['first_16_bytes_hex'] = raw[:16].hex()
        self.verified_files = {'catalog-query.sql': QUERY,
                               'cli-pin.json': json.dumps(self.pin).encode(),
                               'manifest.json': b'{"fixture":"sealed-by-bootstrap"}'}
        self.git_calls, self.cli_calls, self.handoffs = [], [], []
        self.git_overrides = {}
        self.partial = False
        self.cli_failure = None
        self.parser_failure = None

    def tearDown(self):
        self.temporary.cleanup()

    def record_command(self, journal, label, cleanup='confirmed'):
        row = {'stage': label, 'status': 'running', 'cleanup_status': 'not_started'}
        journal.data['commands'].append(row)
        journal.save()
        row.update(status='ok' if cleanup == 'confirmed' else 'failed_no_raw_output_exported',
                   cleanup_status=cleanup,
                   process_completion={'stream_close': 'confirmed', 'errors': []})
        journal.save()

    def fake_git(self, journal, label, argv, cwd, env, *, timeout, maximum, **unused):
        self.git_calls.append({'label': label, 'argv': argv, 'cwd': cwd, 'env': env,
                               'timeout': timeout, 'maximum': maximum})
        self.record_command(journal, label)
        if label in self.git_overrides:
            return self.git_overrides[label]
        endings = {
            '_root': str(self.repository).encode() + b'\n',
            '_directory': str(self.repository / '.git').encode() + b'\n',
            '_head': environment.EXPECTED_HEAD.encode() + b'\n',
            '_tree': environment.EXPECTED_TREE.encode() + b'\n',
            '_origin': environment.EXPECTED_ORIGIN.encode() + b'\n',
            '_index_flags': b'H tracked-file\0',
            '_tracked_status': b'',
        }
        return next(raw for ending, raw in endings.items() if label.endswith(ending))

    def fake_cli(self, journal, label, argv, cwd, env, *, timeout, maximum):
        intent = json.loads(journal.saved.path.read_text())
        self.assertEqual(intent['status'], 'READ_ONLY_REQUEST_INTENT_RECORDED')
        self.assertEqual(intent['request']['status'], 'intent_recorded')
        self.assertRegex(intent['request']['run_nonce'], '^[0-9a-f]{32}$')
        sql_path = Path(argv[-1])
        sql = sql_path.read_bytes()
        self.assertEqual(sql_path.stat().st_mode & 0o777, 0o600)
        self.assertTrue(sql.startswith(b"BEGIN READ ONLY;\nSET LOCAL statement_timeout='15s';\n"
                                       b"SET LOCAL lock_timeout='3s';\nSET LOCAL search_path=pg_catalog;\n"))
        self.assertTrue(sql.endswith(b'\nROLLBACK;\n'))
        self.assertNotIn(b'__RUN_NONCE__', sql)
        self.assertEqual(hashlib.sha256(sql).hexdigest(), intent['request']['executed_sql_sha256'])
        self.cli_calls.append({'argv': argv, 'cwd': cwd, 'env': env, 'timeout': timeout,
                               'maximum': maximum, 'sql': sql, 'nonce': intent['request']['run_nonce']})
        self.record_command(journal, label, 'unconfirmed' if self.cli_failure else 'confirmed')
        if self.cli_failure:
            raise support.Stop(self.cli_failure)
        return RAW_SENTINEL

    def fake_parse(self, raw, nonce):
        self.assertEqual(raw, RAW_SENTINEL)
        self.assertEqual(nonce, self.cli_calls[-1]['nonce'])
        if self.parser_failure:
            raise support.Stop(self.parser_failure)
        return {'format': 'synthetic-parser-accepted-catalog', 'run_nonce': nonce,
                'output_overflow': self.partial}

    def fake_publish(self, saved, downloads_dir, name_prefix, possibly_stale=False, reveal=True):
        # Exercise the real exact-copy helper; suppress the real Finder command.
        result = reporting.publish_report(saved, downloads_dir, name_prefix,
                                          possibly_stale=possibly_stale, reveal=False)
        self.handoffs.append({**result, 'reveal_requested': reveal, 'source': str(saved.path)})
        return result

    def execute(self, args=None, fail_final_save=False):
        original_save = workflow.save_json

        def save(path, data):
            if fail_final_save and data['finished_at_utc'] is not None:
                raise OSError('synthetic final save failure')
            return original_save(path, data)

        output = io.StringIO()
        with contextlib.ExitStack() as stack:
            stack.enter_context(mock.patch.object(workflow, 'inspect_platform', return_value={
                'home': self.home, 'repository': self.repository, 'uid': os.getuid()}))
            stack.enter_context(mock.patch.object(environment, 'EXPECTED_REPOSITORY', self.repository))
            stack.enter_context(mock.patch.object(environment, 'process', side_effect=self.fake_git))
            stack.enter_context(mock.patch.object(workflow, 'process', side_effect=self.fake_cli))
            stack.enter_context(mock.patch.object(workflow, 'parse_catalog', side_effect=self.fake_parse))
            stack.enter_context(mock.patch.object(workflow, 'summarize_catalog', side_effect=lambda catalog: {
                'complete': not self.partial, 'limitations': ['synthetic overflow'] if self.partial else []}))
            stack.enter_context(mock.patch.object(workflow, 'publish_report', side_effect=self.fake_publish))
            stack.enter_context(mock.patch.object(workflow, 'save_json', side_effect=save))
            stack.enter_context(mock.patch.object(sys, 'argv', args or ['loe_seis.py']))
            stack.enter_context(contextlib.redirect_stdout(output))
            result = workflow.run(self.package, self.verified_files)
        report = json.loads(Path(self.handoffs[-1]['path']).read_text()) if self.handoffs else None
        return result, report, output.getvalue()

    def test_exact_single_read_uses_sealed_bytes_private_report_and_clean_environment(self):
        # There are no SQL, pin or manifest files at the package path to reread.
        self.assertEqual(list(self.package.iterdir()), [])
        with mock.patch.dict(os.environ, {'HOME': '/untrusted', 'SUPABASE_ACCESS_TOKEN': 'TOKEN_SENTINEL',
                                         'DATABASE_URL': 'DATABASE_SENTINEL', 'GIT_DIR': '/wrong-git'}):
            result, report, output = self.execute()
        self.assertEqual(result, 0)
        self.assertEqual(report['status'], 'READ_ONLY_CATALOG_CAPTURED')
        self.assertEqual(report['local_before'], report['local_after'])
        self.assertEqual(len(self.git_calls), 14)
        self.assertEqual(len(self.cli_calls), 1)
        call = self.cli_calls[0]
        expected = [str(self.home / environment.PIN_CACHE / environment.PIN_ENTRY),
                    '--workdir', str(self.repository), '--profile', 'supabase', '--agent', 'no',
                    '--output', 'json', '--output-format', 'json', 'db', 'query', '--linked',
                    '--project-ref', environment.EXPECTED_PROJECT, '--file', call['argv'][-1]]
        self.assertEqual(call['argv'], expected)
        self.assertEqual((call['timeout'], call['maximum']), (50, 1200000))
        self.assertEqual(call['env']['HOME'], str(self.home))
        self.assertEqual(call['env']['SUPABASE_GO_BINARY'], str(self.home / environment.PIN_CACHE / environment.PIN_SIDECAR))
        for field in ('SUPABASE_ACCESS_TOKEN', 'DATABASE_URL', 'GIT_DIR'):
            self.assertNotIn(field, call['env'])
        self.assertEqual(Path(self.handoffs[-1]['path']).stat().st_mode & 0o777, 0o600)
        self.assertIn('SAADA SEE FAIL: ' + self.handoffs[-1]['path'], output)
        for path in (self.home / 'Library').rglob('*.json'):
            self.assertNotIn(RAW_SENTINEL, path.read_bytes())
            self.assertNotIn(b'TOKEN_SENTINEL', path.read_bytes())
        self.assertTrue(all(call['argv'][0] == '/usr/bin/git' for call in self.git_calls))
        self.assertFalse(any(token in ('fetch', 'pull', 'push', 'checkout', 'reset', 'add', 'commit')
                             for call in self.git_calls for token in call['argv']))

    def test_wrong_link_prevents_all_git_and_cli_commands(self):
        self.link.write_text('different-project\n')
        result, report, _ = self.execute()
        self.assertEqual((result, report['error_code']), (1, 'SUPABASE_LINK_MISMATCH'))
        self.assertEqual((self.git_calls, self.cli_calls), ([], []))

    def test_wrong_head_prevents_cli(self):
        self.git_overrides['git_before_head'] = b'0' * 40 + b'\n'
        result, report, _ = self.execute()
        self.assertEqual((result, report['error_code']), (1, 'GIT_HEAD_MISMATCH'))
        self.assertEqual(self.cli_calls, [])

    def test_wrong_origin_prevents_cli_without_exporting_its_value(self):
        self.git_overrides['git_before_origin'] = b'https://user:PRIVATE_CREDENTIAL@wrong.example/repo\n'
        result, report, output = self.execute()
        self.assertEqual((result, report['error_code']), (1, 'GIT_ORIGIN_MISMATCH'))
        self.assertNotIn('PRIVATE_CREDENTIAL', json.dumps(report) + output)
        self.assertEqual(self.cli_calls, [])

    def test_dirty_tracked_tree_prevents_cli_without_exporting_paths(self):
        self.git_overrides['git_before_tracked_status'] = b' M PRIVATE_FILENAME\0'
        result, report, output = self.execute()
        self.assertEqual((result, report['error_code']), (1, 'GIT_TRACKED_WORKTREE_NOT_CLEAN'))
        self.assertNotIn('PRIVATE_FILENAME', json.dumps(report) + output)
        self.assertEqual(self.cli_calls, [])

    def test_hidden_index_flags_prevent_false_clean_result(self):
        self.git_overrides['git_before_index_flags'] = b'h hidden-file\0'
        result, report, _ = self.execute()
        self.assertEqual((result, report['error_code']), (1, 'GIT_INDEX_FLAGS_UNSUPPORTED'))
        self.assertEqual(self.cli_calls, [])

    def test_unexpected_publish_flag_is_refused_before_any_command(self):
        result, report, _ = self.execute(['loe_seis.py', '--publish'])
        self.assertEqual((result, report['error_code']), (1, 'ARGUMENTS_NOT_SUPPORTED'))
        self.assertEqual((self.git_calls, self.cli_calls), ([], []))

    def test_pinned_binary_change_prevents_cli(self):
        path = self.home / environment.PIN_CACHE / environment.PIN_ENTRY
        path.write_bytes(path.read_bytes() + b'changed')
        result, report, _ = self.execute()
        self.assertEqual((result, report['error_code']), (1, 'CLI_PIN_FILE_MISMATCH'))
        self.assertEqual(self.cli_calls, [])

    def test_pinned_binary_requires_executable_and_rejects_symlink(self):
        path = self.home / environment.PIN_CACHE / environment.PIN_ENTRY
        path.chmod(0o600)
        with self.assertRaises(support.Stop) as stopped:
            environment.pinned_cli(self.home, self.verified_files['cli-pin.json'])
        self.assertEqual(stopped.exception.code, 'CLI_PIN_FILE_MISMATCH')
        path.chmod(0o700)
        relocated = path.with_name('fixture-original')
        path.rename(relocated)
        path.symlink_to(relocated)
        with self.assertRaises(support.Stop) as stopped:
            environment.pinned_cli(self.home, self.verified_files['cli-pin.json'])
        self.assertEqual(stopped.exception.code, 'CLI_PIN_FILE_MISMATCH')

    def test_partial_catalog_is_retained_and_never_reported_complete(self):
        self.partial = True
        result, report, output = self.execute()
        self.assertEqual((result, report['status']), (2, 'PARTIAL_CATALOG_CAPTURED'))
        self.assertFalse(report['catalog_summary']['complete'])
        self.assertTrue(report['catalog']['output_overflow'])
        self.assertEqual(len(self.cli_calls), 1)
        self.assertIn('vajavad ülevaatust', output)

    def test_parser_rejection_exports_no_raw_catalog(self):
        self.parser_failure = 'CATALOG_NONCE_MISMATCH'
        result, report, output = self.execute()
        self.assertEqual((result, report['error_code']), (1, 'CATALOG_NONCE_MISMATCH'))
        self.assertIsNone(report['catalog'])
        self.assertNotIn(RAW_SENTINEL.decode(), json.dumps(report) + output)
        self.assertEqual(len(self.cli_calls), 1)
        self.assertIn('local_after', report)

    def test_post_read_head_drift_stops_without_retry(self):
        self.git_overrides['git_after_head'] = b'0' * 40 + b'\n'
        result, report, _ = self.execute()
        self.assertEqual((result, report['error_code']), (1, 'GIT_HEAD_MISMATCH'))
        self.assertIsNone(report['catalog'])
        self.assertEqual(len(self.cli_calls), 1)

    def test_unconfirmed_cleanup_runs_no_after_command_or_finder(self):
        self.cli_failure = 'CLI_TERMINATION_NOT_CONFIRMED'
        result, report, _ = self.execute()
        self.assertEqual((result, report['error_code']), (1, 'CLI_TERMINATION_NOT_CONFIRMED'))
        self.assertEqual(len(self.cli_calls), 1)
        self.assertTrue(all(call['label'].startswith('git_before_') for call in self.git_calls))
        self.assertFalse(self.handoffs[-1]['reveal_requested'])

    def test_final_save_failure_returns_this_runs_previous_report_as_stale(self):
        result, report, output = self.execute(fail_final_save=True)
        self.assertEqual(result, 1)
        self.assertTrue(self.handoffs[-1]['possibly_stale'])
        self.assertIn('FINAL_REPORT_SAVE_FAILED', output)
        self.assertIn('võib see raport näidata varasemat seisu', output)
        self.assertIsNone(report['finished_at_utc'])
        self.assertEqual(len(self.cli_calls), 1)

    def test_failed_later_checkpoint_cannot_replace_the_last_successful_file(self):
        journal = workflow.create_journal(self.home)
        journal.save()
        prior = journal.saved
        prior_bytes = prior.path.read_bytes()
        real_save = workflow.save_json

        def fail_after_replace(path, data):
            real_save(path, data)
            raise OSError('synthetic failure after replacement')

        with mock.patch.object(workflow, 'save_json', side_effect=fail_after_replace):
            with self.assertRaises(OSError):
                journal.save()
        self.assertIs(journal.saved, prior)
        self.assertEqual(prior.path.read_bytes(), prior_bytes)
        self.assertEqual(journal.directory.stat().st_mode & 0o777, 0o700)

    def test_existing_run_and_download_are_preserved_and_never_selected(self):
        parent = self.home / 'Library' / 'Application Support' / 'Selqiro' / 'legacy-following-audit'
        old = parent / 'run-old' / 'report-0001.json'
        old.parent.mkdir(parents=True, mode=0o700)
        old.write_bytes(b'old run sentinel')
        old_download = self.home / 'Downloads' / (workflow.REPORT_PREFIX + '-old.json')
        old_download.write_bytes(b'old download sentinel')
        result, _, _ = self.execute()
        self.assertEqual(result, 0)
        self.assertEqual(old.read_bytes(), b'old run sentinel')
        self.assertEqual(old_download.read_bytes(), b'old download sentinel')
        self.assertNotEqual(self.handoffs[-1]['source'], str(old))
        self.assertNotEqual(self.handoffs[-1]['path'], str(old_download))

    def test_platform_uses_real_account_home_and_has_no_future_python_upper_bound(self):
        with mock.patch.object(environment.platform, 'system', return_value='Darwin'), \
                mock.patch.object(environment.platform, 'machine', return_value='arm64'), \
                mock.patch.object(environment.pwd, 'getpwuid', return_value=SimpleNamespace(pw_dir=str(self.home))), \
                mock.patch.object(environment, 'EXPECTED_HOME', self.home), \
                mock.patch.object(environment.sys, 'version_info', (3, 99, 0)), \
                mock.patch.dict(os.environ, {'HOME': '/untrusted'}):
            self.assertEqual(environment.inspect_platform()['home'], self.home)
        with mock.patch.object(environment.platform, 'system', return_value='Linux'):
            with self.assertRaises(support.Stop) as stopped:
                environment.inspect_platform()
        self.assertEqual(stopped.exception.code, 'MAC_ARM64_REQUIRED')


if __name__ == '__main__':
    unittest.main(verbosity=2)
