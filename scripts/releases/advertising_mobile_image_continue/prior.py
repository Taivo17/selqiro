"""Lease the exact original package and checkpoint without writing either."""
import copy
import fcntl
import os
from pathlib import Path
import stat

from selqiro_my_area_management_support import (
    Stop, canonical, directory, regular, require, sha, strict_json,
)
from selqiro_my_area_management_git_guard import GitGuard
from selqiro_my_area_management_verification import Verification
from selqiro_profile_news_journal import validate_state
from selqiro_advertising_mobile_image_continue_settings import (
    BASE, BASE_TREE, REMOTE_BASE, ORIGINAL_PREFIX, ORIGINAL_MANIFEST,
    ORIGINAL_REPORT, ORIGINAL_BYTES, ORIGINAL_COMMAND_COUNT, ORIGINAL_TEST_INDEX,
    ORIGINAL_HANDOFF_INDEX, ORIGINAL_HANDOFF_STDOUT, TEST_COUNT,
)


def identity(info):
    return (info.st_dev, info.st_ino, info.st_mode, info.st_uid,
            info.st_size, info.st_mtime_ns, info.st_ctime_ns)


def validate_prior(data, target, original_manifest):
    require(data.get('format') == 'selqiro-profile-news-release-v1'
            and data.get('manifest_sha256') == ORIGINAL_MANIFEST
            and data.get('manifest') == original_manifest
            and data.get('target') == str(target), 'ORIGINAL_RELEASE_MISMATCH')
    require(original_manifest.get('base_commit') == REMOTE_BASE
            and original_manifest.get('candidate_commit') == BASE
            and original_manifest.get('candidate_tree') == BASE_TREE
            and original_manifest.get('test_count') == TEST_COUNT,
            'ORIGINAL_SOURCE_BINDING_CHANGED')
    validate_state(data)
    require(data.get('stage') == 'handoff'
            and data.get('last_stop') == 'CLI_EXECUTION_FAILED'
            and data.get('database') == 'not_run'
            and data.get('database_apply_count') == 0
            and data.get('database_apply_intent') is None
            and data.get('database_commit_confirmation') is None
            and data.get('push_attempted') is False and data.get('push') == 'not_run'
            and data.get('commit') is None and data.get('publish_requested') is True
            and data.get('fetch_attempted') is True
            and data.get('build_attempted') is None
            and data.get('build_intent') is None and data.get('build_outputs') is None,
            'ORIGINAL_STOP_STATE_CHANGED')
    require(data['database_requests'] == [], 'ORIGINAL_DATABASE_NOT_STARTED_REQUIRED')
    source, inputs = data.get('source', {}), data.get('inputs', {})
    require(data.get('source_intent') == BASE and source.get('head') == BASE
            and source.get('tree') == BASE_TREE and inputs.get('source') == source
            and sha(canonical(inputs)) == data.get('inputs_sha256'),
            'ORIGINAL_INPUT_PROOF_CHANGED')
    commands = data.get('commands')
    require(type(commands) is list and len(commands) == ORIGINAL_COMMAND_COUNT
            and all(type(row) is dict
                    and row.get('cleanup') == 'confirmed'
                    and row.get('cleanup_status') == 'confirmed'
                    and row.get('stdout_complete') is True and row.get('stderr_complete') is True
                    and row.get('process_completion', {}).get('child_reaped') is True
                    and row.get('process_completion', {}).get('group_check') == 'no_live_members_observed'
                    and row.get('process_completion', {}).get('stream_close') == 'confirmed'
                    and not row.get('process_completion', {}).get('errors')
                    and type(row.get('exit_code')) is int for row in commands)
            and all(row.get('status') == 'ok'
                    and (row.get('exit_code') == 0
                         or (row.get('stage') == 'git_config' and row.get('exit_code') == 1))
                    for row in commands[:ORIGINAL_HANDOFF_INDEX]),
            'ORIGINAL_PROCESS_NOT_CONFIRMED')
    failed = commands[ORIGINAL_HANDOFF_INDEX]
    require(ORIGINAL_HANDOFF_INDEX == len(commands) - 1
            and failed.get('stage') == 'handoff'
            and failed.get('status') == 'failed_no_raw_output_exported'
            and failed.get('exit_code') == 1 and failed.get('error_code') == 'CLI_EXECUTION_FAILED'
            and failed.get('stdout_bytes') == 74
            and failed.get('stdout_sha256') == ORIGINAL_HANDOFF_STDOUT
            and failed.get('stderr_bytes') == 0 and failed.get('raw_error_exported') is False,
            'ORIGINAL_HANDOFF_FAILURE_CHANGED')
    require(set(data.get('checks', {})) == {'tests'}, 'ORIGINAL_TESTS_ONLY_REQUIRED')
    proof = data['checks']['tests']
    require(proof.get('status') == 'passed' and proof.get('command_index') == ORIGINAL_TEST_INDEX
            and proof.get('inputs_sha256') == data['inputs_sha256']
            and commands[ORIGINAL_TEST_INDEX].get('stage') == 'tests'
            and commands[ORIGINAL_TEST_INDEX].get('exit_code') == 0
            and commands[ORIGINAL_TEST_INDEX].get('stdout_sha256') == proof.get('stdout_sha256'),
            'ORIGINAL_CHECK_PROOF_CHANGED')
    require(proof.get('result') == {
        'tests': TEST_COUNT, 'suites': 0, 'pass': TEST_COUNT, 'fail': 0,
        'cancelled': 0, 'skipped': 0, 'todo': 0}, 'ORIGINAL_TEST_RESULT_CHANGED')


class ReadOnlySnapshot:
    def __init__(self, path, data):
        self.directory, self.data, self.save_failed = path, copy.deepcopy(data), False

    def save(self):
        raise Stop('ORIGINAL_JOURNAL_WRITE_REFUSED')


class PriorRelease:
    def __init__(self, home, manifest, original_manifest):
        self.lock_fd, self.pins = None, {}
        self.home, self.target = Path(home), Path(home) / 'selqiro'
        self.manifest, self.original_manifest = manifest, original_manifest
        try:
            directory(self.home)
            self.package = self.home / 'Downloads' / ORIGINAL_PREFIX
            directory(self.package)
            original_raw = self.pin(self.package / 'manifest.json', 65536)
            require(sha(original_raw) == ORIGINAL_MANIFEST
                    and strict_json(original_raw) == original_manifest,
                    'ORIGINAL_MANIFEST_CHANGED')
            for name, digest in original_manifest['files'].items():
                require(type(name) is str and not name.startswith('/')
                        and all(p not in ('', '.', '..') for p in name.split('/')),
                        'ORIGINAL_PACKAGE_PATH_INVALID')
                require(sha(self.pin(self.package / name, 2 * 1024 * 1024)) == digest,
                        'ORIGINAL_PACKAGE_CHANGED')
            require(sha(self.pin(self.package / 'uuenda.py', 65536))
                    == manifest['original_entry_sha256'], 'ORIGINAL_ENTRY_CHANGED')
            parent = self.home
            for part in ('Library', 'Application Support', 'Selqiro',
                         'profile-news-20261215', ORIGINAL_MANIFEST):
                parent /= part
                directory(parent)
            directory(parent, private=True)
            self.directory = parent
            self.lock_path = parent / 'release.lock'
            self.lock_fd = os.open(self.lock_path, os.O_RDONLY | os.O_NOFOLLOW)
            info = os.fstat(self.lock_fd)
            require(stat.S_ISREG(info.st_mode) and info.st_uid == os.getuid()
                    and not info.st_mode & 0o077, 'ORIGINAL_LOCK_INVALID')
            self.lock_identity = identity(info)
            try:
                fcntl.flock(self.lock_fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
            except BlockingIOError:
                raise Stop('ORIGINAL_RELEASE_ALREADY_RUNNING') from None
            cursor = strict_json(self.pin(parent / 'cursor.json', 4096, private=True))
            require(type(cursor) is dict and set(cursor) == {'sequence', 'sha256', 'bytes'}
                    and type(cursor['sequence']) is int and 1 <= cursor['sequence'] <= 999999
                    and cursor['sha256'] == ORIGINAL_REPORT and cursor['bytes'] == ORIGINAL_BYTES,
                    'EXACT_ORIGINAL_CHECKPOINT_REQUIRED')
            self.raw = self.pin(parent / ('state-%06d.json' % cursor['sequence']),
                                4 * 1024 * 1024, private=True)
            require(sha(self.raw) == ORIGINAL_REPORT and len(self.raw) == ORIGINAL_BYTES,
                    'ORIGINAL_CHECKPOINT_CHANGED')
            self.data = strict_json(self.raw)
            validate_prior(self.data, self.target, original_manifest)
            self.provenance = {
                'original_manifest_sha256': ORIGINAL_MANIFEST,
                'original_report_sha256': ORIGINAL_REPORT, 'original_report_bytes': ORIGINAL_BYTES,
                'original_checkpoint_sequence': cursor['sequence'],
                'original_candidate_commit': BASE, 'original_candidate_tree': BASE_TREE,
                'original_inputs_sha256': self.data['inputs_sha256'],
                'original_checks': copy.deepcopy(self.data['checks']),
                'original_handoff_status': 'failed',
                'original_handoff_stdout_sha256': ORIGINAL_HANDOFF_STDOUT,
                'original_build_attempted': False, 'original_database_requests_count': 0,
                'original_database_apply_count': 0, 'original_push_attempted': False,
                'original_journal_writes': 0, 'original_package_writes': 0,
                'attribution': 'historical_original_candidate_only',
                'new_candidate_checks': 'fresh_tests_handoff_and_one_build',
                'reason': 'The corrected handoff is a new source commit; all candidate checks are fresh.',
            }
            self.require_unchanged()
        except BaseException:
            self.close()
            raise

    def pin(self, path, maximum, private=False):
        raw = regular(path, maximum)
        info = path.lstat()
        require(info.st_uid == os.getuid() and (not private or not info.st_mode & 0o077),
                'ORIGINAL_FILE_OWNERSHIP_CHANGED')
        self.pins[path] = (raw, identity(info), maximum)
        return raw

    def require_unchanged(self):
        require(self.lock_fd is not None
                and identity(os.fstat(self.lock_fd)) == self.lock_identity
                and identity(self.lock_path.lstat()) == self.lock_identity,
                'ORIGINAL_LOCK_CHANGED')
        for path, (raw, expected, maximum) in self.pins.items():
            require(identity(path.lstat()) == expected and regular(path, maximum) == raw,
                    'ORIGINAL_HISTORY_OR_PACKAGE_CHANGED')

    def bind(self, journal):
        self.require_unchanged()
        previous = journal.data.get('continuation')
        require(previous is None or previous == self.provenance, 'CONTINUATION_BINDING_CHANGED')
        if previous is None:
            require(journal.data['stage'] == 'created' and not journal.data['commands']
                    and not journal.data['checks'] and not journal.data['push_attempted']
                    and journal.data['database_apply_count'] == 0, 'UNRELATED_CONTINUATION_STATE')
            journal.data['continuation'] = copy.deepcopy(self.provenance)
            journal.save()

    def verify_original_local(self, guard):
        """Use mature proof guards, logging new reads only in the new journal."""
        self.require_unchanged()
        original_guard = GitGuard(guard.target, guard.env, guard.journal,
                                  self.original_manifest, guard.allowed_origins)
        verifier = Verification(original_guard)
        verifier.journal = ReadOnlySnapshot(self.directory, self.data)
        # Only the tests passed in this exact old checkpoint. Confirm its source,
        # index, Node, dependencies and environment metadata without promoting
        # the failed handoff or a build that was never attempted.
        verifier.guard_inputs()
        verifier.require_proof('tests')
        self.require_unchanged()
        evidence = {'report_sha256': ORIGINAL_REPORT,
                    'source': copy.deepcopy(self.data['source']),
                    'inputs_sha256': self.data['inputs_sha256'],
                    'tests_stdout_sha256': self.data['checks']['tests']['stdout_sha256'],
                    'attribution': 'historical_original_candidate_only'}
        previous = guard.journal.data.get('original_local_verification')
        require(previous is None or previous == evidence, 'ORIGINAL_LOCAL_BINDING_CHANGED')
        if previous is None:
            guard.journal.data['original_local_verification'] = evidence
            guard.journal.save()
        return evidence

    def require_bound(self, journal):
        self.require_unchanged()
        require(journal.data.get('continuation') == self.provenance,
                'CONTINUATION_BINDING_CHANGED')

    def close(self):
        if self.lock_fd is not None:
            os.close(self.lock_fd)
            self.lock_fd = None
