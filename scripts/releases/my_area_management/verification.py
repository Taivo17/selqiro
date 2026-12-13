"""Focused tests, generated handoff and a fresh local Next build with reusable proof."""
import json
from pathlib import Path
import re
import shutil
import sys

from selqiro_my_area_management_support import (
    TEST_FILES, canonical, command, folder_fingerprint, now, read_file, require, sha,
)

from selqiro_my_area_management_build_outputs import build_outputs


def input_snapshot(guard):
    source = guard.snapshot()
    require(source['head'] == guard.manifest['candidate_commit'], 'CANDIDATE_SOURCE_REQUIRED')
    root = guard.target
    package = json.loads(read_file(root / 'package.json'))
    require(package.get('scripts', {}).get('build') == 'next build', 'EXPECTED_BUILD_SCRIPT_REQUIRED')
    node_name = shutil.which('node', path=guard.env.get('PATH'))
    require(node_name is not None, 'NODE_REQUIRED')
    node = Path(node_name).resolve()
    require(node.is_file(), 'NODE_REQUIRED')
    # Next itself loads the user's existing configuration. We only bind metadata;
    # this updater never opens .env files or reads/exposes provider credentials.
    environment_files = []
    for path in sorted(root.glob('.env*')):
        require(path.is_file() and not path.is_symlink(), 'ENVIRONMENT_FILE_TYPE_CHANGED')
        info = path.stat()
        environment_files.append([path.name, info.st_dev, info.st_ino, info.st_size,
                                  info.st_mtime_ns, info.st_ctime_ns])
    value = {'source': source, 'node': str(node), 'node_sha256': sha(read_file(node, 256 * 1024 * 1024)),
             'dependencies': folder_fingerprint(root / 'node_modules'),
             'environment_file_metadata': environment_files}
    return value, sha(canonical(value))


def parse_result(kind, raw, expected):
    text = raw.decode('utf-8')
    if kind == 'handoff':
        require(text == 'HANDOFF_CHECK=PASS\n', 'GENERATED_HANDOFF_CHECK_FAILED')
        return {'generated_handoff': 'matches_current_state'}
    if kind == 'tests':
        summary = {}
        for key in ('tests', 'suites', 'pass', 'fail', 'cancelled', 'skipped', 'todo'):
            values = re.findall(r'^# ' + key + r' (\d+)\s*$', text, re.M)
            require(len(values) == 1, 'TEST_SUMMARY_MISSING')
            summary[key] = int(values[0])
        require(summary == {'tests': expected, 'suites': 0, 'pass': expected,
                            'fail': 0, 'cancelled': 0, 'skipped': 0, 'todo': 0}
                and not re.search(r'^not ok\b', text, re.M), 'FOCUSED_TESTS_NOT_ALL_PASSED')
        return summary
    require(kind == 'build' and re.search(r'Next\.js\s+16\.4\.6\b', text)
            and 'Compiled successfully' in text, 'FRESH_BUILD_PROOF_MISSING')
    return {'version': '16.4.6', 'compiled_successfully': True}


class Verification:
    def __init__(self, guard):
        self.guard, self.journal = guard, guard.journal

    def guard_inputs(self):
        current, digest = input_snapshot(self.guard)
        saved = self.journal.data.get('inputs')
        require(saved == current and self.journal.data.get('inputs_sha256') == digest,
                'SOURCE_OR_DEPENDENCIES_CHANGED')
        return digest

    def require_proof(self, kind):
        data = self.journal.data
        proof = data['checks'].get(kind)
        require(isinstance(proof, dict) and proof.get('status') == 'passed'
                and proof.get('inputs_sha256') == data['inputs_sha256'], 'CHECK_PROOF_MISSING')
        index = proof.get('command_index')
        require(type(index) is int and 0 <= index < len(data['commands']), 'CHECK_COMMAND_MISSING')
        row = data['commands'][index]
        require(row.get('stage') == kind and row.get('status') == 'ok' and row.get('exit_code') == 0
                and row.get('cleanup') == 'confirmed' and row.get('cleanup_status') == 'confirmed'
                and row.get('stdout_complete') is True and row.get('stderr_complete') is True
                and row.get('process_completion', {}).get('child_reaped') is True
                and row.get('process_completion', {}).get('group_check') == 'no_live_members_observed'
                and row.get('process_completion', {}).get('stream_close') == 'confirmed'
                and not row.get('process_completion', {}).get('errors')
                and proof.get('stdout_sha256') == row.get('stdout_sha256'),
                'CHECK_COMMAND_NOT_CONFIRMED')
        if kind == 'tests':
            require(proof.get('result', {}).get('pass') == self.guard.manifest['test_count'], 'TEST_COUNT_CHANGED')
        elif kind == 'build':
            require(data.get('build_attempted') is True
                    and proof.get('result') == {'version': '16.4.6', 'compiled_successfully': True},
                    'BUILD_COMMAND_NOT_CONFIRMED')
            require(data.get('build_outputs') == build_outputs(self.guard.target, data['inputs']['dependencies']), 'BUILD_OUTPUTS_CHANGED')

    def require_all(self):
        require(all(row.get('status') not in ('starting', 'running') and row.get('cleanup') == 'confirmed'
                    for row in self.journal.data['commands']), 'PREVIOUS_PROCESS_NOT_CONFIRMED')
        self.guard_inputs()
        for kind in ('tests', 'handoff', 'build'):
            self.require_proof(kind)

    def run(self):
        data, guard = self.journal.data, self.guard
        inputs, digest = input_snapshot(guard)
        require(data.get('inputs') in (None, inputs), 'VERIFIED_INPUTS_CHANGED')
        data.update(inputs=inputs, inputs_sha256=digest)
        self.journal.save()
        node = inputs['node']
        commands = {
            'tests': ([node, '--test', '--test-reporter=tap', *TEST_FILES], 240),
            'handoff': ([sys.executable, '-I', '-B', 'scripts/continuity/render_current_handoff.py', '--check'], 60),
            'build': ([node, 'node_modules/next/dist/bin/next', 'build'], 900),
        }
        for kind in ('tests', 'handoff', 'build'):
            self.guard_inputs()
            if data['checks'].get(kind, {}).get('status') == 'passed':
                self.require_proof(kind)
                continue
            if kind == 'build':
                require(not data.get('build_attempted'), 'BUILD_NOT_CONFIRMED_NO_AUTOMATIC_RETRY')
                data.update(build_attempted=True,
                            build_intent={'inputs_sha256': digest, 'started_at': now()})
            data.update(stage=kind)
            self.journal.save()
            print({'tests': 'Kontrollin Minu ala nimekirju ja kustutamise kasutusteid…',
                   'handoff': 'Kontrollin tööüleandmise kooskõla…',
                   'build': 'Koostan portaali värskelt…'}[kind], flush=True)
            argv, timeout = commands[kind]
            index = len(data['commands'])
            raw = command(self.journal, kind, argv, guard.target, guard.env, timeout)
            result = parse_result(kind, raw, guard.manifest['test_count'])
            self.guard_inputs()
            if kind == 'build':
                data['build_outputs'] = build_outputs(guard.target, data['inputs']['dependencies'])
            data['checks'][kind] = {'status': 'passed', 'inputs_sha256': digest, 'command_index': index,
                                    'stdout_sha256': sha(raw), 'result': result}
            self.journal.save()
        self.require_all()
