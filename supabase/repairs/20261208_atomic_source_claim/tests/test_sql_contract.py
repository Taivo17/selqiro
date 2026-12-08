"""Strict transport-boundary cases; synthetic receipts only."""
import copy
import importlib.util
import json
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('atomic_source_claim_sql_contract', ROOT / 'sql_contract.py')
c = importlib.util.module_from_spec(spec)
spec.loader.exec_module(c)


def receipt(stage='preflight', state='before'):
    return {'format': c.FORMAT,'stage': stage,'state': state,'recognized': True,
            'read_only': True,'context_verified': True,'authority_verified': True,
            'base_fingerprint': c.BASE,'target_fingerprint': c.BEFORE if state=='before' else c.AFTER,
            'authority_fingerprint': 'c'*64,'account_rows_read': False,'account_rows_exported': False,
            'apply_committed': stage=='apply','run_nonce': 'a'*32}


def raw(value):
    return json.dumps([{'result':value}],separators=(',',':')).encode()


class Contract(unittest.TestCase):
    def test_exact_three_stages(self):
        for stage,state in [('preflight','before'),('preflight','after'),('apply','after'),('verify','after')]:
            value=receipt(stage,state)
            self.assertEqual(c.read_result(raw(value),stage),value)
            self.assertTrue(c.trusted(value,state))

    def test_unknown_preflight_is_never_trusted(self):
        value=receipt();value.update(state='unknown',recognized=False,base_fingerprint='d'*64)
        self.assertEqual(c.read_result(raw(value),'preflight'),value)
        self.assertFalse(c.trusted(value))

    def test_context_or_authority_false_requires_unknown(self):
        for key in ('context_verified','authority_verified'):
            value=receipt();value[key]=False
            with self.assertRaises(ValueError):c.read_result(raw(value),'preflight')
            value.update(state='unknown',recognized=False)
            self.assertEqual(c.read_result(raw(value),'preflight'),value)
            self.assertFalse(c.trusted(value))

    def test_unknown_verify_and_apply_rejected(self):
        for stage in ('verify','apply'):
            value=receipt(stage,'after');value.update(state='unknown',recognized=False,base_fingerprint='d'*64)
            with self.assertRaises(ValueError):c.read_result(raw(value),stage)

    def test_stage_and_commit_ack_must_match(self):
        for stage in ('preflight','apply','verify'):
            value=receipt(stage,'after');value['apply_committed']=not value['apply_committed']
            with self.assertRaises(ValueError):c.read_result(raw(value),stage)
        with self.assertRaises(ValueError):c.read_result(raw(receipt()),'verify')

    def test_duplicate_keys_and_non_json_numbers(self):
        text=raw(receipt())
        with self.assertRaises(ValueError):c.read_result(text.replace(b'"recognized":true',b'"recognized":true,"recognized":true'),'preflight')
        for number in (b'NaN',b'Infinity',b'-Infinity'):
            with self.assertRaises(ValueError):c.read_result(text.replace(b'"recognized":true',b'"recognized":'+number),'preflight')

    def test_exact_finite_fields_and_booleans(self):
        value=receipt();value['extra']='ignored?'
        with self.assertRaises(ValueError):c.read_result(raw(value),'preflight')
        for key in receipt():
            value=receipt();del value[key]
            with self.assertRaises(ValueError):c.read_result(raw(value),'preflight')
        for key in ('recognized','read_only','context_verified','authority_verified','account_rows_read','account_rows_exported','apply_committed'):
            value=receipt();value[key]=int(value[key])
            with self.assertRaises(ValueError):c.read_result(raw(value),'preflight')

    def test_mutation_or_export_flags_rejected(self):
        for key,val in [('read_only',False),('account_rows_read',True),('account_rows_exported',True)]:
            value=receipt();value[key]=val
            with self.assertRaises(ValueError):c.read_result(raw(value),'preflight')

    def test_strict_nonce_and_hashes(self):
        for bad in ('A'*32,'a'*31,'a'*33,None,3):
            value=receipt();value['run_nonce']=bad
            with self.assertRaises(ValueError):c.read_result(raw(value),'preflight')
        for key in ('base_fingerprint','target_fingerprint','authority_fingerprint'):
            for bad in ('a'*63,'A'*64,None):
                value=receipt();value[key]=bad
                with self.assertRaises(ValueError):c.read_result(raw(value),'preflight')

    def test_malformed_envelopes_utf8_and_size(self):
        for value in (b'',b'[]',b'{}',b'[{}]',b'\xff',b'x'*8193,raw(receipt()).decode(),b'[[{}]]'):
            with self.assertRaises(ValueError):c.read_result(value,'preflight')
        with self.assertRaises(ValueError):c.read_result(json.dumps([{'result':receipt()},{'result':receipt()}]).encode(),'preflight')

    def test_base_and_authority_drift_raise(self):
        before=receipt();after=receipt('verify','after')
        self.assertTrue(c.unchanged_contract(after,before))
        for key in ('authority_fingerprint','base_fingerprint'):
            changed=copy.deepcopy(after);changed[key]='d'*64
            with self.assertRaises(ValueError):c.unchanged_contract(changed,before)

    def test_query_files_have_single_nonce_and_postcommit_apply_receipt(self):
        for name in ('preflight','apply','verify'):
            text=(ROOT/(name+'.sql')).read_text()
            self.assertEqual(text.count('__SELQIRO_QUERY_NONCE__'),1)
            self.assertLessEqual(len(text.encode()),131072)
            self.assertEqual(text.count('__SELQIRO_AUTHORITY_FINGERPRINT__'),1 if name=='apply' else 0)
            if name=='apply':
                self.assertLess(text.index('__SELQIRO_AUTHORITY_FINGERPRINT__'),text.index('CREATE FUNCTION public.record_listing_multipart_source_claim_v1'))
                self.assertLess(text.index('COMMIT;'),text.index("'stage','apply'"))


if __name__ == '__main__':
    unittest.main()
