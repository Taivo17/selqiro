"""Strict metadata receipt adapter. Apply acknowledgement needs independent verify."""
import json
import re

FORMAT = 'selqiro-legacy-storage-policy-20261210-v1'
BASE = '11d941fcb2ca56a3b0427df7c597b921a6a23e1d24b778fde4722f9f91f56967'
BEFORE = '4c67dcba7cbad6d1bd7b2090ad358e0574a8e2df4d45ee012ea9e323a368cd24'
AFTER = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
_KEYS = frozenset(('format','stage','state','run_nonce','recognized','read_only',
    'context_verified','authority_verified','base_fingerprint','target_fingerprint',
    'authority_fingerprint','account_rows_read','account_rows_exported','apply_committed',
    'changed_policy_count'))
_SHA = re.compile(r'^[0-9a-f]{64}$')
_NONCE = re.compile(r'^[0-9a-f]{32}$')


def _pairs(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError('duplicate_json_key')
        result[key] = value
    return result


def _constant(_):
    raise ValueError('non_json_constant')


def _valid(value):
    if type(value) is not dict or frozenset(value) != _KEYS:
        return False
    if value['format'] != FORMAT or value['stage'] not in ('preflight','apply','verify'):
        return False
    if type(value['run_nonce']) is not str or not _NONCE.fullmatch(value['run_nonce']):
        return False
    for key in ('recognized','read_only','context_verified','authority_verified',
                'account_rows_read','account_rows_exported','apply_committed'):
        if type(value[key]) is not bool:
            return False
    for key in ('base_fingerprint','target_fingerprint','authority_fingerprint'):
        if type(value[key]) is not str or not _SHA.fullmatch(value[key]):
            return False
    if value['base_fingerprint'] != BASE or not all(value[k] for k in
            ('recognized','context_verified','authority_verified')):
        return False
    if value['read_only'] is not (value['stage'] != 'apply'):
        return False
    if value['account_rows_read'] or value['account_rows_exported'] or value['apply_committed']:
        return False
    state = {BEFORE: 'before', AFTER: 'after'}.get(value['target_fingerprint'])
    if state is None or value['state'] != state:
        return False
    if value['stage'] in ('apply','verify') and state != 'after':
        return False
    count = value['changed_policy_count']
    return type(count) is int and count in ((0,2) if value['stage']=='apply' else (0,))


def read_result(raw, operation):
    if operation not in ('preflight','apply','verify'):
        raise ValueError('invalid_operation')
    if type(raw) is not bytes or not 1 <= len(raw) <= 8192:
        raise ValueError('invalid_result_size_or_type')
    try:
        envelope = json.loads(raw.decode('utf-8','strict'),object_pairs_hook=_pairs,parse_constant=_constant)
    except (ValueError,UnicodeError,RecursionError) as error:
        raise ValueError('invalid_json_result') from error
    if type(envelope) is not list or len(envelope) != 1 or type(envelope[0]) is not dict or set(envelope[0]) != {'result'}:
        raise ValueError('invalid_result_envelope')
    value = envelope[0]['result']
    if not _valid(value) or value['stage'] != operation:
        raise ValueError('invalid_result_contract')
    return value


def trusted(value, phase=None):
    return phase in (None,'before','after') and _valid(value) and (phase is None or value['state']==phase)


def unchanged_contract(after, before):
    if not trusted(after) or not trusted(before):
        raise ValueError('legacy_storage_policy_untrusted_contract')
    if any(after[k] != before[k] for k in ('base_fingerprint','authority_fingerprint')):
        raise ValueError('legacy_storage_policy_authority_changed')
    if before['state']=='after' and after['state']!='after':
        raise ValueError('legacy_storage_policy_state_regressed')
    return True
