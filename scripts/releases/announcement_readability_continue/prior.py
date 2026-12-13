"""Bind the exact stopped checkpoint while preserving its unknown build outcome."""
import copy
import fcntl
import json
import os
from pathlib import Path
import stat

from selqiro_announcement_readability_support import (
    FORMAT, Stop, canonical, directory, read_file, require, sha,
)

COMPLETED_COMMANDS = 136
CHECK_INDICES = {'tests': 82, 'handoff': 109}


def validate_prior(data, target, original_manifest, original_id):
    require(data.get('format') == FORMAT and data.get('manifest_sha256') == original_id
            and data.get('manifest') == original_manifest
            and data.get('target') == str(target), 'ORIGINAL_RELEASE_MISMATCH')
    require(data.get('stage') == 'build' and data.get('last_stop') == 'LOCAL_ERROR'
            and data.get('push_attempted') is False and data.get('push') == 'not_run'
            and data.get('database') == 'not_performed' and data.get('storage') == 'not_performed'
            and data.get('dependency_install') == 'not_performed', 'ORIGINAL_STOP_STATE_CHANGED')
    source = data.get('source', {})
    require(data.get('source_intent') == original_manifest['candidate_commit']
            and source.get('head') == original_manifest['candidate_commit']
            and source.get('tree') == original_manifest['candidate_tree'], 'ORIGINAL_CANDIDATE_MISSING')
    inputs = data.get('inputs')
    require(isinstance(inputs, dict) and inputs.get('source') == source
            and sha(canonical(inputs)) == data.get('inputs_sha256'), 'ORIGINAL_INPUT_PROOF_CHANGED')
    commands = data.get('commands')
    require(isinstance(commands, list) and len(commands) == COMPLETED_COMMANDS + 1
            and all(isinstance(row, dict) and row.get('status') == 'ok'
                    and row.get('cleanup') == 'confirmed' and type(row.get('exit_code')) is int
                    for row in commands[:COMPLETED_COMMANDS]), 'ORIGINAL_COMPLETED_COMMANDS_CHANGED')
    pending = commands[-1]
    require(isinstance(pending, dict)
            and set(pending) == {'stage', 'status', 'started_at', 'cleanup', 'pid'}
            and pending.get('stage') == 'build' and pending.get('status') == 'running'
            and pending.get('cleanup') == 'pending' and type(pending.get('pid')) is int
            and pending['pid'] > 0
            and not any(row.get('stage') == 'build' for row in commands[:-1]),
            'ORIGINAL_UNKNOWN_BUILD_CHANGED')
    require(data.get('build_attempted') is True
            and data.get('build_intent', {}).get('inputs_sha256') == data['inputs_sha256']
            and set(data.get('checks', {})) == {'tests', 'handoff'}
            and 'build_outputs' not in data, 'ORIGINAL_BUILD_PROOF_UNEXPECTED')
    for kind, index in CHECK_INDICES.items():
        proof = data['checks'][kind]
        require(isinstance(proof, dict) and proof.get('status') == 'passed'
                and proof.get('command_index') == index
                and proof.get('inputs_sha256') == data['inputs_sha256'], 'ORIGINAL_CHECK_PROOF_INVALID')
        row = commands[index]
        require(row.get('stage') == kind and row.get('exit_code') == 0
                and row.get('stdout_sha256') == proof.get('stdout_sha256')
                and isinstance(proof.get('stdout_sha256'), str), 'ORIGINAL_CHECK_COMMAND_INVALID')
    count = original_manifest['test_count']
    require(count == 78 and data['checks']['tests'].get('result') == {
        'tests': count, 'suites': 0, 'pass': count, 'fail': 0,
        'cancelled': 0, 'skipped': 0, 'todo': 0}, 'ORIGINAL_TEST_RESULT_INVALID')
    require(data['checks']['handoff'].get('result') == {'generated_handoff': 'matches_current_state'},
            'ORIGINAL_HANDOFF_RESULT_INVALID')


class PriorRelease:
    def __init__(self, home, manifest, original_manifest):
        self.lock_fd = None
        self.home = Path(home)
        target = self.home / 'selqiro'
        parent = self.home
        for part in ('Library', 'Application Support', 'Selqiro',
                     'announcement-readability-20261213', manifest['original_manifest_sha256']):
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
                    and len(self.raw) == point.get('bytes') == manifest['original_report_bytes'],
                    'ORIGINAL_CHECKPOINT_CHANGED')
            self.data = json.loads(self.raw)
            validate_prior(self.data, target, original_manifest, manifest['original_manifest_sha256'])
            self.provenance = {
                'original_manifest_sha256': manifest['original_manifest_sha256'],
                'original_report_sha256': sha(self.raw), 'original_report_bytes': len(self.raw),
                'original_checkpoint_sequence': sequence,
                'imported_original_command_count': COMPLETED_COMMANDS,
                'original_command_count': len(self.data['commands']),
                'historical_unknown_build': {
                    'command_index': COMPLETED_COMMANDS,
                    'command': copy.deepcopy(self.data['commands'][-1]),
                    'build_intent': copy.deepcopy(self.data['build_intent']),
                    'outcome': 'unknown', 'cleanup': 'unknown',
                },
                'original_journal_writes': 0, 'old_cleanup_reconstructed': False,
                'reuse': ['tests', 'handoff'],
                'fresh_build_reason': 'Original command has no exit, output or cleanup proof.',
            }
        except BaseException:
            self.close()
            raise

    def require_unchanged(self):
        require(read_file(self.cursor_path, 4096) == self.cursor_raw
                and read_file(self.checkpoint_path, 4 * 1024 * 1024) == self.raw,
                'ORIGINAL_HISTORY_CHANGED')

    def require_imported(self, journal):
        self.require_unchanged()
        data = journal.data
        require(data.get('continuation') == self.provenance, 'CONTINUATION_BINDING_CHANGED')
        require(data.get('commands', [])[:COMPLETED_COMMANDS] == self.data['commands'][:COMPLETED_COMMANDS]
                and all(data.get('checks', {}).get(kind) == self.data['checks'][kind]
                        for kind in CHECK_INDICES)
                and all(data.get(key) == self.data[key]
                        for key in ('inputs', 'inputs_sha256', 'source', 'source_intent')),
                'IMPORTED_EVIDENCE_CHANGED')

    def seed(self, journal):
        self.require_unchanged()
        if journal.data.get('continuation') is not None:
            self.require_imported(journal)
            return
        require(journal.data['stage'] == 'created' and not journal.data['commands']
                and not journal.data['checks'] and not journal.data['push_attempted'],
                'UNRELATED_CONTINUATION_STATE')
        for key in ('checks', 'inputs', 'inputs_sha256', 'source', 'source_intent'):
            journal.data[key] = copy.deepcopy(self.data[key])
        journal.data['commands'] = copy.deepcopy(self.data['commands'][:COMPLETED_COMMANDS])
        journal.data.update(continuation=copy.deepcopy(self.provenance), stage='prior_evidence_verified',
                            tests_rerun=False, handoff_rerun=False, build_attempted=False,
                            source_install='already_present_no_writes')
        journal.save()

    def close(self):
        if self.lock_fd is not None:
            os.close(self.lock_fd)
            self.lock_fd = None
