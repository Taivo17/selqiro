"""Finite repair protocol; raw output and account identifiers are never exported."""
import hashlib
import json
import math
import re

from selqiro_my_area_management_support import require, strict_json


def validate(value, schema):
    if 'anyOf' in schema:
        choices = schema['anyOf']
        require(set(schema) == {'anyOf'} and type(choices) is list and len(choices) == 2
                and choices[1] == {'type': 'null'}, 'SUMMARY_SCHEMA_INVALID')
        validate(value, choices[1] if value is None else choices[0])
        return
    kind = schema['type']
    if type(kind) is list:
        if value is None and 'null' in kind:
            require('enum' not in schema or None in schema['enum'], 'SUMMARY_VALUE_NOT_ALLOWED')
            require('const' not in schema or schema['const'] is None, 'SUMMARY_CONSTANT_INVALID')
            return
        kinds = [item for item in kind if item != 'null']
        require(len(kinds) == 1, 'SUMMARY_SCHEMA_INVALID')
        kind = kinds[0]
    valid = {'object': type(value) is dict, 'array': type(value) is list,
             'string': type(value) is str, 'integer': type(value) is int,
             'number': type(value) in (int, float), 'boolean': type(value) is bool,
             'null': value is None}
    require(valid.get(kind) is True, 'SUMMARY_VALUE_TYPE_INVALID')
    if 'enum' in schema:
        require(value in schema['enum'], 'SUMMARY_VALUE_NOT_ALLOWED')
    if 'const' in schema:
        require(value == schema['const'], 'SUMMARY_CONSTANT_INVALID')
    if kind == 'object':
        fields = schema['properties']
        require(schema.get('additionalProperties') is False
                and set(value) == set(fields), 'SUMMARY_FIELDS_INVALID')
        for key in fields:
            validate(value[key], fields[key])
    elif kind == 'array':
        require(schema.get('minItems', 0) <= len(value) <= schema['maxItems'],
                'SUMMARY_ARRAY_BOUND')
        for item in value:
            validate(item, schema['items'])
    elif kind == 'string':
        require(schema.get('minLength', 0) <= len(value) <= schema.get('maxLength', 256),
                'SUMMARY_STRING_BOUND')
        if 'pattern' in schema:
            require(re.fullmatch(schema['pattern'], value), 'SUMMARY_STRING_INVALID')
    elif kind in ('integer', 'number'):
        require(schema.get('minimum', -1e15) <= value <= schema.get('maximum', 1e15)
                and math.isfinite(value), 'SUMMARY_NUMBER_BOUND')


def contract(files):
    value = strict_json(files['expected-contract.json'])
    require(type(value) is dict
            and value.get('format') == 'selqiro-photo-cleanup-summary-contract-v1'
            and value.get('result_format') == 'selqiro-photo-cleanup-summary-install-v1'
            and value.get('maximum_response_bytes') == 65536
            and type(value.get('contract_sha256')) is str
            and re.fullmatch('[0-9a-f]{64}', value['contract_sha256'])
            and type(value.get('result_schema')) is dict
            and type(value.get('sql_sha256')) is dict, 'SUMMARY_CONTRACT_INVALID')
    for name in ('preflight.sql', 'apply.sql', 'verify.sql'):
        require(value['sql_sha256'].get(name) == hashlib.sha256(files[name]).hexdigest(),
                'SUMMARY_SQL_CONTRACT_CHANGED')
    return value


def parse_response(raw, nonce, family, expected):
    require(type(raw) is bytes and 0 < len(raw) <= expected['maximum_response_bytes'],
            'SUMMARY_RESPONSE_BOUND')
    require(type(nonce) is str and re.fullmatch('[0-9a-f]{32}', nonce)
            and family in ('preflight', 'apply', 'verify'), 'SUMMARY_REQUEST_INVALID')
    value = strict_json(raw)
    require(type(value) is list and len(value) == 1 and type(value[0]) is dict
            and set(value[0]) == {'result'} and type(value[0]['result']) is dict,
            'SUMMARY_ENVELOPE_INVALID')
    result = value[0]['result']
    validate(result, expected['result_schema'])
    require(result['run_nonce'] == nonce and result['query_family'] == family
            and result['format'] == expected['result_format']
            and result['contract_sha256'] == expected['contract_sha256'],
            'SUMMARY_RESPONSE_REQUEST_MISMATCH')
    scope, catalog = result['scope'], result['catalog']
    allowed, selected = scope['allowed_actor_count'], scope['selected_profile_count']
    require(selected <= min(allowed, 3) and scope['limit_exceeded'] == (allowed > 3),
            'SUMMARY_SCOPE_INCONSISTENT')
    require([row['slot'] for row in result['observations']] == [1, 2, 3],
            'SUMMARY_SLOTS_INCONSISTENT')
    state = result['state']
    if state in ('baseline', 'installed'):
        require(all(value is True for value in result['target'].values())
                and all(value is True for value in result['database'].values())
                and catalog['retained_matches'] is True
                and catalog['summary_owner_acl_matches'] is True
                and catalog['summary_matches'] == state
                and result['error_sqlstate'] is None, 'SUMMARY_STATE_INCONSISTENT')
        declaration = expected['before' if state == 'baseline' else 'after']
        configuration_hash = hashlib.sha256(json.dumps(declaration['configuration'],
            ensure_ascii=False).encode()).hexdigest()
        require(catalog['summary_body_sha256'] == declaration['body_sha256']
                and catalog['summary_configuration_sha256'] == configuration_hash
                and catalog['retained_catalog_sha256'] == expected['retained_catalog_sha256'],
                'SUMMARY_BODY_HASH_INCONSISTENT')
    if family != 'apply':
        require(result['changed'] is None and catalog['oid_preserved'] is None,
                'SUMMARY_READ_MUTATION_INCONSISTENT')
    elif result['changed'] is True:
        require(state == 'installed' and catalog['oid_preserved'] is True,
                'SUMMARY_APPLY_INCONSISTENT')
    ready = state == 'installed' and not scope['limit_exceeded']
    for row in result['observations']:
        status = row['status']
        if family != 'verify':
            require(status == 'not_requested', 'SUMMARY_UNREQUESTED_OBSERVATION')
        elif not ready:
            require(status == 'skipped', 'SUMMARY_UNEXPECTED_OBSERVATION')
        elif row['slot'] > selected:
            require(status == 'not_selected', 'SUMMARY_UNSELECTED_OBSERVATION')
        else:
            require(status in ('ok', 'error', 'query_canceled'), 'SUMMARY_OBSERVATION_MISSING')
        if status == 'ok':
            require(row['summary'] is not None and row['sqlstate'] is None,
                    'SUMMARY_SUCCESS_INCONSISTENT')
        elif status in ('error', 'query_canceled'):
            require(row['summary'] is None and row['sqlstate'] is not None
                    and (status != 'query_canceled' or row['sqlstate'] == '57014'),
                    'SUMMARY_ERROR_INCONSISTENT')
        else:
            require(row['summary'] is None and row['sqlstate'] is None and row['elapsed_ms'] == 0,
                    'SUMMARY_SKIPPED_INCONSISTENT')
    return result


