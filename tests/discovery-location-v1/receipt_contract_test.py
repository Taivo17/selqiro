"""Dependency-free deployment receipt validation: no database/network calls."""
import importlib.util,json,pathlib,unittest,copy
ROOT=pathlib.Path(__file__).resolve().parents[2]
P=ROOT/'supabase/releases/discovery-location-v1/sql_contract.py'
spec=importlib.util.spec_from_file_location('discovery_contract',P)
C=importlib.util.module_from_spec(spec);spec.loader.exec_module(C)
def receipt(stage='preflight',state='before'):
 return {'format':C.FORMAT,'stage':stage,'state':state,'recognized':True,'read_only':stage!='apply',
 'context_verified':True,'authority_verified':True,'base_fingerprint':C.BASE,
 'target_fingerprint':C.PRIOR if state=='before' else 'b'*64,'authority_fingerprint':'a'*64,
 'account_rows_read':False,'account_rows_exported':False,'offer_rows_read':state=='before' or stage=='apply',
 'offer_rows_exported':False,'apply_committed':stage=='apply','run_nonce':'1'*32,
 'provider_managed_defaults':'unchanged','cube_version':'1.5','bootstrap_limit':10000,'visibility_contract':'retained','cube_installation':{'mode':'caller','extension_owner':'postgres',
 'extension_owner_oid':16384,'member_owner_oid':10,'configuration_fingerprint':'d'*64}}
def raw(r): return json.dumps([{'result':r}],separators=(',',':')).encode()
class ReceiptContract(unittest.TestCase):
 def test_valid_before(self): self.assertEqual(C.read_result(raw(receipt()),'preflight'),receipt());self.assertTrue(C.trusted(receipt(),'before'))
 def test_valid_after_and_preflight_resume(self):
  for stage in ('preflight','apply','verify'):
   r=receipt(stage,'after');self.assertEqual(C.read_result(raw(r),stage),r);self.assertTrue(C.trusted(r,'after'))
 def test_exact_before_target(self):
  r=receipt();r['target_fingerprint']='c'*64;self.assertFalse(C.trusted(r))
 def test_wrong_release(self):
  r=receipt();r['base_fingerprint']='c'*64;self.assertFalse(C.trusted(r))
 def test_unknown_and_missing_fields(self):
  for key in receipt():
   r=receipt();del r[key];self.assertFalse(C.trusted(r))
  r=receipt();r['unknown']=True;self.assertFalse(C.trusted(r))
 def test_json_duplicate_keys(self):
  r=raw(receipt()).replace(b'"recognized":true',b'"recognized":true,"recognized":true')
  with self.assertRaises(ValueError):C.read_result(r,'preflight')
 def test_non_json_constants_and_encoding(self):
  for value in (b'[NaN]',b'[Infinity]',b'\xff'):
   with self.assertRaises(ValueError):C.read_result(value,'preflight')
 def test_exact_envelope(self):
  for value in (receipt(),{'result':receipt()},[{'result':receipt(),'extra':1}],[{'result':receipt()},{'result':receipt()}],[]):
   with self.assertRaises(ValueError):C.read_result(json.dumps(value).encode(),'preflight')
 def test_size_and_type(self):
  for value in (b'',b' '*8193,'{}',None):
   with self.assertRaises(ValueError):C.read_result(value,'preflight')
 def test_unknown_stage_and_state(self):
  for key in ('stage','state'):
   r=receipt();r[key]='unknown';self.assertFalse(C.trusted(r))
  with self.assertRaises(ValueError):C.read_result(raw(receipt()),'verify')
 def test_nonce_and_hash_types(self):
  for key in ('run_nonce','base_fingerprint','target_fingerprint','authority_fingerprint'):
   for value in (None,True,0,'X'*64,'1'*31):
    r=receipt();r[key]=value;self.assertFalse(C.trusted(r))
 def test_boolean_fields_not_integers(self):
  for key,value in receipt().items():
   if type(value) is bool:
    r=receipt();r[key]=int(value);self.assertFalse(C.trusted(r))
 def test_read_only_truth(self):
  for stage,state in (('preflight','before'),('apply','after'),('verify','after')):
   r=receipt(stage,state);r['read_only']=not r['read_only'];self.assertFalse(C.trusted(r))
 def test_commit_truth(self):
  for stage,state in (('preflight','before'),('apply','after'),('verify','after')):
   r=receipt(stage,state);r['apply_committed']=not r['apply_committed'];self.assertFalse(C.trusted(r))
 def test_offer_read_truth(self):
  for stage,state in (('preflight','before'),('preflight','after'),('apply','after'),('verify','after')):
   r=receipt(stage,state);r['offer_rows_read']=not r['offer_rows_read'];self.assertFalse(C.trusted(r))
 def test_no_exports_or_account_rows(self):
  for key in ('account_rows_read','account_rows_exported','offer_rows_exported'):
   r=receipt();r[key]=True;self.assertFalse(C.trusted(r))
 def test_verified_flags_mandatory(self):
  for key in ('recognized','context_verified','authority_verified'):
   r=receipt();r[key]=False;self.assertFalse(C.trusted(r))
 def test_preservation_constraints(self):
  for key in ('provider_managed_defaults','visibility_contract','cube_version'):
   r=receipt();r[key]='changed';self.assertFalse(C.trusted(r))
 def test_bootstrap_limit_fixed_integer(self):
  for value in (True,10000.0,10001,0,'10000'):
   r=receipt();r['bootstrap_limit']=value;self.assertFalse(C.trusted(r))
 def test_before_apply_and_verify_forbidden(self):
  for stage in ('apply','verify'):self.assertFalse(C.trusted(receipt(stage,'before')))
 def test_unchanged_authority_across_success(self):
  self.assertTrue(C.unchanged_contract(receipt('apply','after'),receipt()))
  self.assertTrue(C.unchanged_contract(receipt('verify','after'),receipt('apply','after')))
 def test_authority_drift(self):
  r=receipt('verify','after');r['authority_fingerprint']='c'*64
  with self.assertRaises(ValueError):C.unchanged_contract(r,receipt())
 def test_after_target_drift(self):
  r=receipt('verify','after');r['target_fingerprint']='c'*64
  with self.assertRaises(ValueError):C.unchanged_contract(r,receipt('apply','after'))
 def test_untrusted_or_invalid_state_constraints(self):
  self.assertFalse(C.trusted(receipt(),'other'))
  with self.assertRaises(ValueError):C.unchanged_contract({},receipt())
 def test_cube_valid_delegated_context(self):
  r=receipt();r['cube_installation'].update(mode='supautils_bootstrap',extension_owner='supabase_admin',extension_owner_oid=10)
  self.assertTrue(C.trusted(r));self.assertEqual(C.read_result(raw(r),'preflight'),r)
 def test_cube_unknown_or_missing_context_fields(self):
  for key in receipt()['cube_installation']:
   r=receipt();del r['cube_installation'][key];self.assertFalse(C.trusted(r))
  for value in (None,[],True,{'mode':'caller'}):
   r=receipt();r['cube_installation']=value;self.assertFalse(C.trusted(r))
  r=receipt();r['cube_installation']['unknown']=True;self.assertFalse(C.trusted(r))
 def test_cube_exact_owner_policy(self):
  for changes in ({'mode':'unknown'},{'extension_owner':'anon'},{'mode':'supautils_bootstrap','extension_owner_oid':16384},
   {'member_owner_oid':16384},{'extension_owner':'postgres; SELECT 1'}):
   r=receipt();r['cube_installation'].update(changes);self.assertFalse(C.trusted(r))
 def test_cube_integer_and_hash_types(self):
  for key in ('extension_owner_oid','member_owner_oid'):
   for value in (True,10.0,0,-1,'10',4294967296):
    r=receipt();r['cube_installation'][key]=value;self.assertFalse(C.trusted(r))
  for value in (None,True,'X'*64,'d'*63):
   r=receipt();r['cube_installation']['configuration_fingerprint']=value;self.assertFalse(C.trusted(r))
 def test_cube_context_drift_even_with_claimed_same_authority(self):
  r=receipt('verify','after');r['cube_installation']['configuration_fingerprint']='e'*64
  with self.assertRaises(ValueError):C.unchanged_contract(r,receipt())
if __name__=='__main__':unittest.main()
