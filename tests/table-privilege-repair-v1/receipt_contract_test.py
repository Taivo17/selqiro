"""Dependency-free receipt and sealed evidence contract regressions.

Run with Python 3.9+: python3 -I -B tests/table-privilege-repair-v1/receipt_contract_test.py
Database grant and rollback semantics are independently exercised by wrappers.mjs
against the PostgreSQL 17 engine via PGlite; this suite makes no database requests.
"""
import copy
import hashlib
import importlib.util
import json
import re
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
RELEASE = HERE if (HERE / 'sql_contract.py').is_file() else HERE.parents[1] / 'supabase' / 'releases' / 'table-privilege-repair-v1'
spec = importlib.util.spec_from_file_location('table_privilege_receipt', RELEASE / 'sql_contract.py')
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


def receipt(stage='preflight', state=None):
    return {'format':module.FORMAT,'stage':stage,
        'state':state or ('before' if stage == 'preflight' else 'after'),
        'recognized':True,'read_only':stage != 'apply','context_verified':True,
        'authority_verified':True,'base_fingerprint':module.BASE,
        'target_fingerprint':'1'*64,'authority_fingerprint':'2'*64,
        'account_rows_read':False,'account_rows_exported':False,
        'apply_committed':stage == 'apply','run_nonce':'a'*32,
        'provider_managed_defaults':'unchanged'}


def encoded(value):
    return json.dumps([{'result':value}],separators=(',',':')).encode('utf-8')


class ReceiptContractTests(unittest.TestCase):
    def rejected(self, value, stage=None):
        self.assertFalse(module.trusted(value))
        with self.assertRaises(ValueError):
            module.read_result(encoded(value),stage or value.get('stage','preflight'))

    def test_01_valid_before_preflight(self):
        value = receipt()
        self.assertEqual(module.read_result(encoded(value),'preflight'),value)
        self.assertTrue(module.trusted(value,'before'))
        self.assertFalse(module.trusted(value,'after'))

    def test_02_valid_after_preflight(self):
        value = receipt(state='after')
        self.assertEqual(module.read_result(encoded(value),'preflight'),value)
        self.assertTrue(module.trusted(value,'after'))

    def test_03_valid_committed_apply_is_not_read_only(self):
        value = receipt('apply')
        self.assertFalse(value['read_only'])
        self.assertEqual(module.read_result(encoded(value),'apply'),value)

    def test_04_independent_verification_is_read_only_without_apply_ack(self):
        value = receipt('verify')
        self.assertTrue(value['read_only'])
        self.assertFalse(value['apply_committed'])
        self.assertEqual(module.read_result(encoded(value),'verify'),value)

    def test_05_wrong_stage_and_unknown_state_are_refused(self):
        with self.assertRaises(ValueError): module.read_result(encoded(receipt()),'verify')
        for state in ('pending','mixed','unknown',False,None):
            value = receipt();value['state'] = state;self.rejected(value)
        for stage in ('',None,'write'):
            with self.assertRaises(ValueError): module.read_result(encoded(receipt()),stage)

    def test_06_every_missing_receipt_field_is_refused(self):
        for key in receipt():
            value = receipt();value.pop(key)
            self.assertFalse(module.trusted(value))
            with self.assertRaises(ValueError):module.read_result(encoded(value),'preflight')

    def test_07_unattested_catalog_fields_cannot_be_smuggled_into_receipt(self):
        # A compact receipt may only assert the SQL-checked hashes. Invented raw
        # claims for column, DML, writer, inheritance or default grants fail closed.
        for key in ('column_acl','dml_grants','writer_grants','effective_privileges',
                    'default_privileges','public_grants','inherited_roles','ignored_error'):
            value = receipt();value[key] = [];self.rejected(value)

    def test_08_provider_defaults_must_be_explicitly_unchanged(self):
        for state in ('changed','fixed','skipped','unknown',True,None):
            value = receipt();value['provider_managed_defaults'] = state;self.rejected(value)

    def test_09_truthful_read_only_flag_tracks_exact_operation(self):
        for stage in ('preflight','apply','verify'):
            value = receipt(stage);value['read_only'] = not value['read_only'];self.rejected(value)

    def test_10_boolean_claims_require_exact_boolean_types(self):
        for field in ('recognized','read_only','context_verified','authority_verified',
                      'account_rows_read','account_rows_exported','apply_committed'):
            for wrong in (0,1,'true',None):
                value = receipt();value[field] = wrong;self.rejected(value)

    def test_11_false_context_or_exported_account_rows_are_refused(self):
        for key in ('recognized','context_verified','authority_verified'):
            value = receipt();value[key] = False;self.rejected(value)
        for key in ('account_rows_read','account_rows_exported'):
            value = receipt();value[key] = True;self.rejected(value)

    def test_12_unsealed_base_fingerprint_is_refused(self):
        value = receipt();value['base_fingerprint'] = '0'*64;self.rejected(value)

    def test_13_hashes_require_exact_lowercase_sha256_shape(self):
        for key in ('base_fingerprint','target_fingerprint','authority_fingerprint'):
            for wrong in ('a'*63,'a'*65,'G'*64,None,123,[]):
                value = receipt();value[key] = wrong;self.rejected(value)

    def test_14_nonce_requires_exact_32_lowercase_hex(self):
        for wrong in ('','a'*31,'a'*33,'A'*32,None,1,[]):
            value = receipt();value['run_nonce'] = wrong;self.rejected(value)

    def test_15_apply_and_verify_cannot_acknowledge_before_state(self):
        for stage in ('apply','verify'):
            self.rejected(receipt(stage,state='before'))
        for stage in ('preflight','apply','verify'):
            value = receipt(stage);value['apply_committed'] = not value['apply_committed'];self.rejected(value)

    def test_16_result_envelope_is_exactly_one_row_and_one_column(self):
        for envelope in ({'result':receipt()},[],[{'result':receipt()}]*2,[receipt()],
                         [{'result':receipt(),'extra':True}],[{'result':None}]):
            with self.assertRaises(ValueError):module.read_result(json.dumps(envelope).encode(),'preflight')

    def test_17_duplicate_json_keys_and_non_json_constants_are_refused(self):
        valid = encoded(receipt())
        cases = [valid.replace(b'"recognized":true',b'"recognized":true,"recognized":true'),
                 valid.replace(b'"recognized":true',b'"recognized":NaN'),
                 valid.replace(b'"recognized":true',b'"recognized":Infinity'),
                 b'[{"result":{},"result":{}}]']
        for raw in cases:
            with self.assertRaises(ValueError):module.read_result(raw,'preflight')

    def test_18_bounded_strict_utf8_byte_input(self):
        for raw in ('[]',bytearray(b'[]'),b'',b' '*8193,b'\xff',b'[[['):
            with self.assertRaises(ValueError):module.read_result(raw,'preflight')

    def test_19_unchanged_contract_requires_trusted_inputs(self):
        for key in ('context_verified','provider_managed_defaults','format'):
            bad = receipt();bad[key] = None
            for left,right in ((bad,receipt()),(receipt(),bad)):
                with self.assertRaises(ValueError):module.unchanged_contract(left,right)

    def test_20_authority_drift_is_refused_before_and_after(self):
        original = receipt()
        for state in ('before','after'):
            current = receipt(state=state);current['authority_fingerprint'] = '3'*64
            with self.assertRaises(ValueError):module.unchanged_contract(current,original)

    def test_21_same_state_target_drift_is_refused(self):
        for state in ('before','after'):
            original = receipt(state=state);current = copy.deepcopy(original)
            current['target_fingerprint'] = '3'*64
            with self.assertRaises(ValueError):module.unchanged_contract(current,original)

    def test_22_exact_reviewed_before_after_change_preserves_authority(self):
        original = receipt();current = receipt('verify');current['target_fingerprint'] = '3'*64
        self.assertTrue(module.unchanged_contract(current,original))
        self.assertTrue(module.unchanged_contract(copy.deepcopy(current),current))

    def test_23_exact_evidence_set_subtraction_keeps_every_other_grant(self):
        contract = json.loads((RELEASE/'contract.json').read_text())
        removed = lambda g: g['grantee'] in ('anon','authenticated') and g['privilege'] in ('TRUNCATE','TRIGGER','REFERENCES','MAINTAIN')
        table_count = 0
        for table in contract['relations']:
            self.assertEqual(table['after_acl'],[g for g in table['before_acl'] if not removed(g)])
            table_count += len(table['before_acl'])-len(table['after_acl'])
        self.assertEqual(table_count,20)
        defaults = {row['owner']:row for row in contract['defaults']}
        self.assertEqual(defaults['postgres']['after_acl'],[g for g in defaults['postgres']['before_acl'] if not removed(g)])
        self.assertEqual(len(defaults['postgres']['before_acl'])-len(defaults['postgres']['after_acl']),8)
        self.assertEqual(defaults['supabase_admin']['before_acl'],defaults['supabase_admin']['after_acl'])
        self.assertEqual(contract['global_defaults_must_be_absent'],['postgres','supabase_admin'])

    def test_24_complete_column_and_policy_evidence_pins(self):
        contract = json.loads((RELEASE/'contract.json').read_text())
        tables = {r['name']:r for r in contract['relations']}
        self.assertEqual(sum(len(t['columns']) for t in tables.values()),76)
        self.assertEqual(sum(len(t['policies']) for t in tables.values()),20)
        blocks = {c['name']:c for c in tables['public.user_blocks']['columns']}
        for name in ('blocker_id','blocked_id'):
            self.assertTrue(blocks[name]['acl_present'])
            self.assertEqual(blocks[name]['acl_md5'],'00a4f389a6584d7e6677eae845b7633c')
        prices = {c['name']:c for c in tables['public.listings']['columns']}
        for name in ('price_amount','price_kind','currency'):
            self.assertTrue(prices[name]['acl_present'])
            self.assertEqual(prices[name]['acl_md5'],'1e3ffe0de958f31fe86a42c3aa79d465')

    def test_25_generated_source_and_receipt_fingerprint_seals_match(self):
        built = json.loads((RELEASE/'fingerprints.json').read_text())
        actual = {name:hashlib.sha256((RELEASE/name).read_bytes()).hexdigest() for name in built['source_hashes']}
        self.assertEqual(actual,built['source_hashes'])
        calculated = hashlib.sha256(json.dumps(actual,sort_keys=True,separators=(',',':')).encode()).hexdigest()
        self.assertEqual(calculated,module.BASE);self.assertEqual(calculated,built['base_fingerprint'])

    def test_26_generated_wrappers_have_exact_nonce_bindings_and_bounded_sql(self):
        for stage in ('preflight','apply','verify'):
            sql = (RELEASE/(stage+'.sql')).read_text()
            self.assertLessEqual(len(sql.encode('utf-8')),262144)
            self.assertEqual(sql.count('__SELQIRO_QUERY_NONCE__'),1)
            for token in ('__SELQIRO_AUTHORITY_FINGERPRINT__','__SELQIRO_TARGET_FINGERPRINT__'):
                self.assertEqual(sql.count(token),1 if stage=='apply' else 0)
            self.assertIn("SET LOCAL lock_timeout='2s';",sql)
            self.assertIn("SET LOCAL statement_timeout='15s';",sql)
            self.assertIn("SET LOCAL transaction_timeout='45s';",sql)
            self.assertIn("'provider_managed_defaults','unchanged'",sql)
        repair = (RELEASE/'repair.sql').read_text()
        statements = [s.strip() for s in re.sub(r'--[^\n]*','',repair).split(';') if s.strip()]
        self.assertEqual(len(statements),2)
        self.assertRegex(statements[0],r'^REVOKE TRUNCATE, TRIGGER, REFERENCES, MAINTAIN\s+ON TABLE public.listings, public.listing_images, public.user_blocks\s+FROM anon, authenticated RESTRICT$')
        self.assertRegex(statements[1],r'^ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public\s+REVOKE TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON TABLES\s+FROM anon, authenticated RESTRICT$')


if __name__ == '__main__':
    unittest.main(verbosity=2)
