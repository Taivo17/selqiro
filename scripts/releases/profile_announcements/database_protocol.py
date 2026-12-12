"""One exact, nonce-bound SQL result; raw CLI output never enters a report."""
import re
from selqiro_profile_announcements_support import require, strict_json

FORMAT = 'selqiro-profile-announcements-release-v1'
CONTRACT_FORMAT = 'selqiro-profile-announcements-release-contract-v1'
FIELDS = {'format', 'run_nonce', 'stage', 'state', 'recognized', 'announcements_verified',
          'media_policy_verified', 'read_only', 'baseline_sha256', 'installed_sha256'}


def contract(raw):
    value = strict_json(raw)
    require(type(value) is dict and value.get('format') == CONTRACT_FORMAT,
            'DATABASE_CONTRACT_INVALID')
    for key in ('baseline_sha256', 'installed_sha256'):
        require(type(value.get(key)) is str and re.fullmatch('[0-9a-f]{64}', value[key]),
                'DATABASE_CONTRACT_HASH_INVALID')
    return {key: value[key] for key in ('format', 'baseline_sha256', 'installed_sha256')}


def parse_response(raw, nonce, stage, expected):
    require(type(raw) is bytes and 0 < len(raw) <= 64 * 1024, 'DATABASE_RESPONSE_BOUND')
    require(type(nonce) is str and re.fullmatch('[0-9a-f]{32}', nonce)
            and stage in ('preflight', 'apply', 'verify'), 'DATABASE_REQUEST_INVALID')
    rows = strict_json(raw)
    require(type(rows) is list and len(rows) == 1 and type(rows[0]) is dict
            and set(rows[0]) == {'result'} and type(rows[0]['result']) is dict,
            'DATABASE_ENVELOPE_NOT_CONFIRMED')
    value = rows[0]['result']
    require(set(value) == FIELDS and value['format'] == FORMAT
            and value['run_nonce'] == nonce and value['stage'] == stage,
            'DATABASE_RUN_NOT_CONFIRMED')
    require(all(type(value[key]) is bool for key in ('recognized', 'announcements_verified',
                'media_policy_verified', 'read_only'))
            and value['read_only'] == (stage != 'apply'), 'DATABASE_RESPONSE_FLAGS_INVALID')
    require(value['baseline_sha256'] == expected['baseline_sha256']
            and (value['installed_sha256'] is None or
                 (type(value['installed_sha256']) is str
                  and re.fullmatch('[0-9a-f]{64}', value['installed_sha256']))),
            'DATABASE_RESPONSE_HASH_MISMATCH')
    state = value['state']
    require(state in ('before', 'after', 'unknown'), 'DATABASE_STATE_INVALID')
    if state == 'after':
        require(value['recognized'] and value['announcements_verified'] and value['media_policy_verified']
                and value['installed_sha256'] == expected['installed_sha256'],
                'DATABASE_INSTALLATION_NOT_CONFIRMED')
    elif state == 'before':
        require(value['recognized'] and not value['announcements_verified']
                and not value['media_policy_verified'] and value['installed_sha256'] is None,
                'DATABASE_BASELINE_NOT_CONFIRMED')
    else:
        require(not value['recognized'], 'DATABASE_UNKNOWN_STATE_INVALID')
    require(stage != 'apply' or state == 'after', 'DATABASE_APPLY_NOT_CONFIRMED')
    return value
