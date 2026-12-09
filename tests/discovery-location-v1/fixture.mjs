import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {setupFixture as retainedSetup,ids} from '../public-profile-marketplace-reliability-v1/fixture.mjs';
export {ids};
export const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
export const read=file=>fs.readFileSync(path.join(root,file),'utf8');
export const moduleFiles=['00_core.sql','01_centers.sql','03_projection.sql','04_readers.sql','05_search.sql'];
export const provenance=[];
export function source(file){const text=read(file);provenance.push({path:file,sha256:crypto.createHash('sha256').update(text).digest('hex')});return text;}
export function declaration(file,name){
 const text=source(file),escaped=name.replaceAll('.','\\.'),match=new RegExp('CREATE (?:OR REPLACE )?FUNCTION '+escaped+'\\(').exec(text);
 assert.ok(match,'retained declaration '+name);
 const tail=text.slice(match.index),delimiter=/\bAS\s+(\$[a-zA-Z_0-9]*\$)/i.exec(tail);
 assert.ok(delimiter,'retained body '+name);const start=delimiter.index+delimiter[0].length;
 const end=tail.indexOf(delimiter[1]+';',start);assert.ok(end>=0);
 return tail.slice(0,end+delimiter[1].length+1).replace(/^CREATE FUNCTION /,'CREATE OR REPLACE FUNCTION ');
}
export async function createDatabase(){
 const location=process.env.SELQIRO_PGLITE_ROOT;
 if(!location)throw new Error('SELQIRO_PGLITE_ROOT must name a separately pinned @electric-sql/pglite 0.3.14 installation');
 const pkg=JSON.parse(fs.readFileSync(path.join(location,'package.json'),'utf8'));
 assert.equal(pkg.version,'0.3.14');
 const {PGlite}=await import(pathToFileURL(path.join(location,'dist/index.js')).href);
 const {cube}=await import(pathToFileURL(path.join(location,'dist/contrib/cube.js')).href);
 const db=new PGlite({database:'postgres',extensions:{cube}});await db.waitReady;return db;
}
export const uid=n=>'01234567-89ab-4cde-8fab-'+String(n).padStart(12,'0');
export function place({country='EE',name='Türi',lat=58.808,lng=25.428,precision='locality'}={}){
 return {country_code:country,country_name:{EE:'Eesti',LV:'Läti',US:'Ameerika Ühendriigid',RU:'Venemaa',FI:'Soome'}[country]||country,
 place_name:name,region_name:'',latitude:lat,longitude:lng,precision,source:'geoapify',source_id:`synthetic:${country}:${name}:${lat}:${lng}`,
 source_kind:precision==='locality'?'city':'county'};
}
export async function role(db,name,sql,args=[]){
 await db.exec('BEGIN; SET LOCAL ROLE '+name);
 try{const result=await db.query(sql,args);await db.exec('COMMIT');return result;}catch(e){await db.exec('ROLLBACK');throw e;}
}
export const rpc=async(db,name,args,as='anon')=>(await role(db,as,'SELECT public.'+name+'('+args.map((_,i)=>'$'+(i+1)).join(',')+') result',args)).rows[0].result;
export const search=(db,scope='marketplace',{country='EE',center=null,filters={},limit=30,cursor=null,as='anon'}={})=>
 rpc(db,`search_public_${scope}_location_v1`,[country,center,filters,limit,cursor],as);
export async function center(db,p=place()){
 return (await rpc(db,'select_discovery_location_center_v1',[p],'service_role')).center;
}
export async function setup(db,{install=true}={}){
 await retainedSetup(db);
 await db.exec(`DELETE FROM public.listing_store_categories;DELETE FROM public.listing_images;DELETE FROM listing_terms_private.listing_terms;
  DELETE FROM public.listings;DELETE FROM public.horse_offer_store_categories;DELETE FROM public.horse_offer_images;DELETE FROM public.horse_offers;
  ALTER TABLE public.horse_offers ADD COLUMN breed text,ADD COLUMN discipline text;
  ALTER TABLE public.identities ADD COLUMN display_name text;
  ALTER TABLE public.business_accounts ADD COLUMN status text DEFAULT 'active',ADD COLUMN name text;
  INSERT INTO public.profiles(id) VALUES('${ids.owner}'),('${ids.otherOwner}');
  CREATE SCHEMA profile_location_private;CREATE SCHEMA offer_location_private;CREATE SCHEMA provider_controls_private;
  CREATE SCHEMA jobs_private;CREATE SCHEMA service_publication_private;
  CREATE TABLE provider_controls_private.hidden_providers(viewer_user_id uuid,provider_identity_id uuid,hidden_until timestamptz);
  CREATE TABLE profile_location_private.lookup_budget(singleton boolean PRIMARY KEY DEFAULT true,attempts timestamptz[] DEFAULT ARRAY[]::timestamptz[]);
  INSERT INTO profile_location_private.lookup_budget(singleton)VALUES(true);
  CREATE TABLE offer_location_private.command_locations(binding_id uuid PRIMARY KEY,user_id uuid,identity_id uuid,offer_kind text,request_key uuid,location jsonb);
  CREATE TABLE offer_location_private.listing_locations(listing_id bigint PRIMARY KEY,binding_id uuid NOT NULL REFERENCES offer_location_private.command_locations);
  CREATE TABLE offer_location_private.horse_locations(horse_offer_id uuid PRIMARY KEY,binding_id uuid NOT NULL REFERENCES offer_location_private.command_locations);
  CREATE TABLE offer_location_private.service_locations(service_id uuid PRIMARY KEY,binding_id uuid NOT NULL REFERENCES offer_location_private.command_locations);
  CREATE TABLE offer_location_private.job_locations(job_id uuid PRIMARY KEY,binding_id uuid NOT NULL REFERENCES offer_location_private.command_locations);
  CREATE TABLE public.services(id uuid PRIMARY KEY,identity_id uuid,title text,description text,category text,subcategory text,
   image_url text,price_amount numeric,currency text,price_type text,country text,city text,location text,
   service_lat double precision,service_lng double precision,status text,sort_order integer,published_at timestamptz,created_at timestamptz,updated_at timestamptz,edit_revision bigint);
  CREATE TABLE service_publication_private.activity(service_id uuid PRIMARY KEY,active_until timestamptz);
  CREATE TABLE service_publication_private.heads(service_id uuid PRIMARY KEY);
  CREATE FUNCTION service_publication_private.has_current_publication(uuid) RETURNS boolean LANGUAGE sql STABLE AS $$SELECT false$$;
  CREATE FUNCTION service_publication_private.image_projection(uuid,boolean) RETURNS jsonb LANGUAGE sql STABLE AS $$SELECT '[]'::jsonb$$;
  CREATE TABLE public.jobs(id uuid PRIMARY KEY,identity_id uuid,created_by_user_id uuid,title text,description text,category text,country_code text,
   city text,location_label text,workplace_type text,employment_type text,working_time text,salary_min numeric,salary_max numeric,salary_currency text,salary_period text,
   status text,edit_revision bigint,created_at timestamptz,updated_at timestamptz,published_at timestamptz,active_until timestamptz,last_confirmed_at timestamptz);
  CREATE TABLE jobs_private.categories(code text PRIMARY KEY);INSERT INTO jobs_private.categories VALUES('transport');
  CREATE FUNCTION public.public_listing_search_document_v1(text,text,text,text,jsonb) RETURNS tsvector LANGUAGE sql IMMUTABLE AS
   $$SELECT to_tsvector('pg_catalog.simple',concat_ws(' ',$1,$2,$3,$4,$5::text))$$;
 `);
 await db.exec(declaration('supabase/releases/profile-location-v1/changes.sql','profile_location_private.valid_location'));
 for(const [file,name] of [
  ['supabase/repairs/20261111_service_activity/01_state.sql','service_publication_private.is_public'],
  ['supabase/releases/account-service-read-fence-v1/visible-to-viewer.sql','service_publication_private.visible_to_viewer'],
  ['supabase/repairs/20261108_service_publication/06_reads_status.sql','service_publication_private.public_fields'],
  ['supabase/repairs/20261116_jobs_public/03_content.sql','jobs_private.content'],
  ['supabase/repairs/20261116_jobs_public/03_content.sql','jobs_private.search_document'],
  ['supabase/repairs/20261121_personal_jobs/03_visibility.sql','jobs_private.is_public'],
  ['supabase/releases/account-job-read-fence-v1/visible-to-viewer.sql','jobs_private.visible_to_viewer'],
  ['supabase/repairs/20261121_job_image_read/01_public_fields.sql','jobs_private.public_fields'],
 ])await db.exec(declaration(file,name));
 if(install)for(const file of moduleFiles)await db.exec(source('supabase/releases/discovery-location-v1/'+file));
 // Boundaries are real PostgreSQL grants/RLS, while publication-finality and
 // media storage are explicit retained fixture witnesses, not production data.
 await db.exec(`REVOKE ALL ON ALL TABLES IN SCHEMA public,profile_location_private,offer_location_private,provider_controls_private,jobs_private,service_publication_private FROM PUBLIC,anon,authenticated,service_role;
  REVOKE ALL ON SCHEMA profile_location_private,offer_location_private,provider_controls_private,jobs_private,service_publication_private FROM PUBLIC,anon,authenticated,service_role;`);
}
export async function listing(db,n,{country='Eesti',identity=ids.private,user=ids.owner,sort='2026-01-01T00:00:00Z',status='active',title='Synthetic listing',location=null}={}){
 await db.query(`INSERT INTO public.listings(id,identity_id,user_id,created_at,status,active_until,title,description,price_kind,price_amount,currency,price_revision,category,subcategory,details,condition,country,city)
  VALUES($1,$2,$3,$4,$5,'2099-01-01',$6,'Synthetic description','fixed',20,'EUR',1,'vehicles','cars','{}','used',$7,'Türi')`,[n,identity,user,sort,status,title,country]);
 await db.query('INSERT INTO listing_terms_private.listing_terms VALUES($1,$2,NULL)',[n,'sale']);
 if(location)await bind(db,'listing',String(n),location,identity,user);
}
export async function bind(db,kind,id,location,identity=ids.private,user=ids.owner){
 const binding=crypto.randomUUID();
 await db.query('INSERT INTO offer_location_private.command_locations VALUES($1,$2,$3,$4,$5,$6)',[binding,user,identity,kind,crypto.randomUUID(),location]);
 const table={listing:'listing_locations',horse_offer:'horse_locations',service:'service_locations',job:'job_locations'}[kind];
 const key={listing:'listing_id',horse_offer:'horse_offer_id',service:'service_id',job:'job_id'}[kind];
 await db.query(`INSERT INTO offer_location_private.${table}(${key},binding_id) VALUES($1,$2) ON CONFLICT(${key}) DO UPDATE SET binding_id=excluded.binding_id`,[id,binding]);
 return binding;
}
export async function service(db,n,{country='Eesti',location=null,status='published',identity=ids.private}={}){
 const id=uid(n);await db.query(`INSERT INTO public.services(id,identity_id,title,description,category,subcategory,currency,price_type,country,city,status,published_at,created_at,updated_at)
  VALUES($1,$2,'Synthetic service','Service description','transport','help','EUR','negotiable',$3,'Türi',$4,'2026-01-01','2026-01-01','2026-01-01')`,[id,identity,country,status]);
 await db.query(`INSERT INTO service_publication_private.activity VALUES($1,'2099-01-01')`,[id]);
 if(location)await bind(db,'service',id,location,identity);return id;
}
export async function job(db,n,{country='EE',location=null,workplace='on_site',status='published',identity=ids.private}={}){
 const id=uid(n);await db.query(`INSERT INTO public.jobs(id,identity_id,created_by_user_id,title,description,category,country_code,city,workplace_type,employment_type,working_time,status,created_at,updated_at,published_at,active_until)
  VALUES($1,$2,$3,'Synthetic job','Job description','transport',$4,'Türi',$5,'task','flexible',$6,'2026-01-01','2026-01-01','2026-01-01','2099-01-01')`,[id,identity,ids.owner,country,workplace,status]);
 if(location)await bind(db,'job',id,location,identity);return id;
}
