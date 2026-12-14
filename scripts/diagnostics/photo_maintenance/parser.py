"""Strict finite diagnostic envelope; no raw SQL text or account data is retained."""
import hashlib
import math
import re

from selqiro_my_area_management_support import require, strict_json


def validate(value, schema):
    kind = schema['type']
    if type(kind) is list:
        if value is None and 'null' in kind:
            require('enum' not in schema or None in schema['enum'], 'DIAGNOSTIC_VALUE_NOT_ALLOWED')
            require('const' not in schema or schema['const'] is None, 'DIAGNOSTIC_CONSTANT_INVALID')
            return
        kinds = [item for item in kind if item != 'null']
        require(len(kinds) == 1, 'DIAGNOSTIC_SCHEMA_INVALID')
        kind = kinds[0]
    valid = {'object': type(value) is dict, 'array': type(value) is list,
             'string': type(value) is str, 'integer': type(value) is int,
             'number': type(value) in (int, float), 'boolean': type(value) is bool,
             'null': value is None}
    require(valid.get(kind) is True, 'DIAGNOSTIC_VALUE_TYPE_INVALID')
    if 'enum' in schema:
        require(value in schema['enum'], 'DIAGNOSTIC_VALUE_NOT_ALLOWED')
    if 'const' in schema:
        require(value == schema['const'], 'DIAGNOSTIC_CONSTANT_INVALID')
    if kind == 'object':
        fields = schema['properties']
        require(schema.get('additionalProperties') is False
                and set(value) == set(fields), 'DIAGNOSTIC_FIELDS_INVALID')
        for key in fields:
            validate(value[key], fields[key])
    elif kind == 'array':
        require(schema.get('minItems', 0) <= len(value) <= schema['maxItems'],
                'DIAGNOSTIC_ARRAY_BOUND')
        for item in value:
            validate(item, schema['items'])
    elif kind == 'string':
        require(schema.get('minLength', 0) <= len(value) <= schema.get('maxLength', 256),
                'DIAGNOSTIC_STRING_BOUND')
        if 'pattern' in schema:
            require(re.fullmatch(schema['pattern'], value), 'DIAGNOSTIC_STRING_INVALID')
    elif kind in ('integer', 'number'):
        require(schema.get('minimum', -1e15) <= value <= schema.get('maximum', 1e15)
                and math.isfinite(value), 'DIAGNOSTIC_NUMBER_BOUND')


def contract(raw, sql):
    value = strict_json(raw)
    require(type(value) is dict
            and value.get('format') == 'selqiro-photo-maintenance-diagnostic-contract-v1'
            and value.get('result_format') == 'selqiro-photo-maintenance-diagnostic-v1'
            and value.get('sql_sha256') == hashlib.sha256(sql).hexdigest()
            and value.get('maximum_response_bytes') == 64 * 1024
            and type(value.get('result_schema')) is dict, 'DIAGNOSTIC_CONTRACT_INVALID')
    return value


def parse_response(raw, nonce, expected):
    require(type(raw) is bytes and 0 < len(raw) <= expected['maximum_response_bytes'],
            'DIAGNOSTIC_RESPONSE_BOUND')
    require(type(nonce) is str and re.fullmatch('[0-9a-f]{32}', nonce), 'DIAGNOSTIC_NONCE_INVALID')
    value = strict_json(raw)
    require(type(value) is list and len(value) == 1 and type(value[0]) is dict
            and set(value[0]) == {'result'} and type(value[0]['result']) is dict,
            'DIAGNOSTIC_ENVELOPE_INVALID')
    result = value[0]['result']
    validate(result, expected['result_schema'])
    require(result['run_nonce'] == nonce and result['format'] == expected['result_format'],
            'DIAGNOSTIC_REQUEST_MISMATCH')
    validate_observations(result, expected)
    return result


def validate_observations(result, expected):
    """A captured error is useful evidence; a contradictory success is not."""
    scope, settings, catalog = result['scope'], result['settings'], result['catalog']
    allowed, selected = scope['allowed_actor_count'], scope['selected_profile_count']
    require(allowed <= 4 and selected <= min(allowed, 3)
            and scope['limit_exceeded'] == (allowed > 3), 'DIAGNOSTIC_SCOPE_INCONSISTENT')
    require([row['slot'] for row in result['observations']] == [1, 2, 3],
            'DIAGNOSTIC_SLOTS_INCONSISTENT')
    metadata = settings['metadata_status']
    require((metadata == 'ok' and settings['metadata_sqlstate'] is None)
            or (metadata == 'error' and settings['metadata_sqlstate'] is not None)
            or (metadata == 'query_canceled' and settings['metadata_sqlstate'] == '57014'),
            'DIAGNOSTIC_METADATA_INCONSISTENT')
    signatures = [row['signature'] for row in catalog['functions']]
    names = [row['name'] for row in catalog['views']]
    require(len(signatures) == len(set(signatures)) and len(names) == len(set(names)),
            'DIAGNOSTIC_DUPLICATE_CATALOG_ENTRY')
    if metadata == 'ok':
        require(result['transaction']['observer_is_postgres'] is True,
                'DIAGNOSTIC_OBSERVER_INCONSISTENT')
        require(set(signatures) == {row['signature'] for row in expected['functions']}
                and set(names) == {row['name'] for row in expected['views']},
                'DIAGNOSTIC_CATALOG_INCOMPLETE')
        require(scope['definitions_match'] == all(row['definition_matches']
                for row in catalog['functions'] + catalog['views']),
                'DIAGNOSTIC_DEFINITIONS_INCONSISTENT')
    ready = (metadata == 'ok' and scope['definitions_match'] and not scope['limit_exceeded']
             and all(value is True for value in result['target'].values())
             and all(value is True for value in settings['hosted'].values()))
    for row in result['observations']:
        status = row['status']
        if not ready:
            require(status == 'skipped', 'DIAGNOSTIC_UNEXPECTED_EXECUTION')
        elif row['slot'] > selected:
            require(status == 'not_selected', 'DIAGNOSTIC_UNSELECTED_EXECUTION')
        else:
            require(status in ('ok', 'error', 'query_canceled'), 'DIAGNOSTIC_OBSERVATION_MISSING')
        if status == 'ok':
            require(row['summary'] is not None and row['sqlstate'] is None,
                    'DIAGNOSTIC_SUCCESS_INCONSISTENT')
        elif status in ('error', 'query_canceled'):
            require(row['summary'] is None and row['sqlstate'] is not None
                    and (status != 'query_canceled' or row['sqlstate'] == '57014'),
                    'DIAGNOSTIC_ERROR_INCONSISTENT')
        else:
            require(row['summary'] is None and row['sqlstate'] is None and row['elapsed_ms'] == 0,
                    'DIAGNOSTIC_SKIPPED_INCONSISTENT')
