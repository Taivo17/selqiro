"""Read and lock the exact stopped release without rewriting its history."""
import copy
import fcntl
import json
import os
from pathlib import Path
import stat

from selqiro_announcement_presentation_support import (
    FORMAT, Stop, canonical, directory, read_file, require, sha,
)


def validate_prior(data, target, original_manifest, original_id):
    require(data.get('format') == FORMAT and data.get('manifest_sha256') == original_id
            and data.get('manifest') == original_manifest
            and data.get('target') == str(target), 'ORIGINAL_RELEASE_MISMATCH')
    require(data.get('stage') == 'build'
            and data.get('last_stop') == 'EXTERNAL_INPUT_SYMLINK_REFUSED'
            and data.get('push_attempted') is False and data.get('push') == 'not_run'
            and data.get('database') == 'not_performed'
            and data.get('storage') == 'not_performed'
            and data.get('dependency_install') == 'not_performed', 'ORIGINAL_STOP_STATE_CHANGED')
    require(data.get('source_intent') == original_manifest['candidate_commit']
            and data.get('source', {}).get('head') == original_manifest['candidate_commit']
            and data.get('source', {}).get('tree') == original_manifest['candidate_tree'],
            'ORIGINAL_CANDIDATE_MISSING')
    inputs = data.get('inputs')
    require(isinstance(inputs, dict) and inputs.get('source') == data['source']
            and sha(canonical(inputs)) == data.get('inputs_sha256'), 'ORIGINAL_INPUT_PROOF_CHANGED')
    commands = data.get('commands')
    require(isinstance(commands, list) and commands
            and all(isinstance(row, dict) and row.get('status') not in ('starting', 'running')
                    and row.get('cleanup') == 'confirmed' for row in commands),
            'ORIGINAL_PROCESS_NOT_CONFIRMED')
    builds = [row for row in commands if row.get('stage') == 'build']
    require(len(builds) == 1 and builds[0].get('status') == 'ok'
            and builds[0].get('exit_code') == 0
            and isinstance(builds[0].get('stdout_sha256'), str), 'ORIGINAL_BUILD_COMMAND_MISSING')
    require(set(data.get('checks', {})) == {'tests', 'handoff'}
            and 'build_outputs' not in data, 'ORIGINAL_BUILD_PROOF_UNEXPECTED')
    for kind in ('tests', 'handoff'):
        proof = data['checks'][kind]
        index = proof.get('command_index')
        require(proof.get('status') == 'passed' and proof.get('inputs_sha256') == data['inputs_sha256']
                and type(index) is int and 0 <= index < len(commands), 'ORIGINAL_CHECK_PROOF_INVALID')
        row = commands[index]
        require(row.get('stage') == kind and row.get('status') == 'ok' and row.get('exit_code') == 0
                and row.get('stdout_sha256') == proof.get('stdout_sha256'), 'ORIGINAL_CHECK_COMMAND_INVALID')
    require(data['checks']['tests'].get('result') == {
        'tests': original_manifest['test_count'], 'suites': 0, 'pass': original_manifest['test_count'],
        'fail': 0, 'cancelled': 0, 'skipped': 0, 'todo': 0}, 'ORIGINAL_TEST_RESULT_INVALID')
    require(data['checks']['handoff'].get('result') == {'generated_handoff': 'matches_current_state'},
            'ORIGINAL_HANDOFF_RESULT_INVALID')


class PriorRelease:
    def __init__(self, home, manifest, original_manifest):
        self.lock_fd = None
        self.data = None
        self.manifest = manifest
        target = Path(home) / 'selqiro'
        parent = Path(home)
        for part in ('Library', 'Application Support', 'Selqiro',
                     'announcement-presentation-20261212', manifest['original_manifest_sha256']):
            parent /= part
            directory(parent)
        directory(parent, private=True)
        try:
            self.lock_fd = os.open(parent / 'release.lock', os.O_RDONLY | os.O_NOFOLLOW)
            info = os.fstat(self.lock_fd)
            require(stat.S_ISREG(info.st_mode) and info.st_uid == os.getuid()
                    and not info.st_mode & 0o077, 'ORIGINAL_LOCK_INVALID')
            try:
                fcntl.flock(self.lock_fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
            except BlockingIOError:
                raise Stop('ORIGINAL_RELEASE_ALREADY_RUNNING') from None
            self.cursor_path = parent / 'cursor.json'
            self.cursor_raw = read_file(self.cursor_path, 4096)
            point = json.loads(self.cursor_raw)
            sequence = point.get('sequence')
            require(type(sequence) is int and 1 <= sequence <= 999999, 'ORIGINAL_CURSOR_INVALID')
            self.checkpoint_path = parent / ('state-%06d.json' % sequence)
            self.raw = read_file(self.checkpoint_path, 4 * 1024 * 1024)
            require(sha(self.raw) == point.get('sha256') == manifest['original_report_sha256']
                    and len(self.raw) == point.get('bytes'), 'ORIGINAL_CHECKPOINT_CHANGED')
            self.data = json.loads(self.raw)
            validate_prior(self.data, target, original_manifest, manifest['original_manifest_sha256'])
            self.provenance = {
                'original_manifest_sha256': manifest['original_manifest_sha256'],
                'original_report_sha256': sha(self.raw), 'original_report_bytes': len(self.raw),
                'original_checkpoint_sequence': sequence,
                'imported_original_command_count': len(self.data['commands']),
                'original_journal_writes': 0,
                'reuse': ['tests', 'handoff'],
                'build_repeated_reason': 'Original build exited zero but output fingerprint was never saved.',
            }
        except BaseException:
            self.close()
            raise

    def require_unchanged(self):
        require(read_file(self.cursor_path, 4096) == self.cursor_raw
                and read_file(self.checkpoint_path, 4 * 1024 * 1024) == self.raw,
                'ORIGINAL_HISTORY_CHANGED')

    def seed(self, journal):
        self.require_unchanged()
        existing = journal.data.get('continuation')
        if existing is not None:
            require(existing == self.provenance, 'CONTINUATION_BINDING_CHANGED')
            count = self.provenance['imported_original_command_count']
            require(journal.data['commands'][:count] == self.data['commands']
                    and all(journal.data['checks'].get(kind) == self.data['checks'][kind]
                            for kind in ('tests', 'handoff'))
                    and journal.data.get('inputs') == self.data['inputs']
                    and journal.data.get('inputs_sha256') == self.data['inputs_sha256'],
                    'IMPORTED_EVIDENCE_CHANGED')
            return
        require(journal.data['stage'] == 'created' and not journal.data['commands']
                and not journal.data['checks'] and not journal.data['push_attempted'],
                'UNRELATED_CONTINUATION_STATE')
        for key in ('commands', 'checks', 'inputs', 'inputs_sha256', 'source', 'source_intent'):
            journal.data[key] = copy.deepcopy(self.data[key])
        journal.data.update(continuation=self.provenance, stage='prior_evidence_verified',
                            tests_rerun=False, handoff_rerun=False, build_attempted=False)
        journal.save()

    def close(self):
        if self.lock_fd is not None:
            os.close(self.lock_fd)
            self.lock_fd = None
