"""Reuse proven tests; make one new build with bounded output-link verification."""
from selqiro_announcement_presentation_support import command, now, require, sha
from selqiro_announcement_presentation_verification import Verification, parse_result
from selqiro_announcement_presentation_continue_build_outputs import build_outputs


class ContinuationVerification(Verification):
    def __init__(self, guard, prior):
        super().__init__(guard)
        self.prior = prior

    def guard_inputs(self):
        self.prior.require_unchanged()
        return super().guard_inputs()

    def require_proof(self, kind):
        if kind != 'build':
            return super().require_proof(kind)
        data = self.journal.data
        proof = data['checks'].get('build')
        require(isinstance(proof, dict) and proof.get('status') == 'passed'
                and proof.get('inputs_sha256') == data['inputs_sha256'], 'BUILD_CHECK_PROOF_MISSING')
        index = proof.get('command_index')
        imported = data['continuation']['imported_original_command_count']
        require(type(index) is int and imported <= index < len(data['commands']), 'NEW_BUILD_COMMAND_MISSING')
        row = data['commands'][index]
        require(row.get('stage') == 'build' and row.get('status') == 'ok' and row.get('exit_code') == 0
                and row.get('cleanup') == 'confirmed' and proof.get('stdout_sha256') == row.get('stdout_sha256')
                and proof.get('result') == {'version': '16.4.6', 'compiled_successfully': True}
                and data.get('build_attempted') is True, 'NEW_BUILD_COMMAND_NOT_CONFIRMED')
        require(data.get('build_outputs') == build_outputs(self.guard.target, data['inputs']['dependencies']),
                'BUILD_OUTPUTS_CHANGED')

    def run(self):
        data, guard = self.journal.data, self.guard
        digest = self.guard_inputs()
        self.require_proof('tests')
        self.require_proof('handoff')
        if data['checks'].get('build', {}).get('status') == 'passed':
            self.require_all()
            return
        require(not data.get('build_attempted'), 'BUILD_NOT_CONFIRMED_NO_AUTOMATIC_RETRY')
        data.update(stage='build', build_attempted=True,
                    build_intent={'inputs_sha256': digest, 'started_at': now()})
        self.journal.save()
        print('43 testi ja tööüleandmise kontroll säilivad. Koostan portaali ning kontrollin väljundid…', flush=True)
        index = len(data['commands'])
        raw = command(self.journal, 'build',
            [data['inputs']['node'], 'node_modules/next/dist/bin/next', 'build'],
            guard.target, guard.env, 900)
        result = parse_result('build', raw, guard.manifest['test_count'])
        self.guard_inputs()
        outputs = build_outputs(guard.target, data['inputs']['dependencies'])
        data['build_outputs'] = outputs
        data['checks']['build'] = {'status': 'passed', 'inputs_sha256': digest,
            'command_index': index, 'stdout_sha256': sha(raw), 'result': result}
        self.journal.save()
        self.require_all()
