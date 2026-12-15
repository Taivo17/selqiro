import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
export const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
export const provenance=[];
export const read=file=>fs.readFileSync(path.join(root,file),'utf8');
export function declaration(file,name){
 const text=read(file);provenance.push({file,sha256:crypto.createHash('sha256').update(text).digest('hex')});
 const m=new RegExp('CREATE (?:OR REPLACE )?FUNCTION '+name.replaceAll('.','\\.')+'\\(').exec(text);assert(m,name);
 const tail=text.slice(m.index),d=/\bAS\s+(\$[a-zA-Z_0-9]*\$)/i.exec(tail);assert(d,name);
 const end=tail.indexOf(d[1]+';',d.index+d[0].length);assert(end>=0,name);
 return tail.slice(0,end+d[1].length+1).replace(/^CREATE FUNCTION /,'CREATE OR REPLACE FUNCTION ');
}
export const modules=['01-state.sql','02-visibility.sql','03-readers.sql','04-backfill.sql'];
export async function fixture(db){
 await db.query(read('tests/profile-following-v1/sql-fixture.sql'));
 await db.query(read('supabase/releases/profile-following-v1/changes.sql'));
 await db.query(read('tests/profile-announcements-v1/sql/storage-fixture.sql'));
 for(const name of ['01-state.sql','02-context.sql','03-post-rpc.sql'])
  await db.query(read('supabase/releases/profile-announcements-v1/'+name));
 await db.query(`ALTER TABLE public.identities ADD COLUMN display_name text;
 ALTER TABLE public.identity_profiles ADD COLUMN display_name text,ADD COLUMN avatar_url text;
 CREATE SCHEMA IF NOT EXISTS provider_controls_private;
 CREATE TABLE provider_controls_private.hidden_providers(viewer_user_id uuid,provider_identity_id uuid,hidden_until timestamptz,PRIMARY KEY(viewer_user_id,provider_identity_id));
 CREATE SCHEMA discovery_private;CREATE SCHEMA listing_terms_private;CREATE SCHEMA horse_publication_private;CREATE SCHEMA owner_content_removal_private;
 CREATE TABLE public.listings(id bigint PRIMARY KEY,identity_id uuid,user_id uuid,created_at timestamptz,status text,active_until timestamptz,title text,description text,
  price_kind text,price_amount numeric,currency text,price_revision bigint,price text,category text,subcategory text,details jsonb,condition text,country text,city text,image text);
 CREATE TABLE public.listing_images(id uuid PRIMARY KEY,listing_id bigint,is_primary boolean,sort_order integer,created_at timestamptz,thumb_url text,medium_url text,original_url text);
 CREATE TABLE listing_terms_private.listing_terms(listing_id bigint PRIMARY KEY,transaction_kind text,rental_period text,revision bigint);
 CREATE TABLE public.horse_offers(id uuid PRIMARY KEY,identity_id uuid,created_by_user_id uuid,status text,created_at timestamptz,published_at timestamptz,active_until timestamptz,
  title text,description text,offer_type text,price_type text,price_amount numeric,details jsonb,city text,breed text,discipline text,finality_valid boolean DEFAULT true);
 CREATE TABLE public.horse_offer_images(id uuid PRIMARY KEY,horse_offer_id uuid,is_primary boolean,sort_order integer,created_at timestamptz,original_url text);
 CREATE TABLE owner_content_removal_private.fixture_removed(kind text,id uuid,PRIMARY KEY(kind,id));
 CREATE FUNCTION owner_content_removal_private.is_removed(text,uuid) RETURNS boolean LANGUAGE sql STABLE AS $$SELECT EXISTS(SELECT 1 FROM owner_content_removal_private.fixture_removed WHERE kind=$1 AND id=$2)$$;
 -- Two explicit retained-subsystem witnesses. News does not change or retest
 -- the existing price validator or publication finality state machine.
 CREATE FUNCTION public.listing_price_tuple_valid_v1(text,numeric,text,bigint,text) RETURNS boolean LANGUAGE sql IMMUTABLE AS $$SELECT true$$;
 CREATE FUNCTION horse_publication_private.has_current_publication(uuid) RETURNS boolean LANGUAGE sql STABLE AS $$SELECT coalesce((SELECT finality_valid FROM public.horse_offers WHERE id=$1),false)$$;
 CREATE FUNCTION public.listing_actor_uid_hosted_v1() RETURNS uuid LANGUAGE sql STABLE AS $$SELECT auth.uid()$$;
 CREATE FUNCTION public.public_listing_search_document_v1(text,text,text,text,jsonb) RETURNS tsvector LANGUAGE sql IMMUTABLE AS $$SELECT to_tsvector('pg_catalog.simple',concat_ws(' ',$1,$2,$3,$4,$5::text))$$;`);
 for(const [file,name] of [
  ['supabase/releases/listing-offer-terms-v1/01_terms.sql','listing_terms_private.project_terms'],
  ['supabase/releases/listing-publication-hosted-preview-v1/40_read_models_and_owner.sql','public.listing_price_read_model_v1'],
  ['supabase/repairs/20261108_horse_lifecycle/01_lifecycle_core.sql','horse_publication_private.effective_active_until'],
  ['supabase/releases/owner-content-removal-v1/03-horse.sql','horse_publication_private.is_public'],
  ['supabase/repairs/20261108_horse_publication/07_public.sql','horse_publication_private.public_price'],
  ['supabase/releases/discovery-location-v1/04_readers.sql','discovery_private.eligible'],
  ['supabase/releases/discovery-location-v1/04_readers.sql','discovery_private.card'],
 ])await db.query(declaration(file,name));
 await db.query(`REVOKE ALL ON ALL TABLES IN SCHEMA public,provider_controls_private,discovery_private,horse_publication_private,listing_terms_private,owner_content_removal_private FROM PUBLIC,anon,authenticated,service_role;
 REVOKE ALL ON SCHEMA provider_controls_private,discovery_private,horse_publication_private,listing_terms_private,owner_content_removal_private FROM PUBLIC,anon,authenticated,service_role;`);
}
export async function install(db){for(const file of modules)await db.query(read('supabase/releases/profile-news-v1/'+file));}
