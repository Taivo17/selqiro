"""Bounded metadata-only atomic SOURCE-claim repair receipts; Python 3.9+. No executor."""
import json
import re

FORMAT = 'selqiro-atomic-source-claim-20261208-v1'
BASE = 'cc2727c82da98020d7c5c61598279ed23ae3aedb27e9d2d157ad718ec481b022'
BEFORE = '123da9d0a1139109891490bd64ec6edbd10dc42ebc8185ca28c6289c30141b73'
AFTER = '6405c9367a681e74b8cd8f82dbfacaaca08e627cfe161518307e09bada15004c'
_KEYS = frozenset({'format','stage','state','recognized','read_only','context_verified',
    'authority_verified','base_fingerprint','target_fingerprint','authority_fingerprint',
    'account_rows_read','account_rows_exported','apply_committed','run_nonce'})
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
    if not report['read_only'] or report['account_rows_read'] or report['account_rows_exported']:
        return False
    ready = report['context_verified'] and report['authority_verified'] and report['base_fingerprint'] == BASE
    state = ('before' if ready and report['target_fingerprint'] == BEFORE else
             'after' if ready and report['target_fingerprint'] == AFTER else 'unknown')
    if report['state'] != state or report['recognized'] is not (state != 'unknown'):
        return False
    if report['apply_committed'] is not (report['stage'] == 'apply'):
        return False
    return report['stage'] == 'preflight' or state == 'after'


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
        raise ValueError('atomic_source_claim_untrusted_contract')
    for key in ('base_fingerprint','authority_fingerprint'):
        if current[key] != original[key]:
            raise ValueError('atomic_source_claim_contract_changed')
    return True
