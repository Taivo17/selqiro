"""Exact profile-announcements checks, continuity and fresh build before any database write."""
import json
import os
from pathlib import PurePosixPath
import re
import sys

from selqiro_profile_announcements_support import require, regular, sha, strict_json, now
from selqiro_profile_announcements_transport import process, require_command_cleanup
from selqiro_profile_announcements_dependencies import (executables, locked_inputs, local_environment,
    require_installed_unchanged, check_local_output_roots, prepare_npm_configs,
    require_npm_configs, npm_config_arguments)

MAX_LOG = 8 * 1024 * 1024
TEST_STAGES = ('profile_announcements',)
STAGES = (*TEST_STAGES, 'handoff', 'build')


from selqiro_profile_announcements_release_scope import require_release_scope


def ensure_no_running_process(journal):
    require_command_cleanup(journal)
    commands = journal.data.get('commands')
    require(type(commands) is list and all(type(row) is dict for row in commands), 'COMMANDS_INVALID')
    require(not any(row.get('status') == 'running' or row.get('cleanup_status') == 'unconfirmed'
                    for row in commands), 'PREVIOUS_PROCESS_CLEANUP_UNCONFIRMED')
    observations = journal.data.get('runtime_observations', [])
    require(type(observations) is list and all(type(row) is dict for row in observations),
            'RUNTIME_OBSERVATIONS_INVALID')
    require(not any(row.get('status') == 'checking'
                    or row.get('error_code') == 'PROCESS_PROBE_TERMINATION_UNCONFIRMED'
                    or any(probe.get('cleanup') == 'unconfirmed' for probe in row.get('probes', []))
                    for row in observations), 'PREVIOUS_PROCESS_CLEANUP_UNCONFIRMED')


def proof(kind, raw, contract):
    text = raw.decode('utf-8', errors='strict')
    if kind == 'handoff':
        require(text == 'HANDOFF_CHECK=PASS\n', 'GENERATED_HANDOFF_CHECK_FAILED')
        return {'generated_handoff': 'matches_current_state'}
    if kind in TEST_STAGES:
        selected = contract['test_commands'][kind]
        names = re.findall(r'^# Subtest: (.+)$', text, re.M)
        required = selected['required_tests']
        # Node releases differ in whether a name filter omits other tests or
        # reports them as explicit pattern skips. Only the exact retained file
        # catalog may use the latter form; every selected case must still pass.
        filtered_skips = (any(arg.startswith('--test-name-pattern=') for arg in selected['args'])
                          and names == selected['all_tests'])
        require(names == required or filtered_skips, 'TARGET_TEST_NAMES_MISMATCH')
        verdicts = re.findall(r'^(ok|not ok) (\d+) - (.+)$', text, re.M)
        require(len(verdicts) == len(names), 'TARGET_TEST_RESULTS_MISSING')
        for index, (status, number, label) in enumerate(verdicts, 1):
            name = names[index - 1]
            suffix = (' # SKIP test name does not match pattern'
                      if filtered_skips and name not in required else '')
            require(status == 'ok' and number == str(index) and label == name + suffix,
                    'TARGET_TEST_RESULT_INVALID')
        numbers = {}
        for key in ('tests', 'suites', 'pass', 'fail', 'cancelled', 'skipped', 'todo'):
            values = re.findall(r'^# ' + key + r' (\d+)\s*$', text, re.M)
            require(len(values) == 1, 'TARGET_TEST_SUMMARY_MISSING')
            numbers[key] = int(values[0])
        count, selected_count = len(names), len(required)
        skipped_count = count - selected_count if filtered_skips else 0
        require(re.findall(r'^TAP version 13$', text, re.M) == ['TAP version 13']
                and re.findall(r'^1\.\.(\d+)\s*$', text, re.M) == [str(count)],
                'TARGET_TEST_PLAN_INVALID')
        require(selected_count > 0 and numbers == {'tests': count, 'suites': 0, 'pass': selected_count,
                'fail': 0, 'cancelled': 0, 'skipped': skipped_count, 'todo': 0}, 'TARGET_TESTS_NOT_ALL_PASSED')
        require(not re.search(r'^not ok\b', text, re.M), 'TARGET_TEST_FAILURE')
        return {'reporter': 'tap', 'required_tests': required,
                'unselected_pattern_skips': skipped_count, **numbers}
    require(kind == 'build' and re.search(r'Next\.js\s+16\.4\.6\b', text)
            and 'Compiled successfully' in text, 'FRESH_BUILD_PROOF_MISSING')
    return {'framework': 'Next.js', 'version': '16.4.6', 'compiled_successfully': True}


def artifacts(target, contract):
    paths = {'.next/BUILD_ID', '.next/server/app-paths-manifest.json', '.next/routes-manifest.json',
             '.next/build-manifest.json', '.next/prerender-manifest.json'}
    manifest = strict_json(regular(target / '.next/server/app-paths-manifest.json'))
    require(type(manifest) is dict and set(contract['build_routes']) <= set(manifest), 'REQUIRED_BUILD_ROUTE_MISSING')
    for route in contract['build_routes']:
        value = manifest[route]
        require(type(value) is str and value and '\\' not in value and '\0' not in value,
                'BUILD_ROUTE_PATH_INVALID')
        relative = PurePosixPath(value)
        require(not relative.is_absolute() and relative.as_posix() == value
                and all(part not in ('.', '..') for part in relative.parts), 'BUILD_ROUTE_PATH_INVALID')
        paths.add('.next/server/' + value)
    return {path: sha(regular(target / path, 32 * 1024 * 1024)) for path in sorted(paths)}


def evidence(journal, kind):
    value = journal.data.get('local_checks', {}).get(kind)
    require(type(value) is dict and value.get('status') == 'passed', 'LOCAL_VERIFICATION_NOT_PASSED')
    require(value.get('inputs_sha256') == journal.data.get('verification_inputs_sha256'), 'LOCAL_CHECK_INPUTS_CHANGED')
    raw = regular(journal.directory / (kind + '-passed.log'), MAX_LOG)
    require(len(raw) == value.get('bytes') and sha(raw) == value.get('sha256'), 'LOCAL_CHECK_LOG_CHANGED')
    require(value.get('proof') == proof(kind, raw, journal.data['local_check_contract']), 'LOCAL_CHECK_PROOF_CHANGED')
    commands = [row for row in journal.data['commands'] if row.get('stage') == kind]
    require(len(commands) == 1 and commands[0].get('status') == 'ok'
            and commands[0].get('exit_code') == 0 and commands[0].get('cleanup_status') == 'confirmed'
            and commands[0].get('stdout_sha256') == value['sha256'], 'LOCAL_CHECK_COMMAND_INVALID')
    return value


def require_local_verification(journal, target, env):
    ensure_no_running_process(journal)
    contract = journal.data.get('local_check_contract')
    require(type(contract) is dict and contract.get('app_tests_required') is True,
            'APP_VERIFICATION_CONTRACT_INVALID')
    require_release_scope(journal)
    require(journal.data.get('tests') == 'passed', 'LOCAL_VERIFICATION_NOT_PASSED')
    require_npm_configs(journal)
    require_installed_unchanged(target, env, journal)
    for kind in STAGES:
        require(journal.data.get(kind) == 'passed', 'LOCAL_VERIFICATION_NOT_PASSED')
        evidence(journal, kind)
    require(artifacts(target, journal.data['local_check_contract']) == journal.data.get('build_artifacts'),
            'BUILD_ARTIFACTS_CHANGED')


def verify_and_build(target, env, journal, guard, contract, inputs_sha256):
    ensure_no_running_process(journal)
    require_release_scope(journal)
    require(journal.data.get('local_check_contract') in (None, contract), 'LOCAL_CHECK_CONTRACT_CHANGED')
    require(journal.data.get('verification_inputs_sha256') in (None, inputs_sha256), 'LOCAL_CHECK_INPUTS_CHANGED')
    journal.data.update(local_check_contract=contract, verification_inputs_sha256=inputs_sha256)
    journal.save()
    locked_inputs(target)
    prepare_npm_configs(journal)
    node, npm = executables(env)
    for kind in STAGES:
        guard()
        check_local_output_roots(target)
        require_installed_unchanged(target, env, journal)
        if journal.data.get(kind) == 'passed':
            evidence(journal, kind)
            continue
        require(journal.data.get(kind) == 'not_run' and not any(row.get('stage') == kind
                for row in journal.data['commands']), 'LOCAL_CHECK_NOT_CONFIRMED_NO_AUTOMATIC_RETRY')
        require_npm_configs(journal)
        argv = ([node, *contract['test_commands'][kind]['args']] if kind in TEST_STAGES else
                [sys.executable, '-I', '-B', 'scripts/continuity/render_current_handoff.py', '--check'] if kind == 'handoff' else
                [npm, *npm_config_arguments(journal.directory), 'run', 'build'])
        journal.data[kind] = 'running'
        if kind in TEST_STAGES:
            journal.data['tests'] = 'running'
        journal.data['stage'] = kind
        journal.save()
        print('Kontrollin profiiliteateid ja piltide avaldamist…' if kind in TEST_STAGES else
              'Kontrollin tööüleandmise kooskõla…' if kind == 'handoff' else 'Koostan portaali värskelt…', flush=True)
        child_env = local_environment(env, test=kind in TEST_STAGES, production=kind == 'build')
        # Provider credentials are configured manually for the deployed app.
        # This installer neither validates them nor permits a provider call.
        child_env.pop('GEOAPIFY_API_KEY', None)
        for name in tuple(child_env):
            if name.startswith('SELQIRO_'):
                child_env.pop(name, None)
        # Preparation-only proof output is not an arbitrary Mac write target.
        child_env.pop('SELQIRO_PROFILE_ACCOUNT_CLIENT_PROOF', None)
        child_env.pop('SELQIRO_PUBLIC_PROFILE_MAP_CLIENT_PROOF', None)
        child_env.pop('SELQIRO_BUSINESS_ADDRESS_POINT_CLIENT_PROOF', None)
        child_env.pop('SELQIRO_LISTING_ACCOUNT_CLIENT_PROOF', None)
        child_env.pop('SELQIRO_HORSE_ACCOUNT_CLIENT_PROOF', None)
        child_env.pop('SELQIRO_PROFILE_MARKETPLACE_ACCOUNT_CLIENT_PROOF', None)
        child_env.pop('SELQIRO_SERVICE_ACCOUNT_CLIENT_PROOF', None)
        child_env.pop('SELQIRO_ACCOUNT_JOB_CLIENT_PROOF', None)
        child_env.pop('SELQIRO_OFFER_MESSAGE_INTENT_CLIENT_PROOF', None)
        child_env.pop('SELQIRO_JOBS_CLIENT_PROOF', None)
        child_env.pop('SELQIRO_PERSONAL_JOBS_CLIENT_PROOF', None)
        raw = process(journal, kind, argv, target, child_env,
                      timeout=180 if kind in TEST_STAGES else 60 if kind == 'handoff' else 900, maximum=MAX_LOG)
        parsed = proof(kind, raw, contract)
        path = journal.directory / (kind + '-passed.log')
        with os.fdopen(os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600), 'wb') as out:
            out.write(raw); out.flush(); os.fsync(out.fileno())
        require(regular(path, MAX_LOG) == raw, 'LOCAL_CHECK_LOG_CHANGED')
        journal.data.setdefault('local_checks', {})[kind] = {'status': 'passed', 'bytes': len(raw),
            'sha256': sha(raw), 'proof': parsed, 'inputs_sha256': inputs_sha256, 'verified_at_utc': now()}
        if kind == 'build':
            journal.data['build_artifacts'] = artifacts(target, contract)
        journal.data[kind] = 'passed'
        if kind in TEST_STAGES and all(journal.data.get(stage) == 'passed' for stage in TEST_STAGES):
            journal.data['tests'] = 'passed'
        journal.save()
        require_npm_configs(journal)
        guard()
    require_local_verification(journal, target, env)
