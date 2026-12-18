import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {createDatabase as wasmDatabase, setup as discoverySetup, declaration, root} from '../discovery-location-v1/fixture.mjs';
export {listing,service,job,bind,place,center,search,role,rpc,ids,uid} from '../discovery-location-v1/fixture.mjs';
export const release='supabase/releases/featured-discovery-v1/';
export const source=file=>fs.readFileSync(path.join(root,file),'utf8');

export async function createDatabase(){
 if(process.env.FEATURED_READER_NATIVE==='1'){
  const {createNativeDatabase}=await import('../featured-discovery-v1/native-runtime.mjs');
  const native=await createNativeDatabase();
  return {...native,realImpressions:true,query:(sql,args=[])=>native.query(sql,args.map(value=>Array.isArray(value)?JSON.stringify(value):value))};
 }
 if(!process.env.SELQIRO_FEATURED_TEST_PORT)return wasmDatabase();
 const port=Number(process.env.SELQIRO_FEATURED_TEST_PORT),runtime=process.env.SELQIRO_FEATURED_TEST_RUNTIME;
 assert(Number.isInteger(port)&&port>1024&&port<65536&&runtime,'explicit isolated native fixture runtime');
 const require=createRequire(path.join(runtime,'package.json')),{Client}=require('pg');
 const client=new Client({host:'127.0.0.1',port,user:'postgres',database:'selqiro_featured_readers'});
 await client.connect();
 const row=(await client.query("SELECT current_database() name,current_setting('data_directory') directory")).rows[0];
 assert.equal(row.name,'selqiro_featured_readers');assert.equal(row.directory,process.env.SELQIRO_FEATURED_TEST_DATA);
 const parameters=values=>values?.map(value=>Array.isArray(value)?JSON.stringify(value):value);
 return {query:(sql,values)=>client.query(sql,parameters(values)),exec:sql=>client.query(sql),close:()=>client.end()};
}
export async function setup(db){
 await discoverySetup(db);
 await db.exec(`ALTER TABLE public.profiles ADD COLUMN active_identity_id uuid;
  ALTER TABLE public.horse_offers ADD COLUMN published_at timestamptz;
  ALTER TABLE public.listings ADD COLUMN is_featured boolean DEFAULT false,ADD COLUMN featured_until timestamptz;`);
 // The installed publication-order repair is retained for ordinary results.
 for(const name of ['discovery_private.refresh','discovery_private.search'])
  await db.exec(declaration('supabase/repairs/20261210_discovery_publication_order/changes.sql',name));
 await db.exec(source(release+'00_schema.sql'));
 await db.exec(source(release+'01_readers.sql'));
 if(db.realImpressions){
  await db.exec('CREATE SCHEMA extensions;CREATE EXTENSION pgcrypto WITH SCHEMA extensions;');
  await db.exec(source(release+'03_impressions.sql'));return;
 }
 // This explicit token witness isolates the reader tests from crypto telemetry.
 // Actual signing, replay and impression privileges have their own native suite.
 await db.exec(`CREATE FUNCTION featured_discovery_private.issue_impression_token(uuid,uuid,jsonb)
  RETURNS text LANGUAGE sql STABLE SET search_path=pg_catalog AS $$SELECT 'reader-fixture.'||$1::text$$;
  REVOKE ALL ON FUNCTION featured_discovery_private.issue_impression_token(uuid,uuid,jsonb) FROM PUBLIC,anon,authenticated,service_role;`);
}
export async function grant(db,kind,id,{identity='11111111-1111-4111-8111-111111111111',country='EE',
 starts='2000-01-01',ends='2099-01-01',revoked=false}={}){
 const grantId=crypto.randomUUID();
 await db.query(`INSERT INTO featured_discovery_private.entitlements(id,kind,offer_id,identity_id,country_code,starts_at,ends_at,
  operation_key,reason,created_by_user_id,revoked_at,revoked_by_user_id,revoked_reason)
  VALUES($1,$2,$3,$4,$5,$6,$7,$8,'Explicit synthetic reader test',$9,
   CASE WHEN $10 THEN statement_timestamp() END,CASE WHEN $10 THEN $9::uuid END,CASE WHEN $10 THEN 'Synthetic revocation' END)`,
  [grantId,kind,String(id),identity,country,starts,ends,crypto.randomUUID(),'a1111111-1111-4111-8111-111111111111',revoked]);
 return grantId;
}
export async function featured(db,{scope='marketplace',country='EE',center=null,filters={},
 seed='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',limit=15,cursor=null,as='anon'}={}){
 const {rpc}=await import('../discovery-location-v1/fixture.mjs');
 return rpc(db,'search_public_featured_discovery_v1',[scope,country,center,filters,seed,limit,cursor],as);
}
export async function status(db,refs,{scope='marketplace',country='EE',center=null,filters={},as='anon'}={}){
 const {rpc}=await import('../discovery-location-v1/fixture.mjs');
 return rpc(db,'get_public_featured_discovery_status_v1',[scope,country,center,filters,refs],as);
}
