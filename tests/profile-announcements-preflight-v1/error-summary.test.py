"""Pure local tests: no CLI, network, database or saved-user payloads."""
import copy
import importlib.util
import json
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / 'scripts/diagnostics/profile_announcements_preflight/error_summary.py'
SPEC = importlib.util.spec_from_file_location('announcement_diagnostic_error_summary_test', SOURCE)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)
CANARY = 'PRIVATE_CANARY_TOKEN_URL_OWNER_6789'


def summarize(stdout=b'', stderr=b'', complete=None):
    if not isinstance(stdout, (bytes, bytearray)):
        stdout = json.dumps(stdout).encode()
    if not isinstance(stderr, (bytes, bytearray)):
        stderr = json.dumps(stderr).encode()
    return MODULE.safe_error_summary({'stdout': stdout, 'stderr': stderr}, complete or {
        'stdout': True, 'stderr': True})


class SafeErrorSummaryTests(unittest.TestCase):
    def unknown(self, result, reason=None):
        self.assertIs(result['raw_error_exported'], False)
        safe = result['safe_error']
        self.assertEqual(safe['kind'], 'unknown')
        self.assertEqual(safe['evidence_quality'], 'none')
        for key in ('code', 'status', 'release_marker', 'evidence', 'marker_evidence'):
            self.assertNotIn(key, safe)
        if reason:
            self.assertEqual(safe['reason'], reason)
        self.assertNotIn(CANARY, json.dumps(result))
        return safe

    def test_explicit_sqlstate_aliases_and_nested_error_wrappers(self):
        for key in MODULE.SQLSTATE_KEYS:
            with self.subTest(key=key):
                safe = summarize({'response': {'data': {'error': {key: '42501', 'message': CANARY}}}})['safe_error']
                self.assertEqual((safe['kind'], safe['code'], safe['category']), ('sqlstate', '42501', 'permission'))
                self.assertEqual(safe['evidence']['path'], '$.response.data.error.' + key)
                self.assertNotIn(CANARY, json.dumps(safe))
        for wrapper in MODULE.ERROR_WRAPPERS:
            with self.subTest(wrapper=wrapper):
                safe = summarize({'result': {wrapper: {'errorCode': 'ECONNRESET'}}})['safe_error']
                self.assertEqual((safe['kind'], safe['category']), ('transport_code', 'connection'))

    def test_exact_known_transport_codes_only(self):
        for code, category in MODULE.TRANSPORT_CODES.items():
            with self.subTest(code=code):
                safe = summarize({'error': {'code': code}})['safe_error']
                self.assertEqual((safe['kind'], safe['code'], safe['category']), ('transport_code', code, category))
        self.assertEqual(summarize({'error': 'EAI_AGAIN'})['safe_error']['category'], 'dns')
        for text in ('connection refused', 'network timeout', 'Unauthorized', 'ECONNRESET ' + CANARY, '42501'):
            with self.subTest(text=text):
                self.unknown(summarize({'error': text}), 'unrecognized_error_envelope')
        self.unknown(summarize({'error': {'code': CANARY}}), 'unsupported_error_code')

    def test_http_statuses_require_known_error_fields_and_fixed_enums(self):
        for status, category in MODULE.HTTP_CATEGORIES.items():
            with self.subTest(status=status):
                safe = summarize({'response': {'status': status, 'body': {'error': CANARY}}})['safe_error']
                self.assertEqual((safe['kind'], safe['status'], safe['category']), ('http_status', status, category))
                self.assertNotIn(CANARY, json.dumps(safe))
        for key in MODULE.STATUS_KEYS:
            safe = summarize({'error': {key: '403'}})['safe_error']
            self.assertEqual((safe['kind'], safe['status']), ('http_status', 403))
        self.unknown(summarize({'error': {'statusCode': 404}}), 'unsupported_http_status')
        for value in (True, 401.0, '401 Unauthorized', {}, 999):
            with self.subTest(value=value):
                self.unknown(summarize({'error': {'httpStatus': value}}), 'invalid_http_status_field')
        self.unknown(summarize({'data': {'status': 403}}), 'no_error_evidence')
        self.unknown(summarize({'error': {'message': 'HTTP 403 ' + CANARY}}), 'unrecognized_error_envelope')

    def test_serialized_known_error_and_response_body_json(self):
        safe = summarize({'error': json.dumps({'cause': {'errno': 'ETIMEDOUT', 'message': CANARY}})})['safe_error']
        self.assertEqual((safe['kind'], safe['category']), ('transport_code', 'timeout'))
        self.assertEqual(safe['evidence']['path'], '$.error.cause.errno')
        safe = summarize({'response': {'body': json.dumps({'error': {'status_code': 429}})}})['safe_error']
        self.assertEqual((safe['kind'], safe['status']), ('http_status', 429))
        self.unknown(summarize({'message': json.dumps({'code': '42501'})}), 'no_error_evidence')

    def test_explicit_labels_never_guess_from_free_text_or_unknown_context(self):
        for label in ('SQLSTATE: 42501', 'SQLSTATE=42501', 'SQLSTATE 42501'):
            safe = summarize({'error': {'message': label}})['safe_error']
            self.assertEqual((safe['kind'], safe['code']), ('sqlstate', '42501'))
        safe = summarize(stderr=b'failed to execute sql query: ERROR: private text (SQLSTATE 42601)')['safe_error']
        self.assertEqual((safe['kind'], safe['category']), ('sqlstate', 'syntax'))
        for data in ({CANARY: {'code': '42501'}}, {'data': [{'code': '42501'}]},
                     {'error': {'details': 'SQLSTATE: 42501'}}, {'message': 'a quote says SQLSTATE: 42501'}):
            self.unknown(summarize(data))
        self.unknown(summarize(stderr=b'SQLSTATE: 42501'), 'no_error_evidence')
        self.unknown(summarize({'error': {'SQLSTATE': 'private'}}), 'invalid_sqlstate_field')
        self.unknown(summarize({'error': {'sqlstate': 'ZZZZZ'}}), 'unsupported_sqlstate')

    def test_opaque_283_byte_error_exports_shapes_without_keys_or_values(self):
        payload = {'error': CANARY, CANARY + '_unknown_key': 'x'}
        raw = json.dumps(payload, separators=(',', ':')).encode()
        raw += b' ' * (283 - len(raw))
        self.assertEqual(len(raw), 283)
        result = summarize(raw)
        safe = self.unknown(result, 'unrecognized_error_envelope')
        self.assertEqual(safe['shapes']['stdout']['known_field_types'], {'error': 'string'})
        self.assertEqual(safe['shapes']['stdout']['unknown_key_count'], 1)
        self.assertEqual(safe['known_error_fields'][0]['scalar_type'], 'string')
        nested = summarize({'error': {'message': CANARY, 'details': {'secret': CANARY}, CANARY: True}})
        shape = self.unknown(nested)['known_error_fields'][0]
        self.assertEqual(shape['known_field_types'], {'details': 'object', 'message': 'string'})
        self.assertEqual(shape['unknown_key_count'], 1)

    def test_duplicate_keys_reject_even_unknown_and_encoded_fields(self):
        for raw in (b'{"error":{"code":"42501","code":"42601"}}',
                    b'{"error":{"code":"42501"},"secret":1,"secret":2}',
                    json.dumps({'error': '{"code":"42501","code":"42501"}'}).encode()):
            with self.subTest(raw=raw):
                self.unknown(summarize(raw), 'duplicate_json_key')

    def test_incomplete_streams_or_json_discard_any_partial_evidence(self):
        for complete in ({'stdout': False, 'stderr': True}, {'stdout': True},
                         {'stdout': True, 'stderr': True, 'extra': True},
                         {'stdout': 1, 'stderr': True}):
            self.unknown(summarize({'code': '42501'}, complete=complete), 'incomplete_output')
        for raw in (b'{"error":{"code":"42501"}', b'{"code":"42501"} trailing',
                    b'{', b'[', b'{"error":"unfinished', b'{"error":{}}\n{"code":"42501"}'):
            self.unknown(summarize(raw), 'invalid_json')
        self.unknown(summarize({'code': '42501'}, stderr=b'{'), 'invalid_json')

    def test_repeated_and_contradictory_codes_fail_closed_across_all_families(self):
        payloads = [
            {'error': {'code': '42501', 'sqlstate': '42501'}},
            {'error': {'code': '42501', 'sqlstate': '42601'}},
            {'error': {'code': 'ECONNRESET', 'status': 401}},
            {'error': {'status': 401, 'statusCode': 403}},
            {'error': {'code': '42501', 'errorCode': CANARY}},
            {'errors': [{'code': 'ETIMEDOUT'}, {'code': 'ETIMEDOUT'}]},
        ]
        for payload in payloads:
            self.unknown(summarize(payload), 'ambiguous_evidence')
        self.unknown(summarize({'code': '42501'}, {'code': '42601'}), 'ambiguous_evidence')
        self.unknown(summarize({'error': 'ERROR: failed (SQLSTATE 42501) (SQLSTATE 42601)'}), 'ambiguous_evidence')

    def test_exact_released_markers_remain_only_diagnostics(self):
        marker = 'PROFILE_ANNOUNCEMENTS_EXECUTION_AUTHORITY_REQUIRED'
        safe = summarize({'error': {'code': '42501', 'message': marker}})['safe_error']
        self.assertEqual((safe['kind'], safe['release_marker']), ('sqlstate', marker))
        self.assertEqual(summarize({'error': marker})['safe_error']['kind'], 'release_marker')
        self.unknown(summarize({'error': {'code': '42601', 'message': marker}}), 'contradictory_marker_state')
        self.unknown(summarize({'error': {'status': 403, 'message': marker}}), 'contradictory_marker_state')
        self.unknown(summarize({'error': {'message': marker + CANARY}}), 'unrecognized_error_envelope')

    def test_depth_array_node_string_stream_and_line_bounds(self):
        nested = {'code': '42501'}
        for _ in range(MODULE.MAX_DEPTH + 1):
            nested = {'error': nested}
        for payload in (nested, {'error': list(range(MODULE.MAX_ARRAY_ITEMS + 1))},
                        {'error': {str(index): None for index in range(MODULE.MAX_NODES)}}):
            self.unknown(summarize(payload), 'json_complexity_limit')
        self.unknown(summarize({'error': CANARY + 'x' * MODULE.MAX_STRING}), 'json_string_limit')
        self.unknown(summarize({'error': {CANARY + 'x' * MODULE.MAX_STRING: None}}), 'json_string_limit')
        self.unknown(summarize(b'x' * (MODULE.MAX_STREAM_BYTES + 1)), 'stream_size_limit')
        self.unknown(summarize(b'x' * (MODULE.MAX_STRING + 1)), 'text_line_limit')
        self.unknown(summarize(b'x\n' * (MODULE.MAX_LINES + 1)), 'text_line_count_limit')

    def test_invalid_numbers_utf8_and_invalid_stream_inputs(self):
        for number in ('NaN', 'Infinity', '-Infinity', '1e9999', '9' * (MODULE.MAX_NUMBER_CHARS + 1)):
            self.unknown(summarize(('{"error":{"code":"42501"},"n":' + number + '}').encode()), 'invalid_json_number')
        self.unknown(summarize(b'\xff'), 'invalid_utf8')
        self.unknown(MODULE.safe_error_summary({'stdout': b''}, {'stdout': True}), 'invalid_streams')
        self.unknown(MODULE.safe_error_summary({'stdout': None, 'stderr': b''}, {'stdout': True, 'stderr': True}), 'invalid_stream_type')

    def test_tiny_and_unrecognized_envelopes_are_bounded_and_do_not_mutate_input(self):
        for raw in (b'', b' ', b'{}', b'[]', b'0', b'null', b'true', b'"', b'!', b'\x00'):
            with self.subTest(raw=raw):
                result = summarize(raw)
                self.unknown(result)
                self.assertLess(len(json.dumps(result)), 1024)
        for error in (None, False, True, [], {}, 0, 'unknown', {'name': CANARY, 'type': CANARY}):
            self.unknown(summarize({'error': error}))
        buffers = {'stdout': bytearray(b'{"error":{"errno":"ECONNRESET"}}'), 'stderr': b''}
        complete = {'stdout': True, 'stderr': True}
        before = copy.deepcopy((buffers, complete))
        result = MODULE.safe_error_summary(buffers, complete)
        self.assertEqual((buffers, complete), before)
        self.assertEqual(result['safe_error']['category'], 'connection')


if __name__ == '__main__':
    unittest.main()
