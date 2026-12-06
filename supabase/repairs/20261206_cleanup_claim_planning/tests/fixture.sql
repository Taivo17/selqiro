-- Synthetic fixture additions only. The full retained proof/actor/queue bodies
-- are loaded by native.py; this file supplies data, never replacement guards.
ALTER TABLE horse_publication_private.gallery ADD COLUMN attempt_id uuid, ADD COLUMN slot_id uuid,
 ADD COLUMN horse_offer_id uuid, ADD COLUMN image_id bigint, ADD COLUMN ready_id uuid,
 ADD COLUMN web_sha256 bytea, ADD COLUMN web_bytes integer;
ALTER TABLE service_publication_private.gallery ADD COLUMN attempt_id uuid, ADD COLUMN slot_id uuid,
 ADD COLUMN service_id uuid, ADD COLUMN image_id bigint, ADD COLUMN ready_id uuid,
 ADD COLUMN web_sha256 bytea, ADD COLUMN web_bytes integer;
CREATE TABLE public.horse_offers(id uuid PRIMARY KEY,identity_id uuid);
CREATE TABLE public.horse_offer_images(id bigint PRIMARY KEY,horse_offer_id uuid,identity_id uuid,
 original_url text,medium_url text,thumb_url text,storage_path text);
CREATE TABLE public.services(id uuid PRIMARY KEY,identity_id uuid);
CREATE TABLE public.service_images(id bigint PRIMARY KEY,service_id uuid,identity_id uuid,
 original_url text,medium_url text,thumb_url text,storage_path text);

CREATE FUNCTION test_terminal.make_published(p_n integer,p_owner integer DEFAULT 1,
 p_kind text DEFAULT 'ordinary',p_parent integer DEFAULT NULL,p_failure text DEFAULT NULL,p_queue jsonb DEFAULT '{}')
RETURNS uuid LANGUAGE plpgsql AS $seed$
DECLARE a uuid:=test_terminal.uid(p_n*100);s uuid:=test_terminal.uid(p_n*100+1);
 o uuid:=test_terminal.uid(p_n*100+2);web uuid:=test_terminal.uid(p_n*100+3);
 m uuid:=test_terminal.uid(p_n*100+4);wm uuid:=test_terminal.uid(p_n*100+5);
 z uuid:=test_terminal.uid(p_n*100+6);wz uuid:=test_terminal.uid(p_n*100+7);
 ready uuid:=test_terminal.uid(p_n*100+8);event_id uuid:=test_terminal.uid(p_n*100+9);
 content_id uuid:=test_terminal.uid(p_n*100+10);req uuid:=gen_random_uuid();
 u uuid:=test_terminal.uid(p_owner);identity_id uuid:=test_terminal.uid(CASE p_owner WHEN 1 THEN 11 ELSE 21 END);
 url text;web_path text:='v1/'||a::text||'/'||s::text||'/web-v1.webp';
BEGIN
 INSERT INTO listing_publication_private.attempts VALUES(a,u,identity_id,req,
  decode(repeat('a',64),'hex'),NULL,'{}','published',now()-interval '3 days',now()-interval '2 days',now()-interval '2 days');
 INSERT INTO listing_publication_private.slots VALUES(s,a,0,gen_random_uuid(),1024,decode(repeat('a',64),'hex'));
 INSERT INTO listing_publication_private.objects VALUES
  (o,a,s,'source','listing-publication-private','v1/'||a::text||'/'||s::text||'/source.upload',26214400,NULL,NULL),
  (web,a,s,'web','listing-publication-private',web_path,4194304,NULL,NULL);
 INSERT INTO listing_publication_private.cleanup
 SELECT o,bucket_id,CASE p_failure WHEN 'queue_path' THEN 'wrong-path' ELSE object_path END,
  CASE p_failure WHEN 'queue_reason' THEN 'cancelled' ELSE 'published_source' END,
  coalesce(p_queue->>'state','pending'),now()-interval '1 day'+p_n*interval '1 second',
  CASE WHEN p_queue->>'state'='in_flight' THEN gen_random_uuid() END,
  CASE WHEN p_queue->>'state'='in_flight' THEN now()+coalesce((p_queue->>'lease_offset')::interval,interval '-1 minute') END,
  coalesce((p_queue->>'try_count')::integer,0),
  CASE WHEN p_queue?'not_before' THEN now()+(p_queue->>'not_before')::interval END,NULL,NULL
 FROM listing_publication_private.objects WHERE id=o;
 INSERT INTO listing_publication_private.multipart_attempts VALUES(a);
 INSERT INTO listing_publication_private.multipart_sessions VALUES
  (m,o,gen_random_uuid(),'supabase-s3-session-v1',gen_random_uuid(),'completed',now()-interval '3 days',
   'upload-source-'||p_n,z::text,now()-interval '3 days',gen_random_uuid(),
   extract(epoch FROM now()-interval '3 days')::bigint,gen_random_uuid(),'part-etag','complete-etag',z,
   now()-interval '3 days',repeat('a',64),1024,now()-interval '3 days',NULL),
  (wm,web,gen_random_uuid(),'supabase-s3-session-v1',gen_random_uuid(),'completed',now()-interval '3 days',
   'upload-web-'||p_n,wz::text,now()-interval '3 days',gen_random_uuid(),
   extract(epoch FROM now()-interval '3 days')::bigint,gen_random_uuid(),'part-etag','complete-etag',wz,
   now()-interval '3 days',repeat('b',64),512,now()-interval '3 days',NULL);
 INSERT INTO listing_publication_private.web_images VALUES(gen_random_uuid(),a,s,gen_random_uuid(),'ready',
  jsonb_build_object('source_sha256',repeat('a',64),'source_bytes',1024,'web_sha256',repeat('b',64),'web_bytes',512),ready,now()-interval '3 days');
 INSERT INTO storage.objects SELECT z,z::text,bucket_id,object_path FROM listing_publication_private.objects WHERE id=o;
 INSERT INTO storage.objects SELECT wz,wz::text,bucket_id,object_path FROM listing_publication_private.objects WHERE id=web;
 IF p_kind='ordinary' THEN
  url:='/api/v2/listing-media/'||a::text||'/0';
  IF p_parent IS NULL THEN
   INSERT INTO listing_publication_private.publications VALUES(a,p_n,repeat('c',64),now()-interval '2 days','published',NULL);
   INSERT INTO public.listings VALUES(p_n,identity_id,u,u);
   INSERT INTO public.listing_images VALUES(p_n,p_n,u,0,url,url,url);
  ELSE
   INSERT INTO listing_publication_private.managed_image_additions_v1
    VALUES(a,test_terminal.uid(p_parent*100),now()-interval '2 days',ready,1);
   INSERT INTO public.listing_images VALUES(p_n,p_parent,u,1,url,url,url);
  END IF;
 ELSIF p_kind='horse' THEN
  url:='/api/v2/horse-media/'||a::text||'/0';
  INSERT INTO horse_publication_private.commands VALUES(a,'published',u,identity_id,event_id,content_id,req);
  INSERT INTO public.horse_offer_publication_events VALUES(event_id,content_id,identity_id,u,a,'published');
  INSERT INTO public.horse_offers VALUES(content_id,identity_id);
  INSERT INTO public.horse_offer_images VALUES(p_n,content_id,identity_id,url,url,url,web_path);
  INSERT INTO horse_publication_private.gallery(object_id,attempt_id,slot_id,horse_offer_id,image_id,ready_id,web_sha256,web_bytes)
   VALUES(web,a,s,content_id,p_n,ready,decode(repeat('b',64),'hex'),512);
 ELSIF p_kind='service' THEN
  url:='/api/v2/service-media/'||a::text||'/0';
  INSERT INTO service_publication_private.commands VALUES(a,'published',u,identity_id,event_id,content_id,req);
  INSERT INTO service_publication_private.events VALUES(event_id,content_id,identity_id,u,a,'published');
  INSERT INTO public.services VALUES(content_id,identity_id);
  INSERT INTO public.service_images VALUES(p_n,content_id,identity_id,url,url,url,web_path);
  INSERT INTO service_publication_private.gallery(object_id,attempt_id,slot_id,service_id,image_id,ready_id,web_sha256,web_bytes)
   VALUES(web,a,s,content_id,p_n,ready,decode(repeat('b',64),'hex'),512);
 ELSE RAISE EXCEPTION 'fixture_kind'; END IF;
 CASE p_failure
 WHEN 'missing_image' THEN DELETE FROM public.listing_images WHERE id=p_n;
 WHEN 'source_hash' THEN UPDATE listing_publication_private.multipart_sessions SET observed_sha256=repeat('d',64) WHERE id=m;
 WHEN 'source_bytes' THEN UPDATE listing_publication_private.multipart_sessions SET observed_bytes=1025 WHERE id=m;
 WHEN 'source_problem' THEN UPDATE listing_publication_private.multipart_sessions SET problem='incomplete' WHERE id=m;
 WHEN 'source_version' THEN UPDATE storage.objects SET version=gen_random_uuid()::text WHERE id=z;
 WHEN 'source_writer' THEN INSERT INTO storage.s3_multipart_uploads VALUES('upload-source-'||p_n,'listing-publication-private','v1/'||a::text||'/'||s::text||'/source.upload',z::text);
 WHEN 'missing_web' THEN DELETE FROM storage.objects WHERE id=wz;
 WHEN 'web_version' THEN UPDATE storage.objects SET version=gen_random_uuid()::text WHERE id=wz;
 WHEN 'web_writer' THEN INSERT INTO storage.s3_multipart_uploads VALUES('upload-web-'||p_n,'listing-publication-private',web_path,wz::text);
 WHEN 'canonical_url' THEN UPDATE public.listing_images SET original_url='/wrong' WHERE id=p_n;
 WHEN 'deleted_attempt' THEN UPDATE listing_publication_private.attempts SET state='deleted' WHERE id=a;
 WHEN 'prepared_attempt' THEN UPDATE listing_publication_private.attempts SET state='prepared' WHERE id=a;
 WHEN 'open_attempt' THEN UPDATE listing_publication_private.attempts SET closed_at=NULL WHERE id=a;
 WHEN 'web_dispatch' THEN UPDATE listing_publication_private.objects SET dispatch_key=gen_random_uuid() WHERE id=web;
 WHEN 'source_dispatch' THEN UPDATE listing_publication_private.objects SET dispatch_key=gen_random_uuid() WHERE id=o;
 WHEN 'source_path' THEN UPDATE listing_publication_private.objects SET object_path='wrong-path' WHERE id=o;
 WHEN 'web_state' THEN UPDATE listing_publication_private.web_images SET state='prepared' WHERE attempt_id=a;
 WHEN 'horse_event' THEN UPDATE public.horse_offer_publication_events SET decision='rejected' WHERE id=event_id;
 WHEN 'service_hash' THEN UPDATE service_publication_private.gallery SET web_sha256=decode(repeat('c',64),'hex') WHERE object_id=web;
 WHEN 'identity' THEN UPDATE listing_publication_private.attempts SET identity_id=test_terminal.uid(999) WHERE id=a;
 WHEN 'source_state' THEN UPDATE listing_publication_private.multipart_sessions SET state='created' WHERE id=m;
 WHEN 'web_bytes' THEN UPDATE listing_publication_private.multipart_sessions SET observed_bytes=513 WHERE id=wm;
 WHEN 'web_intent' THEN UPDATE listing_publication_private.web_images SET intent=jsonb_set(intent,'{source_bytes}','1025') WHERE attempt_id=a;
 WHEN 'web_cleanup' THEN INSERT INTO listing_publication_private.cleanup
  SELECT web,bucket_id,object_path,'terminal_delete','pending',now(),NULL,NULL,0,NULL,NULL,NULL FROM listing_publication_private.objects WHERE id=web;
 ELSE NULL;
 END CASE;
 RETURN o;
END $seed$;
