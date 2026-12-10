"""Strict aggregate receipt adapter. Apply acknowledgement needs independent verify."""
import json
import re

FORMAT = 'selqiro-discovery-publication-order-20261210-v1'
BASE = '34afcde8198eaa4de4e6bd61b1416ef9830a003b8d4bf3f32f3f64b0c3945248'
BEFORE = '2dd8491ddbb0a8c12e291aaa5a7a3d758a313856070913d61f3cf451f9d17e46'
AFTER = 'cdd0ff262fe6a65e45285a9f5bebc2d24b92f1a4f855ea026115f310ee3d2eba'
_KEYS = frozenset(('format','stage','state','run_nonce','recognized','read_only',
    'context_verified','authority_verified','base_fingerprint','target_fingerprint',
    'authority_fingerprint','account_rows_read','account_rows_exported','apply_committed',
    'changed_sort_count','offer_rows_read','offer_rows_exported'))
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
                'account_rows_read','account_rows_exported','apply_committed','offer_rows_read','offer_rows_exported'):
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
    if (value['account_rows_read'] or value['account_rows_exported'] or value['apply_committed']
            or not value['offer_rows_read'] or value['offer_rows_exported']):
        return False
    state = {BEFORE: 'before', AFTER: 'after'}.get(value['target_fingerprint'])
    if state is None or value['state'] != state:
        return False
    if value['stage'] in ('apply','verify') and state != 'after':
        return False
    count = value['changed_sort_count']
    return type(count) is int and (0 <= count <= 10000 if value['stage']=='apply' else count == 0)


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
        raise ValueError('discovery_publication_order_untrusted_contract')
    if any(after[k] != before[k] for k in ('base_fingerprint','authority_fingerprint')):
        raise ValueError('discovery_publication_order_authority_changed')
    if before['state']=='after' and after['state']!='after':
        raise ValueError('discovery_publication_order_state_regressed')
    return True
