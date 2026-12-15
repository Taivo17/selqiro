"""Offline recovery of an already installed release; never run its workflow.

Inputs stay outside the repository. Only allowlisted hashes, counters and
observations are returned. This verifies recovered evidence, not live services.
"""
import base64
from datetime import datetime
import hashlib
import importlib.util
import io
import json
from pathlib import Path
import re
import runpy
import stat
import subprocess
import sys
import zipfile

BASE = '6f10bd2e1a4e6058451f693d84cb0c373069a8fb'
ARCHIVE_SHA = '0a6b6e0a69de541369cfc23c14a83c7e1dda6465fc57a7a25ed5fc332ccdbc1c'
REPORT_SHA = 'f30c1147a3e2d849bf7922a021ee0fb43d554b81fa40eae7aa1afb39249ad3ee'
DIAGNOSTIC_SHA = '66b995178c9a19f4346b305ecdc937829ab0f6c72591bc95edb6739bad9aaf46'
MANIFEST_SHA = '7ec7040856bcb53bb5e3d5c7d8cbcbff2e7de43f9178ad0e89a541618b8c2b60'
PREFIX = 'selqiro-pildihoolduse-parandus-20261214/'
EMPTY_SHA = hashlib.sha256(b'').hexdigest()
FAMILIES = ('preflight', 'apply', 'verify')


class RecoveryError(ValueError):
    pass


def require(condition, code):
    if not condition:
        raise RecoveryError(code)


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def strict_json(raw):
    def unique(pairs):
        value = {}
        for key, item in pairs:
            require(key not in value, 'DUPLICATE_JSON_KEY')
            value[key] = item
        return value
    return json.loads(raw, object_pairs_hook=unique)


def instant(value):
    result = datetime.fromisoformat(value)
    require(result.utcoffset() is not None, 'TIMESTAMP_WITHOUT_OFFSET')
    return result


def read_pinned(path, expected, maximum):
    require(not path.is_symlink() and path.is_file(), 'INPUT_NOT_REGULAR')
    require(path.stat().st_size <= maximum, 'INPUT_TOO_LARGE')
    raw = path.read_bytes()
    require(sha(raw) == expected, 'INPUT_HASH_MISMATCH')
    return raw


def archive_files(raw):
    require(sha(raw) == ARCHIVE_SHA, 'ARCHIVE_HASH_MISMATCH')
    with zipfile.ZipFile(io.BytesIO(raw)) as archive:
        entries = archive.infolist()
        require(len(entries) == 21 and archive.testzip() is None, 'ARCHIVE_INTEGRITY')
        result = {}
        for entry in entries:
            require(entry.filename.startswith(PREFIX), 'ARCHIVE_PREFIX')
            name = entry.filename[len(PREFIX):]
            require(name and name not in result and not name.startswith('/')
                    and all(part not in ('', '.', '..') for part in name.split('/'))
                    and '\\' not in name and not entry.is_dir(), 'ARCHIVE_PATH')
            require(not stat.S_ISLNK(entry.external_attr >> 16)
                    and entry.file_size <= 2 * 1024 * 1024, 'ARCHIVE_ENTRY_BOUND')
            result[name] = archive.read(entry)
        return result


def verify_copy(released, sealed):
    require(not released.is_symlink() and released.is_dir(), 'RELEASED_DIRECTORY')
    entries = list(released.rglob('*'))
    require(all(not path.is_symlink() for path in entries), 'RELEASED_SYMLINK')
    require({path.relative_to(released).as_posix() for path in entries if path.is_file()}
            == set(sealed), 'RELEASED_FILE_SET')
    for name, raw in sealed.items():
        require((released / name).read_bytes() == raw, 'RELEASED_BYTES_MISMATCH')


def extract_module(apply_sql):
    encoded = re.findall(rb"EXECUTE convert_from\(decode\('([A-Za-z0-9+/=]+)','base64'\),'UTF8'\);changed:=true;",
                         apply_sql)
    require(len(encoded) == 1, 'MODULE_ENVELOPE_COUNT')
    return base64.b64decode(encoded[0], validate=True)


def load_release(repo, archive):
    sealed = archive_files(read_pinned(archive, ARCHIVE_SHA, 128 * 1024))
    released = repo / 'scripts/repairs/photo_cleanup_summary/released'
    verify_copy(released, sealed)
    require(sha(sealed['manifest.json']) == MANIFEST_SHA, 'MANIFEST_HASH_MISMATCH')
    manifest = strict_json(sealed['manifest.json'])
    require(len(manifest['files']) == 19 and manifest['production_commit'] == BASE
            and set(sealed) == set(manifest['files']) | {'manifest.json', 'paranda.py'},
            'MANIFEST_SCOPE')
    for name, expected in manifest['files'].items():
        require(sha(sealed[name]) == expected, 'PAYLOAD_HASH_MISMATCH')
    # This imports only the hash-verified definitions. It does not call main,
    # inspect_platform, Journal, the subprocess transport or any database API.
    bootstrap = runpy.run_path(str(released / 'paranda.py'), run_name='recovery_bootstrap')
    require(bootstrap['MANIFEST_SHA256'] == MANIFEST_SHA and bootstrap['BASE'] == BASE,
            'BOOTSTRAP_BINDING')
    loaded_manifest, payload, _ = bootstrap['load_verified'](released)
    require(loaded_manifest == manifest and all(payload[n] == sealed[n] for n in payload),
            'BOOTSTRAP_LOAD_MISMATCH')
    parser = sys.modules['selqiro_photo_cleanup_summary_parser']
    expected = parser.contract(payload)
    module = extract_module(payload['apply.sql'])
    require(sha(module) == expected['module_sha256'], 'MODULE_HASH_MISMATCH')
    require((repo / 'supabase/releases/photo-cleanup-summary-v1/changes.sql').read_bytes() == module,
            'EXTRACTED_MODULE_MISMATCH')
    helpers = strict_json(payload['reused-helpers.json'])
    require(len(helpers) == 8, 'REUSED_HELPER_SCOPE')
    for name, binding in helpers.items():
        require(binding['commit'] == BASE, 'REUSED_HELPER_COMMIT')
        prior = subprocess.run(['git', '--no-pager', '-C', str(repo), 'show',
                                BASE + ':' + binding['source']], check=True,
                               stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=10).stdout
        require(prior == payload[name] and sha(prior) == binding['sha256'], 'REUSED_HELPER_MISMATCH')
    return {'sealed': sealed, 'payload': payload, 'expected': expected,
            'parser': parser, 'bootstrap': bootstrap, 'manifest': manifest,
            'journal': sys.modules['selqiro_photo_cleanup_summary_journal']}


def audit_commands(report):
    stages = []
    for prefix in ('before', 'guard_01', 'guard_02', 'guard_03', 'guard_04',
                   'guard_05', 'guard_06', 'after'):
        stages.extend(prefix + '_' + kind for kind in ('root', 'branch', 'head', 'origin', 'status'))
        if prefix in ('guard_02', 'guard_04', 'guard_05'):
            stages.append('photo_summary_' + {'guard_02': 'preflight', 'guard_04': 'apply',
                                             'guard_05': 'verify'}[prefix])
    require([row['stage'] for row in report['commands']] == stages, 'COMMAND_SEQUENCE')
    previous = instant(report['started_at_utc'])
    git_outputs = {}
    for row in report['commands']:
        require(row['status'] == 'ok' and row['exit_code'] == 0 and row['error_code'] is None
                and row['cleanup_status'] == 'confirmed', 'COMMAND_NOT_CONFIRMED')
        begin, end = instant(row['started_at_utc']), instant(row['finished_at_utc'])
        require(previous <= begin <= end <= instant(report['finished_at_utc']), 'COMMAND_TIMELINE')
        require(0 <= row['elapsed_seconds'] <= row['timeout_seconds'], 'COMMAND_TIME_BOUND')
        previous = end
        for stream in ('stdout', 'stderr'):
            require(row[stream + '_complete'] is True
                    and 0 <= row[stream + '_bytes'] <= row[stream + '_limit_bytes'], 'COMMAND_STREAM')
        spawn, completion = row['spawn'], row['process_completion']
        require(spawn['new_session_requested'] is True
                and spawn['pid'] == spawn['expected_pgid'] == completion['pid'] == completion['expected_pgid']
                and completion['child_reaped'] is True
                and completion['group_check'] == 'no_live_members_observed'
                and completion['signal'] == 'not_sent' and completion['stream_close'] == 'confirmed'
                and completion['errors'] == []
                and completion['group_live_count'] == completion['group_zombie_count'] == 0,
                'COMMAND_PROCESS_COMPLETION')
        require(len(completion['probes']) == 1, 'COMMAND_PROBE_COUNT')
        probe = completion['probes'][0]
        require(probe['status'] == 'ok' and probe['exit_code'] == 1 and probe['error'] is None
                and probe['cleanup'] == 'confirmed'
                and 0 <= probe['elapsed_seconds'] <= probe['timeout_seconds'] == 1,
                'COMMAND_PROBE')
        for stream in ('stdout', 'stderr'):
            require(probe[stream + '_bytes'] == 0 and probe[stream + '_complete'] is True
                    and probe[stream + '_sha256'] == EMPTY_SHA, 'COMMAND_PROBE_STREAM')
        if row['stage'].startswith('photo_summary_'):
            require(row['stderr_bytes'] == 252 and row['stderr_sha256']
                    == 'c346c441269a63f6397c91d40583faa997a3b2916a0e8b36e039a245a4bde38d',
                    'SQL_STDERR_RECEIPT')
            family = row['stage'].removeprefix('photo_summary_')
            request = next(r for r in report['database_requests'] if r['stage'] == family)
            require(instant(request['started_at_utc']) <= begin <= end
                    <= instant(request['finished_at_utc']), 'SQL_PROCESS_BINDING')
        else:
            require(row['stderr_bytes'] == 0 and row['stderr_sha256'] == EMPTY_SHA, 'GIT_STDERR')
            kind = row['stage'].rsplit('_', 1)[1]
            output = (row['stdout_bytes'], row['stdout_sha256'])
            require(output == git_outputs.setdefault(kind, output), 'GIT_GUARD_OUTPUT_CHANGED')
    require(git_outputs['status'] == (0, EMPTY_SHA), 'GIT_STATUS_NOT_CLEAN')
    for kind, raw in (('head', (BASE + '\n').encode()), ('branch', b'refs/heads/main\n')):
        require(git_outputs[kind] == (len(raw), sha(raw)), 'GIT_BASELINE_MISMATCH')


def audit_report(report, release):
    files, expected = release['payload'], release['expected']
    release['journal'].validate_journal(report, MANIFEST_SHA)
    require(report['status'] == 'database_installed_and_observed' and report['error_code'] is None
            and report['database_verified'] is True and report['observation_complete'] is True,
            'REPORT_NOT_ACCEPTED')
    require(report['scope'] == {'database_write_requested': True, 'database_write_request_limit': 1,
            'storage_actions_requested': False, 'application_changes_requested': False,
            'git_writes_requested': False, 'raw_output_exported': False,
            'automatic_write_retry_allowed': False}, 'REPORT_SCOPE')
    unchanged = {'branch': 'main', 'head': BASE, 'origin_verified': True, 'worktree_clean': True,
                 'status_bytes': 0, 'status_sha256': EMPTY_SHA}
    require(report['local_before'] == report['local_after'] == unchanged, 'LOCAL_STATE_CHANGED')
    require(report['database_binding'] == {'contract_sha256': expected['contract_sha256'],
            'sql_sha256': expected['sql_sha256']}, 'DATABASE_BINDING_CHANGED')
    pin = strict_json(files['cli-pin.json'])
    require(report['cli_pin'] == {'version': pin['version'], 'files': pin['files']}, 'CLI_PIN_CHANGED')
    requests = report['database_requests']
    require([row['stage'] for row in requests] == list(FAMILIES), 'REQUEST_SEQUENCE')
    previous = instant(report['started_at_utc'])
    for request in requests:
        family = request['stage']
        template = files[family + '.sql']
        require(template.count(b'__RUN_NONCE__') == 1, 'SQL_NONCE_COUNT')
        executed = template.replace(b'__RUN_NONCE__', request['run_nonce'].encode('ascii'))
        require(request['template_sha256'] == sha(template)
                and request['executed_sql_sha256'] == sha(executed)
                and request['executed_sql_bytes'] == len(executed), 'EXECUTED_SQL_MISMATCH')
        require(request['read_only'] is (family != 'apply')
                and request['project_ref'] == expected['project_ref']
                and request['status'] == 'response_confirmed', 'REQUEST_NOT_CONFIRMED')
        if family != 'apply':
            require(b'READ ONLY;' in template and template.rstrip().endswith(b'ROLLBACK;'),
                    'READ_ONLY_TRANSACTION')
        begin, end = instant(request['started_at_utc']), instant(request['finished_at_utc'])
        require(previous <= begin <= end <= instant(report['finished_at_utc']), 'REQUEST_TIMELINE')
        previous = end
        # The report retained parsed receipts. Raw CLI serialization was not
        # exported: this checks receipt/schema semantics, not raw stdout hashes.
        raw = json.dumps([{'result': request['response']}], ensure_ascii=False).encode()
        result = release['parser'].parse_response(raw, request['run_nonce'], family, expected)
        require(result['state'] == ('baseline' if family == 'preflight' else 'installed')
                and result['scope'] == {'allowed_actor_count': 3, 'selected_profile_count': 3,
                                       'limit_exceeded': False}, 'RECEIPT_SCOPE_OR_STATE')
        require(result['authorization_tested'] is False and result['gateway_tested'] is False
                and result['storage_actions_performed'] is False, 'RECEIPT_LIMITS')
    intent, applied = report['database_apply_intent'], requests[1]
    require(report['database_apply_count'] == 1
            and intent['contract_sha256'] == expected['contract_sha256']
            and intent['status'] == 'response_confirmed' and intent['response'] == applied['response']
            and applied['response']['changed'] is True
            and applied['response']['catalog']['oid_preserved'] is True
            and instant(requests[0]['finished_at_utc']) <= instant(intent['recorded_at_utc'])
            < instant(applied['started_at_utc']), 'DURABLE_SINGLE_APPLY')
    require(report['result'] == requests[2]['response']
            and instant(requests[2]['finished_at_utc']) <= instant(report['database_verified_at_utc'])
            <= instant(report['finished_at_utc']), 'SEPARATE_READBACK')
    observed = report['result']['observations']
    require(all(row['status'] == 'ok' and row['sqlstate'] is None for row in observed), 'PROFILE_READBACK')
    require([row['elapsed_ms'] for row in observed] == [4347, 121, 1996], 'OBSERVATION_TIMINGS')
    audit_commands(report)
    return {'database_requests': 3, 'apply_requests': 1, 'parsed_receipts': 3,
            'completed_commands': len(report['commands']), 'unchanged_git_inspections': 8,
            'sql_cli_stderr': {'bytes_per_command': 252, 'same_digest': True,
                               'raw_content_recovered': False},
            'unchanged_application_commit': BASE,
            'observations': [{'slot': row['slot'], 'status': row['status'],
                              'elapsed_ms': row['elapsed_ms'],
                              **{key: row['summary'][key] for key in ('pending', 'blocked', 'needs_attention')}}
                             for row in observed]}


def audit_diagnostic(repo, diagnostic, release):
    source = repo / 'scripts/diagnostics/photo_maintenance/parser.py'
    spec = importlib.util.spec_from_file_location('recovery_diagnostic_parser', source)
    parser = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(parser)
    directory = repo / 'supabase/diagnostics/photo-maintenance-20261214'
    sql = (directory / 'diagnostic.sql').read_bytes()
    expected = parser.contract((directory / 'expected-contract.json').read_bytes(), sql)
    require(diagnostic['status'] == 'read_only_diagnostic_captured'
            and diagnostic['request_count'] == 1 and diagnostic['error_code'] is None,
            'BASELINE_DIAGNOSTIC_STATE')
    request = diagnostic['request']
    executed = sql.replace(b'__RUN_NONCE__', request['run_nonce'].encode('ascii'))
    require(sql.count(b'__RUN_NONCE__') == 1 and request['template_sha256'] == sha(sql)
            and request['executed_sql_sha256'] == sha(executed)
            and request['executed_sql_bytes'] == len(executed) and request['read_only'] is True,
            'BASELINE_DIAGNOSTIC_BINDING')
    result = parser.parse_response(json.dumps([{'result': diagnostic['result']}]).encode(),
                                   request['run_nonce'], expected)
    require(result['scope']['definitions_match'] is True
            and result['transaction']['read_only'] is True
            and [(r['status'], r['sqlstate'], r['elapsed_ms']) for r in result['observations']]
            == [('query_canceled', '57014', 7000), ('ok', None, 1281),
                ('query_canceled', '57014', 6999)], 'BASELINE_DIAGNOSTIC_OBSERVATIONS')
    require(release['expected']['basis']['diagnostic_report_sha256'] == DIAGNOSTIC_SHA,
            'BASELINE_REPAIR_BINDING')
    return {'parsed_receipts': 1, 'sql_requests': 1, 'read_only': True,
            'observations': [{'slot': r['slot'], 'status': r['status'], 'sqlstate': r['sqlstate'],
                              'elapsed_ms': r['elapsed_ms']} for r in result['observations']]}


def recover(repo, archive, installed, diagnostic):
    release = load_release(repo, archive)
    report = strict_json(read_pinned(installed, REPORT_SHA, 256 * 1024))
    baseline = strict_json(read_pinned(diagnostic, DIAGNOSTIC_SHA, 128 * 1024))
    summary = {'format': 'selqiro-photo-cleanup-summary-offline-recovery-v1',
               'recovery_date': '2026-12-15',
               'archive_sha256': ARCHIVE_SHA, 'installed_report_sha256': REPORT_SHA,
               'diagnostic_report_sha256': DIAGNOSTIC_SHA, 'manifest_sha256': MANIFEST_SHA,
               'sealed_files': 21, 'manifest_payload_files': 19, 'reused_files_verified_at_base': 8,
               'extracted_module_sha256': release['expected']['module_sha256'],
               'baseline_diagnostic': audit_diagnostic(repo, baseline, release),
               'installed_report': audit_report(report, release),
               'live_operations_performed': False, 'installer_executed': False}
    return release, report, summary
