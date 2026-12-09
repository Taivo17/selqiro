"""Offline receipt/SQL binding contract tests. No network or database access."""
import copy
import hashlib
import importlib.util
import json
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
RELEASE = ROOT / 'supabase/releases/legacy-v1-retirement-v1'
spec = importlib.util.spec_from_file_location('legacy_sql_contract',RELEASE/'sql_contract.py')
contract = importlib.util.module_from_spec(spec)
spec.loader.exec_module(contract)


def valid(stage='preflight',state='before'):
    return dict(format=contract.FORMAT,stage=stage,state=state,recognized=True,
        read_only=True,context_verified=True,authority_verified=True,
        base_fingerprint=contract.BASE,target_fingerprint='a'*64,authority_fingerprint='b'*64,
        account_rows_read=False,account_rows_exported=False,apply_committed=stage=='apply',run_nonce='c'*32)


def encoded(report):
    return json.dumps([{'result':report}],separators=(',',':')).encode()


class ContractTests(unittest.TestCase):
    def test_exact_three_stage_receipts(self):
        for stage,state in [('preflight','before'),('preflight','after'),('apply','after'),('verify','after')]:
            value=valid(stage,state)
            self.assertEqual(contract.read_result(encoded(value),stage),value)
            self.assertTrue(contract.trusted(value,state))

    def test_unknown_partial_context_never_trusted(self):
        for key,value in [('state','unknown'),('context_verified',False),('authority_verified',False),('recognized',False),('base_fingerprint','0'*64)]:
            row=valid();row[key]=value
            self.assertFalse(contract.trusted(row))
            with self.assertRaises(ValueError):contract.read_result(encoded(row),'preflight')

    def test_wrong_types_extra_fields_and_missing_fields_rejected(self):
        for key in valid():
            row=valid();del row[key]
            with self.assertRaises(ValueError):contract.read_result(encoded(row),'preflight')
        for key in ('recognized','read_only','context_verified','authority_verified','account_rows_read','account_rows_exported','apply_committed'):
            row=valid();row[key]=1
            with self.assertRaises(ValueError):contract.read_result(encoded(row),'preflight')
        row=valid();row['extra']='no'
        with self.assertRaises(ValueError):contract.read_result(encoded(row),'preflight')

    def test_receipt_is_bounded_strict_json(self):
        for raw in [b'',b' '*8193,b'NaN',b'[]',b'{}',b'[{"result":{},"result":{}}]',b'\xff',encoded(valid()).decode()]:
            with self.assertRaises(ValueError):contract.read_result(raw,'preflight')

    def test_fingerprints_and_nonce_are_canonical(self):
        for key in ('base_fingerprint','target_fingerprint','authority_fingerprint','run_nonce'):
            for bad in ['A'*64,'../bad',None,1,'',False]:
                row=valid();row[key]=bad
                with self.assertRaises(ValueError):contract.read_result(encoded(row),'preflight')

    def test_commit_and_read_only_claims_are_stage_bound(self):
        for stage in ('preflight','apply','verify'):
            row=valid(stage,'after');row['apply_committed']=not row['apply_committed']
            with self.assertRaises(ValueError):contract.read_result(encoded(row),stage)
        for key in ('read_only','account_rows_read','account_rows_exported'):
            row=valid();row[key]=not row[key]
            with self.assertRaises(ValueError):contract.read_result(encoded(row),'preflight')
        for stage in ('apply','verify'):
            with self.assertRaises(ValueError):contract.read_result(encoded(valid(stage,'before')),stage)

    def test_stage_mismatch_rejected(self):
        for stage in ('apply','verify','unrecognized'):
            with self.assertRaises(ValueError):contract.read_result(encoded(valid()),stage)

    def test_before_and_after_same_state_require_full_target_equality(self):
        for state in ('before','after'):
            original=valid(state=state);changed=copy.deepcopy(original)
            self.assertTrue(contract.unchanged_contract(changed,original))
            changed['target_fingerprint']='d'*64
            with self.assertRaisesRegex(ValueError,'contract_changed'):contract.unchanged_contract(changed,original)

    def test_state_transition_preserves_base_and_authority(self):
        before=valid();after=valid('verify','after');after['target_fingerprint']='d'*64
        self.assertTrue(contract.unchanged_contract(after,before))
        for key in ('authority_fingerprint','base_fingerprint'):
            changed=copy.deepcopy(after);changed[key]='e'*64
            with self.assertRaises(ValueError):contract.unchanged_contract(changed,before)

    def test_exact_placeholder_count_and_postcommit_receipt(self):
        for name in ('preflight.sql','apply.sql','verify.sql'):
            source=(RELEASE/name).read_text()
            self.assertEqual(source.count('__SELQIRO_QUERY_NONCE__'),1)
            self.assertEqual(source.count('__SELQIRO_AUTHORITY_FINGERPRINT__'),int(name=='apply.sql'))
            self.assertEqual(source.count('__SELQIRO_TARGET_FINGERPRINT__'),int(name=='apply.sql'))
        source=(RELEASE/'apply.sql').read_text()
        self.assertLess(source.rindex('COMMIT;'),source.rindex("SELECT current_setting('selqiro_retirement.committed_receipt')::jsonb AS result;"))
        self.assertNotIn('ON COMMIT PRESERVE ROWS',source)
        for name in ('preflight.sql','verify.sql'):
            self.assertTrue((RELEASE/name).read_text().startswith('BEGIN READ ONLY;'))

    def test_metadata_only_scope_has_no_content_erasure(self):
        changes=(RELEASE/'changes.sql').read_text()
        for word in ('DELETE FROM','TRUNCATE ','DROP TABLE','DROP FUNCTION'):
            self.assertNotIn(word,changes.upper())
        self.assertNotIn("UPDATE STORAGE.",changes.upper())
        self.assertIn("id='messages' AND public=false",(RELEASE/'guards.sql').read_text())
        self.assertEqual(changes.count('CREATE POLICY '),6) # three table policies generated in one loop + five Storage policies

    def test_generated_seal_covers_reviewed_templates(self):
        seal=json.loads((RELEASE/'fingerprints.json').read_text())
        self.assertEqual(seal['base_fingerprint'],contract.BASE)
        for name,digest in seal['source_hashes'].items():
            self.assertEqual(hashlib.sha256((RELEASE/name).read_bytes()).hexdigest(),digest)
        calculated=hashlib.sha256(json.dumps(seal['source_hashes'],sort_keys=True,separators=(',',':')).encode()).hexdigest()
        self.assertEqual(calculated,contract.BASE)


def input_hashes():
    names=[p.relative_to(ROOT).as_posix() for p in RELEASE.iterdir() if p.name=='contract.json' or p.suffix in ('.sql','.py','.in')]
    names += ['tests/legacy-v1-retirement-sql.mjs','tests/legacy-v1-retirement-contract.py']
    return {name:hashlib.sha256((ROOT/name).read_bytes()).hexdigest() for name in sorted(names)}


if __name__=='__main__':
    names=unittest.defaultTestLoader.getTestCaseNames(ContractTests)
    suite=unittest.defaultTestLoader.loadTestsFromTestCase(ContractTests)
    result=unittest.TextTestRunner(verbosity=2).run(suite)
    failed_names={str(test) for test,_ in result.failures+result.errors}
    proof=dict(format='selqiro-legacy-v1-retirement-contract-tests-v1',status='PASS' if result.wasSuccessful() else 'FAIL',
        production_executed=False,production_rows_read=False,passed=result.testsRun-len(result.failures)-len(result.errors),
        failed=len(result.failures),errors=len(result.errors),skipped=len(result.skipped),
        tests=[dict(name=name,passed=not any(name+' ' in item for item in failed_names)) for name in names],input_hashes=input_hashes())
    (RELEASE/'proof').mkdir(exist_ok=True)
    (RELEASE/'proof/contract-tests.json').write_text(json.dumps(proof,indent=2)+'\n')
    raise SystemExit(0 if result.wasSuccessful() else 1)
