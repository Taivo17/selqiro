"""Real release journals/Git with Next commands simulated at the process boundary."""
import copy
import importlib.util
import json
import os
from pathlib import Path
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('readability_release_fixture',
    ROOT / 'tests/announcement-readability-runner.test.py')
F = importlib.util.module_from_spec(spec)
spec.loader.exec_module(F)
S, V, W, R = F.S, F.V, F.W, F.REPORTING


class Workflow(unittest.TestCase):
    def setUp(self):
        F.Fixture.setUp(self)
        self.addCleanup(F.Fixture.tearDown, self)
        (self.home / 'Downloads').mkdir(mode=0o700)
        self.node_bin = self.home / 'bin'
        self.node_bin.mkdir()
        node = self.node_bin / 'node'
        node.write_text('fixture node binary\n')
        node.chmod(0o700)
        dependency = self.local / 'node_modules/sharp'
        dependency.mkdir(parents=True)
        (dependency / 'index.js').write_text('fixture dependency\n')
        self.environment_file = self.local / '.env.local'
        self.environment_file.write_text('FIXTURE_ONLY=1\n')
        self.env = S.environment(self.home)
        self.env['PATH'] = str(self.node_bin) + os.pathsep + self.env.get('PATH', '')
        self.release_id = S.sha(S.canonical(self.manifest))
        self.calls, self.reports = [], []
        self.prior_journal = self.home / 'Library/Application Support/Selqiro/announcement-presentation-20261212/prior'
        self.prior_journal.mkdir(parents=True)
        (self.prior_journal / 'old-report.json').write_text('{"historical":true}\n')
        self.prior_bytes = (self.prior_journal / 'old-report.json').read_bytes()

    def execute(self, journal, stage, argv, cwd, env, timeout):
        self.calls.append(stage)
        if stage == 'tests':
            self.assertEqual(tuple(argv[3:]), S.TEST_FILES)
            raw = b'TAP version 13\n# tests 43\n# suites 0\n# pass 43\n# fail 0\n# cancelled 0\n# skipped 0\n# todo 0\n'
        elif stage == 'handoff':
            raw = b'HANDOFF_CHECK=PASS\n'
        else:
            self.assertEqual(stage, 'build')
            self.assertEqual(journal.data['build_intent']['inputs_sha256'], journal.data['inputs_sha256'])
            self.assertTrue(journal.data['build_attempted'])
            self.assertTrue(json.loads(journal.saved.path.read_bytes())['build_attempted'])
            raw = b'Next.js 16.4.6\nCompiled successfully\n'
            build = self.local / '.next'
            (build / 'server').mkdir(parents=True)
            (build / 'BUILD_ID').write_text('fixture-build')
            routes = {route: 'fixture-%d.js' % i for i, route in enumerate(S.ROUTES)}
            (build / 'server/app-paths-manifest.json').write_text(json.dumps(routes))
            for path in routes.values():
                (build / 'server' / path).write_text('compiled fixture')
            (build / 'node_modules').mkdir()
            (build / 'node_modules/sharp-fixture').symlink_to('../../node_modules/sharp')
        journal.data['commands'].append({'stage': stage, 'status': 'ok', 'exit_code': 0,
            'cleanup': 'confirmed', 'stdout_sha256': S.sha(raw)})
        journal.save()
        return raw

    def run_release(self, execute=None):
        original_guard = W.GitGuard

        def guarded(target, env, journal, manifest):
            return original_guard(target, env, journal, manifest, allowed_origins=(str(self.origin),))

        def publish(saved, downloads, prefix, possibly_stale=False):
            result = R.publish_report(saved, downloads, prefix, possibly_stale=possibly_stale, reveal=False)
            self.reports.append((result, json.loads(Path(result['path']).read_bytes())))

        with patch.object(W.sys, 'platform', 'darwin'), patch.object(W.sys, 'argv', ['uuenda.py', '--publish']), \
             patch.object(Path, 'home', return_value=self.home), patch.object(W, 'environment', return_value=self.env), \
             patch.object(W, 'GitGuard', guarded), patch.object(W, 'publish_report', publish), \
             patch.object(V, 'command', execute or self.execute), patch('builtins.print'):
            return W.main(self.manifest, self.release_id)

    def test_full_workflow_accepts_next_dependency_links_and_reuses_all_checks(self):
        self.assertEqual(self.run_release(), 0)
        first_result, first = self.reports[-1]
        self.assertEqual(first['stage'], 'complete')
        self.assertEqual(first['push'], 'verified')
        self.assertEqual(first['commit'], self.candidate)
        self.assertEqual(F.git(self.origin, 'rev-parse', 'main'), self.candidate)
        self.assertEqual(first['build_outputs']['allowed_links'], [{
            'path': 'node_modules/sharp-fixture', 'target': '../../node_modules/sharp',
            'resolved_dependency': 'sharp'}])
        self.assertEqual(first['database'], 'not_performed')
        self.assertEqual(first['storage'], 'not_performed')
        self.assertEqual(first['dependency_install'], 'not_performed')
        self.assertEqual(self.calls, ['tests', 'handoff', 'build'])
        self.assertEqual(self.run_release(), 0)
        second_result, second = self.reports[-1]
        self.assertEqual(self.calls, ['tests', 'handoff', 'build'])
        self.assertEqual(first['checks'], second['checks'])
        self.assertEqual(first['build_outputs'], second['build_outputs'])
        self.assertEqual(sum(row['stage'] == 'git_push' for row in second['commands']), 1)
        self.assertNotEqual(first_result['path'], second_result['path'])
        for result, data in self.reports:
            path = Path(result['path'])
            self.assertEqual(path.parent, self.home / 'Downloads')
            self.assertEqual(path.stat().st_mode & 0o777, 0o600)
            self.assertEqual(S.sha(path.read_bytes()), result['sha256'])
        self.assertEqual((self.prior_journal / 'old-report.json').read_bytes(), self.prior_bytes)

    def test_lost_build_response_stops_without_an_automatic_second_build_or_push(self):
        def lost(journal, stage, *args):
            raw = self.execute(journal, stage, *args)
            if stage == 'build':
                raise S.Stop('SIMULATED_BUILD_ACK_LOST')
            return raw

        self.assertEqual(self.run_release(lost), 1)
        report = self.reports[-1][1]
        self.assertTrue(report['build_attempted'])
        self.assertNotIn('build', report['checks'])
        self.assertFalse(report['push_attempted'])
        self.assertEqual(self.run_release(), 1)
        self.assertEqual(self.reports[-1][1]['last_stop'], 'BUILD_NOT_CONFIRMED_NO_AUTOMATIC_RETRY')
        self.assertEqual(self.calls, ['tests', 'handoff', 'build'])
        self.assertEqual(F.git(self.origin, 'rev-parse', 'main'), self.base)

    def test_build_external_link_stops_before_push_and_preserves_existing_outputs(self):
        def external(journal, stage, *args):
            raw = self.execute(journal, stage, *args)
            if stage == 'build':
                (self.local / '.next/node_modules/external').symlink_to('/usr/bin/python3')
            return raw

        self.assertEqual(self.run_release(external), 1)
        report = self.reports[-1][1]
        self.assertEqual(report['last_stop'], 'BUILD_LINK_ABSOLUTE_REFUSED')
        self.assertFalse(report['push_attempted'])
        self.assertTrue((self.local / '.next/BUILD_ID').is_file())
        self.assertEqual(F.git(self.origin, 'rev-parse', 'main'), self.base)
        self.assertEqual(self.run_release(), 1)
        self.assertEqual(self.calls, ['tests', 'handoff', 'build'])

    def test_completed_release_refuses_environment_metadata_change_without_rebuilding(self):
        self.assertEqual(self.run_release(), 0)
        checks = copy.deepcopy(self.reports[-1][1]['checks'])
        self.environment_file.write_text('FIXTURE_ONLY=changed\n')
        self.assertEqual(self.run_release(), 1)
        report = self.reports[-1][1]
        self.assertEqual(report['last_stop'], 'SOURCE_OR_DEPENDENCIES_CHANGED')
        self.assertEqual(self.calls, ['tests', 'handoff', 'build'])
        self.assertEqual(report['checks'], checks)


if __name__ == '__main__':
    unittest.main(verbosity=2)
