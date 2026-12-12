"""Pure, bounded CLI diagnostics. Never an apply receipt or an authorization.

Only fixed machine codes, exact released exception markers and fixed shape hints
leave this module. Messages, unknown keys and values are never returned or logged.
The caller keeps command byte counts/hashes and process-completion evidence.
"""
import json
import math
import re

MAX_STREAM_BYTES = 16 * 1024
MAX_STRING = 4096
MAX_DEPTH = 8
MAX_NODES = 128
MAX_ARRAY_ITEMS = 8
MAX_LINES = 64

# Retained from the sealed 20261130 transport.py, not inferred from free text.
SQLSTATE_CATEGORIES = {
    '08000': 'connection', '08001': 'connection', '08003': 'connection',
    '08006': 'connection', '08007': 'connection', '08P01': 'connection',
    '22023': 'invalid_parameter', '25006': 'read_only_transaction',
    '28000': 'authentication', '28P01': 'authentication',
    '42501': 'permission', '42601': 'syntax', '42703': 'undefined_column',
    '42704': 'undefined_object', '42804': 'type_mismatch',
    '42809': 'wrong_object_type', '42846': 'cannot_coerce',
    '42883': 'undefined_function', '42P01': 'undefined_table',
    '42P18': 'indeterminate_type', '55000': 'object_state',
    '55P03': 'lock_unavailable', '57014': 'query_cancelled',
    '57P01': 'server_shutdown', '0A000': 'unsupported_feature',
}

# Exact RAISE EXCEPTION literals and ERRCODEs in the sealed preflight/apply/verify
# SQL. CONTENT_MISMATCH deliberately has two codes in that existing release.
RELEASE_MARKERS = {'LISTING_DETAILS_AFTER_MISMATCH': frozenset({'55000'}), 'LISTING_DETAILS_BASELINE_MISMATCH': frozenset({'55000'}), 'LISTING_DETAILS_PARTIAL_OR_EXISTING_RELEASE': frozenset({'55000'}), 'LISTING_DETAILS_EXECUTION_AUTHORITY_REQUIRED': frozenset({'42501'})}

WRAPPERS = ('error', 'errors', 'cause', 'data', 'result', 'body', 'response')
CODE_KEYS = ('code', 'sqlstate', 'sqlState')
KNOWN_KEYS = frozenset(WRAPPERS + CODE_KEYS + (
    'message', 'details', 'hint', 'severity', 'status', 'statusCode'))
DIRECT_ERROR_PATHS = frozenset({(), ('body',), ('response', 'data'),
                               ('response', 'body')})
STATE = re.compile(r'[0-9A-Z]{5}\Z')
STATE_SUFFIX = re.compile(r'\(SQLSTATE ([0-9A-Z]{5})\)')
ERROR_PREFIX = re.compile(
    r'^(?:(?:failed to execute (?:sql )?query|failed to run sql query): )?'
    r'(?:ERROR|FATAL):[ \t]*')


class _Rejected(ValueError):
    pass


def _unique(pairs):
    value = {}
    for key, item in pairs:
        if key in value:
            raise _Rejected('duplicate_json_key')
        value[key] = item
    return value


def _constant(_):
    raise _Rejected('invalid_json_number')


def _finite(value):
    number = float(value)
    if not math.isfinite(number):
        raise _Rejected('invalid_json_number')
    return number


def _decode_json(text, budget):
    try:
        value = json.loads(text, object_pairs_hook=_unique,
                           parse_constant=_constant, parse_float=_finite)
    except _Rejected:
        raise
    except (ValueError, RecursionError):
        raise _Rejected('invalid_json') from None
    stack = [(value, 0)]
    while stack:
        item, depth = stack.pop()
        budget[0] += 1
        if budget[0] > MAX_NODES or depth > MAX_DEPTH:
            raise _Rejected('json_complexity_limit')
        if isinstance(item, dict):
            if any(len(key) > MAX_STRING for key in item):
                raise _Rejected('json_string_limit')
            stack.extend((child, depth + 1) for child in item.values())
        elif isinstance(item, list):
            if len(item) > MAX_ARRAY_ITEMS:
                raise _Rejected('json_complexity_limit')
            stack.extend((child, depth + 1) for child in item)
        elif isinstance(item, str) and len(item) > MAX_STRING:
            raise _Rejected('json_string_limit')
    return value


def _evidence(stream, path, source):
    # path is built only from fixed wrapper/field names and bounded list indices.
    return {'stream': stream, 'path': '$' + ''.join(
        '[{}]'.format(x) if type(x) is int else '.' + x for x in path),
        'source': source}


def _inspect_message(text, stream, path, codes, markers):
    if len(text) > MAX_STRING:
        raise _Rejected('text_line_limit')
    if text in RELEASE_MARKERS:
        markers.append((text, _evidence(stream, path, 'exact_release_marker')))
        return
    # A quoted sentence or arbitrary substring is not PostgreSQL error evidence.
    prefix = ERROR_PREFIX.match(text)
    if not prefix:
        return
    suffixes = list(STATE_SUFFIX.finditer(text))
    if suffixes and suffixes[-1].end() == len(text):
        for suffix in suffixes:
            codes.append((suffix.group(1), _evidence(
                stream, path, 'postgres_error_text')))
        body = text[prefix.end():suffixes[-1].start()].strip()
    else:
        body = text[prefix.end():].strip()
    if body in RELEASE_MARKERS:
        markers.append((body, _evidence(stream, path, 'postgres_error_marker')))


def _visit(value, stream, path, context, codes, markers, budget):
    if len(path) > MAX_DEPTH:
        raise _Rejected('json_complexity_limit')
    if isinstance(value, dict):
        error_object = context == 'error' or path in DIRECT_ERROR_PATHS
        if error_object:
            for key in CODE_KEYS:
                if key not in value:
                    continue
                code = value[key]
                if type(code) is str and STATE.fullmatch(code):
                    codes.append((code, _evidence(stream, path + (key,),
                                                  'structured_error_field')))
                elif key != 'code':
                    raise _Rejected('invalid_sqlstate_field')
            message = value.get('message')
            if type(message) is str:
                _inspect_message(message, stream, path + ('message',), codes, markers)
        for key in WRAPPERS:
            if key not in value:
                continue
            child = value[key]
            child_context = 'error' if key in ('error', 'errors', 'cause') else (
                'error' if context == 'error' and key == 'data' else 'wrapper')
            _visit(child, stream, path + (key,), child_context,
                   codes, markers, budget)
    elif isinstance(value, list) and context == 'error':
        for index, child in enumerate(value):
            _visit(child, stream, path + (index,), context, codes, markers, budget)
    elif type(value) is str and context == 'error':
        # Some CLI wrappers encode the error object as JSON in the error field.
        # Decode only explicit error/cause locations, never arbitrary messages.
        trimmed = value.strip()
        if trimmed.startswith(('{', '[')):
            _visit(_decode_json(trimmed, budget), stream, path,
                   context, codes, markers, budget)
        else:
            _inspect_message(value, stream, path, codes, markers)


def _shape(value):
    if isinstance(value, dict):
        return {'root': 'object', 'known_keys': sorted(set(value) & KNOWN_KEYS),
                'unknown_key_count': len(set(value) - KNOWN_KEYS)}
    if isinstance(value, list):
        return {'root': 'array', 'item_count': len(value)}
    return {'root': 'scalar'}


def safe_error_summary(buffers, complete):
    """Drop-in diagnostic summarizer for complete stdout/stderr byte buffers.

    It never uses message text as an implicit SQLSTATE. Even equal repeated code
    occurrences are ambiguous. A recognized marker without a code stays a marker;
    its SQLSTATE is never inferred. This pure function performs no I/O.
    """
    safe = {'kind': 'unknown', 'evidence_quality': 'none'}
    result = {'raw_error_exported': False, 'safe_error': safe}
    shapes, codes, markers, budget = {}, [], [], [0]
    try:
        if type(buffers) is not dict or set(buffers) != {'stdout', 'stderr'}:
            raise _Rejected('invalid_streams')
        if type(complete) is not dict or any(complete.get(k) is not True for k in buffers):
            raise _Rejected('incomplete_output')
        for stream in ('stdout', 'stderr'):
            raw = buffers[stream]
            if type(raw) not in (bytes, bytearray):
                raise _Rejected('invalid_stream_type')
            if len(raw) > MAX_STREAM_BYTES:
                raise _Rejected('stream_size_limit')
            try:
                text = bytes(raw).decode('utf-8').strip()
            except UnicodeError:
                raise _Rejected('invalid_utf8') from None
            if not text:
                shapes[stream] = {'format': 'empty'}
            elif text.startswith(('{', '[')):
                value = _decode_json(text, budget)
                shapes[stream] = {'format': 'json', **_shape(value)}
                _visit(value, stream, (), 'wrapper', codes, markers, budget)
            else:
                lines = text.splitlines()
                if len(lines) > MAX_LINES:
                    raise _Rejected('text_line_count_limit')
                shapes[stream] = {'format': 'text', 'line_count': len(lines)}
                for line in lines:
                    _inspect_message(line, stream, (), codes, markers)
        safe['shapes'] = shapes
        safe['code_candidate_count'] = len(codes)
        safe['marker_candidate_count'] = len(markers)
        if len(codes) > 1 or len(markers) > 1:
            raise _Rejected('ambiguous_evidence')
        if codes:
            code, evidence = codes[0]
            if code not in SQLSTATE_CATEGORIES:
                raise _Rejected('unsupported_sqlstate')
            if markers and code not in RELEASE_MARKERS[markers[0][0]]:
                raise _Rejected('contradictory_marker_state')
            safe.update(kind='sqlstate', code=code,
                        category=SQLSTATE_CATEGORIES[code], evidence=evidence,
                        evidence_quality=evidence['source'])
        elif not markers:
            safe['reason'] = 'no_error_evidence'
        if markers:
            marker, evidence = markers[0]
            safe.update(release_marker=marker, marker_evidence=evidence)
            if not codes:
                safe.update(kind='release_marker', evidence_quality=evidence['source'])
    except _Rejected as failure:
        # No partially collected code or marker survives an ambiguous parse.
        safe.clear()
        safe.update(kind='unknown', evidence_quality='none', reason=str(failure),
                    shapes=shapes, code_candidate_count=len(codes),
                    marker_candidate_count=len(markers))
    return result
