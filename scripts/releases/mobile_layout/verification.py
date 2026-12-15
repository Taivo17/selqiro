"""Mobile layout checks on the accepted source/dependency/build proof runtime."""
import sys

from selqiro_my_area_management_support import TEST_FILES, command, now, require, sha
from selqiro_my_area_management_build_outputs import build_outputs
from selqiro_my_area_management_verification import (
    Verification as AcceptedVerification, input_snapshot, parse_result,
)


class Verification(AcceptedVerification):
    """Retain proof guards and use the fixed presentation test set and messages."""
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
            print({'tests': 'Kontrollin telefoni päist, uudisteridu ja teate teksti avamist…',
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
                                  'stdout_sha256': sha(raw), 'result': result, 'verified_at': now()}
            self.journal.save()
        self.require_all()
