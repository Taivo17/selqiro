-- Synthetic, disposable PostgreSQL only. No account data, provider or credentials.
-- Retained functions are loaded verbatim by the native runner from pinned source.
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE ROLE service_role NOLOGIN;
CREATE ROLE authenticator NOLOGIN;
CREATE ROLE selqiro_listing_final_writer_v1 NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS;
GRANT selqiro_listing_final_writer_v1 TO postgres WITH ADMIN FALSE, INHERIT TRUE, SET TRUE;
CREATE SCHEMA auth;
CREATE SCHEMA storage;
CREATE SCHEMA account_lifecycle_private;
CREATE SCHEMA listing_publication_private;
CREATE SCHEMA service_publication_private;
CREATE SCHEMA horse_publication_private;
CREATE SCHEMA jobs_private;
CREATE SCHEMA test_terminal;
REVOKE ALL ON SCHEMA listing_publication_private,service_publication_private,horse_publication_private FROM PUBLIC,anon,authenticated,service_role;
GRANT USAGE ON SCHEMA listing_publication_private,service_publication_private,horse_publication_private TO selqiro_listing_final_writer_v1;
ALTER DEFAULT PRIVILEGES IN SCHEMA listing_publication_private REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
SET check_function_bodies=off;

-- The Auth transport shim is the sole simulated API dependency.
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
 SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid;
$$;
CREATE TABLE auth.users(id uuid PRIMARY KEY,created_at timestamptz,deleted_at timestamptz,banned_until timestamptz);
CREATE TABLE account_lifecycle_private.account_states(account_user_id uuid PRIMARY KEY,state text,revision bigint);
CREATE TABLE public.identities(id uuid PRIMARY KEY,type text,user_id uuid,business_account_id uuid,status text);
CREATE TABLE public.profiles(id uuid PRIMARY KEY,active_identity_id uuid);
CREATE TABLE public.business_members(business_account_id uuid,user_id uuid,status text,PRIMARY KEY(business_account_id,user_id));
CREATE TABLE public.listings(id bigint PRIMARY KEY,identity_id uuid,user_id uuid,created_by_user_id uuid);
CREATE TABLE public.listing_images(id bigint PRIMARY KEY,listing_id bigint,user_id uuid,sort_order integer,
 original_url text,medium_url text,thumb_url text);
ALTER TABLE public.listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listing_images ENABLE ROW LEVEL SECURITY;
-- Deliberately no writer SELECT policies: owner-authoritative absence must still
-- catch public rows hidden from the non-bypass ledger writer.
GRANT SELECT ON public.listings,public.listing_images TO selqiro_listing_final_writer_v1;
CREATE TABLE storage.buckets(id text PRIMARY KEY,public boolean,file_size_limit bigint,allowed_mime_types text[]);
CREATE TABLE storage.objects(id uuid PRIMARY KEY,version text,bucket_id text,name text,UNIQUE(bucket_id,name));
CREATE TABLE storage.s3_multipart_uploads(id text PRIMARY KEY,bucket_id text,key text,version text);
CREATE TABLE storage.s3_multipart_uploads_parts(upload_id text,bucket_id text,key text,version text,part_number integer,
 etag text,size bigint,created_at timestamptz);
CREATE TABLE listing_publication_private.hosted_preview_settings(singleton boolean PRIMARY KEY,project_ref text,
 release_id text,instance_id uuid,enabled boolean,release_ready boolean,storage_authority_version text,installed_at timestamptz);
CREATE TABLE listing_publication_private.hosted_preview_actors(actor_user_id uuid PRIMARY KEY);
CREATE TABLE listing_publication_private.attempts(id uuid PRIMARY KEY,actor_user_id uuid,identity_id uuid,request_key uuid,
 intent_sha256 bytea,payload jsonb,policy_snapshot jsonb,state text,created_at timestamptz,expires_at timestamptz,closed_at timestamptz);
CREATE TABLE listing_publication_private.slots(id uuid PRIMARY KEY,attempt_id uuid,ordinal integer,client_file_id uuid,
 expected_source_bytes integer,expected_source_sha256 bytea,UNIQUE(id,attempt_id));
CREATE TABLE listing_publication_private.objects(id uuid PRIMARY KEY,attempt_id uuid,slot_id uuid,kind text,
 bucket_id text,object_path text,reserved_bytes integer,dispatch_key uuid,dispatch_recorded_at timestamptz);
CREATE TABLE listing_publication_private.cleanup(object_id uuid PRIMARY KEY,bucket_id text,object_path text,reason text,
 state text,enqueued_at timestamptz,work_key uuid,lease_until timestamptz,try_count integer NOT NULL DEFAULT 0,
 not_before timestamptz,last_error text,deleted_at timestamptz);
CREATE TABLE listing_publication_private.publications(attempt_id uuid PRIMARY KEY,listing_id bigint,
 confirmation_sha256 text,published_at timestamptz,state text,deleted_at timestamptz);
CREATE TABLE listing_publication_private.multipart_attempts(attempt_id uuid PRIMARY KEY);
CREATE TABLE listing_publication_private.multipart_sessions(id uuid PRIMARY KEY,object_id uuid UNIQUE,request_key uuid,
 provider_contract text,create_key uuid,state text,created_at timestamptz,upload_id text,storage_version text,
 create_received_at timestamptz,part_key uuid,part_sign_epoch bigint,complete_key uuid,part_etag text,complete_etag text,
 storage_object_id uuid,completed_at timestamptz,observed_sha256 text,observed_bytes integer,verified_at timestamptz,problem text);
CREATE TABLE listing_publication_private.web_images(id uuid PRIMARY KEY,attempt_id uuid,slot_id uuid UNIQUE,request_key uuid,
 state text,intent jsonb,ready_id uuid,ready_at timestamptz);
CREATE TABLE listing_publication_private.managed_image_additions_v1(attempt_id uuid PRIMARY KEY,parent_attempt_id uuid,
 attached_at timestamptz,ready_id uuid,gallery_ordinal integer);
CREATE TABLE listing_publication_private.multipart_auxiliary_receipts(session_id uuid PRIMARY KEY,process_exit_observed_at timestamptz);
CREATE TABLE listing_publication_private.multipart_abort_observations(session_id uuid PRIMARY KEY,observed_at timestamptz);
CREATE TABLE listing_publication_private.write_settlements(object_id uuid PRIMARY KEY);
CREATE TABLE listing_publication_private.source_no_release(object_id uuid PRIMARY KEY);
CREATE TABLE listing_publication_private.source_recorded_no_release(object_id uuid PRIMARY KEY);
CREATE TABLE listing_publication_private.web_write_completions(object_id uuid PRIMARY KEY);
CREATE TABLE service_publication_private.commands(attempt_id uuid PRIMARY KEY,state text,actor_user_id uuid,identity_id uuid,
 publication_event_id uuid,service_id uuid,request_key uuid);
CREATE TABLE service_publication_private.events(id uuid PRIMARY KEY,service_id uuid,identity_id uuid,actor_user_id uuid,submission_key uuid,decision text);
CREATE TABLE service_publication_private.gallery(object_id uuid PRIMARY KEY);
CREATE TABLE horse_publication_private.commands(attempt_id uuid PRIMARY KEY,state text,actor_user_id uuid,identity_id uuid,
 publication_event_id uuid,horse_offer_id uuid,request_key uuid);
CREATE TABLE public.horse_offer_publication_events(id uuid PRIMARY KEY,horse_offer_id uuid,identity_id uuid,actor_user_id uuid,submission_key uuid,decision text);
CREATE TABLE horse_publication_private.gallery(object_id uuid PRIMARY KEY);

CREATE TABLE test_terminal.checks(name text PRIMARY KEY);
CREATE FUNCTION test_terminal.check(p_name text,p_ok boolean) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
 IF p_ok IS DISTINCT FROM true THEN RAISE EXCEPTION 'TEST_FAILED: %',p_name; END IF;
 INSERT INTO test_terminal.checks VALUES(p_name);
END $$;
CREATE FUNCTION test_terminal.reject(p_name text,p_sql text,p_state text) RETURNS void LANGUAGE plpgsql AS $$
DECLARE rejected boolean:=false;
BEGIN
 BEGIN EXECUTE p_sql;
 EXCEPTION WHEN OTHERS THEN
  IF SQLSTATE IS DISTINCT FROM p_state THEN RAISE EXCEPTION 'TEST_WRONG_ERROR: %: % %',p_name,SQLSTATE,SQLERRM; END IF;
  rejected:=true;
 END;
 PERFORM test_terminal.check(p_name,rejected);
END $$;
CREATE FUNCTION test_terminal.run_case(p_name text,p_sql text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
 BEGIN
  EXECUTE p_sql;
  RAISE EXCEPTION 'discard_synthetic_case' USING ERRCODE='Z0001';
 EXCEPTION WHEN SQLSTATE 'Z0001' THEN NULL;
 END;
 PERFORM test_terminal.check(p_name,true);
END $$;
CREATE FUNCTION test_terminal.uid(p_value integer) RETURNS uuid LANGUAGE sql IMMUTABLE AS $$
 SELECT ('00000000-0000-4000-8000-'||lpad(p_value::text,12,'0'))::uuid;
$$;
CREATE FUNCTION test_terminal.reset() RETURNS void LANGUAGE plpgsql AS $$
BEGIN
 -- Each fixture reset precedes its test transaction and uses the private owner.
 -- New immutable receipts are retained; unique fixture IDs never reuse paths.
 DELETE FROM storage.s3_multipart_uploads_parts;
 DELETE FROM storage.s3_multipart_uploads;
 UPDATE public.identities SET status='active';
 UPDATE public.business_members SET status='active';
 UPDATE public.profiles SET active_identity_id=test_terminal.uid(11) WHERE id=test_terminal.uid(1);
END $$;
CREATE FUNCTION test_terminal.make(p_n integer,p_kind text DEFAULT 'web',p_parent integer DEFAULT NULL,p_options jsonb DEFAULT '{}')
RETURNS uuid LANGUAGE plpgsql AS $$
DECLARE a uuid:=test_terminal.uid(p_n*10);s uuid:=test_terminal.uid(p_n*10+1);o uuid:=test_terminal.uid(p_n*10+2);
 m uuid:=test_terminal.uid(p_n*10+3);z uuid:=test_terminal.uid(p_n*10+4);r uuid:=test_terminal.uid(p_n*10+5);
BEGIN
 INSERT INTO listing_publication_private.attempts VALUES(a,test_terminal.uid(1),test_terminal.uid(12),gen_random_uuid(),
  decode(repeat('a',64),'hex'),NULL,'{}','deleted',now()-interval '3 days',now()-interval '2 days',now()-interval '2 days');
 INSERT INTO listing_publication_private.slots VALUES(s,a,0,gen_random_uuid(),1024,decode(repeat('a',64),'hex'));
 INSERT INTO listing_publication_private.objects VALUES(o,a,s,p_kind,'listing-publication-private',
  'v1/'||a::text||'/'||s::text||CASE p_kind WHEN 'source' THEN '/source.upload' ELSE '/web-v1.webp' END,
  CASE p_kind WHEN 'source' THEN 26214400 ELSE 4194304 END,NULL,NULL);
 INSERT INTO listing_publication_private.cleanup
  SELECT o,bucket_id,coalesce(p_options->>'queue_path',object_path),
   coalesce(p_options->>'reason',CASE p_kind WHEN 'source' THEN 'published_source' ELSE 'terminal_delete' END),
   coalesce(p_options->>'state','pending'),now()-interval '1 day'+p_n*interval '1 second',
   CASE WHEN p_options?'state' THEN gen_random_uuid() END,
   CASE WHEN p_options?'state' THEN now()+coalesce((p_options->>'lease_offset')::interval,interval '-1 minute') END,
   coalesce((p_options->>'try_count')::integer,CASE WHEN p_options?'state' THEN 1 ELSE 0 END),
   CASE WHEN p_options?'not_before' THEN now()+(p_options->>'not_before')::interval END,NULL,
   CASE WHEN p_options->>'state'='deleted' THEN now()-interval '1 hour' END
  FROM listing_publication_private.objects WHERE id=o;
 IF p_parent IS NULL THEN
  INSERT INTO listing_publication_private.publications VALUES(a,p_n,repeat('c',64),now()-interval '2 days','deleting',now()-interval '1 day');
 ELSE
  INSERT INTO listing_publication_private.managed_image_additions_v1 VALUES(a,test_terminal.uid(p_parent*10),now()-interval '2 days',r,1);
 END IF;
 INSERT INTO listing_publication_private.multipart_attempts VALUES(a);
 INSERT INTO listing_publication_private.multipart_sessions VALUES(m,o,gen_random_uuid(),'supabase-s3-session-v1',gen_random_uuid(),
  'completed',now()-interval '3 days','upload-'||p_n,z::text,now()-interval '3 days',gen_random_uuid(),
  extract(epoch FROM now()-interval '3 days')::bigint,gen_random_uuid(),'part-etag','complete-etag',z,
  now()-interval '3 days',CASE p_kind WHEN 'source' THEN repeat('a',64) ELSE repeat('b',64) END,
  CASE p_kind WHEN 'source' THEN 1024 ELSE 512 END,now()-interval '3 days',NULL);
 INSERT INTO listing_publication_private.web_images VALUES(gen_random_uuid(),a,s,gen_random_uuid(),'ready',
  jsonb_build_object('source_sha256',repeat('a',64),'source_bytes',1024,'web_sha256',repeat('b',64),'web_bytes',512),r,now()-interval '3 days');
 INSERT INTO storage.objects SELECT z,z::text,bucket_id,object_path FROM listing_publication_private.objects WHERE id=o;
 RETURN o;
END $$;

INSERT INTO public.identities VALUES
 (test_terminal.uid(11),'private',test_terminal.uid(1),NULL,'active'),
 (test_terminal.uid(12),'business',NULL,test_terminal.uid(13),'active'),
 (test_terminal.uid(21),'private',test_terminal.uid(2),NULL,'active');
INSERT INTO public.profiles VALUES(test_terminal.uid(1),test_terminal.uid(11)),(test_terminal.uid(2),test_terminal.uid(21));
INSERT INTO public.business_members VALUES(test_terminal.uid(13),test_terminal.uid(1),'active');
INSERT INTO auth.users VALUES(test_terminal.uid(1),now()-interval '1 year',NULL,NULL),(test_terminal.uid(2),now()-interval '1 year',NULL,NULL);
INSERT INTO account_lifecycle_private.account_states VALUES(test_terminal.uid(1),'active',1),(test_terminal.uid(2),'active',1);
INSERT INTO listing_publication_private.hosted_preview_actors VALUES(test_terminal.uid(1)),(test_terminal.uid(2)),(test_terminal.uid(3));
INSERT INTO listing_publication_private.hosted_preview_settings VALUES(true,'vyjletlmwoiwxsnsunlm',
 'listing-publication-hosted-preview-v1','2d088814-0900-448a-a9d1-7b05470cb1d2',true,true,'source-part-rfc3986-v1',now());
INSERT INTO storage.buckets VALUES('listing-publication-private',false,26214400,ARRAY['application/octet-stream','image/webp']);
