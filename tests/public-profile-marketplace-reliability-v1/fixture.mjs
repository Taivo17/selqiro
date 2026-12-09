import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

export const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
export const read=file=>fs.readFileSync(path.join(root,file),'utf8');
export const priorPath='supabase/releases/listing-offer-terms-v1/07_profile.sql';
export const candidatePath='supabase/releases/public-profile-marketplace-reliability-v1/profile-marketplace-v2.sql';
export const signature='public.get_public_profile_marketplace_v2(text,uuid,integer,integer)';
export const mediaBasePath='supabase/repairs/20261120_profile_media/apply.sql';
export const mediaLoadRepairPath='supabase/repairs/20261120_profile_media_load/apply.sql';
export const slotAssetSignature='profile_media_private.slot_asset(uuid,text)';
export function slotAssetDefinition({obsolete=false}={}) {
 const source=read(obsolete?mediaBasePath:mediaLoadRepairPath);
 const prefix=obsolete?'CREATE FUNCTION profile_media_private.slot_asset(':'CREATE OR REPLACE FUNCTION profile_media_private.slot_asset(';
 const start=source.indexOf(prefix),end=source.indexOf('$media$;',start);
 if(start<0||end<start)throw new Error('Exact reviewed slot_asset source is missing');
 return source.slice(start,end+'$media$;'.length).replace(/^CREATE FUNCTION /,'CREATE OR REPLACE FUNCTION ');
}
export const ids={private:'11111111-1111-4111-8111-111111111111',business:'22222222-2222-4222-8222-222222222222',
 other:'33333333-3333-4333-8333-333333333333',avatar:'44444444-4444-4444-8444-444444444444',
 owner:'a1111111-1111-4111-8111-111111111111',businessOwner:'a2222222-2222-4222-8222-222222222222',
 otherOwner:'a3333333-3333-4333-8333-333333333333',viewer:'a4444444-4444-4444-8444-444444444444',
 root:'b1111111-1111-4111-8111-111111111111',child:'b2222222-2222-4222-8222-222222222222',foreign:'b3333333-3333-4333-8333-333333333333'};

/** Exact old/new profile SQL and the accepted current media helpers. The later
 * media-load repair replaced slot_asset after the original media installation.
 * Account/horse
 * eligibility adapters use synthetic booleans; this does not execute the full
 * production publication-finality graph or prove production timing. */
export async function setupFixture(db,{candidate=true}={}){
 await db.exec(`CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN BYPASSRLS;
 CREATE SCHEMA auth; CREATE SCHEMA account_lifecycle_private; CREATE SCHEMA horse_publication_private;
 CREATE SCHEMA listing_terms_private; CREATE SCHEMA profile_media_private;
 CREATE TABLE public.identities(id uuid PRIMARY KEY,type text,status text,user_id uuid,business_account_id uuid,avatar_url text);
 CREATE TABLE public.identity_profiles(id uuid DEFAULT gen_random_uuid(),identity_id uuid,slug text,display_name text,avatar_url text,banner_url text);
 CREATE TABLE public.profiles(id uuid PRIMARY KEY,avatar_url text,banner_url text);
 CREATE TABLE public.business_accounts(id uuid PRIMARY KEY,owner_user_id uuid);
 CREATE TABLE public.user_blocks(blocker_id uuid,blocked_id uuid);
 CREATE TABLE public.store_categories(id uuid PRIMARY KEY,identity_id uuid,parent_id uuid);
 CREATE TABLE public.listing_store_categories(listing_id bigint,store_category_id uuid);
 CREATE TABLE public.horse_offer_store_categories(horse_offer_id uuid,store_category_id uuid);
 CREATE TABLE public.listings(id bigint PRIMARY KEY,identity_id uuid,user_id uuid,created_at timestamptz,status text,active_until timestamptz,
 title text,description text,price_kind text,price_amount numeric,currency text,price_revision bigint,price text,
 category text,subcategory text,details jsonb,condition text,country text,city text,image text);
 CREATE TABLE public.listing_images(id uuid PRIMARY KEY,listing_id bigint,thumb_url text,medium_url text,original_url text,is_primary boolean,sort_order int,created_at timestamptz);
 CREATE TABLE listing_terms_private.listing_terms(listing_id bigint PRIMARY KEY,transaction_kind text,rental_period text);
 CREATE TABLE public.horse_offers(id uuid PRIMARY KEY,identity_id uuid,created_by_user_id uuid,created_at timestamptz,title text,description text,offer_type text,details jsonb,city text,fixture_public boolean,fixture_price jsonb);
 CREATE TABLE public.horse_offer_images(id uuid PRIMARY KEY,horse_offer_id uuid,original_url text,is_primary boolean,sort_order int,created_at timestamptz);
 CREATE TABLE account_lifecycle_private.fixture_accounts(id uuid PRIMARY KEY,available boolean);
 CREATE TABLE profile_media_private.identity_state(identity_id uuid PRIMARY KEY,avatar_managed boolean,avatar_asset_id uuid,cover_managed boolean,cover_asset_id uuid);
 CREATE TABLE profile_media_private.assets(asset_id uuid PRIMARY KEY,identity_id uuid,slot text,status text,object_name text,width int,height int);
 CREATE FUNCTION public.listing_actor_uid_hosted_v1() RETURNS uuid LANGUAGE sql STABLE SET search_path=pg_catalog AS
 'SELECT nullif(current_setting(''fixture.actor'',true),'''')::uuid';
 CREATE FUNCTION account_lifecycle_private.account_is_available(p uuid) RETURNS boolean LANGUAGE sql STABLE SET search_path=pg_catalog AS
 'SELECT coalesce((SELECT available FROM account_lifecycle_private.fixture_accounts WHERE id=p),false)';
 CREATE FUNCTION horse_publication_private.is_public(p uuid) RETURNS boolean LANGUAGE sql STABLE SET search_path=pg_catalog AS
 'SELECT coalesce((SELECT fixture_public FROM public.horse_offers WHERE id=p),false)';
 CREATE FUNCTION horse_publication_private.public_price(h public.horse_offers) RETURNS jsonb LANGUAGE sql STABLE SET search_path=pg_catalog AS 'SELECT h.fixture_price';
 CREATE FUNCTION listing_terms_private.project_terms(k text,p text) RETURNS jsonb LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS
 'SELECT CASE WHEN k IS NULL THEN NULL ELSE jsonb_build_object(''version'',1,''transaction_kind'',k,''rental_period'',p) END';
 CREATE FUNCTION public.listing_price_read_model_v1(k text,a numeric,c text,r bigint,p text) RETURNS jsonb LANGUAGE plpgsql STABLE SET search_path=pg_catalog AS $fn$
 BEGIN
  IF p='fixture-unpaged-price-must-not-run' THEN RAISE EXCEPTION 'fixture_unpaged_hydration';END IF;
  RETURN jsonb_build_object('version',1,'kind',k,'amount',CASE WHEN k='fixed' THEN trim_scale(a)::text ELSE NULL END,
   'currency',CASE WHEN k='fixed' THEN c ELSE NULL END,'legacy_text',CASE WHEN k IS NULL THEN p ELSE NULL END,'legacy_amount',NULL);
 END $fn$;
 `);
 const media=read(mediaBasePath);
 await db.exec(media.slice(media.indexOf('CREATE FUNCTION profile_media_private.public_url('),media.indexOf('CREATE FUNCTION profile_media_private.snapshot(')));
 await db.exec(slotAssetDefinition());
 await db.exec(read(priorPath).replace('FUNCTION public.get_public_profile_marketplace_v2(', 'FUNCTION public.fixture_prior_profile_marketplace('));
 await db.exec(read(candidate?candidatePath:priorPath));
 await db.exec(`REVOKE ALL ON ALL TABLES IN SCHEMA public,account_lifecycle_private,profile_media_private,listing_terms_private FROM PUBLIC,anon,authenticated;
 REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public,account_lifecycle_private,profile_media_private,listing_terms_private,horse_publication_private FROM PUBLIC,anon,authenticated;
 GRANT USAGE ON SCHEMA public TO anon,authenticated;
 GRANT EXECUTE ON FUNCTION ${signature},public.fixture_prior_profile_marketplace(text,uuid,integer,integer) TO anon,authenticated;
 INSERT INTO account_lifecycle_private.fixture_accounts VALUES('${ids.owner}',true),('${ids.businessOwner}',true),('${ids.otherOwner}',true),('${ids.viewer}',true);
 INSERT INTO public.business_accounts VALUES('c2222222-2222-4222-8222-222222222222','${ids.businessOwner}');
 INSERT INTO public.identities VALUES('${ids.private}','private','active','${ids.owner}',NULL,NULL),
 ('${ids.business}','business','active','${ids.owner}','c2222222-2222-4222-8222-222222222222',NULL),
 ('${ids.other}','private','active','${ids.otherOwner}',NULL,NULL),('${ids.avatar}','private','active','${ids.owner}',NULL,NULL);
 INSERT INTO public.identity_profiles(identity_id,slug,display_name,avatar_url) VALUES
 ('${ids.private}','private-seller','Private seller','https://images.invalid/private.webp'),
 ('${ids.business}','business-seller','Business seller','https://images.invalid/business.webp'),
 ('${ids.other}','other-seller','Other seller',NULL),('${ids.avatar}','avatar-seller','Avatar seller',NULL);
 INSERT INTO public.store_categories VALUES('${ids.root}','${ids.private}',NULL),('${ids.child}','${ids.private}','${ids.root}'),('${ids.foreign}','${ids.other}',NULL);
 INSERT INTO public.listings SELECT n,'${ids.private}','${ids.owner}','2026-01-01T12:00Z'::timestamptz-(n||' seconds')::interval,
 'active','2099-01-01','Listing '||n,'Description '||n,'fixed',25.5,'EUR',1,NULL,'vehicles',NULL,'{}','used','Estonia','Paide',NULL FROM generate_series(1,48)n;
 INSERT INTO listing_terms_private.listing_terms SELECT n,CASE WHEN n%3=0 THEN 'rent' WHEN n%3=1 THEN 'sale' ELSE 'wanted' END,CASE WHEN n%3=0 THEN 'month' ELSE NULL END FROM generate_series(1,48)n;
 INSERT INTO public.listing_store_categories SELECT n,'${ids.child}' FROM generate_series(1,48)n WHERE n%2=0;
 INSERT INTO public.listing_images SELECT ('d1111111-1111-4111-8111-'||lpad(n::text,12,'0'))::uuid,n,
 '/api/v2/listing-media/eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee/0',NULL,NULL,true,0,'2026-01-01' FROM generate_series(1,48)n;
 INSERT INTO public.horse_offers SELECT ('e1111111-1111-4111-8111-'||lpad(n::text,12,'0'))::uuid,'${ids.private}','${ids.owner}',
 '2026-01-01T12:00Z'::timestamptz-(n||' seconds')::interval,'Horse '||n,'Horse description',
 (ARRAY['sale','free_transfer','lease','co_rider','wanted'])[n],'{"wanted":{"search_area":{"city_or_municipality":"Tartu"}}}', 'Paide',true,
 jsonb_build_object('kind',CASE WHEN n=2 THEN 'free' WHEN n=5 THEN 'budget' ELSE 'fixed' END,
 'amount',CASE WHEN n=2 THEN NULL ELSE '100' END,'currency','EUR','period',CASE WHEN n IN(3,4) THEN 'month' ELSE NULL END) FROM generate_series(1,5)n;
 INSERT INTO public.horse_offer_images SELECT ('f1111111-1111-4111-8111-'||lpad(n::text,12,'0'))::uuid,
 ('e1111111-1111-4111-8111-'||lpad(n::text,12,'0'))::uuid,'/api/v2/horse-media/eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee/0',true,0,'2026-01-01' FROM generate_series(1,5)n;
 INSERT INTO public.horse_offer_store_categories SELECT id,'${ids.child}' FROM public.horse_offers;
 INSERT INTO public.listings SELECT id+10000,'${ids.business}','${ids.owner}',created_at,status,active_until,title,description,price_kind,price_amount,currency,price_revision,price,category,subcategory,details,condition,country,city,image FROM public.listings WHERE id<=2;
 INSERT INTO public.listings SELECT id+20000,'${ids.avatar}','${ids.owner}',created_at,status,active_until,title,description,price_kind,price_amount,currency,price_revision,price,category,subcategory,details,condition,country,city,image FROM public.listings WHERE id<=2;
 INSERT INTO public.listings SELECT id+30000,'${ids.other}','${ids.otherOwner}',created_at,status,active_until,title,description,price_kind,price_amount,currency,price_revision,price,category,subcategory,details,condition,country,city,image FROM public.listings WHERE id<=2;
 `);
}

export async function result(db,{slug='private-seller',category=null,limit=24,offset=0,prior=false,actor=null,role='anon'}={}, {ownTransaction=true}={}){
 if(ownTransaction) await db.exec('BEGIN');
 try{
  await db.query('SELECT set_config($1,$2,true)',['fixture.actor',actor??'']);
  await db.exec('SET LOCAL ROLE '+role);
  const value=(await db.query('SELECT public.'+(prior?'fixture_prior_profile_marketplace':'get_public_profile_marketplace_v2')+'($1,$2,$3,$4) value',[slug,category,limit,offset])).rows[0].value;
  await db.exec(ownTransaction?'ROLLBACK':'RESET ROLE');return value;
 }catch(error){if(ownTransaction) await db.exec('ROLLBACK');throw error;}
}
