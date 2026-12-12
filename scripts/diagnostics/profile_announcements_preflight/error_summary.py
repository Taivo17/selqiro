"""Pure, bounded transport diagnostics; never an execution receipt or authority.

Only fixed machine codes, status enums, released markers and bounded field shapes
leave this module. Unknown keys, messages and arbitrary values are never exported.
The caller separately retains process completion, byte counts and hashes.
"""
import json
import math
import re

MAX_STREAM_BYTES = 16 * 1024
MAX_STRING = 4096
MAX_NUMBER_CHARS = 64
MAX_DEPTH = 8
MAX_NODES = 128
MAX_ARRAY_ITEMS = 8
MAX_LINES = 64
MAX_ERROR_SHAPES = 16

# Retained from the released pure summarizer. A category describes the reported
# machine code only: it does not establish a database cause or installation state.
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
TRANSPORT_CODES = {
    'ECONNREFUSED': 'connection', 'ECONNRESET': 'connection',
    'ECONNABORTED': 'connection', 'EHOSTUNREACH': 'connection',
    'ENETUNREACH': 'connection', 'EPIPE': 'connection',
    'UND_ERR_SOCKET': 'connection',
    'ENOTFOUND': 'dns', 'EAI_AGAIN': 'dns',
    'ETIMEDOUT': 'timeout', 'ESOCKETTIMEDOUT': 'timeout',
    'UND_ERR_CONNECT_TIMEOUT': 'timeout', 'UND_ERR_HEADERS_TIMEOUT': 'timeout',
    'UND_ERR_BODY_TIMEOUT': 'timeout',
    'CERT_HAS_EXPIRED': 'tls', 'DEPTH_ZERO_SELF_SIGNED_CERT': 'tls',
    'SELF_SIGNED_CERT_IN_CHAIN': 'tls', 'UNABLE_TO_VERIFY_LEAF_SIGNATURE': 'tls',
    'ERR_TLS_CERT_ALTNAME_INVALID': 'tls',
    'PGRST301': 'authentication', 'PGRST302': 'authentication',
    'PGRST303': 'authentication', 'bad_jwt': 'authentication',
    'invalid_jwt': 'authentication', 'invalid_token': 'authentication',
    'invalid_api_key': 'authentication', 'JWT_EXPIRED': 'authentication',
    'TOKEN_EXPIRED': 'authentication',
    'rate_limit_exceeded': 'rate_limit', 'over_request_rate_limit': 'rate_limit',
}
HTTP_CATEGORIES = {401: 'authentication', 403: 'permission', 429: 'rate_limit',
                   **{status: 'upstream_http' for status in range(500, 600)}}
RELEASE_MARKERS = {
    'PROFILE_ANNOUNCEMENTS_EXECUTION_AUTHORITY_REQUIRED': frozenset({'42501'}),
    'PROFILE_ANNOUNCEMENTS_RELEASE_STATE_MISMATCH': frozenset({'55000'}),
}

ERROR_WRAPPERS = ('error', 'errors', 'cause', 'innerError', 'innererror',
                  'originalError', 'exception')
WRAPPERS = ERROR_WRAPPERS + ('data', 'result', 'body', 'response')
CODE_KEYS = ('code', 'errorCode', 'error_code', 'errno')
SQLSTATE_KEYS = ('sqlstate', 'sqlState', 'sql_state', 'SQLSTATE')
STATUS_KEYS = ('status', 'statusCode', 'status_code', 'httpStatus',
               'http_status', 'httpStatusCode', 'http_status_code')
KNOWN_KEYS = frozenset(WRAPPERS + CODE_KEYS + SQLSTATE_KEYS + STATUS_KEYS + (
    'message', 'details', 'hint', 'severity', 'name', 'type', 'title',
    'description', 'error_description', 'isError', 'success', 'ok'))
DIRECT_ERROR_PATHS = frozenset({(), ('body',), ('response',),
                               ('response', 'data'), ('response', 'body')})
STATE = re.compile(r'[0-9A-Z]{5}\Z')
STATE_SUFFIX = re.compile(r'\(SQLSTATE ([0-9A-Z]{5})\)')
STATE_LABEL = re.compile(r'SQLSTATE(?:[ \t]*[:=][ \t]*|[ \t]+)([0-9A-Z]{5})\Z')
HTTP_STATUS = re.compile(r'[1-5][0-9]{2}\Z')
ERROR_PREFIX = re.compile(
    r'^(?:(?:failed to execute (?:sql )?query|failed to run sql query): )?'
    r'(?:ERROR|FATAL):[ \t]*')


class _Rejected(ValueError):
    pass


def _unique(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise _Rejected('duplicate_json_key')
        result[key] = value
    return result


def _constant(_):
    raise _Rejected('invalid_json_number')


def _number(text, floating=False):
    if len(text) > MAX_NUMBER_CHARS:
        raise _Rejected('invalid_json_number')
    number = float(text) if floating else int(text)
    if floating and not math.isfinite(number):
        raise _Rejected('invalid_json_number')
    return number


def _decode_json(text, budget):
    try:
        value = json.loads(text, object_pairs_hook=_unique,
                           parse_constant=_constant, parse_int=_number,
                           parse_float=lambda text: _number(text, True))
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


def _type(value):
    return {dict: 'object', list: 'array', str: 'string', bool: 'boolean',
            int: 'integer', float: 'number', type(None): 'null'}[type(value)]


def _shape(value):
    if isinstance(value, dict):
        known = sorted(set(value) & KNOWN_KEYS)
        return {'root': 'object', 'known_keys': known,
                'known_field_types': {key: _type(value[key]) for key in known},
                'unknown_key_count': len(set(value) - KNOWN_KEYS)}
    if isinstance(value, list):
        return {'root': 'array', 'item_count': len(value)}
    return {'root': 'scalar', 'scalar_type': _type(value)}


def _evidence(stream, path, source):
    # Paths contain only allowlisted field names and bounded array indices.
    return {'stream': stream, 'path': '$' + ''.join(
        '[{}]'.format(item) if type(item) is int else '.' + item for item in path),
        'source': source}


def _code(value, stream, path, explicit_sqlstate, candidates):
    evidence = _evidence(stream, path, 'structured_error_field')
    if explicit_sqlstate:
        if type(value) is not str or not STATE.fullmatch(value):
            raise _Rejected('invalid_sqlstate_field')
        candidates.append(('sqlstate', value, evidence))
    elif value is None:
        return
    elif type(value) is str and value in TRANSPORT_CODES:
        candidates.append(('transport_code', value, evidence))
    elif type(value) is str and STATE.fullmatch(value):
        candidates.append(('sqlstate', value, evidence))
    else:
        # Count unknown identifiers for ambiguity, without retaining their value.
        candidates.append(('unsupported_error_code', None, evidence))


def _status(value, stream, path, candidates):
    if value is None:
        return
    if type(value) is str and HTTP_STATUS.fullmatch(value):
        value = int(value)
    if type(value) is int and 100 <= value < 600:
        if value >= 400:
            candidates.append(('http_status', value,
                               _evidence(stream, path, 'structured_http_status')))
    elif path[-1] != 'status' or type(value) is not str:
        raise _Rejected('invalid_http_status_field')
    # Generic status strings (including "error") are shapes, not machine codes.


def _message(text, stream, path, context, candidates, markers):
    if len(text) > MAX_STRING:
        raise _Rejected('text_line_limit')
    if text in RELEASE_MARKERS:
        markers.append((text, _evidence(stream, path, 'exact_release_marker')))
        return
    # A standalone, explicitly labelled state is accepted only in a known error
    # context. Arbitrary substrings, bare numbers and natural language are not.
    label = STATE_LABEL.fullmatch(text.strip()) if context else None
    if label:
        candidates.append(('sqlstate', label.group(1),
                           _evidence(stream, path, 'explicit_sqlstate_label')))
        return
    prefix = ERROR_PREFIX.match(text)
    if not prefix:
        return
    suffixes = list(STATE_SUFFIX.finditer(text))
    if suffixes and suffixes[-1].end() == len(text):
        for suffix in suffixes:
            candidates.append(('sqlstate', suffix.group(1),
                               _evidence(stream, path, 'postgres_error_text')))
        body = text[prefix.end():suffixes[-1].start()].strip()
    else:
        body = text[prefix.end():].strip()
    if body in RELEASE_MARKERS:
        markers.append((body, _evidence(stream, path, 'postgres_error_marker')))


def _visit(value, stream, path, context, candidates, markers, budget, fields):
    if len(path) > MAX_DEPTH:
        raise _Rejected('json_complexity_limit')
    if path and path[-1] in ERROR_WRAPPERS:
        if len(fields) >= MAX_ERROR_SHAPES:
            raise _Rejected('json_complexity_limit')
        fields.append({**_evidence(stream, path, 'known_error_shape'), **_shape(value)})
    if isinstance(value, dict):
        error_object = context or path in DIRECT_ERROR_PATHS
        if error_object:
            for key in CODE_KEYS + SQLSTATE_KEYS:
                if key in value:
                    _code(value[key], stream, path + (key,), key in SQLSTATE_KEYS, candidates)
            for key in STATUS_KEYS:
                if key in value:
                    _status(value[key], stream, path + (key,), candidates)
            if type(value.get('message')) is str:
                _message(value['message'], stream, path + ('message',), True,
                         candidates, markers)
        for key in WRAPPERS:
            if key in value:
                _visit(value[key], stream, path + (key,), context or key in ERROR_WRAPPERS,
                       candidates, markers, budget, fields)
    elif isinstance(value, list) and context:
        for index, child in enumerate(value):
            _visit(child, stream, path + (index,), True, candidates, markers, budget, fields)
    elif type(value) is str and (context or (path and path[-1] in ('body', 'response'))):
        trimmed = value.strip()
        if trimmed.startswith(('{', '[')):
            # Only known error/transport wrappers may contain serialized JSON.
            decoded = _decode_json(trimmed, budget)
            _visit(decoded, stream, path, context, candidates, markers, budget, fields)
        elif context and value in TRANSPORT_CODES:
            candidates.append(('transport_code', value,
                               _evidence(stream, path, 'exact_error_code_literal')))
        elif context:
            _message(value, stream, path, True, candidates, markers)


def safe_error_summary(buffers, complete):
    """Classify complete stdout/stderr without exporting free-form error data.

    The operation is pure and makes no execution or authorization decision.
    Equal repeated codes are also ambiguous; a failed/ambiguous parse exports no
    partial code, status or marker. Error context is restricted to fixed wrappers.
    """
    safe = {'kind': 'unknown', 'evidence_quality': 'none'}
    result = {'raw_error_exported': False, 'safe_error': safe}
    shapes, candidates, markers, budget, fields = {}, [], [], [0], []
    try:
        if type(buffers) is not dict or set(buffers) != {'stdout', 'stderr'}:
            raise _Rejected('invalid_streams')
        if type(complete) is not dict or set(complete) != set(buffers) or any(
                complete[stream] is not True for stream in buffers):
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
                _visit(value, stream, (), False, candidates, markers, budget, fields)
            else:
                lines = text.splitlines()
                if len(lines) > MAX_LINES:
                    raise _Rejected('text_line_count_limit')
                shapes[stream] = {'format': 'text', 'line_count': len(lines)}
                for line in lines:
                    _message(line, stream, (), False, candidates, markers)
        safe.update(shapes=shapes, known_error_fields=fields,
                    code_candidate_count=len(candidates), marker_candidate_count=len(markers))
        if len(candidates) > 1 or len(markers) > 1:
            raise _Rejected('ambiguous_evidence')
        if candidates:
            kind, value, evidence = candidates[0]
            categories = {'sqlstate': SQLSTATE_CATEGORIES, 'transport_code': TRANSPORT_CODES,
                          'http_status': HTTP_CATEGORIES}
            if kind not in categories:
                raise _Rejected('unsupported_error_code')
            if value not in categories[kind]:
                raise _Rejected('unsupported_sqlstate' if kind == 'sqlstate' else 'unsupported_http_status')
            if markers and (kind != 'sqlstate' or value not in RELEASE_MARKERS[markers[0][0]]):
                raise _Rejected('contradictory_marker_state')
            safe.update(kind=kind, category=categories[kind][value], evidence=evidence,
                        evidence_quality=evidence['source'])
            safe['status' if kind == 'http_status' else 'code'] = value
        elif not markers:
            safe['reason'] = 'unrecognized_error_envelope' if fields else 'no_error_evidence'
        if markers:
            marker, evidence = markers[0]
            safe.update(release_marker=marker, marker_evidence=evidence)
            if not candidates:
                safe.update(kind='release_marker', evidence_quality=evidence['source'])
    except _Rejected as failure:
        safe.clear()
        safe.update(kind='unknown', evidence_quality='none', reason=str(failure),
                    shapes=shapes, known_error_fields=fields,
                    code_candidate_count=len(candidates), marker_candidate_count=len(markers))
    return result
