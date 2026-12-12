"""Only a single exact diagnostic row is exported; it is never an apply receipt."""
import hashlib
import re

from selqiro_announcement_diagnostic_support import require, parse_json

SHA = re.compile(r'[0-9a-f]{64}\Z')
STATE = re.compile(r'[0-9A-Z]{5}\Z')
CONTRACT_FORMAT = 'selqiro-profile-announcements-preflight-diagnostic-contract-v1'
RESULT_FORMAT = 'selqiro-profile-announcements-preflight-diagnostic-v1'
RESULT_KEYS = {'format', 'run_nonce', 'read_only', 'source', 'expected',
               'authority_checks', 'authority', 'observation', 'catalog_state'}


def load_contract(raw, sql):
    value = parse_json(raw, 16384, 'DIAGNOSTIC_CONTRACT_INVALID')
    require(type(value) is dict and value.get('format') == CONTRACT_FORMAT
            and value.get('result_format') == RESULT_FORMAT
            and set(value.get('result_keys', [])) == RESULT_KEYS
            and value.get('output_max_bytes') == 16384
            and value.get('sql_sha256') == hashlib.sha256(sql).hexdigest()
            and value.get('sql_bytes') == len(sql), 'DIAGNOSTIC_CONTRACT_INVALID')
    require(type(value.get('source')) is dict
            and set(value['source']) == {'manifest_sha256', 'preflight_sha256', 'authority_sha256', 'observation_sha256'}
            and all(type(v) is str and SHA.fullmatch(v) for v in value['source'].values()),
            'DIAGNOSTIC_SOURCE_PINS_INVALID')
    require(type(value.get('expected')) is dict
            and set(value['expected']) == {'baseline_sha256', 'installed_sha256'}
            and all(type(v) is str and SHA.fullmatch(v) for v in value['expected'].values()),
            'DIAGNOSTIC_CATALOG_PINS_INVALID')
    require(type(value.get('authority_checks')) is list and len(value['authority_checks']) == 16
            and len(set(value['authority_checks'])) == 16
            and all(type(v) is str and re.fullmatch('[a-z0-9_]{1,60}', v) for v in value['authority_checks']),
            'DIAGNOSTIC_CHECK_NAMES_INVALID')
    require(value.get('markers') == {'PROFILE_ANNOUNCEMENTS_EXECUTION_AUTHORITY_REQUIRED': '42501',
                                    'PROFILE_ANNOUNCEMENTS_RELEASE_STATE_MISMATCH': '55000'},
            'DIAGNOSTIC_MARKERS_INVALID')
    return value


def check_outcome(value, fields, contract):
    require(type(value) is dict and set(value) == fields and type(value['ok']) is bool,
            'DIAGNOSTIC_OUTCOME_INVALID')
    sqlstate, marker = value['sqlstate'], value['marker']
    require((sqlstate is None or type(sqlstate) is str and STATE.fullmatch(sqlstate))
            and (marker is None or marker in contract['markers']), 'DIAGNOSTIC_SQL_ERROR_INVALID')
    require(not value['ok'] or sqlstate is None and marker is None, 'DIAGNOSTIC_OUTCOME_CONTRADICTORY')
    require(value['ok'] or sqlstate is not None, 'DIAGNOSTIC_FAILURE_STATE_REQUIRED')
    require(marker is None or contract['markers'][marker] == sqlstate, 'DIAGNOSTIC_MARKER_CONTRADICTORY')


def parse_response(raw, nonce, contract):
    require(type(nonce) is str and re.fullmatch('[0-9a-f]{32}', nonce), 'DIAGNOSTIC_NONCE_INVALID')
    rows = parse_json(raw, contract['output_max_bytes'], 'DIAGNOSTIC_RESPONSE_INVALID')
    require(type(rows) is list and len(rows) == 1 and type(rows[0]) is dict
            and set(rows[0]) == {'result'} and type(rows[0]['result']) is dict,
            'DIAGNOSTIC_ENVELOPE_INVALID')
    value = rows[0]['result']
    require(set(value) == RESULT_KEYS and value['format'] == RESULT_FORMAT
            and value['run_nonce'] == nonce and value['read_only'] is True
            and value['source'] == contract['source'] and value['expected'] == contract['expected'],
            'DIAGNOSTIC_RECEIPT_NOT_BOUND')
    checks = value['authority_checks']
    require(type(checks) is list and len(checks) == 16, 'DIAGNOSTIC_CHECKS_INVALID')
    for row, name in zip(checks, contract['authority_checks']):
        require(type(row) is dict and set(row) == {'name', 'value', 'sqlstate'} and row['name'] == name,
                'DIAGNOSTIC_CHECK_NAME_INVALID')
        require((type(row['value']) is bool and row['sqlstate'] is None)
                or (row['value'] is None and type(row['sqlstate']) is str and STATE.fullmatch(row['sqlstate'])),
                'DIAGNOSTIC_CHECK_VALUE_INVALID')
    check_outcome(value['authority'], {'ok', 'sqlstate', 'marker'}, contract)
    observation = value['observation']
    check_outcome(observation, {'ok', 'sqlstate', 'marker', 'value'}, contract)
    observed = observation['value']
    if observation['ok']:
        require(type(observed) is dict and set(observed) == {'baseline', 'installed', 'absent', 'namespace_occupied'}
                and all(type(observed[k]) is str and SHA.fullmatch(observed[k]) for k in ('baseline', 'installed'))
                and all(type(observed[k]) is bool for k in ('absent', 'namespace_occupied')),
                'DIAGNOSTIC_OBSERVATION_INVALID')
        matching = observed['baseline'] == contract['expected']['baseline_sha256']
        expected_state = ('before' if matching and observed['absent'] and not observed['namespace_occupied']
                          else 'after' if matching and observed['installed'] == contract['expected']['installed_sha256']
                          else 'unknown')
        require(value['catalog_state'] == expected_state, 'DIAGNOSTIC_STATE_CONTRADICTORY')
    else:
        require(observed is None and value['catalog_state'] is None, 'DIAGNOSTIC_FAILED_OBSERVATION_INVALID')
    return value


def summarize(value):
    return {'checks_false': [row['name'] for row in value['authority_checks'] if row['value'] is False],
            'checks_unconfirmed': [row['name'] for row in value['authority_checks'] if row['value'] is None],
            'authority_sqlstate': value['authority']['sqlstate'],
            'observation_sqlstate': value['observation']['sqlstate'],
            'catalog_state': value['catalog_state'],
            'diagnostic_only': True, 'installation_performed': False, 'continuation_authorized_by_result': False}
