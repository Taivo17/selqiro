import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {createNativeDatabase} from './native-runtime.mjs';

const sql=name=>fs.readFileSync(new URL('../../supabase/releases/featured-discovery-v1/'+name,import.meta.url),'utf8');
const id=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const ADMIN=id(1),VIEWER=id(2),OTHER=id(3),OWNER_IDENTITY=id(101),VIEWER_IDENTITY=id(102),OTHER_IDENTITY=id(103);
const grantName='grant_featured_test_entitlement_v1',revokeName='revoke_featured_test_entitlement_v1',readName='get_featured_test_operation_v1';

test('native test activation and signed visible-impression transaction boundaries',async t=>{
 const db=await createNativeDatabase();let checks=0;
 const check=async(name,body)=>t.test(name,async()=>{await body();checks++;});
 const invoke=async(name,args,{role='service_role',client=db,actor=''}={})=>{
  await client.query('BEGIN');
  try{
   await client.query('SET LOCAL ROLE '+role);
   await client.query("SELECT set_config('request.jwt.claim.role',$1,true),set_config('fixture.actor',$2,true)",[role,actor]);
   const value=(await client.query('SELECT public.'+name+'('+args.map((_,n)=>'$'+(n+1)).join(',')+') AS value',args)).rows[0].value;
   await client.query('COMMIT');return value;
  }catch(error){await client.query('ROLLBACK');throw error;}
 };
 const rejected=(fn,message,code)=>assert.rejects(fn,error=>{
  if(message)assert.equal(error.message,message);if(code)assert.equal(error.code,code);return true;
 });
 const totals=async()=>{
  const row=(await db.query(`SELECT (SELECT count(*)::int FROM featured_discovery_private.impression_receipts) receipts,
   (SELECT coalesce(sum(visible_count),0)::int FROM featured_discovery_private.impression_daily) views`)).rows[0];return row;
 };
 const token=async(entitlement,seed=crypto.randomUUID(),filters={},actor='',center=null)=>{
  await db.query("SELECT set_config('fixture.actor',$1,false)",[actor]);
  try{return (await db.query(`SELECT featured_discovery_private.issue_impression_token($1,$2,
   featured_discovery_private.read_context('marketplace','EE',$3,$4)) value`,[entitlement,seed,center,filters])).rows[0].value;}
  finally{await db.query("SELECT set_config('fixture.actor','',false)");}
 };
 const record=(value,options={})=>invoke('record_featured_impression_v1',[value],{role:'anon',...options});
 let grant,args;
 try{
  await db.exec(`CREATE ROLE anon NOLOGIN;CREATE ROLE authenticated NOLOGIN;CREATE ROLE service_role NOLOGIN;
   CREATE SCHEMA extensions;CREATE EXTENSION pgcrypto WITH SCHEMA extensions;
   CREATE SCHEMA auth;GRANT USAGE ON SCHEMA auth TO anon,authenticated,service_role;
   CREATE FUNCTION auth.role() RETURNS text LANGUAGE sql STABLE AS $$SELECT current_setting('request.jwt.claim.role',true)$$;
   CREATE TABLE public.admin_users(user_id uuid PRIMARY KEY,is_active boolean NOT NULL DEFAULT true);
   CREATE TABLE public.profiles(id uuid PRIMARY KEY,active_identity_id uuid);
   CREATE SCHEMA account_lifecycle_private;
   CREATE TABLE account_lifecycle_private.fixture_accounts(user_id uuid PRIMARY KEY,available boolean NOT NULL DEFAULT true);
   CREATE FUNCTION account_lifecycle_private.account_is_available(uuid) RETURNS boolean LANGUAGE sql STABLE AS
    $$SELECT coalesce((SELECT available FROM account_lifecycle_private.fixture_accounts WHERE user_id=$1),false)$$;
   CREATE FUNCTION public.listing_actor_uid_hosted_v1() RETURNS uuid LANGUAGE sql STABLE AS
    $$SELECT nullif(current_setting('fixture.actor',true),'')::uuid$$;
   CREATE SCHEMA discovery_private;CREATE TABLE discovery_private.countries(code text PRIMARY KEY);
   INSERT INTO discovery_private.countries VALUES('EE'),('FI');
   CREATE TABLE discovery_private.fixture_offers(kind text,offer_id text,identity_id uuid,country_code text,
    scope text DEFAULT 'marketplace',title text DEFAULT 'Synthetic offer',visible boolean DEFAULT true,PRIMARY KEY(kind,offer_id));
   CREATE TABLE discovery_private.fixture_centers(id uuid PRIMARY KEY,country_code text,center_hash text);
   INSERT INTO public.admin_users VALUES('${ADMIN}',true);
   INSERT INTO account_lifecycle_private.fixture_accounts(user_id) VALUES('${ADMIN}'),('${VIEWER}'),('${OTHER}');
   INSERT INTO public.profiles VALUES('${ADMIN}','${OWNER_IDENTITY}'),('${VIEWER}','${VIEWER_IDENTITY}'),('${OTHER}','${OTHER_IDENTITY}');
   INSERT INTO discovery_private.fixture_offers(kind,offer_id,identity_id,country_code)
    VALUES('listing','1','${OWNER_IDENTITY}','EE'),('listing','2','${OWNER_IDENTITY}','EE'),('listing','3','${OWNER_IDENTITY}','EE');
   REVOKE ALL ON ALL TABLES IN SCHEMA public,account_lifecycle_private,discovery_private FROM PUBLIC,anon,authenticated,service_role;
  `);
  await db.exec(sql('00_schema.sql'));
  // These witnesses deliberately isolate commerce from the separately exercised
  // canonical discovery reader. No test claims they prove publication filters.
  await db.exec(`
   CREATE FUNCTION featured_discovery_private.eligible_offer(text,text,uuid,text) RETURNS boolean
   LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$SELECT EXISTS(
    SELECT 1 FROM discovery_private.fixture_offers WHERE kind=$1 AND offer_id=$2 AND identity_id=$3 AND country_code=$4 AND visible)$$;
   CREATE FUNCTION featured_discovery_private.read_context(p_scope text,p_country text,p_center uuid,p_filters jsonb) RETURNS jsonb
   LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$DECLARE a uuid:=public.listing_actor_uid_hosted_v1();i uuid;h text;BEGIN
    IF p_scope NOT IN ('marketplace','services','jobs') OR NOT EXISTS(SELECT 1 FROM discovery_private.countries WHERE code=p_country)
     OR jsonb_typeof(p_filters) IS DISTINCT FROM 'object' THEN RAISE EXCEPTION 'fixture_context_invalid' USING ERRCODE='22023';END IF;
    IF a IS NOT NULL THEN SELECT active_identity_id INTO i FROM public.profiles WHERE id=a;END IF;
    IF p_center IS NOT NULL THEN SELECT center_hash INTO h FROM discovery_private.fixture_centers WHERE id=p_center AND country_code=p_country;
     IF NOT FOUND THEN RAISE EXCEPTION 'fixture_center_missing' USING ERRCODE='22023';END IF;END IF;
    RETURN jsonb_build_object('scope',p_scope,'country_code',p_country,'center_id',p_center,'view','local','filters',p_filters,
     'viewer_user_id',a,'viewer_identity_id',i,'center_hash',h);END$$;
   CREATE FUNCTION featured_discovery_private.visible_entitlements(p_context jsonb,p_offer_refs jsonb DEFAULT NULL)
   RETURNS TABLE(entitlement_id uuid,kind text,id text,identity_id uuid,country_code text,featured_until timestamptz,distance_m float8,location_precision text)
   LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
    SELECT e.id,e.kind,e.offer_id,e.identity_id,e.country_code,e.ends_at,NULL::float8,NULL::text
    FROM featured_discovery_private.entitlements e JOIN discovery_private.fixture_offers o
     ON o.kind=e.kind AND o.offer_id=e.offer_id AND o.identity_id=e.identity_id AND o.country_code=e.country_code
    WHERE e.source='test' AND e.revoked_at IS NULL AND e.starts_at<=statement_timestamp() AND e.ends_at>statement_timestamp()
     AND o.visible AND o.country_code=p_context->>'country_code' AND o.scope=p_context->>'scope'
     AND (coalesce(p_context->'filters'->>'query','')='' OR o.title ILIKE '%'||(p_context->'filters'->>'query')||'%')
     AND (p_offer_refs IS NULL OR EXISTS(SELECT 1 FROM jsonb_array_elements(p_offer_refs) ref WHERE ref->>'kind'=e.kind AND ref->>'id'=e.offer_id))
   $$;
  `);
  await db.exec(sql('02_test_activation.sql'));await db.exec(sql('03_impressions.sql'));
  const times=(await db.query("SELECT statement_timestamp()-interval '1 minute' start,statement_timestamp()+interval '1 hour' finish")).rows[0];
  args=[ADMIN,crypto.randomUUID(),'listing','1',OWNER_IDENTITY,'EE',times.start.toISOString(),times.finish.toISOString(),'Explicit synthetic test'];

  await check('browser roles and service role cannot inspect or write private entitlement, key or observation tables',async()=>{
   for(const role of ['anon','authenticated','service_role']){
    for(const table of ['entitlements','test_commands','impression_signing_key','impression_receipts','impression_daily']){
     const p=(await db.query(`SELECT has_table_privilege($1,$2,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE') allowed`,[role,'featured_discovery_private.'+table])).rows[0];
     assert.equal(p.allowed,false);
    }
    assert.equal((await db.query(`SELECT has_schema_privilege($1,'featured_discovery_private','USAGE') allowed`,[role])).rows[0].allowed,false);
   }
   for(const role of ['anon','authenticated']){
    await rejected(()=>invoke(grantName,args,{role}),null,'42501');
    await rejected(()=>invoke(readName,[ADMIN,args[1]],{role}),null,'42501');
    await rejected(()=>invoke('purge_featured_impression_receipts_v1',[10],{role}),null,'42501');
   }
   await rejected(()=>record('invalid',{role:'service_role'}),null,'42501');
  });
  await check('trusted caller still requires a current active administrator and available account',async()=>{
   await rejected(()=>invoke(grantName,[VIEWER,...args.slice(1)]),'FEATURED_TEST_FORBIDDEN','42501');
   await db.query('UPDATE public.admin_users SET is_active=false WHERE user_id=$1',[ADMIN]);
   await rejected(()=>invoke(grantName,args),'FEATURED_TEST_FORBIDDEN','42501');
   await db.query('UPDATE public.admin_users SET is_active=true WHERE user_id=$1',[ADMIN]);
   await db.query('UPDATE account_lifecycle_private.fixture_accounts SET available=false WHERE user_id=$1',[ADMIN]);
   await rejected(()=>invoke(grantName,args),'FEATURED_TEST_FORBIDDEN','42501');
   await db.query('UPDATE account_lifecycle_private.fixture_accounts SET available=true WHERE user_id=$1',[ADMIN]);
  });
  await check('missing duration, invalid market, absent offer and wrong ownership cannot grant visibility',async()=>{
   for(const [index,value] of [[6,null],[7,null],[7,args[6]],[5,'ee'],[8,'   ']]){
    const invalid=[...args];invalid[index]=value;await rejected(()=>invoke(grantName,invalid),'FEATURED_TEST_INPUT_INVALID','22023');
   }
   for(const [index,value] of [[3,'999'],[4,OTHER_IDENTITY],[5,'FI']]){
    const invalid=[...args];invalid[index]=value;await rejected(()=>invoke(grantName,invalid),'FEATURED_TEST_OFFER_UNAVAILABLE','42501');
   }
   assert.equal((await db.query('SELECT count(*)::int n FROM featured_discovery_private.entitlements')).rows[0].n,0);
  });
  await check('explicit test activation returns the exact reviewed period and an idempotent audit receipt',async()=>{
   grant=await invoke(grantName,args);assert.equal(grant.contract,'featured-test-v1');assert.equal(grant.source,'test');assert.equal(grant.state,'active');assert.equal(grant.outcome,'applied');
   assert.equal(Date.parse(grant.starts_at),Date.parse(args[6]));assert.equal(Date.parse(grant.ends_at),Date.parse(args[7]));
   assert.equal(grant.operation_key,args[1]);assert.equal(grant.offer_id,'1');
   const replay=await invoke(grantName,args);assert.equal(replay.entitlement_id,grant.entitlement_id);assert.equal(replay.outcome,'replayed');
   const changed=[...args];changed[8]='Changed audit reason';await rejected(()=>invoke(grantName,changed),'FEATURED_TEST_REQUEST_CONFLICT','22023');
   assert.equal((await db.query('SELECT count(*)::int n FROM featured_discovery_private.entitlements')).rows[0].n,1);
  });
  await check('an overlapping second grant and post-grant commercial mutation are refused',async()=>{
   const overlap=[...args];overlap[1]=crypto.randomUUID();await rejected(()=>invoke(grantName,overlap),'FEATURED_TEST_PERIOD_OVERLAPS','22023');
   await rejected(()=>db.query("UPDATE featured_discovery_private.entitlements SET ends_at=ends_at+interval '1 hour' WHERE id=$1",[grant.entitlement_id]),'FEATURED_ENTITLEMENT_IMMUTABLE','42501');
   await rejected(()=>db.query("UPDATE featured_discovery_private.entitlements SET source='paid' WHERE id=$1",[grant.entitlement_id]),'FEATURED_ENTITLEMENT_IMMUTABLE','42501');
   await rejected(()=>db.query("UPDATE featured_discovery_private.test_commands SET reason='rewritten' WHERE operation_key=$1",[args[1]]),'FEATURED_TEST_AUDIT_IMMUTABLE','55000');
  });
  await check('independent operation lookup works in a read-only transaction and never repeats a write',async()=>{
   await db.query('BEGIN READ ONLY;SET LOCAL ROLE service_role');
   try{
    await db.query("SELECT set_config('request.jwt.claim.role','service_role',true)");
    const value=(await db.query('SELECT public.get_featured_test_operation_v1($1,$2) value',[ADMIN,args[1]])).rows[0].value;
    assert.equal(value.outcome,'observed');assert.equal(value.entitlement_id,grant.entitlement_id);await db.query('COMMIT');
   }catch(error){await db.query('ROLLBACK');throw error;}
   const absent=await invoke(readName,[ADMIN,crypto.randomUUID()]);assert.equal(absent.outcome,'not_found');
  });
  await check('issuing fifteen tokens writes no observations and exposes no viewer identifiers',async()=>{
   for(let n=0;n<15;n++){
    const value=await token(grant.entitlement_id,crypto.randomUUID(),{},VIEWER);assert.match(value,/^fi1\.[A-Za-z0-9_-]+\.[0-9a-f]{64}$/);assert(value.length<=16384);
    const decoded=JSON.parse(Buffer.from(value.split('.')[1],'base64url').toString('utf8'));
    assert.equal(decoded.exp-decoded.iat,300);assert.equal(JSON.stringify(decoded).includes(VIEWER),false);assert.equal(JSON.stringify(decoded).includes(VIEWER_IDENTITY),false);
   }
   assert.deepEqual(await totals(),{receipts:0,views:0});
  });
  await check('one visible submission records once; duplicate calls and changed filter tokens keep the same visit-offer count',async()=>{
   const seed=crypto.randomUUID(),value=await token(grant.entitlement_id,seed);
   assert.equal((await record(value)).outcome,'recorded');assert.equal((await record(value)).outcome,'duplicate');
   assert.equal((await record(await token(grant.entitlement_id,seed,{query:'Synthetic'}))).outcome,'duplicate');
   assert.deepEqual(await totals(),{receipts:1,views:1});
   assert.equal((await record(await token(grant.entitlement_id))).outcome,'recorded');assert.deepEqual(await totals(),{receipts:2,views:2});
  });
  await check('malformed, tampered and over-size tokens cannot alter the counts',async()=>{
   const valid=await token(grant.entitlement_id),parts=valid.split('.');
   const payload=JSON.parse(Buffer.from(parts[1],'base64url').toString('utf8'));payload.seed=crypto.randomUUID();
   const tampered='fi1.'+Buffer.from(JSON.stringify(payload)).toString('base64url')+'.'+parts[2];
   const before=await totals();
   for(const value of [null,'','invalid','fi1.x.'+'0'.repeat(64),tampered,valid+'x','x'.repeat(17000),valid.replace(/.$/,'z')])assert.equal((await record(value)).outcome,'ignored');
   assert.deepEqual(await totals(),before);
  });
  await check('viewer and active-profile changes invalidate an otherwise signed token',async()=>{
   const value=await token(grant.entitlement_id,crypto.randomUUID(),{},VIEWER),before=await totals();
   assert.equal((await record(value,{role:'authenticated',actor:OTHER})).outcome,'ignored');
   assert.equal((await record(value)).outcome,'ignored');
   await db.query('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[OTHER_IDENTITY,VIEWER]);
   assert.equal((await record(value,{role:'authenticated',actor:VIEWER})).outcome,'ignored');
   await db.query('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[VIEWER_IDENTITY,VIEWER]);
   assert.deepEqual(await totals(),before);
   assert.equal((await record(value,{role:'authenticated',actor:VIEWER})).outcome,'recorded');
  });
  await check('valid signatures cannot bypass current content, ownership, country, filter or center visibility',async()=>{
   for(const [change,restore] of [
    ["UPDATE discovery_private.fixture_offers SET visible=false WHERE offer_id='1'","UPDATE discovery_private.fixture_offers SET visible=true WHERE offer_id='1'"],
    ["UPDATE discovery_private.fixture_offers SET title='Another offer' WHERE offer_id='1'","UPDATE discovery_private.fixture_offers SET title='Synthetic offer' WHERE offer_id='1'"],
    ["UPDATE discovery_private.fixture_offers SET country_code='FI' WHERE offer_id='1'","UPDATE discovery_private.fixture_offers SET country_code='EE' WHERE offer_id='1'"],
    [`UPDATE discovery_private.fixture_offers SET identity_id='${OTHER_IDENTITY}' WHERE offer_id='1'`,`UPDATE discovery_private.fixture_offers SET identity_id='${OWNER_IDENTITY}' WHERE offer_id='1'`],
   ]){
    const value=await token(grant.entitlement_id,crypto.randomUUID(),{query:'Synthetic'}),before=await totals();
    await db.exec(change);assert.equal((await record(value)).outcome,'ignored');await db.exec(restore);assert.deepEqual(await totals(),before);
   }
   const selectedCenter=id(501);await db.query('INSERT INTO discovery_private.fixture_centers VALUES($1,$2,$3)',[selectedCenter,'EE','original']);
   const value=await token(grant.entitlement_id,crypto.randomUUID(),{},'',selectedCenter),before=await totals();
   await db.query("UPDATE discovery_private.fixture_centers SET center_hash='changed' WHERE id=$1",[selectedCenter]);
   assert.equal((await record(value)).outcome,'ignored');assert.deepEqual(await totals(),before);
  });
  await check('expired and future issued tokens are ignored even with a correct server signature',async()=>{
   const value=await token(grant.entitlement_id),parts=value.split('.'),original=JSON.parse(Buffer.from(parts[1],'base64url').toString('utf8'));
   const key=(await db.query('SELECT signing_key FROM featured_discovery_private.impression_signing_key')).rows[0].signing_key;
   const before=await totals();
   for(const shift of [-600,600]){
    const payload={...original,iat:original.iat+shift,exp:original.exp+shift},body=Buffer.from(JSON.stringify(payload)).toString('base64url');
    const signature=crypto.createHmac('sha256',key).update('featured-impression-v1:'+body+':[null, null]').digest('hex');
    assert.equal((await record('fi1.'+body+'.'+signature)).outcome,'ignored');
   }
   assert.deepEqual(await totals(),before);
  });
  await check('concurrent visible submissions produce one aggregate increment',async()=>{
   const first=await db.connect(),second=await db.connect(),value=await token(grant.entitlement_id),before=await totals();
   const results=await Promise.all([record(value,{client:first}),record(value,{client:second})]);
   assert.deepEqual(results.map(x=>x.outcome).sort(),['duplicate','recorded']);
   assert.deepEqual(await totals(),{receipts:before.receipts+1,views:before.views+1});
  });
  await check('a failed aggregate write rolls back its dedupe receipt, so a safe later retry can count',async()=>{
   await db.exec(`CREATE FUNCTION featured_discovery_private.fixture_abort_daily() RETURNS trigger LANGUAGE plpgsql AS $$BEGIN RAISE EXCEPTION 'fixture_daily_failure';END$$;
    CREATE TRIGGER fixture_abort_daily BEFORE INSERT OR UPDATE ON featured_discovery_private.impression_daily FOR EACH ROW EXECUTE FUNCTION featured_discovery_private.fixture_abort_daily();`);
   const value=await token(grant.entitlement_id),before=await totals();
   await rejected(()=>record(value),'fixture_daily_failure');assert.deepEqual(await totals(),before);
   await db.exec('DROP TRIGGER fixture_abort_daily ON featured_discovery_private.impression_daily;DROP FUNCTION featured_discovery_private.fixture_abort_daily();');
   assert.equal((await record(value)).outcome,'recorded');
  });
  await check('concurrent duplicate grant requests create one entitlement and one command',async()=>{
   const inputs=[...args];inputs[1]=crypto.randomUUID();inputs[3]='2';
   const first=await db.connect(),second=await db.connect();
   const results=await Promise.all([invoke(grantName,inputs,{client:first}),invoke(grantName,inputs,{client:second})]);
   assert.deepEqual(results.map(x=>x.outcome).sort(),['applied','replayed']);assert.equal(results[0].entitlement_id,results[1].entitlement_id);
   assert.equal((await db.query('SELECT count(*)::int n FROM featured_discovery_private.test_commands WHERE operation_key=$1',[inputs[1]])).rows[0].n,1);
  });
  await check('revocation is one-way, idempotent, auditable and immediately invalidates outstanding tokens',async()=>{
   const value=await token(grant.entitlement_id),before=await totals(),operation=crypto.randomUUID();
   const receipt=await invoke(revokeName,[ADMIN,operation,grant.entitlement_id,'End the explicit fixture test']);assert.equal(receipt.state,'revoked');assert.equal(receipt.outcome,'applied');
   assert.equal((await invoke(revokeName,[ADMIN,operation,grant.entitlement_id,'End the explicit fixture test'])).outcome,'replayed');
   assert.equal((await invoke(readName,[ADMIN,operation])).state,'revoked');
   assert.equal((await record(value)).outcome,'ignored');assert.deepEqual(await totals(),before);
   assert.equal((await invoke(grantName,args)).state,'revoked');
   await rejected(()=>db.query('UPDATE featured_discovery_private.entitlements SET revoked_at=NULL,revoked_by_user_id=NULL,revoked_reason=NULL WHERE id=$1',[grant.entitlement_id]),'FEATURED_ENTITLEMENT_IMMUTABLE','42501');
   await rejected(()=>invoke(revokeName,[ADMIN,args[1],grant.entitlement_id,'Wrong reused key']),'FEATURED_TEST_REQUEST_CONFLICT','22023');
   await rejected(()=>invoke(revokeName,[ADMIN,crypto.randomUUID(),id(999),'Missing entitlement']),'FEATURED_TEST_OFFER_UNAVAILABLE','42501');
  });
  await check('receipt storage is minimal and expiry cleanup obeys its bound without changing aggregates',async()=>{
   const columns=(await db.query("SELECT column_name FROM information_schema.columns WHERE table_schema='featured_discovery_private' AND table_name='impression_receipts' ORDER BY ordinal_position")).rows.map(x=>x.column_name);
   assert.deepEqual(columns,['receipt_hash','expires_at']);
   const validity=(await db.query("SELECT bool_and(expires_at>statement_timestamp()+interval '47 hours' AND expires_at<=statement_timestamp()+interval '48 hours') ok FROM featured_discovery_private.impression_receipts")).rows[0].ok;assert.equal(validity,true);
   await db.exec("INSERT INTO featured_discovery_private.impression_receipts SELECT sha256(convert_to('expired-fixture:'||n,'UTF8')),statement_timestamp()-interval '1 day' FROM generate_series(1,10)n");
   const views=(await totals()).views;assert.equal(await invoke('purge_featured_impression_receipts_v1',[3]),3);
   assert.equal((await db.query('SELECT count(*)::int n FROM featured_discovery_private.impression_receipts WHERE expires_at<statement_timestamp()')).rows[0].n,7);
   assert.equal(await invoke('purge_featured_impression_receipts_v1',[500]),7);assert.equal((await totals()).views,views);
   await rejected(()=>invoke('purge_featured_impression_receipts_v1',[5001]),'FEATURED_IMPRESSION_PURGE_INVALID','22023');
  });
  console.log(JSON.stringify({scope:'featured_activation_impression_native',postgres:(await db.query('SHOW server_version')).rows[0].server_version,
   checks,passed:true,hosted_requests:0,fixture_discovery_helpers:true,real_release_modules:['00_schema.sql','02_test_activation.sql','03_impressions.sql']}));
 }finally{await db.close();}
});
