const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');
const path=require('node:path');const os=require('node:os');const crypto=require('node:crypto');const cp=require('node:child_process');
const root=path.resolve(__dirname,'../..'),dir=path.join(root,'supabase/releases/discovery-location-v1');
const read=p=>fs.readFileSync(p),hash=p=>crypto.createHash('sha256').update(read(p)).digest('hex');
const json=p=>JSON.parse(read(p));
function python(args){const r=cp.spawnSync('python3',['-I','-B',...args],{cwd:root,encoding:'utf8',timeout:30000,maxBuffer:1048576});assert.equal(r.status,0,r.stderr||r.stdout||String(r.error));return r;}
test('29 strict receipt cases reject uncertain metadata, exports and authority drift',()=>{
 const r=python([path.join(__dirname,'receipt_contract_test.py')]);assert.match(r.stderr,/Ran 29 tests/);assert.match(r.stderr,/\bOK\b/);
});
test('guard SQL and parser reproduce exactly from reviewed immutable inputs',()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'selqiro-discovery-release-'));
 try{const release=path.join(tmp,'discovery-location-v1'),prior=path.join(tmp,'table-privilege-repair-v1');fs.mkdirSync(release);fs.mkdirSync(prior);
  const contract=json(path.join(dir,'contract.json'));
  for(const name of [...contract.sources.map(x=>x.path),'build_release.py','target-manifest.json','sql_contract.py.in','cube-installation-context.sql'])fs.copyFileSync(path.join(dir,name),path.join(release,name));
  fs.copyFileSync(path.join(dir,'catalog-query.sql'),path.join(prior,'catalog-query.sql'));python([path.join(release,'build_release.py')]);
  for(const name of ['preflight.sql','apply.sql','verify.sql','contract.json','sql_contract.py','catalog-query.sql'])assert.deepEqual(read(path.join(release,name)),read(path.join(dir,name)),name);
 }finally{fs.rmSync(tmp,{recursive:true,force:true});}
});
test('frozen real PostgreSQL search proof is bound to the exact final source',()=>{
 const proof=json(path.join(dir,'proof/native-proof.json'));assert.equal(proof.status,'passed');assert.equal(proof.passed_subtests,15);
 assert.equal(proof.pglite,'0.3.14');assert.equal(proof.extension,'cube 1.5');
 assert.equal(proof.source_test_sha256,hash(path.join(__dirname,'native.test.mjs')));
 for(const source of proof.provenance)assert.equal(hash(path.join(root,source.path)),source.sha256,source.path);
 assert.ok(proof.plans.length>0);
 const binding=json(path.join(dir,'proof/test-inputs.json'));for(const source of binding.sources)assert.equal(hash(path.join(root,source.path)),source.sha256,source.path);
});
test('frozen atomic SQL proof covers rollback, exact before and independent after readback',()=>{
 const proof=json(path.join(dir,'proof/release-native-proof.json')),contract=json(path.join(dir,'contract.json'));
 assert.equal(proof.hosted_writes,false);assert.equal(proof.cases.length,16);assert.ok(proof.cases.every(x=>x.passed===true));
 assert.equal(proof.production_before_hash,contract.accepted_before_catalog);assert.notEqual(proof.fixture_before_hash,proof.production_before_hash);
 assert.deepEqual(proof.receipt_semantics,{before:'before',apply:'after',verify:'after',authority_equal:true,target_equal:true});
 for(const [name,sha]of Object.entries(proof.source_hashes))assert.equal(hash(path.join(dir,name)),sha,name);
});
test('frozen provider guard proof binds warn default 1.5, exact owner and configuration drift',()=>{
 const proof=json(path.join(dir,'proof/release-provider-proof.json')),contract=json(path.join(dir,'contract.json'));
 assert.equal(proof.hosted_writes,false);assert.equal(proof.cases.length,17);assert.ok(proof.cases.every(x=>x.passed===true));
 assert.equal(proof.production_before_hash,contract.accepted_before_catalog);
 assert.equal(proof.test_sha256,hash(path.join(__dirname,'release-provider-native.test.mjs')));
 for(const [name,sha]of Object.entries(proof.source_hashes))assert.equal(hash(path.join(dir,name)),sha,name);
 assert.equal(proof.scope,'isolated_native_cube_configuration_and_owner_guards');
 const {configuration_before:before,installed_owner_check:installed,independent_owner_check:verified}=proof.observations;
 assert.deepEqual(before,installed);assert.deepEqual(before,verified);
 assert.equal(before.cube_installation.mode,'supautils_bootstrap');assert.equal(before.cube_installation.extension_owner_oid,10);
 assert.ok(proof.limits.some(x=>x.includes('no Supautils binary')));
 const {warn_before:warnBefore,warn_installed:warnInstalled,warn_verified:warnVerified,warn_model:model}=proof.observations;
 assert.deepEqual(warnBefore,warnInstalled);assert.deepEqual(warnBefore,warnVerified);
 assert.deepEqual(model,{original_caller_superuser:false,rewrite_before_elevation:true,explicit_version_removed:true,
  native_control_default:'1.5',actual_extension_version:'1.5',provider_setting_unchanged:true,
  source_commit:'f5f96758c728d88a61d8eb6f860f966745ee49b9'});
});
test('transport templates preserve explicit read-only reads and bounded one-apply placeholders',()=>{
 for(const stage of ['preflight','apply','verify']){const text=read(path.join(dir,stage+'.sql')).toString('utf8');assert.ok(Buffer.byteLength(text)<=262144);
  assert.equal((text.match(/__SELQIRO_QUERY_NONCE__/g)||[]).length,1);
  for(const key of ['AUTHORITY','TARGET'])assert.equal((text.match(new RegExp('__SELQIRO_'+key+'_FINGERPRINT__','g'))||[]).length,stage==='apply'?1:0);
  assert.ok(text.startsWith(stage==='apply'?'BEGIN;':'BEGIN READ ONLY;'));assert.ok(text.trim().endsWith('COMMIT;'));
  assert.match(text,/statement_timeout='25s'/);assert.match(text,/transaction_timeout='30s'/);
 }
});
