import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const dir=path.dirname(fileURLToPath(import.meta.url)), release=path.dirname(dir);
const workspace=process.env.SELQIRO_POLICY_AUDIT_WORKSPACE || '/workspace/scratch/a15324899dfa';
const modulePath=process.env.SELQIRO_POLICY_AUDIT_PGLITE_MODULE ||
 path.join(workspace,'source-gate-audit/runtime/node_modules/@electric-sql/pglite/dist/index.js');
const {PGlite}=await import(pathToFileURL(modulePath));
const read=p=>fs.readFileSync(path.join(release,p),'utf8');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const pins=JSON.parse(read('receipt-pins.json'));
const templates=Object.fromEntries(['preflight','apply','verify'].map(x=>[x,read(x+'.sql')]));
const nonce='0123456789abcdef0123456789abcdef';
const proof={format:'selqiro-legacy-storage-policy-sql-proof-v1',passed:false,cases:[],receipts:{},
 inputs:{templates:Object.fromEntries(Object.entries(templates).map(([k,v])=>[k,sha(v)])),
  expected_contract:sha(read('expected-contract.json')),script:sha(fs.readFileSync(fileURLToPath(import.meta.url)))},
 boundaries:['Local PGlite PostgreSQL engine; no network, production changes, or uploads.',
  'All 26 Storage policy expressions/commands/roles are exact recorded production definitions.',
  'Tables and policy helper implementations are synthetic; authorization regression proof is supplied separately.',
  'Receipt is catalog evidence; independent verify is required after apply.']};
const db=await PGlite.create();
const extra=`
 CREATE ROLE supabase_storage_admin;
 ALTER TABLE storage.objects OWNER TO supabase_storage_admin;
 ALTER TABLE storage.buckets OWNER TO supabase_storage_admin;
 ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
 ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
 ALTER TABLE public.conversation_participants ENABLE ROW LEVEL SECURITY;
 CREATE SCHEMA listing_publication_private;
 CREATE TABLE listing_publication_private.hosted_preview_settings(singleton boolean PRIMARY KEY,
 project_ref text,instance_id uuid,release_id text,enabled boolean,release_ready boolean,storage_authority_version text);
 INSERT INTO listing_publication_private.hosted_preview_settings VALUES(true,'vyjletlmwoiwxsnsunlm',
 '2d088814-0900-448a-a9d1-7b05470cb1d2','listing-publication-hosted-preview-v1',true,true,'source-part-rfc3986-v1');
`;
function bound(operation,baseline){
 let sql=templates[operation].replace('__SELQIRO_QUERY_NONCE__',nonce);
 if(operation==='apply')sql=sql.replace('__SELQIRO_AUTHORITY_FINGERPRINT__',baseline.authority_fingerprint)
  .replace('__SELQIRO_TARGET_FINGERPRINT__',baseline.target_fingerprint);
 assert(!sql.includes('__SELQIRO_'));return sql;
}
async function execute(operation,baseline,sqlOverride){
 const results=await db.exec(sqlOverride??bound(operation,baseline));
 const rows=results.flatMap(x=>x.rows??[]);
 assert.equal(rows.length,1,'one row across SQL batch');assert.deepEqual(Object.keys(rows[0]),['result']);
 const r=rows[0].result;
 assert.equal(r.run_nonce,nonce);assert.equal(r.stage,operation);assert.equal(r.base_fingerprint,pins.base_fingerprint);
 assert.equal(r.target_fingerprint,r.state==='before'?pins.before_target_fingerprint:pins.after_target_fingerprint);
 assert.equal(r.read_only,operation!=='apply');assert.equal(r.apply_committed,false);
 return r;
}
async function catalog(){
 return (await db.query(`SELECT polname,polrelid::regclass::text relation,polcmd,polpermissive,polroles,
 pg_get_expr(polqual,polrelid) using_expression,pg_get_expr(polwithcheck,polrelid) check_expression
 FROM pg_policy WHERE polrelid IN('storage.objects'::regclass,'storage.buckets'::regclass)
 ORDER BY polrelid::regclass::text COLLATE "C",polname COLLATE "C"`)).rows;
}
async function rows(){
 return (await db.query(`SELECT jsonb_build_object('objects',(SELECT jsonb_agg(to_jsonb(o) ORDER BY id) FROM storage.objects o),
 'participants',(SELECT jsonb_agg(to_jsonb(c) ORDER BY conversation_id) FROM public.conversation_participants c)) AS rows`)).rows[0].rows;
}
async function reject(label,operation,baseline,expected,override){
 const previous=await catalog();let caught;
 try{await execute(operation,baseline,override);}catch(e){caught=e;await db.exec('ROLLBACK');}
 assert(caught,label+' must refuse');assert.equal(caught.message,expected,label);
 assert.deepEqual(await catalog(),previous,label+' changes no policy');
 proof.cases.push({label,passed:true,error:expected});
}
const targets=['Participants can upload message images','Participants can view message images'];
try{
 await db.exec(read('tests/regression/fixture.sql'));
 await db.exec(extra);
 await db.exec(read('tests/regression/retirement-exact.sql'));
 proof.postgres=(await db.query('SELECT version() AS version')).rows[0].version;
 const before=await execute('preflight');proof.receipts.before=before;
 assert.equal(before.state,'before');assert.equal(before.changed_policy_count,0);
 proof.cases.push({label:'real preflight recognizes exact production policy shape',passed:true});
 const originalCatalog=await catalog(), originalRows=await rows();
 await reject('verify does not call an uninstalled repair complete','verify',null,'legacy_storage_policy_not_installed');
 await reject('bad authority cannot change policy','apply',{...before,authority_fingerprint:'0'.repeat(64)},
  'legacy_storage_policy_original_fingerprint_changed');
 await reject('bad original target cannot change policy','apply',{...before,target_fingerprint:'0'.repeat(64)},
  'legacy_storage_policy_original_fingerprint_changed');
 await reject('first DROP failure rolls back both policies','apply',before,'fixture_fail_after_first_drop',
  bound('apply',before).replace('DROP POLICY "Participants can view message images" ON storage.objects;',
    "RAISE EXCEPTION 'fixture_fail_after_first_drop';"));
 await reject('late failure rolls back both completed DROPs','apply',before,'fixture_fail_after_both_drops',
  bound('apply',before).replace('changed_count:=2;',"changed_count:=2; RAISE EXCEPTION 'fixture_fail_after_both_drops';"));
 await db.exec('GRANT SELECT(conversation_id) ON public.conversation_participants TO authenticated');
 await reject('column-only legacy exposure refuses before DROP','apply',before,'legacy_storage_policy_retired_table_exposure');
 await db.exec('REVOKE SELECT(conversation_id) ON public.conversation_participants FROM authenticated');
 await db.exec('ALTER POLICY "Participants can upload message images" ON storage.objects TO anon');
 await reject('target role drift refuses before DROP','preflight',null,'legacy_storage_policy_target_drift_or_partial');
 await db.exec('ALTER POLICY "Participants can upload message images" ON storage.objects TO authenticated');
 await db.exec('ALTER POLICY "Participants can view message images" ON storage.objects USING(false)');
 await reject('target expression drift refuses before DROP','apply',before,'legacy_storage_policy_target_drift_or_partial');
 await db.exec('DROP POLICY "Participants can upload message images" ON storage.objects;'+
  'DROP POLICY "Participants can view message images" ON storage.objects;'+read('tests/regression/obsolete-policies-exact.sql'));
 await db.exec('ALTER POLICY legacy_messages_retired_v1 ON storage.objects USING(true) WITH CHECK(true)');
 await reject('legacy Storage fence drift refuses before DROP','preflight',null,'legacy_storage_policy_surviving_policy_drift');
 await db.exec("ALTER POLICY legacy_messages_retired_v1 ON storage.objects USING(bucket_id<>'messages') WITH CHECK(bucket_id<>'messages')");
 await db.exec('ALTER POLICY legacy_browser_retired_v1 ON public.conversation_participants USING(true) WITH CHECK(true)');
 await reject('legacy table fence drift refuses before DROP','apply',before,'legacy_storage_policy_retired_table_fence_drift');
 await db.exec('ALTER POLICY legacy_browser_retired_v1 ON public.conversation_participants USING(false) WITH CHECK(false)');
 await db.exec('DROP POLICY "Participants can upload message images" ON storage.objects');
 await reject('mixed target state is not silently repaired','apply',before,'legacy_storage_policy_target_drift_or_partial');
 await db.exec('DROP POLICY "Participants can view message images" ON storage.objects;'+read('tests/regression/obsolete-policies-exact.sql'));
 const gate=(await db.query("SELECT pg_get_functiondef('public.listing_source_part_allowed_hosted_v1(text,text)'::regprocedure) AS d")).rows[0].d;
 await db.exec('CREATE OR REPLACE FUNCTION public.listing_source_part_allowed_hosted_v1(text,text) RETURNS boolean LANGUAGE sql AS $$SELECT false$$');
 await reject('SOURCE helper definition drift binds preflight to apply','apply',before,'legacy_storage_policy_original_fingerprint_changed');
 await db.exec(gate);
 await db.exec("UPDATE listing_publication_private.hosted_preview_settings SET project_ref='wrong'");
 await reject('wrong project refuses before DROP','apply',before,'legacy_storage_policy_project_binding');
 await db.exec("UPDATE listing_publication_private.hosted_preview_settings SET project_ref='vyjletlmwoiwxsnsunlm'");
 const renewed=await execute('preflight');
 // Target OIDs are intentionally excluded: only exact target definitions matter.
 assert.equal(renewed.authority_fingerprint,before.authority_fingerprint);
 const applied=await execute('apply',before);proof.receipts.apply=applied;
 assert.equal(applied.changed_policy_count,2);assert.equal(applied.state,'after');
 assert.equal(applied.authority_fingerprint,before.authority_fingerprint);
 assert.deepEqual(await catalog(),originalCatalog.filter(x=>!targets.includes(x.polname)));
 assert.deepEqual(await rows(),originalRows);
 proof.cases.push({label:'real apply drops exactly two policies and preserves rows and all surviving policies',passed:true});
 const verified=await execute('verify');proof.receipts.verify=verified;
 assert.equal(verified.state,'after');assert.equal(verified.authority_fingerprint,before.authority_fingerprint);
 proof.cases.push({label:'independent read-only verify confirms installed state and original authority',passed:true});
 const after=await execute('preflight');proof.receipts.already_after=after;
 assert.equal(after.state,'after');const installedCatalog=await catalog();
 const idempotent=await execute('apply',after);proof.receipts.idempotent_apply=idempotent;
 assert.equal(idempotent.changed_policy_count,0);assert.deepEqual(await catalog(),installedCatalog);
 proof.cases.push({label:'complete installed state is idempotent with matching authority and target',passed:true});
 await db.exec('ALTER POLICY legacy_messages_retired_v1 ON storage.objects USING(true) WITH CHECK(true)');
 await reject('both targets absent with surviving fence drift is not accepted','verify',null,'legacy_storage_policy_surviving_policy_drift');
 await db.exec("ALTER POLICY legacy_messages_retired_v1 ON storage.objects USING(bucket_id<>'messages') WITH CHECK(bucket_id<>'messages')");
 assert.equal((await execute('verify')).authority_fingerprint,before.authority_fingerprint);
 assert.deepEqual(await rows(),originalRows);
 proof.passed=true;
}catch(error){proof.failure={code:error.code??null,message:error.message};process.exitCode=1;}
finally{await db.close();fs.writeFileSync(path.join(dir,'sql-proof.json'),JSON.stringify(proof,null,2)+'\n');
 console.log(JSON.stringify({passed:proof.passed,cases:proof.cases.length,failure:proof.failure??null}));}
