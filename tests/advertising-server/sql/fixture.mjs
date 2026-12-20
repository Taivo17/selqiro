// Disposable native PostgreSQL only. No hosted database, network or credentials.
// Old ownership functions and canonical center DDL are extracted verbatim from
// the accepted repository sources. Tests independently verify their retained pins.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
export {createNativeDatabase} from './native-runtime.mjs';
export const root=fileURLToPath(new URL('../../../',import.meta.url));
export const dir=path.join(root,'supabase/releases/advertising-drafts-v1');
export const read=file=>fs.readFileSync(path.join(dir,file),'utf8');
export const source=file=>fs.readFileSync(path.join(root,file),'utf8');
export const digest=value=>crypto.createHash('sha256').update(value).digest('hex');
export const U=n=>'90000000-0000-4000-8000-'+String(n).padStart(12,'0');
export const ids={user:U(1),identity:U(101),otherUser:U(2),otherIdentity:U(102),
 businessUser:U(3),businessIdentity:U(103),business:U(203),memberUser:U(4),
 city:U(301),foreignCity:U(302),county:U(303)};
export const parts=['00_schema.sql','01_context.sql','02_draft.sql','03_media.sql','04_cleanup.sql'];

export async function setup(db,{install=false,seed=true}={}){
 await db.exec(`SET search_path=pg_catalog;
 CREATE ROLE anon NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
 CREATE ROLE authenticated NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
 CREATE ROLE service_role NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE BYPASSRLS;
 CREATE ROLE supabase_auth_admin NOLOGIN;
 REVOKE CREATE ON SCHEMA public FROM PUBLIC;
 CREATE SCHEMA auth AUTHORIZATION supabase_auth_admin;
 CREATE SCHEMA account_lifecycle_private AUTHORIZATION postgres;
 CREATE SCHEMA profile_location_private AUTHORIZATION postgres;
 CREATE SCHEMA discovery_private AUTHORIZATION postgres;
 CREATE SCHEMA storage AUTHORIZATION postgres;
 REVOKE ALL ON SCHEMA account_lifecycle_private,profile_location_private,discovery_private FROM PUBLIC,anon,authenticated,service_role;
 GRANT USAGE ON SCHEMA public,auth,storage TO anon,authenticated,service_role;
 GRANT USAGE ON SCHEMA auth TO postgres;
 CREATE TABLE auth.users(id uuid PRIMARY KEY,created_at timestamptz,deleted_at timestamptz,banned_until timestamptz);
 CREATE TABLE account_lifecycle_private.account_states(account_user_id uuid PRIMARY KEY,state text,revision bigint);
 CREATE TABLE public.profiles(id uuid PRIMARY KEY,active_identity_id uuid);
 CREATE TABLE public.identities(id uuid PRIMARY KEY,type text,user_id uuid,business_account_id uuid,display_name text,status text);
 CREATE TABLE public.business_accounts(id uuid PRIMARY KEY,owner_user_id uuid,status text);
 CREATE TABLE public.business_members(business_account_id uuid,user_id uuid,status text,PRIMARY KEY(business_account_id,user_id));
 CREATE TABLE storage.buckets(id text PRIMARY KEY,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 CREATE TABLE storage.objects(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),bucket_id text,name text);
 ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
 CREATE POLICY fixture_existing_permissive ON storage.objects TO anon,authenticated USING(true) WITH CHECK(true);
 GRANT SELECT,INSERT,UPDATE,DELETE ON storage.objects TO anon,authenticated,service_role;
 INSERT INTO storage.buckets VALUES('listing-publication-private',false,26214400,ARRAY['application/octet-stream','image/webp']);`);
 // Exact accepted auth.role() catalog definition (retained listing-price fixture).
 // Body whitespace is intentional: pg_get_functiondef must match c96a9358….
 await db.exec(source('tests/advertising-server/sql/auth-role.sql'));
 const location=source('supabase/releases/profile-location-v1/changes.sql');
 for(const [name,args] of [['valid_location','jsonb'],['require_account','uuid'],['lock_owner','uuid,uuid']]){
  const start=location.indexOf('CREATE FUNCTION profile_location_private.'+name+'(');
  const endText='REVOKE ALL ON FUNCTION profile_location_private.'+name+'('+args+') FROM PUBLIC,anon,authenticated,service_role;';
  const end=location.indexOf(endText,start);assert(start>=0&&end>start,name);
  await db.exec(location.slice(start,end+endText.length));
 }
 const countries=source('supabase/releases/discovery-location-v1/00_core.sql');
 const countrySql=countries.match(/CREATE TABLE discovery_private\.countries\([^\n]+\);/u)?.[0];assert(countrySql);
 const centers=source('supabase/releases/discovery-location-v1/01_centers.sql');
 const centerSql=centers.match(/CREATE TABLE discovery_private\.centers \([\s\S]+?\n\);/u)?.[0];assert(centerSql);
 await db.exec(countrySql+'\n'+centerSql+`\nALTER TABLE discovery_private.countries ENABLE ROW LEVEL SECURITY;
 ALTER TABLE discovery_private.centers ENABLE ROW LEVEL SECURITY;
 REVOKE ALL ON TABLE discovery_private.countries,discovery_private.centers FROM PUBLIC,anon,authenticated,service_role;`);
 for(const table of ['auth.users','account_lifecycle_private.account_states','public.profiles','public.identities','public.business_accounts','public.business_members']){
  await db.exec('ALTER TABLE '+table+' ENABLE ROW LEVEL SECURITY; REVOKE ALL ON TABLE '+table+' FROM PUBLIC,anon,authenticated,service_role;');
 }
 if(seed)await seedData(db);
 if(install)for(const part of parts)await db.exec(read(part));
}
export const location=(country='EE',kind='city')=>({country_code:country,country_name:country==='EE'?'Eesti':'Soome',
 place_name:country==='EE'?'Paide':'Helsinki',region_name:country==='EE'?'Järva maakond':'Uusimaa',
 latitude:country==='EE'?58.885:60.1699,longitude:country==='EE'?25.557:24.9384,
 precision:kind==='city'?'locality':'region',source:'geoapify',source_id:'fixture-'+country+'-'+kind,source_kind:kind});
export async function seedData(db){
 for(const [user,identity] of [[ids.user,ids.identity],[ids.otherUser,ids.otherIdentity],[ids.businessUser,ids.businessIdentity],[ids.memberUser,U(104)]]){
  await db.query('INSERT INTO auth.users(id,created_at) VALUES($1,clock_timestamp())',[user]);
  await db.query("INSERT INTO account_lifecycle_private.account_states VALUES($1,'active',1)",[user]);
  await db.query('INSERT INTO public.profiles VALUES($1,$2)',[user,identity]);
  await db.query("INSERT INTO public.identities VALUES($1,'private',$2,NULL,'Synthetic owner','active')",[identity,user]);
 }
 await db.query("INSERT INTO public.business_accounts VALUES($1,$2,'active')",[ids.business,ids.businessUser]);
 await db.query("INSERT INTO public.business_members VALUES($1,$2,'active'),($1,$3,'active')",[ids.business,ids.businessUser,ids.memberUser]);
 await db.query("UPDATE public.identities SET type='business',user_id=NULL,business_account_id=$1 WHERE id=$2",[ids.business,ids.businessIdentity]);
 await db.query("INSERT INTO discovery_private.countries VALUES('EE','Estonia','Eesti'),('FI','Finland','Soome'),('US','United States','Ameerika Ühendriigid')");
 for(const [id,country,kind] of [[ids.city,'EE','city'],[ids.foreignCity,'FI','city'],[ids.county,'EE','county']]){
  await db.query("INSERT INTO discovery_private.centers(id,location,location_hash,country_code) VALUES($1,$2::jsonb,sha256(convert_to($2::jsonb::text,'UTF8')),$3)",[id,JSON.stringify(location(country,kind)),country]);
 }
}
export async function invoke(db,name,args,{role='service_role',jwtRole=role,client=db}={}){
 await client.query('BEGIN');
 try{
  assert(['service_role','authenticated','anon','postgres'].includes(role));
  await client.query('SET LOCAL ROLE '+role);
  await client.query("SELECT set_config('request.jwt.claim.role',$1,true)",[jwtRole]);
  const wire=(await client.query('SELECT public.'+name+'('+args.map((_,n)=>'$'+(n+1)).join(',')+') result',
   args.map(value=>value!==null&&typeof value==='object'?JSON.stringify(value):value))).rows[0].result;
  await client.query('COMMIT');return wire;
 }catch(error){await client.query('ROLLBACK');throw error;}
}
export const fields=(overrides={})=>JSON.stringify({version:2,fields:{advertiserName:'Local cafe',headline:'Lunch in Paide',
 description:'Synthetic draft',destinationUrl:'https://example.test/menu',countryCode:'EE',surface:'products',
 scope:'country',centerId:'',radiusKm:'25',...overrides}});
export const draft=(overrides={})=>({draftId:U(401),contentRevision:crypto.randomUUID(),fields:fields(),photoId:null,...overrides});
export const save=(db,expected,next,value,options={})=>invoke(db,'save_my_advertising_draft_v1',
 [options.user??ids.user,options.identity??ids.identity,expected,next,value],options);
export const get=(db,options={})=>invoke(db,'get_my_advertising_draft_v1',[options.user??ids.user,options.identity??ids.identity],options);
export const pgHash=async(db,value)=>(await db.query("SELECT encode(sha256(convert_to($1::jsonb::text,'UTF8')),'hex') value",[JSON.stringify(value)])).rows[0].value;
export const catalog=async db=>(await db.query(read('catalog-query.sql'))).rows[0].result;
