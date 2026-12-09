"""Offline strict receipt/parser tests. No credentials, DB or network access."""
import copy
import hashlib
import importlib.util
import json
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[2]
RELEASE = ROOT / 'supabase/releases/public-profile-marketplace-reliability-v1'
spec = importlib.util.spec_from_file_location('profile_reliability_receipt', RELEASE / 'sql_contract.py')
parser = importlib.util.module_from_spec(spec)
spec.loader.exec_module(parser)


def receipt(stage='preflight', state='before'):
    return {'format': parser.FORMAT, 'stage': stage, 'state': state,
            'recognized': True, 'read_only': True, 'context_verified': True,
            'authority_verified': True, 'base_fingerprint': parser.BASE,
            'target_fingerprint': 'a' * 64, 'authority_fingerprint': 'b' * 64,
            'account_rows_read': False, 'account_rows_exported': False,
            'apply_committed': stage == 'apply', 'run_nonce': 'c' * 32}


def wire(value):
    return json.dumps([{'result': value}], separators=(',', ':')).encode()


class ReceiptContractTests(unittest.TestCase):
    def test_exact_fresh_preflight_and_committed_apply_and_independent_readback(self):
        for stage, state in [('preflight', 'before'), ('preflight', 'after'), ('apply', 'after'), ('verify', 'after')]:
            with self.subTest(stage=stage, state=state):
                value = receipt(stage, state)
                self.assertEqual(parser.read_result(wire(value), stage), value)
                self.assertTrue(parser.trusted(value, state))

    def test_generated_receipt_base_binds_all_sql_source_bytes(self):
        manifest = json.loads((RELEASE / 'fingerprints.json').read_text())
        actual = {name: hashlib.sha256((RELEASE / name).read_bytes()).hexdigest()
                  for name in manifest['source_hashes']}
        self.assertEqual(actual, manifest['source_hashes'])
        digest = hashlib.sha256(json.dumps(actual, sort_keys=True, separators=(',', ':')).encode()).hexdigest()
        self.assertEqual(digest, manifest['base_fingerprint'])
        self.assertEqual(digest, parser.BASE)

    def test_rejects_duplicate_and_unknown_and_missing_keys(self):
        raw = wire(receipt()).replace(b'"recognized":true', b'"recognized":true,"recognized":true')
        for candidate in [raw, wire(dict(receipt(), unrelated=True)), wire({k: v for k, v in receipt().items() if k != 'run_nonce'})]:
            with self.assertRaises(ValueError):
                parser.read_result(candidate, 'preflight')

    def test_rejects_weak_boolean_and_untrusted_context_fields(self):
        for name in ['recognized', 'read_only', 'context_verified', 'authority_verified', 'account_rows_read', 'account_rows_exported', 'apply_committed']:
            for value in [0, 1, 'true', None, not receipt()[name]]:
                with self.subTest(name=name, value=value), self.assertRaises(ValueError):
                    parser.read_result(wire(dict(receipt(), **{name: value})), 'preflight')

    def test_rejects_unbound_nonce_wrong_base_and_hash_shape(self):
        for name, value in [('run_nonce', ''), ('run_nonce', '__SELQIRO_QUERY_NONCE__'), ('run_nonce', 'f' * 31),
                            ('base_fingerprint', '0' * 64), ('target_fingerprint', 'A' * 64),
                            ('authority_fingerprint', ['b' * 64])]:
            with self.subTest(name=name, value=value), self.assertRaises(ValueError):
                parser.read_result(wire(dict(receipt(), **{name: value})), 'preflight')

    def test_rejects_wrong_stage_or_precommit_success(self):
        for value, requested in [(receipt(), 'apply'), (receipt('apply', 'before'), 'apply'),
                                 (receipt('verify', 'before'), 'verify'),
                                 (dict(receipt('apply', 'after'), apply_committed=False), 'apply'),
                                 (dict(receipt('verify', 'after'), apply_committed=True), 'verify')]:
            with self.assertRaises(ValueError):
                parser.read_result(wire(value), requested)

    def test_rejects_oversize_malformed_utf8_constants_and_envelopes(self):
        for raw in [b'', b' ' * 8193, b'\xff', b'[{"result":NaN}]', b'[{"result":Infinity}]',
                    b'[]', b'{}', json.dumps(receipt()).encode(), b'[{},{}]', b'[{"result":{}}]',
                    b'[{"result":{},"extra":true}]', '['.encode() * 2000]:
            with self.subTest(size=len(raw)), self.assertRaises(ValueError):
                parser.read_result(raw, 'preflight')

    def test_requires_bytes_and_known_stage(self):
        for raw, stage in [(wire(receipt()).decode(), 'preflight'), (bytearray(wire(receipt())), 'preflight'),
                           (wire(receipt()), 'storage'), (wire(receipt()), None)]:
            with self.assertRaises(ValueError):
                parser.read_result(raw, stage)

    def test_same_state_requires_exact_catalog_and_cross_state_preserves_authority(self):
        before = receipt()
        after = receipt('verify', 'after')
        after['target_fingerprint'] = 'd' * 64
        self.assertTrue(parser.unchanged_contract(after, before))
        for original, changed in [(before, dict(before, target_fingerprint='d' * 64)),
                                  (before, dict(after, authority_fingerprint='e' * 64)),
                                  (after, dict(after, target_fingerprint='a' * 64))]:
            with self.assertRaises(ValueError):
                parser.unchanged_contract(changed, original)

    def test_template_has_exact_once_execution_bindings_and_one_function_change(self):
        for stage in ['preflight', 'apply', 'verify']:
            source = (RELEASE / (stage + '.sql')).read_text()
            self.assertEqual(source.count('__SELQIRO_QUERY_NONCE__'), 1)
            self.assertEqual(source.count('__SELQIRO_AUTHORITY_FINGERPRINT__'), int(stage == 'apply'))
            self.assertEqual(source.count('__SELQIRO_TARGET_FINGERPRINT__'), int(stage == 'apply'))
            self.assertEqual(source.count('CREATE OR REPLACE FUNCTION '), int(stage == 'apply'))
            self.assertNotIn('CREATE POLICY ', source)
            self.assertNotIn('GRANT ', source)
            self.assertNotIn('REVOKE ', source)
            self.assertNotIn('DELETE FROM ', source)
            self.assertNotIn('FROM storage.buckets', source)
        apply = (RELEASE / 'apply.sql').read_text()
        self.assertLess(apply.index('\nCOMMIT;\n'), apply.index("SELECT current_setting('selqiro_profile_reliability.committed_receipt')::jsonb AS result;"))


if __name__ == '__main__':
    unittest.main(verbosity=2)
