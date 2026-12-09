"""Strict metadata-only receipts for the bounded table privilege repair.

The SQL guard pins actual observed table/default grants, column ACLs, RLS and
policies. Target hashes bind the whole fresh catalog; authority hashes omit
only the exact removed table/default ACL tuples. No fixed live catalog hash
is guessed. Provider-managed supabase_admin defaults are preserved.
"""
import json
import re

FORMAT = 'selqiro-table-privilege-repair-v1'
BASE = 'd0925221282770cb8f8452d9f7adf1aae1789afbc30986b8ca89072a14af4340'
_KEYS = frozenset({'format','stage','state','recognized','read_only','context_verified',
    'authority_verified','base_fingerprint','target_fingerprint','authority_fingerprint',
    'account_rows_read','account_rows_exported','apply_committed','run_nonce','provider_managed_defaults'})
_SHA = re.compile(r'^[0-9a-f]{64}$')
_NONCE = re.compile(r'^[0-9a-f]{32}$')


def _pairs(pairs):
    value = {}
    for key, item in pairs:
        if key in value:
            raise ValueError('duplicate_json_key')
        value[key] = item
    return value


def _constant(_):
    raise ValueError('non_json_constant')


def _valid(report):
    if type(report) is not dict or frozenset(report) != _KEYS:
        return False
    if report['format'] != FORMAT or report['stage'] not in ('preflight','apply','verify'):
        return False
    if type(report['run_nonce']) is not str or not _NONCE.fullmatch(report['run_nonce']):
        return False
    for key in ('recognized','read_only','context_verified','authority_verified',
                'account_rows_read','account_rows_exported','apply_committed'):
        if type(report[key]) is not bool:
            return False
    for key in ('base_fingerprint','target_fingerprint','authority_fingerprint'):
        if type(report[key]) is not str or not _SHA.fullmatch(report[key]):
            return False
    if report['read_only'] is not (report['stage'] != 'apply') or report['account_rows_read'] or report['account_rows_exported']:
        return False
    ready = report['context_verified'] and report['authority_verified'] and report['base_fingerprint'] == BASE
    if not ready or report['state'] not in ('before','after') or report['recognized'] is not True:
        return False
    if report['provider_managed_defaults'] != 'unchanged':
        return False
    if report['apply_committed'] is not (report['stage'] == 'apply'):
        return False
    return report['stage'] == 'preflight' or report['state'] == 'after'


def read_result(raw, stage):
    if stage not in ('preflight','apply','verify'):
        raise ValueError('invalid_stage')
    if type(raw) is not bytes or not 1 <= len(raw) <= 8192:
        raise ValueError('invalid_result_size_or_type')
    try:
        envelope = json.loads(raw.decode('utf-8','strict'),object_pairs_hook=_pairs,parse_constant=_constant)
    except (ValueError,UnicodeError,RecursionError) as error:
        raise ValueError('invalid_json_result') from error
    if type(envelope) is not list or len(envelope) != 1 or type(envelope[0]) is not dict or set(envelope[0]) != {'result'}:
        raise ValueError('invalid_result_envelope')
    report = envelope[0]['result']
    if not _valid(report) or report['stage'] != stage:
        raise ValueError('invalid_result_contract')
    return report


def trusted(report, state=None):
    return state in (None,'before','after') and _valid(report) and report['recognized'] and (state is None or report['state'] == state)


def unchanged_contract(current, original):
    if not trusted(current) or not trusted(original):
        raise ValueError('table_privilege_repair_untrusted_contract')
    keys = ['base_fingerprint','authority_fingerprint']
    if current['state'] == original['state']:
        keys.append('target_fingerprint')
    for key in keys:
        if current[key] != original[key]:
            raise ValueError('table_privilege_repair_contract_changed')
    return True
