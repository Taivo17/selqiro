BEGIN ISOLATION LEVEL READ COMMITTED;
SET LOCAL search_path=pg_catalog;
SET LOCAL timezone='UTC';
SET LOCAL jit=off;
SET LOCAL statement_timeout='25s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='30s';
DO $owner_removal_authority$
BEGIN
 IF current_user<>'postgres' OR NOT has_database_privilege(current_user,current_database(),'CREATE')
  OR NOT has_schema_privilege(current_user,'public','CREATE') THEN
  RAISE EXCEPTION 'OWNER_REMOVAL_INSTALLER_AUTHORITY_REQUIRED' USING ERRCODE='42501'; END IF;
END;
$owner_removal_authority$;
DO $owner_removal_lock$ BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-owner-content-removal-release-v1',0));
END; $owner_removal_lock$;
LOCK TABLE public.services,public.service_images,public.service_store_categories,
 service_publication_private.commands,service_publication_private.activity,
 public.horse_offers,public.horse_offer_images,horse_publication_private.commands,
public.horse_offer_publication_events,public.jobs,jobs_private.requests,
public.listings,public.listing_images IN SHARE ROW EXCLUSIVE MODE;
DO $owner_removal_guard$ DECLARE observed text; BEGIN
 SELECT digest INTO observed FROM (
WITH catalog AS (
-- Catalog only; no application content rows, URLs, credentials or provider objects.
WITH wanted(name) AS (VALUES
 ('horse_publication_private.cleanup_object_eligible'),
 ('horse_publication_private.is_public'),
 ('horse_publication_private.lock_cleanup_context'),
 ('jobs_private.require_actor'),
 ('jobs_private.require_available_accounts_v1'),
 ('listing_contact_private.guard_conversation'),
 ('listing_contact_private.guard_message'),
 ('listing_publication_private.close_locked_attempt'),
 ('listing_publication_private.guard_managed_image'),
 ('listing_publication_private.guard_managed_listing'),
 ('listing_publication_private.multipart_object_fully_deleted'),
 ('listing_publication_private.object_cleanup_state'),
 ('listing_publication_private.protect_attempt'),
 ('listing_publication_private.protect_cleanup'),
 ('listing_publication_private.require_actor'),
 ('messaging_private_v2.protect_attached_photo'),
 ('owner_content_removal_private.apply_legacy_delete'),
 ('owner_content_removal_private.files_remaining'),
 ('owner_content_removal_private.guard_job'),
 ('owner_content_removal_private.guard_legacy_image'),
 ('owner_content_removal_private.guard_legacy_listing'),
 ('owner_content_removal_private.guard_service'),
 ('owner_content_removal_private.is_removed'),
 ('owner_content_removal_private.legacy_command'),
 ('owner_content_removal_private.legacy_delete_authorized'),
 ('owner_content_removal_private.legacy_listing_id'),
 ('owner_content_removal_private.legacy_receipt_json'),
 ('owner_content_removal_private.legacy_snapshot'),
 ('owner_content_removal_private.match_legacy_receipt'),
 ('owner_content_removal_private.match_receipt'),
 ('owner_content_removal_private.protect_receipt'),
 ('owner_content_removal_private.receipt_json'),
 ('owner_content_removal_private.reject_removed_write'),
 ('owner_content_removal_private.remove_horse'),
 ('owner_content_removal_private.remove_job'),
 ('owner_content_removal_private.remove_service'),
 ('owner_content_removal_private.require_actor'),
 ('owner_content_removal_private.valid_command'),
 ('profile_location_private.lock_owner'),
 ('profile_location_private.require_account'),
 ('public.current_user_has_identity_access'),
 ('public.get_my_horse_offer_lifecycle_v1'),
 ('public.get_my_horse_offer_v1'),
 ('public.get_my_job_v1'),
 ('public.get_my_job_with_location_v2'),
 ('public.get_my_jobs_v1'),
 ('public.get_my_legacy_listing_removal_v1'),
 ('public.get_my_managed_listing_v2'),
 ('public.get_my_marketplace_items_v1'),
 ('public.get_my_owner_content_removal_v1'),
 ('public.get_my_removed_content_cleanup_v1'),
 ('public.get_my_service_activity_v1'),
 ('public.get_my_service_publication_snapshot_v1'),
 ('public.get_my_service_publications_v1'),
 ('public.get_my_service_publications_v2'),
 ('public.guard_listing_price_v2'),
 ('public.listing_actor_uid_hosted_v1'),
 ('public.listing_contact_is_managed_v1'),
 ('public.listing_final_guard_state_v1'),
 ('public.prepare_my_legacy_listing_removal_v1'),
 ('public.remove_my_legacy_listing_v1'),
 ('public.remove_my_owner_content_v1'),
 ('public.renew_my_service_activity_v1'),
 ('public.set_my_service_activity_v1'),
 ('service_publication_private.cleanup_object_eligible'),
 ('service_publication_private.lock_cleanup_context')
), functions AS (
 SELECT p.*,n.nspname,pg_catalog.pg_get_functiondef(p.oid) definition
 FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
 LEFT JOIN wanted w ON w.name=n.nspname||'.'||p.proname
 WHERE p.prokind='f' AND (w.name IS NOT NULL OR n.nspname='owner_content_removal_private')
), tables(name) AS (VALUES ('public.services'),('public.service_images'),('public.service_store_categories'),
 ('service_publication_private.commands'),('service_publication_private.activity'),('public.horse_offers'),
 ('public.horse_offer_images'),('horse_publication_private.commands'),('public.horse_offer_publication_events'),
 ('public.jobs'),('jobs_private.requests'),('owner_content_removal_private.receipts'),
 ('owner_content_removal_private.legacy_receipts'),('public.listings'),('public.listing_images'),
 ('public.listing_store_categories'),('public.messages'),('public.conversations')),
 rows AS (
 SELECT t.name,c.oid,c.relowner,c.relrowsecurity,c.relforcerowsecurity,c.relkind,c.relacl
 FROM tables t LEFT JOIN pg_catalog.pg_class c ON c.oid=pg_catalog.to_regclass(t.name)
)
SELECT jsonb_build_object(
 'functions',coalesce((SELECT jsonb_agg(jsonb_build_object(
  'signature',f.nspname||'.'||f.proname||'('||pg_catalog.pg_get_function_identity_arguments(f.oid)||')',
  'definition_sha256',encode(sha256(convert_to(f.definition,'UTF8')),'hex'),
  'owner',pg_catalog.pg_get_userbyid(f.proowner),'security_definer',f.prosecdef,
  'acl',coalesce((SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(a.grantee) END,
   'grantor',pg_catalog.pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
   ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type COLLATE "C")
   FROM pg_catalog.aclexplode(coalesce(f.proacl,pg_catalog.acldefault('f',f.proowner))) a),'[]'::jsonb))
  ORDER BY f.nspname COLLATE "C",f.proname COLLATE "C",pg_catalog.pg_get_function_identity_arguments(f.oid) COLLATE "C") FROM functions f),'[]'::jsonb),
 'tables',(SELECT jsonb_agg(jsonb_build_object('name',r.name,'exists',r.oid IS NOT NULL,
  'kind',r.relkind::text,
  'owner',CASE WHEN r.name LIKE 'owner_content_removal_private.%' THEN pg_catalog.pg_get_userbyid(r.relowner) ELSE NULL END,
  'rls',CASE WHEN r.name LIKE 'owner_content_removal_private.%' THEN r.relrowsecurity ELSE NULL END,
  'force_rls',CASE WHEN r.name LIKE 'owner_content_removal_private.%' THEN r.relforcerowsecurity ELSE NULL END,
  'acl',CASE WHEN r.name LIKE 'owner_content_removal_private.%' THEN coalesce((SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN ac.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(ac.grantee) END,
   'privilege',ac.privilege_type,'grantable',ac.is_grantable) ORDER BY CASE WHEN ac.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(ac.grantee) END COLLATE "C",ac.privilege_type COLLATE "C")
   FROM pg_catalog.aclexplode(coalesce(r.relacl,pg_catalog.acldefault('r',r.relowner))) ac),'[]'::jsonb) ELSE NULL END,
  'removal_constraints',CASE WHEN r.name LIKE 'owner_content_removal_private.%' THEN
   coalesce((SELECT jsonb_agg(jsonb_build_object('name',co.conname,'definition',pg_catalog.pg_get_constraintdef(co.oid)) ORDER BY co.conname COLLATE "C")
    FROM pg_catalog.pg_constraint co WHERE co.conrelid=r.oid),'[]'::jsonb) ELSE NULL END,
  'removal_policy_count',CASE WHEN r.name LIKE 'owner_content_removal_private.%' THEN
   (SELECT count(*) FROM pg_catalog.pg_policy p WHERE p.polrelid=r.oid) ELSE NULL END,
  'columns',coalesce((SELECT jsonb_agg(jsonb_build_object('name',a.attname,'type',pg_catalog.format_type(a.atttypid,a.atttypmod),
    'not_null',a.attnotnull,'default',CASE WHEN r.name LIKE 'owner_content_removal_private.%' THEN
      (SELECT pg_catalog.pg_get_expr(d.adbin,d.adrelid) FROM pg_catalog.pg_attrdef d WHERE d.adrelid=r.oid AND d.adnum=a.attnum) ELSE NULL END)
    ORDER BY a.attname COLLATE "C") FROM pg_catalog.pg_attribute a WHERE a.attrelid=r.oid AND a.attnum>0 AND NOT a.attisdropped
    AND (r.name LIKE 'owner_content_removal_private.%' OR a.attname IN('id','identity_id','created_by_user_id','status','edit_revision',
     'service_id','horse_offer_id','job_id','attempt_id','request_key','image_id','object_id','slot_id','actor_user_id','state','result')
     OR (r.name='public.listings' AND a.attname IN('user_id','title','image','price_kind','price_revision'))
     OR (r.name='public.listing_images' AND a.attname IN('listing_id','original_url','medium_url','thumb_url'))
     OR (r.name='public.listing_store_categories' AND a.attname IN('listing_id','store_category_id'))
     OR (r.name='public.messages' AND a.attname IN('listing_id','listing_title','listing_image','listing_price'))
     OR (r.name='public.conversations' AND a.attname IN('listing_id','listing_title_snapshot','listing_image_snapshot','listing_price_snapshot')))),'[]'::jsonb),
  'triggers',coalesce((SELECT jsonb_agg(jsonb_build_object('name',t.tgname,'enabled',t.tgenabled::text,
   'definition_sha256',encode(sha256(convert_to(pg_catalog.pg_get_triggerdef(t.oid),'UTF8')),'hex')) ORDER BY t.tgname COLLATE "C")
   FROM pg_catalog.pg_trigger t WHERE t.tgrelid=r.oid AND NOT t.tgisinternal
    AND (r.name LIKE 'owner_content_removal_private.%' OR t.tgname IN(
     'owner_service_removed','owner_service_image_removed','owner_service_attempt_removed',
     'owner_service_activity_removed','owner_service_category_removed','owner_job_removed','owner_job_request_removed',
     'owner_removal_horse_canonical','owner_removal_horse_images','owner_removal_horse_commands','owner_removal_horse_events',
     'owner_legacy_listing_removed','owner_legacy_listing_image_removed','trg_listing_price_guard_v2',
     'trg_listing_price_truncate_guard_v2','guard_managed_listing','guard_managed_image','guard_managed_image_truncate',
     'guard_listing_contact','protect_attached_message_photo_v2'))
   ),'[]'::jsonb)) ORDER BY r.name COLLATE "C") FROM rows r),
 'legacy_listing_references',coalesce((SELECT jsonb_agg(jsonb_build_object(
   'relation',n.nspname||'.'||c.relname,'name',fk.conname,
   'definition',pg_catalog.pg_get_constraintdef(fk.oid),'validated',fk.convalidated,
   'deferrable',fk.condeferrable,'initially_deferred',fk.condeferred,'delete_action',fk.confdeltype::text)
   ORDER BY n.nspname COLLATE "C",c.relname COLLATE "C",fk.conname COLLATE "C")
   FROM pg_catalog.pg_constraint fk JOIN pg_catalog.pg_class c ON c.oid=fk.conrelid
   JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace
   WHERE fk.contype='f' AND fk.confrelid=pg_catalog.to_regclass('public.listings')),'[]'::jsonb),
 'new_schema',(SELECT jsonb_build_object('owner',pg_catalog.pg_get_userbyid(n.nspowner),
   'acl',coalesce((SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(a.grantee) END,
     'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type COLLATE "C")
     FROM pg_catalog.aclexplode(coalesce(n.nspacl,pg_catalog.acldefault('n',n.nspowner))) a),'[]'::jsonb),
   'relations',(SELECT count(*) FROM pg_catalog.pg_class c WHERE c.relnamespace=n.oid),
   'functions',(SELECT count(*) FROM pg_catalog.pg_proc p WHERE p.pronamespace=n.oid))
   FROM pg_catalog.pg_namespace n WHERE n.nspname='owner_content_removal_private')
) AS result
) SELECT encode(sha256(convert_to(result::text,'UTF8')),'hex') AS digest FROM catalog
) q;
 IF observed IS DISTINCT FROM '24e92a0c543bd5ee7f7e4e6784375358c54b859a887cbfddda369afedb6d00ce' THEN RAISE EXCEPTION 'OWNER_REMOVAL_CATALOG_CHANGED' USING ERRCODE='55000'; END IF;
END; $owner_removal_guard$;
-- Generated only from the reviewed modules. No user content is removed during installation.
-- A removal receipt is a separate irreversible state. Archived, sold and closed
-- remain ordinary lifecycle choices. Canonical rows are retained for immutable
-- publication/communication lineage; every live read and edit is fenced below.
CREATE SCHEMA owner_content_removal_private;
REVOKE ALL ON SCHEMA owner_content_removal_private FROM PUBLIC,anon,authenticated,service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA owner_content_removal_private REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
CREATE TABLE owner_content_removal_private.receipts (
 actor_user_id uuid NOT NULL,identity_id uuid NOT NULL,
 content_type text NOT NULL CHECK(content_type IN('horse_offer','service','job')),
 content_id uuid NOT NULL,expected_revision bigint NOT NULL CHECK(expected_revision>0),
 request_key uuid NOT NULL,retained_files integer NOT NULL DEFAULT 0 CHECK(retained_files>=0),
 removed_at timestamptz NOT NULL DEFAULT clock_timestamp() CHECK(isfinite(removed_at)),
 PRIMARY KEY(actor_user_id,request_key),UNIQUE(content_type,content_id)
);
ALTER TABLE owner_content_removal_private.receipts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON owner_content_removal_private.receipts FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION owner_content_removal_private.is_removed(p_type text,p_id uuid) RETURNS boolean
LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT EXISTS(SELECT 1 FROM owner_content_removal_private.receipts WHERE content_type=p_type AND content_id=p_id);
$fn$;
CREATE FUNCTION owner_content_removal_private.require_actor(p_user uuid,p_identity uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
BEGIN
 IF auth.role() IS DISTINCT FROM 'authenticated' OR auth.uid() IS DISTINCT FROM p_user OR p_user IS NULL THEN
  RAISE EXCEPTION 'OWNER_REMOVAL_FORBIDDEN' USING ERRCODE='42501'; END IF;
 PERFORM profile_location_private.lock_owner(p_user,p_identity);
END;
$fn$;
CREATE FUNCTION owner_content_removal_private.valid_command(p_user uuid,p_identity uuid,p_type text,p_id uuid,p_revision bigint,p_request uuid)
RETURNS void LANGUAGE plpgsql IMMUTABLE SET search_path=pg_catalog AS $fn$
BEGIN
 IF p_type IS NULL OR p_type NOT IN('horse_offer','service','job') OR p_revision IS NULL OR p_revision<1
  OR p_user IS NULL OR p_identity IS NULL OR p_id IS NULL OR p_request IS NULL
  OR EXISTS(SELECT 1 FROM unnest(ARRAY[p_user,p_identity,p_id,p_request]) v
   WHERE v='00000000-0000-0000-0000-000000000000'::uuid) THEN
  RAISE EXCEPTION 'OWNER_REMOVAL_INPUT' USING ERRCODE='22023'; END IF;
END;
$fn$;
CREATE FUNCTION owner_content_removal_private.protect_receipt() RETURNS trigger
LANGUAGE plpgsql SET search_path=pg_catalog AS $fn$
BEGIN RAISE EXCEPTION 'OWNER_REMOVAL_RECEIPT_IMMUTABLE' USING ERRCODE='55000'; END;
$fn$;
CREATE TRIGGER owner_removal_receipt_immutable BEFORE UPDATE OR DELETE ON owner_content_removal_private.receipts
FOR EACH ROW EXECUTE FUNCTION owner_content_removal_private.protect_receipt();

-- Args: canonical content type, NEW column containing its UUID. This catches
-- existing write paths as well as future ones, including publication commands
-- and adding new photo memberships. Cleanup DELETE remains allowed.
CREATE FUNCTION owner_content_removal_private.reject_removed_write() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE target uuid;
BEGIN
 target:=(to_jsonb(NEW)->>TG_ARGV[1])::uuid;
 -- References and canonical writes serialize on the same row as removal.
 -- A fresh VOLATILE snapshot after that lock observes a removal committed while
 -- this statement was waiting; a statement-start snapshot would permit revival.
 IF target IS NOT NULL THEN
  CASE TG_ARGV[0]
   WHEN 'service' THEN PERFORM 1 FROM public.services WHERE id=target FOR UPDATE;
   WHEN 'horse_offer' THEN PERFORM 1 FROM public.horse_offers WHERE id=target FOR UPDATE;
   WHEN 'job' THEN PERFORM 1 FROM public.jobs WHERE id=target FOR UPDATE;
   ELSE RAISE EXCEPTION 'OWNER_REMOVAL_FENCE_INVALID' USING ERRCODE='55000';
  END CASE;
 END IF;
 IF target IS NOT NULL AND owner_content_removal_private.is_removed(TG_ARGV[0],target) THEN
  RAISE EXCEPTION 'OWNER_CONTENT_REMOVED' USING ERRCODE='40001'; END IF;
 RETURN NEW;
END;
$fn$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA owner_content_removal_private FROM PUBLIC,anon,authenticated,service_role;
GRANT USAGE ON SCHEMA owner_content_removal_private TO selqiro_listing_final_writer_v1;
GRANT EXECUTE ON FUNCTION owner_content_removal_private.is_removed(text,uuid) TO selqiro_listing_final_writer_v1;

-- Explicit irreversible owner removal. Canonical rows and immutable receipts
-- remain for conversation/audit lineage; the protected tombstone is authoritative.
CREATE FUNCTION owner_content_removal_private.remove_service(p_user uuid,p_identity uuid,p_id uuid,p_revision bigint)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET lock_timeout='2s' AS $remove_service$
DECLARE s public.services%ROWTYPE;retained integer;pending record;
BEGIN
 PERFORM profile_location_private.lock_owner(p_user,p_identity);
 PERFORM listing_publication_private.require_actor(p_user,p_identity);
 -- Publication and cancellation lock attempts before the canonical service.
 -- Keep that order when retiring unfinished edits as part of this transaction.
 PERFORM 1 FROM listing_publication_private.attempts a
 JOIN service_publication_private.commands c ON c.attempt_id=a.id
 WHERE c.service_id=p_id AND c.identity_id=p_identity ORDER BY a.id FOR UPDATE OF a;
 SELECT * INTO s FROM public.services WHERE id=p_id AND identity_id=p_identity FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'service_unavailable' USING ERRCODE='42501';END IF;
 IF p_revision IS NULL OR s.edit_revision IS DISTINCT FROM p_revision THEN
  RAISE EXCEPTION 'service_edit_conflict' USING ERRCODE='40001';END IF;
 IF EXISTS(SELECT 1 FROM owner_content_removal_private.receipts WHERE content_type='service' AND content_id=p_id) THEN
  RAISE EXCEPTION 'owner_content_removed' USING ERRCODE='42501';END IF;
 PERFORM 1 FROM public.service_images WHERE service_id=p_id ORDER BY id FOR UPDATE;
 IF EXISTS(SELECT 1 FROM service_publication_private.gallery g
  LEFT JOIN service_publication_private.commands c ON c.attempt_id=g.attempt_id
  LEFT JOIN listing_publication_private.objects o ON o.id=g.object_id
  LEFT JOIN public.service_images i ON i.id=g.image_id
  WHERE g.service_id=p_id AND (c.service_id IS DISTINCT FROM p_id
   OR c.identity_id IS DISTINCT FROM p_identity OR c.state IS DISTINCT FROM 'published'
   OR o.attempt_id IS DISTINCT FROM g.attempt_id OR o.slot_id IS DISTINCT FROM g.slot_id
   OR o.kind IS DISTINCT FROM 'web' OR o.bucket_id IS DISTINCT FROM 'listing-publication-private'
   OR o.object_path IS DISTINCT FROM 'v1/'||g.attempt_id::text||'/'||g.slot_id::text||'/web-v1.webp'
   OR i.service_id IS DISTINCT FROM p_id OR i.identity_id IS DISTINCT FROM p_identity)) THEN
  RAISE EXCEPTION 'owner_removal_media_unconfirmed' USING ERRCODE='55000';END IF;
 FOR pending IN SELECT c.attempt_id,a.state AS attempt_state FROM service_publication_private.commands c
  JOIN listing_publication_private.attempts a ON a.id=c.attempt_id
  WHERE c.service_id=p_id AND c.identity_id=p_identity AND c.state='prepared'
  ORDER BY c.attempt_id FOR UPDATE OF c LOOP
  IF pending.attempt_state='open' THEN
   PERFORM listing_publication_private.close_locked_attempt(pending.attempt_id,'cancelled');
  END IF;
  UPDATE service_publication_private.commands SET state='cancelled' WHERE attempt_id=pending.attempt_id;
 END LOOP;
 -- Only URLs proved by exact current managed membership are excluded from the
 -- retained count. Legacy/external paths are neither guessed nor deleted.
 WITH urls AS(
  SELECT u.url FROM public.service_images i CROSS JOIN LATERAL
   (VALUES(i.original_url),(i.medium_url),(i.thumb_url)) u(url) WHERE i.service_id=p_id
  UNION SELECT s.image_url
 ), managed AS(
  SELECT '/api/v2/service-media/'||g.attempt_id::text||'/'||slot.ordinal::text AS url
  FROM service_publication_private.gallery g
  JOIN public.service_images i ON i.id=g.image_id AND i.service_id=g.service_id
  JOIN listing_publication_private.slots slot ON slot.id=g.slot_id AND slot.attempt_id=g.attempt_id
  JOIN listing_publication_private.objects o ON o.id=g.object_id AND o.slot_id=g.slot_id AND o.attempt_id=g.attempt_id
  WHERE g.service_id=p_id AND i.identity_id=p_identity AND o.kind='web'
   AND i.original_url='/api/v2/service-media/'||g.attempt_id::text||'/'||slot.ordinal::text
   AND i.medium_url=i.original_url AND i.thumb_url=i.original_url AND i.storage_path=o.object_path
 ) SELECT count(DISTINCT u.url)::integer INTO retained FROM urls u
 WHERE nullif(btrim(u.url),'') IS NOT NULL AND NOT EXISTS(SELECT 1 FROM managed m WHERE m.url=u.url);
 -- Same trusted retirement as the accepted service editor. The existing worker
 -- checks lineage and physical absence before declaring a queued object deleted.
 INSERT INTO listing_publication_private.cleanup(object_id,bucket_id,object_path,reason,state,enqueued_at)
 SELECT o.id,o.bucket_id,o.object_path,'published_image_removed',listing_publication_private.object_cleanup_state(o.id),clock_timestamp()
 FROM service_publication_private.gallery g JOIN listing_publication_private.objects o ON o.id=g.object_id
 WHERE g.service_id=p_id ON CONFLICT(object_id) DO NOTHING;
 DELETE FROM public.service_images WHERE service_id=p_id;
 UPDATE public.services SET status=CASE WHEN status='draft' THEN 'draft' ELSE 'archived' END,image_url=NULL
 WHERE id=p_id AND identity_id=p_identity AND edit_revision=p_revision;
 IF NOT FOUND THEN RAISE EXCEPTION 'service_edit_conflict' USING ERRCODE='40001';END IF;
 RETURN retained;
END $remove_service$;
REVOKE ALL ON FUNCTION owner_content_removal_private.remove_service(uuid,uuid,uuid,bigint) FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION owner_content_removal_private.guard_service() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $guard_service$
DECLARE service_id uuid;
BEGIN
 IF TG_TABLE_SCHEMA='public' AND TG_TABLE_NAME='services' THEN service_id:=OLD.id;
 ELSE service_id:=NEW.service_id;
  -- Child writes wait for a concurrent parent removal before consulting its marker.
  PERFORM 1 FROM public.services WHERE id=service_id FOR UPDATE;
 END IF;
 IF EXISTS(SELECT 1 FROM owner_content_removal_private.receipts r WHERE r.content_type='service' AND r.content_id=service_id) THEN
  RAISE EXCEPTION 'owner_content_removed' USING ERRCODE='42501';END IF;
 RETURN CASE WHEN TG_OP='DELETE' THEN OLD ELSE NEW END;
END $guard_service$;
REVOKE ALL ON FUNCTION owner_content_removal_private.guard_service() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER owner_service_removed BEFORE UPDATE OR DELETE ON public.services FOR EACH ROW EXECUTE FUNCTION owner_content_removal_private.guard_service();
CREATE TRIGGER owner_service_image_removed BEFORE INSERT OR UPDATE ON public.service_images FOR EACH ROW EXECUTE FUNCTION owner_content_removal_private.guard_service();
CREATE TRIGGER owner_service_attempt_removed BEFORE INSERT ON service_publication_private.commands FOR EACH ROW EXECUTE FUNCTION owner_content_removal_private.guard_service();
CREATE TRIGGER owner_service_activity_removed BEFORE INSERT OR UPDATE ON service_publication_private.activity FOR EACH ROW EXECUTE FUNCTION owner_content_removal_private.guard_service();
CREATE TRIGGER owner_service_category_removed BEFORE INSERT OR UPDATE ON public.service_store_categories FOR EACH ROW EXECUTE FUNCTION owner_content_removal_private.guard_service();


CREATE OR REPLACE FUNCTION public.get_my_service_publication_snapshot_v1(p_expected_user_id uuid,p_expected_identity_id uuid,p_service_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET lock_timeout='2s' AS $f$
DECLARE s public.services%ROWTYPE;
BEGIN
 PERFORM listing_publication_private.require_actor(p_expected_user_id,p_expected_identity_id);
 SELECT owned.* INTO s FROM public.services owned WHERE owned.id=p_service_id AND owned.identity_id=p_expected_identity_id AND NOT EXISTS(SELECT 1 FROM owner_content_removal_private.receipts r WHERE r.content_type='service' AND r.content_id=owned.id) FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'service_unavailable' USING ERRCODE='42501';END IF;
 RETURN jsonb_build_object('schema_version',1,'content_type','service','actor_user_id',p_expected_user_id,'identity_id',s.identity_id,
 'service_id',s.id,'edit_revision',s.edit_revision::text,'status',s.status,'content',service_publication_private.content(s),
 'images',service_publication_private.image_projection(s.id,true),'policy_snapshot',service_publication_private.current_policies(),
 'created_at',s.created_at,'updated_at',s.updated_at,'published_at',s.published_at,'sort_order',s.sort_order);
END $f$;

CREATE OR REPLACE FUNCTION public.get_my_service_activity_v1(p_expected_user_id uuid,p_expected_identity_id uuid,p_service_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET timezone='UTC' SET lock_timeout='2s' AS $f$
DECLARE s public.services%ROWTYPE;
BEGIN
 PERFORM listing_publication_private.require_actor(p_expected_user_id,p_expected_identity_id);
 SELECT owned.* INTO s FROM public.services owned WHERE owned.id=p_service_id AND owned.identity_id=p_expected_identity_id AND NOT EXISTS(SELECT 1 FROM owner_content_removal_private.receipts r WHERE r.content_type='service' AND r.content_id=owned.id) FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'service_unavailable' USING ERRCODE='42501';END IF;
 RETURN jsonb_build_object('schema_version',1,'content_type','service','actor_user_id',p_expected_user_id,
 'identity_id',s.identity_id,'service_id',s.id,'status',s.status,
 'activity',service_publication_private.activity_fields(s,clock_timestamp()));
END $f$;

CREATE OR REPLACE FUNCTION public.set_my_service_activity_v1(p_expected_user_id uuid,p_expected_identity_id uuid,p_service_id uuid,
 p_expected_revision text,p_expected_status text,p_status text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET lock_timeout='2s' AS $f$
DECLARE s public.services%ROWTYPE;changed boolean;
BEGIN
 PERFORM listing_publication_private.require_actor(p_expected_user_id,p_expected_identity_id);
 IF p_expected_revision IS NULL OR p_expected_revision !~'^[1-9][0-9]{0,18}$' OR p_expected_revision::numeric>9223372036854775807
 OR p_expected_status IS NULL OR p_expected_status NOT IN('published','archived') OR p_status IS NULL OR p_status NOT IN('published','archived') THEN
 RAISE EXCEPTION 'service_status_invalid' USING ERRCODE='22023';END IF;
 SELECT owned.* INTO s FROM public.services owned WHERE owned.id=p_service_id AND owned.identity_id=p_expected_identity_id AND NOT EXISTS(SELECT 1 FROM owner_content_removal_private.receipts r WHERE r.content_type='service' AND r.content_id=owned.id) FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'service_unavailable' USING ERRCODE='42501';END IF;
 IF s.edit_revision::numeric=p_expected_revision::numeric+1 AND s.status=p_status AND p_status<>p_expected_status THEN changed:=true;
 ELSE
  IF s.edit_revision::text<>p_expected_revision OR s.status<>p_expected_status THEN RAISE EXCEPTION 'service_edit_conflict' USING ERRCODE='40001';END IF;
  IF p_status='published' AND EXISTS(SELECT 1 FROM service_publication_private.heads WHERE service_id=s.id)
  AND NOT service_publication_private.has_current_publication(s.id) THEN RAISE EXCEPTION 'service_finality_invalid' USING ERRCODE='55000';END IF;
  changed:=s.status<>p_status;
  IF changed THEN UPDATE public.services SET status=p_status WHERE id=s.id RETURNING * INTO s;END IF;
 END IF;
 RETURN jsonb_build_object('schema_version',1,'content_type','service','actor_user_id',p_expected_user_id,'identity_id',s.identity_id,
 'service_id',s.id,'edit_revision',s.edit_revision::text,'status',s.status,'changed',changed);
END $f$;

CREATE OR REPLACE FUNCTION public.renew_my_service_activity_v1(p_expected_user_id uuid,p_expected_identity_id uuid,p_service_id uuid,
 p_expected_active_until timestamptz)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET timezone='UTC' SET lock_timeout='2s' AS $f$
DECLARE s public.services%ROWTYPE;a service_publication_private.activity%ROWTYPE;read_time timestamptz;target timestamptz;changed boolean:=false;
BEGIN
 PERFORM listing_publication_private.require_actor(p_expected_user_id,p_expected_identity_id);
 IF current_setting('transaction_isolation')<>'read committed' OR p_expected_active_until IS NULL
 OR NOT isfinite(p_expected_active_until) THEN RAISE EXCEPTION 'service_activity_invalid_input' USING ERRCODE='22023';END IF;
 -- Actor/active identity before service before activity: same order as saves.
 SELECT owned.* INTO s FROM public.services owned WHERE owned.id=p_service_id AND owned.identity_id=p_expected_identity_id AND NOT EXISTS(SELECT 1 FROM owner_content_removal_private.receipts r WHERE r.content_type='service' AND r.content_id=owned.id) FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'service_unavailable' USING ERRCODE='42501';END IF;
 SELECT * INTO a FROM service_publication_private.activity WHERE service_id=s.id FOR UPDATE;
 IF NOT FOUND OR s.status NOT IN('published','archived') THEN
  RAISE EXCEPTION 'service_activity_not_published' USING ERRCODE='55000';END IF;
 IF a.active_until IS DISTINCT FROM p_expected_active_until THEN
  RAISE EXCEPTION 'service_activity_conflict' USING ERRCODE='40001';END IF;
 read_time:=clock_timestamp();target:=read_time+interval '8760 hours';
 -- Do not shorten an existing longer period or accumulate future years.
 IF a.active_until<target THEN
  UPDATE service_publication_private.activity SET active_until=target,last_confirmed_at=read_time
   WHERE service_id=s.id AND active_until=p_expected_active_until;
  IF NOT FOUND THEN RAISE EXCEPTION 'service_activity_conflict' USING ERRCODE='40001';END IF;
  changed:=true;
 END IF;
 RETURN jsonb_build_object('schema_version',1,'content_type','service','actor_user_id',p_expected_user_id,
 'identity_id',s.identity_id,'service_id',s.id,'status',s.status,
 'activity',service_publication_private.activity_fields(s,read_time),'changed',changed);
END $f$;

CREATE OR REPLACE FUNCTION public.get_my_service_publications_v1(p_expected_user_id uuid,p_expected_identity_id uuid,
 p_result_limit integer DEFAULT 200,p_result_offset integer DEFAULT 0)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET lock_timeout='2s' AS $f$
DECLARE items jsonb;total bigint;
BEGIN
 PERFORM listing_publication_private.require_actor(p_expected_user_id,p_expected_identity_id);
 IF p_result_limit IS NULL OR p_result_limit NOT BETWEEN 1 AND 200 OR p_result_offset IS NULL OR p_result_offset<0 OR p_result_offset>1000000 THEN
 RAISE EXCEPTION 'service_page_invalid' USING ERRCODE='22023';END IF;
 SELECT count(*) INTO total FROM public.services s WHERE s.identity_id=p_expected_identity_id AND NOT EXISTS(SELECT 1 FROM owner_content_removal_private.receipts r WHERE r.content_type='service' AND r.content_id=s.id);
 SELECT coalesce(jsonb_agg(public.get_my_service_publication_snapshot_v1(p_expected_user_id,p_expected_identity_id,s.id)
 ORDER BY s.created_at DESC,s.id ASC),'[]'::jsonb) INTO items FROM
 (SELECT * FROM public.services s WHERE s.identity_id=p_expected_identity_id AND NOT EXISTS(SELECT 1 FROM owner_content_removal_private.receipts r WHERE r.content_type='service' AND r.content_id=s.id) ORDER BY created_at DESC,id ASC LIMIT p_result_limit OFFSET p_result_offset) s;
 RETURN jsonb_build_object('schema_version',1,'actor_user_id',p_expected_user_id,'identity_id',p_expected_identity_id,'items',items,
 'total_count',total::text,'result_limit',p_result_limit,'result_offset',p_result_offset,'has_more',p_result_offset+jsonb_array_length(items)<total,
 'next_offset',CASE WHEN p_result_offset+jsonb_array_length(items)<total THEN p_result_offset+jsonb_array_length(items) ELSE NULL END);
END $f$;

CREATE OR REPLACE FUNCTION public.get_my_service_publications_v2(p_expected_user_id uuid,p_expected_identity_id uuid,
 p_result_limit integer DEFAULT 200,p_result_offset integer DEFAULT 0)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET timezone='UTC' SET lock_timeout='2s' AS $f$
DECLARE items jsonb;total bigint;
BEGIN
 PERFORM listing_publication_private.require_actor(p_expected_user_id,p_expected_identity_id);
 IF p_result_limit IS NULL OR p_result_limit NOT BETWEEN 1 AND 200 OR p_result_offset IS NULL
 OR p_result_offset<0 OR p_result_offset>1000000 THEN RAISE EXCEPTION 'service_page_invalid' USING ERRCODE='22023';END IF;
 SELECT count(*) INTO total FROM public.services s WHERE s.identity_id=p_expected_identity_id AND NOT EXISTS(SELECT 1 FROM owner_content_removal_private.receipts r WHERE r.content_type='service' AND r.content_id=s.id);
 SELECT coalesce(jsonb_agg(public.get_my_service_publication_snapshot_v2(p_expected_user_id,p_expected_identity_id,s.id)
 ORDER BY s.created_at DESC,s.id ASC),'[]'::jsonb) INTO items FROM
 (SELECT * FROM public.services s WHERE s.identity_id=p_expected_identity_id AND NOT EXISTS(SELECT 1 FROM owner_content_removal_private.receipts r WHERE r.content_type='service' AND r.content_id=s.id) ORDER BY created_at DESC,id ASC
 LIMIT p_result_limit OFFSET p_result_offset) s;
 RETURN jsonb_build_object('schema_version',2,'actor_user_id',p_expected_user_id,'identity_id',p_expected_identity_id,
 'items',items,'total_count',total::text,'result_limit',p_result_limit,'result_offset',p_result_offset,
 'has_more',p_result_offset+jsonb_array_length(items)<total,
 'next_offset',CASE WHEN p_result_offset+jsonb_array_length(items)<total THEN p_result_offset+jsonb_array_length(items) ELSE NULL END);
END $f$;

-- Horse removal retires live content and gallery while retaining immutable
-- publication/audit lineage. It is not the ordinary archived status: the root
-- transaction creates a permanent receipt, and every live path checks it.
CREATE FUNCTION owner_content_removal_private.remove_horse(
 p_user uuid,p_identity uuid,p_id uuid,p_revision bigint)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER
SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE h public.horse_offers%ROWTYPE; command record; retained integer; t timestamptz:=clock_timestamp();
BEGIN
 PERFORM owner_content_removal_private.require_actor(p_user,p_identity);
 IF p_id IS NULL OR p_revision IS NULL OR p_revision<1 THEN
  RAISE EXCEPTION 'OWNER_REMOVAL_INPUT' USING ERRCODE='22023'; END IF;
 -- Publication locks its attempt before the canonical horse. Use that same
 -- order for all existing command lineages, including unfinished photo edits.
 PERFORM 1 FROM listing_publication_private.attempts a
 JOIN horse_publication_private.commands c ON c.attempt_id=a.id
 WHERE c.horse_offer_id=p_id AND c.identity_id=p_identity ORDER BY a.id FOR UPDATE OF a;
 SELECT * INTO h FROM public.horse_offers WHERE id=p_id AND identity_id=p_identity FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'OWNER_REMOVAL_FORBIDDEN' USING ERRCODE='42501'; END IF;
 IF h.edit_revision IS DISTINCT FROM p_revision
  OR owner_content_removal_private.is_removed('horse_offer',h.id) THEN
  RAISE EXCEPTION 'OWNER_REMOVAL_CONFLICT' USING ERRCODE='40001'; END IF;
 IF EXISTS(SELECT 1 FROM horse_publication_private.gallery g
  LEFT JOIN horse_publication_private.commands c ON c.attempt_id=g.attempt_id
  LEFT JOIN listing_publication_private.objects o ON o.id=g.object_id
  LEFT JOIN public.horse_offer_images i ON i.id=g.image_id
  WHERE g.horse_offer_id=h.id AND (c.horse_offer_id IS DISTINCT FROM h.id
   OR c.identity_id IS DISTINCT FROM h.identity_id OR c.state IS DISTINCT FROM 'published'
   OR o.attempt_id IS DISTINCT FROM g.attempt_id OR o.slot_id IS DISTINCT FROM g.slot_id
   OR o.kind IS DISTINCT FROM 'web' OR o.bucket_id IS DISTINCT FROM 'listing-publication-private'
   OR o.object_path IS DISTINCT FROM 'v1/'||g.attempt_id::text||'/'||g.slot_id::text||'/web-v1.webp'
   OR i.horse_offer_id IS DISTINCT FROM h.id OR i.identity_id IS DISTINCT FROM h.identity_id)) THEN
  RAISE EXCEPTION 'OWNER_REMOVAL_MEDIA_UNCONFIRMED' USING ERRCODE='55000'; END IF;
 -- Close, do not replay, any prepared edit. Its exact queued paths and uncertain
 -- multipart writes remain under the already installed cleanup contracts.
 FOR command IN SELECT c.attempt_id FROM horse_publication_private.commands c
  WHERE c.horse_offer_id=h.id AND c.identity_id=h.identity_id AND c.state='prepared'
  ORDER BY c.attempt_id FOR UPDATE LOOP
  PERFORM listing_publication_private.close_locked_attempt(command.attempt_id,'cancelled');
  UPDATE horse_publication_private.commands SET state='cancelled' WHERE attempt_id=command.attempt_id;
 END LOOP;
 -- Unknown legacy references have no proven managed storage lineage. Retain an
 -- explicit count; never send arbitrary URLs or guessed paths to Storage.
 SELECT count(*)::integer INTO retained FROM public.horse_offer_images i
 LEFT JOIN horse_publication_private.gallery g ON g.image_id=i.id AND g.horse_offer_id=h.id
 WHERE i.horse_offer_id=h.id AND g.image_id IS NULL;
 IF h.image_url IS NOT NULL AND btrim(h.image_url)<>'' AND NOT EXISTS(
  SELECT 1 FROM public.horse_offer_images i WHERE i.horse_offer_id=h.id
   AND h.image_url IN(i.original_url,i.medium_url,i.thumb_url)) THEN retained:=retained+1; END IF;
 -- Queue exact managed WEB keys before CASCADE removes their live membership.
 INSERT INTO listing_publication_private.cleanup(object_id,bucket_id,object_path,reason,state,enqueued_at)
 SELECT o.id,o.bucket_id,o.object_path,'published_image_removed',listing_publication_private.object_cleanup_state(o.id),t
 FROM horse_publication_private.gallery g JOIN listing_publication_private.objects o ON o.id=g.object_id
 WHERE g.horse_offer_id=h.id ON CONFLICT(object_id) DO NOTHING;
 DELETE FROM public.horse_offer_images WHERE horse_offer_id=h.id AND identity_id=h.identity_id;
 UPDATE public.horse_offers SET status='archived',archived_at=t,image_url=NULL,updated_by_user_id=p_user
 WHERE id=h.id AND identity_id=h.identity_id AND edit_revision=p_revision;
 IF NOT FOUND THEN RAISE EXCEPTION 'OWNER_REMOVAL_CONFLICT' USING ERRCODE='40001'; END IF;
 RETURN retained;
END;
$fn$;
REVOKE ALL ON FUNCTION owner_content_removal_private.remove_horse(uuid,uuid,uuid,bigint)
 FROM PUBLIC,anon,authenticated,service_role;

CREATE TRIGGER owner_removal_horse_canonical BEFORE INSERT OR UPDATE ON public.horse_offers
FOR EACH ROW EXECUTE FUNCTION owner_content_removal_private.reject_removed_write('horse_offer','id');
CREATE TRIGGER owner_removal_horse_images BEFORE INSERT OR UPDATE ON public.horse_offer_images
FOR EACH ROW EXECUTE FUNCTION owner_content_removal_private.reject_removed_write('horse_offer','horse_offer_id');
CREATE TRIGGER owner_removal_horse_commands BEFORE INSERT OR UPDATE ON horse_publication_private.commands
FOR EACH ROW EXECUTE FUNCTION owner_content_removal_private.reject_removed_write('horse_offer','horse_offer_id');
CREATE TRIGGER owner_removal_horse_events BEFORE INSERT ON public.horse_offer_publication_events
FOR EACH ROW EXECUTE FUNCTION owner_content_removal_private.reject_removed_write('horse_offer','horse_offer_id');

-- Retained owner projections, with the removal predicate applied before
-- pagination. This also covers v2/v3 wrappers without filtering client data.
create or replace function
  public.get_my_marketplace_items_v1(
    p_result_limit integer default 30,
    p_result_offset integer default 0,
    p_status_filter text default 'all',
    p_search_query text default '',
    p_store_category_filter uuid default null
  )
returns table (
  content_type text,
  content_id text,
  identity_id uuid,
  owner_user_id uuid,
  source_status text,
  lifecycle_status text,
  content_variant text,
  title text,
  description text,
  price_text text,
  price_amount numeric,
  price_type text,
  currency text,
  image_url text,
  category text,
  subcategory text,
  condition text,
  city text,
  region text,
  location_label text,
  active_until timestamptz,
  published_at timestamptz,
  created_at timestamptz,
  sort_at timestamptz,
  search_text text
)
language sql
stable
security definer
set search_path = public, auth, pg_temp
as $function$
  with request_context as materialized (
    select
      public.require_my_active_identity_v2()
        as active_identity_id,
      least(
        greatest(
          coalesce(p_result_limit, 30),
          1
        ),
        500
      ) as bounded_limit,
      least(
        greatest(
          coalesce(p_result_offset, 0),
          0
        ),
        1000000
      ) as bounded_offset,
      coalesce(
        nullif(
          lower(
            btrim(
              coalesce(p_status_filter, '')
            )
          ),
          ''
        ),
        'all'
      ) as normalized_status,
      btrim(
        coalesce(p_search_query, '')
      ) as normalized_search
  ),
  selected_category_scope as materialized (
    select scope.category_id
    from request_context context
    cross join lateral
      public.get_store_category_scope_ids(
        context.active_identity_id,
        p_store_category_filter
      ) scope
    where p_store_category_filter is not null
  )
  select
    item.content_type,
    item.content_id,
    item.identity_id,
    item.owner_user_id,
    item.source_status,
    item.lifecycle_status,
    item.content_variant,
    item.title,
    item.description,
    item.price_text,
    item.price_amount,
    item.price_type,
    item.currency,
    item.image_url,
    item.category,
    item.subcategory,
    item.condition,
    item.city,
    item.region,
    item.location_label,
    item.active_until,
    item.published_at,
    item.created_at,
    item.sort_at,
    item.search_text
  from request_context context
  join public.marketplace_item_projection_v1 item
    on item.identity_id =
      context.active_identity_id
  where (
    context.normalized_status = 'all'
    or item.source_status =
      context.normalized_status
    or item.lifecycle_status =
      context.normalized_status
    or (
      context.normalized_status = 'sold'
      and item.lifecycle_status = 'closed'
    )
  )
  and (
    context.normalized_search = ''
    or concat_ws(
      ' ',
      item.title,
      item.description,
      item.search_text,
      item.content_variant,
      item.category,
      item.subcategory,
      item.condition,
      item.city,
      item.region,
      item.location_label
    ) ilike
      '%' || context.normalized_search || '%'
  )
  and (
    p_store_category_filter is null
    or (
      item.content_type = 'listing'
      and exists (
        select 1
        from public.listing_store_categories
          relation
        join selected_category_scope scope
          on scope.category_id =
            relation.store_category_id
        where relation.listing_id::text =
          item.content_id
      )
    )
  )
  and case when item.content_type = 'horse_offer' then
    not owner_content_removal_private.is_removed('horse_offer',item.content_id::uuid) else true end
  order by
    item.sort_at desc nulls last,
    item.created_at desc,
    item.content_type,
    item.content_id desc
  limit (
    select context.bounded_limit
    from request_context context
  )
  offset (
    select context.bounded_offset
    from request_context context
  );
$function$;

create or replace function
  public.get_my_horse_offer_v1(
    p_offer_id uuid
  )
returns table (
  content_type text,
  content_id text,
  offer_id uuid,
  identity_id uuid,
  offer_type text,
  status text,
  market_country_code text,
  horse_location_country_code text,
  title text,
  description text,
  price_amount numeric,
  price_type text,
  currency text,
  image_url text,
  horse_name text,
  birth_year integer,
  sex text,
  breed text,
  color text,
  height_cm numeric,
  discipline text,
  training_level text,
  suitability text,
  health_notes text,
  behavior_notes text,
  city text,
  region text,
  location_text text,
  horse_lat double precision,
  horse_lng double precision,
  details jsonb,
  published_at timestamptz,
  held_at timestamptz,
  paused_at timestamptz,
  closed_at timestamptz,
  rejected_at timestamptz,
  archived_at timestamptz,
  active_until timestamptz,
  created_at timestamptz,
  updated_at timestamptz,
  images jsonb
)
language sql
stable
security definer
set search_path = public, auth, pg_temp
as $function$
  with request_context as materialized (
    select
      public.require_my_active_identity_v2()
        as active_identity_id
  )
  select
    'horse_offer'::text,
    offer.id::text,
    offer.id,
    offer.identity_id,
    offer.offer_type,
    offer.status,
    offer.market_country_code,
    offer.horse_location_country_code,
    offer.title,
    offer.description,
    offer.price_amount,
    offer.price_type,
    offer.currency,
    offer.image_url,
    offer.horse_name,
    offer.birth_year,
    offer.sex,
    offer.breed,
    offer.color,
    offer.height_cm,
    offer.discipline,
    offer.training_level,
    offer.suitability,
    offer.health_notes,
    offer.behavior_notes,
    offer.city,
    offer.region,
    offer.location_text,
    offer.horse_lat,
    offer.horse_lng,
    offer.details,
    offer.published_at,
    offer.held_at,
    offer.paused_at,
    offer.closed_at,
    offer.rejected_at,
    offer.archived_at,
    offer.active_until,
    offer.created_at,
    offer.updated_at,
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'id',
            image.id,
            'url',
            coalesce(
              image.medium_url,
              image.original_url,
              image.thumb_url
            ),
            'original_url',
            image.original_url,
            'medium_url',
            image.medium_url,
            'thumb_url',
            image.thumb_url,
            'is_primary',
            image.is_primary,
            'sort_order',
            image.sort_order
          )
          order by
            image.is_primary desc,
            image.sort_order,
            image.created_at,
            image.id
        )
        from public.horse_offer_images image
        where image.horse_offer_id =
          offer.id
          and image.identity_id =
            offer.identity_id
      ),
      '[]'::jsonb
    )
  from request_context context
  join public.horse_offers offer
    on offer.identity_id =
      context.active_identity_id
  where offer.id =
    p_offer_id
  and not owner_content_removal_private.is_removed('horse_offer',offer.id)
  limit 1;
$function$;

CREATE OR REPLACE FUNCTION public.get_my_horse_offer_lifecycle_v1(
 p_expected_user_id uuid,p_expected_identity_id uuid,p_offer_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $f$
BEGIN
 PERFORM listing_publication_private.require_actor(p_expected_user_id,p_expected_identity_id);
 IF p_offer_id IS NULL THEN RAISE EXCEPTION 'horse_offer_activity_invalid' USING ERRCODE='22023'; END IF;
 IF owner_content_removal_private.is_removed('horse_offer',p_offer_id) THEN
  RAISE EXCEPTION 'horse_offer_unavailable' USING ERRCODE='42501'; END IF;
 RETURN horse_publication_private.lifecycle_snapshot(p_offer_id,p_expected_user_id,p_expected_identity_id,false);
END $f$;

CREATE OR REPLACE FUNCTION horse_publication_private.is_public(p_offer uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $f$
 SELECT EXISTS(SELECT 1 FROM public.horse_offers h
  WHERE h.id=p_offer AND h.status='published'
   AND NOT owner_content_removal_private.is_removed('horse_offer',h.id)
   AND isfinite(horse_publication_private.effective_active_until(h))
   AND horse_publication_private.effective_active_until(h)>statement_timestamp()
   AND horse_publication_private.has_current_publication(h.id));
$f$;

-- Jobs keep their immutable request and message-card lineage. A removed draft
-- remains a draft internally (date constraints); the tombstone hides all statuses.
CREATE FUNCTION owner_content_removal_private.remove_job(p_user uuid,p_identity uuid,p_id uuid,p_revision bigint)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET lock_timeout='2s' AS $remove_job$
DECLARE j public.jobs%ROWTYPE;account_owner uuid;
BEGIN
 PERFORM profile_location_private.lock_owner(p_user,p_identity);
 PERFORM jobs_private.require_actor(p_user,p_identity);
 SELECT CASE WHEN i.type='private' THEN i.user_id WHEN i.type='business' THEN b.owner_user_id END
 INTO account_owner FROM public.identities i LEFT JOIN public.business_accounts b ON b.id=i.business_account_id WHERE i.id=p_identity;
 PERFORM jobs_private.require_available_accounts_v1(p_user,account_owner);
 SELECT * INTO j FROM public.jobs WHERE id=p_id AND identity_id=p_identity FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'job_unavailable' USING ERRCODE='42501';END IF;
 IF p_revision IS NULL OR j.edit_revision IS DISTINCT FROM p_revision THEN
  RAISE EXCEPTION 'job_edit_conflict' USING ERRCODE='40001';END IF;
 IF EXISTS(SELECT 1 FROM owner_content_removal_private.receipts WHERE content_type='job' AND content_id=p_id) THEN
  RAISE EXCEPTION 'owner_content_removed' USING ERRCODE='42501';END IF;
 UPDATE public.jobs SET status=CASE WHEN status='draft' THEN 'draft' ELSE 'closed' END,
  edit_revision=edit_revision+1,updated_at=clock_timestamp()
 WHERE id=p_id AND identity_id=p_identity AND edit_revision=p_revision;
 IF NOT FOUND THEN RAISE EXCEPTION 'job_edit_conflict' USING ERRCODE='40001';END IF;
 RETURN 0;
END $remove_job$;
REVOKE ALL ON FUNCTION owner_content_removal_private.remove_job(uuid,uuid,uuid,bigint) FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION owner_content_removal_private.guard_job() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $guard_job$
DECLARE job_id uuid;
BEGIN
 IF TG_TABLE_SCHEMA='public' AND TG_TABLE_NAME='jobs' THEN job_id:=OLD.id;
 ELSE
  job_id:=(NEW.result->'job'->>'job_id')::uuid;
  PERFORM 1 FROM public.jobs WHERE id=job_id FOR UPDATE;
 END IF;
 IF EXISTS(SELECT 1 FROM owner_content_removal_private.receipts r WHERE r.content_type='job' AND r.content_id=job_id) THEN
  RAISE EXCEPTION 'owner_content_removed' USING ERRCODE='42501';END IF;
 RETURN CASE WHEN TG_OP='DELETE' THEN OLD ELSE NEW END;
END $guard_job$;
REVOKE ALL ON FUNCTION owner_content_removal_private.guard_job() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER owner_job_removed BEFORE UPDATE OR DELETE ON public.jobs FOR EACH ROW EXECUTE FUNCTION owner_content_removal_private.guard_job();
CREATE TRIGGER owner_job_request_removed BEFORE INSERT ON jobs_private.requests FOR EACH ROW EXECUTE FUNCTION owner_content_removal_private.guard_job();


CREATE OR REPLACE FUNCTION public.get_my_job_v1(p_expected_user_id uuid,p_expected_identity_id uuid,p_job_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET timezone='UTC' SET lock_timeout='2s' AS $f$
DECLARE j public.jobs%ROWTYPE;
BEGIN
 PERFORM jobs_private.require_actor(p_expected_user_id,p_expected_identity_id);
 SELECT owned.* INTO j FROM public.jobs owned WHERE owned.id=p_job_id AND owned.identity_id=p_expected_identity_id AND NOT EXISTS(SELECT 1 FROM owner_content_removal_private.receipts r WHERE r.content_type='job' AND r.content_id=owned.id);
 IF NOT FOUND THEN RAISE EXCEPTION 'job_unavailable' USING ERRCODE='42501';END IF;
 RETURN jobs_private.owner_fields(j,p_expected_user_id);
END $f$;

CREATE OR REPLACE FUNCTION public.get_my_job_with_location_v2(p_expected_user_id uuid,p_expected_identity_id uuid,p_job_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET timezone='UTC' SET lock_timeout='2s' AS $job_location_read$
DECLARE reply jsonb;
BEGIN
 PERFORM jobs_private.require_actor(p_expected_user_id,p_expected_identity_id);
 -- One statement snapshot keeps the old owner record and its point in the same revision.
 SELECT jsonb_build_object('job',jobs_private.owner_fields(j,p_expected_user_id),'location',b.location) INTO reply
 FROM public.jobs j LEFT JOIN offer_location_private.job_locations l ON l.job_id=j.id
 LEFT JOIN offer_location_private.command_locations b ON b.binding_id=l.binding_id
  AND b.offer_kind='job' AND b.identity_id=j.identity_id
 WHERE j.id=p_job_id AND j.identity_id=p_expected_identity_id AND NOT EXISTS(SELECT 1 FROM owner_content_removal_private.receipts r WHERE r.content_type='job' AND r.content_id=j.id);
 IF NOT FOUND THEN RAISE EXCEPTION 'job_unavailable' USING ERRCODE='42501'; END IF;
 RETURN reply;
END;
$job_location_read$;

CREATE OR REPLACE FUNCTION public.get_my_jobs_v1(
 p_expected_user_id uuid,p_expected_identity_id uuid,
 p_result_limit integer DEFAULT 24,p_cursor jsonb DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path=pg_catalog,pg_temp SET timezone='UTC' SET lock_timeout='2s' AS $f$
DECLARE
 actor uuid;
 active_id uuid;
 identity_row public.identities%ROWTYPE;
 config listing_publication_private.hosted_preview_settings%ROWTYPE;
 cursor_value jsonb;items jsonb;more boolean;next_value jsonb;
 read_time timestamptz:=statement_timestamp();
BEGIN
 -- Preserve the shared actor contract and its refusal order without taking row locks.
 IF current_setting('transaction_isolation')<>'read committed' THEN
  RAISE EXCEPTION 'publication_read_committed_required' USING ERRCODE='25001';
 END IF;
 actor:=public.listing_actor_uid_hosted_v1();
 IF actor IS NULL OR p_expected_user_id IS NULL OR actor IS DISTINCT FROM p_expected_user_id THEN
  RAISE EXCEPTION 'publication_account_changed' USING ERRCODE='42501';
 END IF;

 SELECT * INTO config FROM listing_publication_private.hosted_preview_settings WHERE singleton;
 IF NOT FOUND OR NOT config.enabled OR NOT config.release_ready
  OR config.storage_authority_version IS DISTINCT FROM 'source-part-rfc3986-v1'
  OR NOT listing_publication_private.hosted_storage_contract_ready() THEN
  RAISE EXCEPTION 'publication_hosted_preview_disabled' USING ERRCODE='55000';
 END IF;
 PERFORM 1 FROM listing_publication_private.hosted_preview_actors WHERE actor_user_id=actor;
 IF NOT FOUND THEN
  RAISE EXCEPTION 'publication_hosted_preview_actor_forbidden' USING ERRCODE='42501';
 END IF;
 IF p_expected_identity_id IS NULL THEN
  RAISE EXCEPTION 'listing_price_identity_required' USING ERRCODE='42501';
 END IF;

 SELECT p.active_identity_id INTO active_id FROM public.profiles p WHERE p.id=actor;
 IF active_id IS NULL OR active_id IS DISTINCT FROM p_expected_identity_id THEN
  RAISE EXCEPTION 'listing_price_identity_changed' USING ERRCODE='42501';
 END IF;
 SELECT i.* INTO identity_row FROM public.identities i WHERE i.id=active_id AND i.status='active';
 IF NOT FOUND THEN
  RAISE EXCEPTION 'listing_price_identity_forbidden' USING ERRCODE='42501';
 END IF;
 IF identity_row.type='business' THEN
  PERFORM 1 FROM public.business_members m WHERE m.business_account_id=identity_row.business_account_id
   AND m.user_id=actor AND m.status='active';
  IF NOT FOUND THEN
   RAISE EXCEPTION 'listing_price_identity_forbidden' USING ERRCODE='42501';
  END IF;
 END IF;
 IF public.current_user_has_identity_access(active_id) IS DISTINCT FROM true THEN
  RAISE EXCEPTION 'listing_price_identity_forbidden' USING ERRCODE='42501';
 END IF;

 -- Preserve the job-specific private/business rules after the shared checks.
 IF identity_row.type='private' THEN
  IF identity_row.user_id IS DISTINCT FROM p_expected_user_id OR identity_row.business_account_id IS NOT NULL THEN
   RAISE EXCEPTION 'job_identity_forbidden' USING ERRCODE='42501';
  END IF;
  PERFORM 1 FROM public.profiles WHERE id=p_expected_user_id;
  IF NOT FOUND THEN
   RAISE EXCEPTION 'job_identity_unavailable' USING ERRCODE='42501';
  END IF;
 ELSIF identity_row.type='business' THEN
  PERFORM 1 FROM public.business_accounts WHERE id=identity_row.business_account_id AND status='active';
  IF NOT FOUND THEN
   RAISE EXCEPTION 'job_business_unavailable' USING ERRCODE='42501';
  END IF;
  PERFORM 1 FROM public.business_members WHERE business_account_id=identity_row.business_account_id
   AND user_id=p_expected_user_id AND status='active';
  IF NOT FOUND THEN
   RAISE EXCEPTION 'job_business_forbidden' USING ERRCODE='42501';
  END IF;
 ELSE
  RAISE EXCEPTION 'job_identity_forbidden' USING ERRCODE='42501';
 END IF;

 IF p_result_limit IS NULL OR p_result_limit NOT BETWEEN 1 AND 50 THEN
  RAISE EXCEPTION 'job_page_invalid' USING ERRCODE='22023';
 END IF;
 cursor_value:=jobs_private.cursor(p_cursor,'created_at');
 WITH candidates AS MATERIALIZED(SELECT j.* FROM public.jobs j WHERE j.identity_id=p_expected_identity_id AND NOT EXISTS(SELECT 1 FROM owner_content_removal_private.receipts r WHERE r.content_type='job' AND r.content_id=j.id)
 AND (cursor_value IS NULL OR (j.created_at,j.id)<((cursor_value->>'created_at')::timestamptz,(cursor_value->>'id')::uuid))
 ORDER BY j.created_at DESC,j.id DESC LIMIT p_result_limit+1), page AS MATERIALIZED(
 SELECT * FROM candidates ORDER BY created_at DESC,id DESC LIMIT p_result_limit)
 SELECT (SELECT count(*)>p_result_limit FROM candidates),
 coalesce((SELECT jsonb_agg(jobs_private.owner_fields(p,p_expected_user_id) ORDER BY p.created_at DESC,p.id DESC) FROM page p),'[]'::jsonb),
 (SELECT jsonb_build_object('created_at',created_at,'id',id) FROM page ORDER BY created_at,id LIMIT 1)
 INTO more,items,next_value;
 RETURN jsonb_build_object('schema_version',1,'actor_user_id',p_expected_user_id,'identity_id',p_expected_identity_id,
 'items',items,'result_limit',p_result_limit,'has_more',more,'next_cursor',CASE WHEN more THEN next_value ELSE NULL END,'read_at',read_time);
END $f$;

CREATE FUNCTION owner_content_removal_private.files_remaining(p_type text,p_id uuid) RETURNS integer
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 WITH attempts AS (
  SELECT attempt_id FROM service_publication_private.commands WHERE p_type='service' AND service_id=p_id
  UNION ALL SELECT attempt_id FROM horse_publication_private.commands WHERE p_type='horse_offer' AND horse_offer_id=p_id
 ) SELECT (SELECT retained_files FROM owner_content_removal_private.receipts WHERE content_type=p_type AND content_id=p_id)
  + (SELECT count(*)::integer FROM listing_publication_private.objects o JOIN attempts a ON a.attempt_id=o.attempt_id
     WHERE NOT listing_publication_private.multipart_object_fully_deleted(o.id));
$fn$;
CREATE FUNCTION owner_content_removal_private.receipt_json(r owner_content_removal_private.receipts) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT jsonb_build_object('schema_version',1,'actor_user_id',r.actor_user_id,'identity_id',r.identity_id,
  'content_type',r.content_type,'content_id',r.content_id,'expected_revision',r.expected_revision::text,
  'request_key',r.request_key,'state','removed','files_remaining',owner_content_removal_private.files_remaining(r.content_type,r.content_id),
  'removed_at',to_char(r.removed_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'));
$fn$;
CREATE FUNCTION owner_content_removal_private.match_receipt(r owner_content_removal_private.receipts,
 p_identity uuid,p_type text,p_id uuid,p_revision bigint) RETURNS void
LANGUAGE plpgsql IMMUTABLE SET search_path=pg_catalog AS $fn$
BEGIN
 IF r.identity_id IS DISTINCT FROM p_identity OR r.content_type IS DISTINCT FROM p_type OR r.content_id IS DISTINCT FROM p_id
  OR r.expected_revision IS DISTINCT FROM p_revision THEN RAISE EXCEPTION 'OWNER_REMOVAL_REQUEST_REUSED' USING ERRCODE='40001'; END IF;
END;
$fn$;
CREATE FUNCTION public.remove_my_owner_content_v1(p_expected_user_id uuid,p_expected_identity_id uuid,
 p_content_type text,p_content_id uuid,p_expected_revision bigint,p_request_key uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' SET statement_timeout='15s' AS $fn$
DECLARE r owner_content_removal_private.receipts%ROWTYPE; kept integer;
BEGIN
 PERFORM owner_content_removal_private.valid_command(p_expected_user_id,p_expected_identity_id,p_content_type,p_content_id,p_expected_revision,p_request_key);
 PERFORM owner_content_removal_private.require_actor(p_expected_user_id,p_expected_identity_id);
 IF current_setting('transaction_isolation')<>'read committed' THEN RAISE EXCEPTION 'OWNER_REMOVAL_READ_COMMITTED_REQUIRED' USING ERRCODE='25001'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('owner-remove-request:'||p_expected_user_id::text||':'||p_request_key::text,0));
 SELECT * INTO r FROM owner_content_removal_private.receipts WHERE actor_user_id=p_expected_user_id AND request_key=p_request_key;
 IF FOUND THEN
  PERFORM owner_content_removal_private.match_receipt(r,p_expected_identity_id,p_content_type,p_content_id,p_expected_revision);
  RETURN owner_content_removal_private.receipt_json(r);
 END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('owner-remove-content:'||p_content_type||':'||p_content_id::text,0));
 IF owner_content_removal_private.is_removed(p_content_type,p_content_id) THEN RAISE EXCEPTION 'OWNER_CONTENT_REMOVED' USING ERRCODE='40001'; END IF;
 CASE p_content_type
  WHEN 'service' THEN kept:=owner_content_removal_private.remove_service(p_expected_user_id,p_expected_identity_id,p_content_id,p_expected_revision);
  WHEN 'horse_offer' THEN kept:=owner_content_removal_private.remove_horse(p_expected_user_id,p_expected_identity_id,p_content_id,p_expected_revision);
  WHEN 'job' THEN kept:=owner_content_removal_private.remove_job(p_expected_user_id,p_expected_identity_id,p_content_id,p_expected_revision);
 END CASE;
 IF kept IS NULL OR kept<0 THEN RAISE EXCEPTION 'OWNER_REMOVAL_MEDIA_UNCONFIRMED' USING ERRCODE='55000'; END IF;
 INSERT INTO owner_content_removal_private.receipts(actor_user_id,identity_id,content_type,content_id,expected_revision,request_key,retained_files)
 VALUES(p_expected_user_id,p_expected_identity_id,p_content_type,p_content_id,p_expected_revision,p_request_key,kept) RETURNING * INTO r;
 RETURN owner_content_removal_private.receipt_json(r);
END;
$fn$;
CREATE FUNCTION public.get_my_owner_content_removal_v1(p_expected_user_id uuid,p_expected_identity_id uuid,
 p_content_type text,p_content_id uuid,p_expected_revision bigint,p_request_key uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' SET statement_timeout='15s' AS $fn$
DECLARE r owner_content_removal_private.receipts%ROWTYPE; owned boolean;
BEGIN
 PERFORM owner_content_removal_private.valid_command(p_expected_user_id,p_expected_identity_id,p_content_type,p_content_id,p_expected_revision,p_request_key);
 PERFORM owner_content_removal_private.require_actor(p_expected_user_id,p_expected_identity_id);
 SELECT * INTO r FROM owner_content_removal_private.receipts WHERE actor_user_id=p_expected_user_id AND request_key=p_request_key;
 IF FOUND THEN
  PERFORM owner_content_removal_private.match_receipt(r,p_expected_identity_id,p_content_type,p_content_id,p_expected_revision);
  RETURN owner_content_removal_private.receipt_json(r);
 END IF;
 IF owner_content_removal_private.is_removed(p_content_type,p_content_id) THEN RAISE EXCEPTION 'OWNER_CONTENT_REMOVED' USING ERRCODE='40001'; END IF;
 CASE p_content_type
  WHEN 'service' THEN SELECT EXISTS(SELECT 1 FROM public.services WHERE id=p_content_id AND identity_id=p_expected_identity_id) INTO owned;
  WHEN 'horse_offer' THEN SELECT EXISTS(SELECT 1 FROM public.horse_offers WHERE id=p_content_id AND identity_id=p_expected_identity_id) INTO owned;
  WHEN 'job' THEN SELECT EXISTS(SELECT 1 FROM public.jobs WHERE id=p_content_id AND identity_id=p_expected_identity_id) INTO owned;
 END CASE;
 IF owned IS DISTINCT FROM true THEN RAISE EXCEPTION 'OWNER_REMOVAL_FORBIDDEN' USING ERRCODE='42501'; END IF;
 RETURN jsonb_build_object('schema_version',1,'actor_user_id',p_expected_user_id,'identity_id',p_expected_identity_id,
  'content_type',p_content_type,'content_id',p_content_id,'expected_revision',p_expected_revision::text,
  'request_key',p_request_key,'state','not_found','files_remaining',0,'removed_at',NULL);
END;
$fn$;
CREATE FUNCTION public.get_my_removed_content_cleanup_v1(p_expected_user_id uuid,p_expected_identity_id uuid,
 p_content_type text,p_content_id uuid,p_expected_revision bigint,p_request_key uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE r owner_content_removal_private.receipts%ROWTYPE; aid uuid; request uuid;
BEGIN
 PERFORM owner_content_removal_private.valid_command(p_expected_user_id,p_expected_identity_id,p_content_type,p_content_id,p_expected_revision,p_request_key);
 PERFORM owner_content_removal_private.require_actor(p_expected_user_id,p_expected_identity_id);
 SELECT * INTO r FROM owner_content_removal_private.receipts WHERE actor_user_id=p_expected_user_id AND request_key=p_request_key;
 IF NOT FOUND THEN RAISE EXCEPTION 'OWNER_REMOVAL_FORBIDDEN' USING ERRCODE='42501'; END IF;
 PERFORM owner_content_removal_private.match_receipt(r,p_expected_identity_id,p_content_type,p_content_id,p_expected_revision);
 IF p_content_type='service' THEN
  SELECT c.attempt_id,c.request_key INTO aid,request FROM service_publication_private.commands c
   JOIN listing_publication_private.attempts a ON a.id=c.attempt_id
   WHERE c.service_id=p_content_id AND c.actor_user_id=p_expected_user_id AND c.identity_id=p_expected_identity_id
    AND c.state='published' AND a.state='published' ORDER BY c.created_at DESC,c.attempt_id DESC LIMIT 1;
 ELSIF p_content_type='horse_offer' THEN
  SELECT c.attempt_id,c.request_key INTO aid,request FROM horse_publication_private.commands c
   JOIN listing_publication_private.attempts a ON a.id=c.attempt_id
   WHERE c.horse_offer_id=p_content_id AND c.actor_user_id=p_expected_user_id AND c.identity_id=p_expected_identity_id
    AND c.state='published' AND a.state='published' ORDER BY c.created_at DESC,c.attempt_id DESC LIMIT 1;
 END IF;
 IF aid IS NULL THEN RETURN NULL; END IF;
 RETURN jsonb_build_object('schema_version',1,'actor_user_id',p_expected_user_id,'identity_id',p_expected_identity_id,
  'content_type',p_content_type,'content_id',p_content_id,'request_key',p_request_key,'attempt_id',aid,'attempt_request_key',request);
END;
$fn$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA owner_content_removal_private FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION owner_content_removal_private.is_removed(text,uuid) TO selqiro_listing_final_writer_v1;
REVOKE ALL ON FUNCTION public.remove_my_owner_content_v1(uuid,uuid,text,uuid,bigint,uuid),
 public.get_my_owner_content_removal_v1(uuid,uuid,text,uuid,bigint,uuid),
 public.get_my_removed_content_cleanup_v1(uuid,uuid,text,uuid,bigint,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.remove_my_owner_content_v1(uuid,uuid,text,uuid,bigint,uuid),
 public.get_my_owner_content_removal_v1(uuid,uuid,text,uuid,bigint,uuid),
 public.get_my_removed_content_cleanup_v1(uuid,uuid,text,uuid,bigint,uuid) TO authenticated;

-- Ordinary listings created before managed publication retain bigint IDs. They
-- receive their own immutable removal receipt; no publication is fabricated.
CREATE TABLE owner_content_removal_private.legacy_receipts (
 actor_user_id uuid NOT NULL,identity_id uuid NOT NULL,listing_id bigint NOT NULL CHECK(listing_id>0),
 expected_revision text NOT NULL CHECK(expected_revision ~ '^[0-9a-f]{64}$'),
 request_key uuid NOT NULL CHECK(request_key<>'00000000-0000-0000-0000-000000000000'::uuid),
 retained_urls text[] NOT NULL DEFAULT ARRAY[]::text[],
 removed_at timestamptz NOT NULL DEFAULT clock_timestamp() CHECK(isfinite(removed_at)),
 PRIMARY KEY(actor_user_id,request_key),UNIQUE(listing_id)
);
ALTER TABLE owner_content_removal_private.legacy_receipts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON owner_content_removal_private.legacy_receipts FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER owner_legacy_receipt_immutable BEFORE UPDATE OR DELETE ON owner_content_removal_private.legacy_receipts
FOR EACH ROW EXECUTE FUNCTION owner_content_removal_private.protect_receipt();
CREATE TRIGGER owner_legacy_receipt_no_truncate BEFORE TRUNCATE ON owner_content_removal_private.legacy_receipts
FOR EACH STATEMENT EXECUTE FUNCTION owner_content_removal_private.protect_receipt();

CREATE FUNCTION owner_content_removal_private.legacy_listing_id(p_id text) RETURNS bigint
LANGUAGE plpgsql IMMUTABLE SET search_path=pg_catalog AS $legacy_id$
BEGIN
 IF p_id IS NULL OR p_id !~ '^[1-9][0-9]{0,18}$' OR p_id::numeric>9223372036854775807 THEN
  RAISE EXCEPTION 'OWNER_LEGACY_REMOVAL_INPUT' USING ERRCODE='22023'; END IF;
 RETURN p_id::bigint;
END $legacy_id$;
CREATE FUNCTION owner_content_removal_private.legacy_command(p_id text,p_revision text,p_request uuid) RETURNS bigint
LANGUAGE plpgsql IMMUTABLE SET search_path=pg_catalog AS $legacy_command$
BEGIN
 IF p_revision IS NULL OR p_revision !~ '^[0-9a-f]{64}$' OR p_request IS NULL
  OR p_request='00000000-0000-0000-0000-000000000000'::uuid THEN
  RAISE EXCEPTION 'OWNER_LEGACY_REMOVAL_INPUT' USING ERRCODE='22023'; END IF;
 RETURN owner_content_removal_private.legacy_listing_id(p_id);
END $legacy_command$;
CREATE FUNCTION owner_content_removal_private.legacy_snapshot(p_identity uuid,p_listing bigint) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $legacy_snapshot$
DECLARE item public.listings;images jsonb;urls text[];
BEGIN
 SELECT l.* INTO item FROM public.listings l WHERE l.id=p_listing AND l.identity_id=p_identity FOR UPDATE;
 IF NOT FOUND OR EXISTS(SELECT 1 FROM listing_publication_private.publications WHERE listing_id=p_listing)
  OR EXISTS(SELECT 1 FROM owner_content_removal_private.legacy_receipts WHERE listing_id=p_listing) THEN
  RAISE EXCEPTION 'OWNER_LEGACY_REMOVAL_UNAVAILABLE' USING ERRCODE='42501'; END IF;
 IF (SELECT count(*) FROM (SELECT id FROM public.listing_images WHERE listing_id=p_listing LIMIT 501) q)>500 THEN
  RAISE EXCEPTION 'OWNER_LEGACY_REMOVAL_IMAGE_LIMIT' USING ERRCODE='54000'; END IF;
 PERFORM 1 FROM public.listing_images WHERE listing_id=p_listing ORDER BY id FOR UPDATE;
 SELECT coalesce(jsonb_agg(to_jsonb(i) ORDER BY i.id),'[]'::jsonb) INTO images FROM public.listing_images i WHERE i.listing_id=p_listing;
 SELECT coalesce(array_agg(value ORDER BY value COLLATE "C"),ARRAY[]::text[]) INTO urls FROM (
  SELECT DISTINCT value FROM (
   SELECT item.image value UNION ALL
   SELECT unnest(ARRAY[i.original_url,i.medium_url,i.thumb_url]) FROM public.listing_images i WHERE i.listing_id=p_listing
  ) refs WHERE nullif(btrim(value),'') IS NOT NULL
 ) distinct_refs;
 RETURN jsonb_build_object('title',coalesce(item.title,''),'retained_urls',to_jsonb(urls),
  'revision_hash',encode(sha256(convert_to(jsonb_build_object('listing',to_jsonb(item),'images',images)::text,'UTF8')),'hex'));
END $legacy_snapshot$;
CREATE FUNCTION owner_content_removal_private.legacy_receipt_json(r owner_content_removal_private.legacy_receipts) RETURNS jsonb
LANGUAGE sql STABLE SET search_path=pg_catalog AS $legacy_receipt$
 SELECT jsonb_build_object('schema_version',1,'actor_user_id',r.actor_user_id,'identity_id',r.identity_id,
  'listing_id',r.listing_id::text,'expected_revision',r.expected_revision,'request_key',r.request_key,
  'state','removed','files_remaining',cardinality(r.retained_urls),
  'removed_at',to_char(r.removed_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'));
$legacy_receipt$;
CREATE FUNCTION owner_content_removal_private.match_legacy_receipt(r owner_content_removal_private.legacy_receipts,
 p_user uuid,p_identity uuid,p_listing bigint,p_revision text,p_request uuid) RETURNS void
LANGUAGE plpgsql IMMUTABLE SET search_path=pg_catalog AS $legacy_match$
BEGIN
 IF ROW(r.actor_user_id,r.identity_id,r.listing_id,r.expected_revision,r.request_key)
  IS DISTINCT FROM ROW(p_user,p_identity,p_listing,p_revision,p_request) THEN
  RAISE EXCEPTION 'OWNER_LEGACY_REMOVAL_CONFLICT' USING ERRCODE='40001'; END IF;
END $legacy_match$;

-- The exact removal marker exists only in the same transaction before the
-- canonical DELETE, or after the canonical row has gone. This grants no general
-- bypass of the existing structured-price or managed-publication guards.
CREATE FUNCTION owner_content_removal_private.legacy_delete_authorized(p_listing bigint) RETURNS boolean
LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path=pg_catalog AS $legacy_authorized$
 SELECT auth.role()='authenticated' AND EXISTS(
  SELECT 1 FROM owner_content_removal_private.legacy_receipts r JOIN public.listings l
   ON l.id=r.listing_id AND l.identity_id=r.identity_id
  WHERE r.listing_id=p_listing AND r.actor_user_id=auth.uid()
   AND NOT EXISTS(SELECT 1 FROM listing_publication_private.publications p WHERE p.listing_id=p_listing));
$legacy_authorized$;
CREATE FUNCTION owner_content_removal_private.apply_legacy_delete(p_user uuid,p_identity uuid,p_listing bigint) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $legacy_delete$
BEGIN
 IF public.listing_actor_uid_hosted_v1() IS DISTINCT FROM p_user OR owner_content_removal_private.legacy_delete_authorized(p_listing) IS DISTINCT FROM true THEN
  RAISE EXCEPTION 'OWNER_LEGACY_REMOVAL_FORBIDDEN' USING ERRCODE='42501'; END IF;
 -- Same bounded snapshot cleanup as accepted managed listing deletion. Written
 -- messages and conversations survive; their obsolete listing cards are cleared.
 IF (SELECT count(*) FROM (SELECT id FROM public.messages WHERE listing_id=p_listing LIMIT 501) q)>500
  OR (SELECT count(*) FROM (SELECT id FROM public.conversations WHERE listing_id=p_listing LIMIT 501) q)>500 THEN
  RAISE EXCEPTION 'publication_message_cleanup_limit' USING ERRCODE='54000'; END IF;
 UPDATE public.conversations SET listing_title_snapshot=NULL,listing_image_snapshot=NULL,listing_price_snapshot=NULL WHERE listing_id=p_listing;
 UPDATE public.messages SET listing_title=NULL,listing_image=NULL,listing_price=NULL WHERE listing_id=p_listing;
 DELETE FROM public.listing_images WHERE listing_id=p_listing;
 DELETE FROM public.listings WHERE id=p_listing AND identity_id=p_identity;
 IF NOT FOUND THEN RAISE EXCEPTION 'OWNER_LEGACY_REMOVAL_UNAVAILABLE' USING ERRCODE='42501'; END IF;
END $legacy_delete$;
GRANT CREATE ON SCHEMA owner_content_removal_private TO selqiro_listing_final_writer_v1;
ALTER FUNCTION owner_content_removal_private.apply_legacy_delete(uuid,uuid,bigint) OWNER TO selqiro_listing_final_writer_v1;
REVOKE CREATE ON SCHEMA owner_content_removal_private FROM selqiro_listing_final_writer_v1;

CREATE FUNCTION owner_content_removal_private.guard_legacy_listing() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $legacy_guard$
BEGIN
 IF TG_OP='INSERT' THEN
  -- A concurrent INSERT of the removed numeric ID must wait for its receipt;
  -- a unique-index wait alone would run this BEFORE trigger too early.
  PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-legacy-listing-removal:'||NEW.id::text,0));
 END IF;
 IF EXISTS(SELECT 1 FROM owner_content_removal_private.legacy_receipts WHERE listing_id=NEW.id) THEN
  RAISE EXCEPTION 'OWNER_LEGACY_CONTENT_REMOVED' USING ERRCODE='40001'; END IF;
 RETURN NEW;
END $legacy_guard$;
CREATE FUNCTION owner_content_removal_private.guard_legacy_image() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $legacy_image_guard$
DECLARE target bigint;
BEGIN
 IF TG_OP='UPDATE' AND NEW.listing_id IS DISTINCT FROM OLD.listing_id THEN
  RAISE EXCEPTION 'OWNER_LEGACY_IMAGE_BINDING' USING ERRCODE='42501'; END IF;
 target:=CASE WHEN TG_OP='DELETE' THEN OLD.listing_id ELSE NEW.listing_id END;
 -- Managed photo authority keeps its existing lock order and cleanup protocol.
 IF EXISTS(SELECT 1 FROM listing_publication_private.publications WHERE listing_id=target) THEN
  RETURN CASE WHEN TG_OP='DELETE' THEN OLD ELSE NEW END; END IF;
 PERFORM 1 FROM public.listings WHERE id=target FOR UPDATE;
 IF TG_OP<>'DELETE' AND EXISTS(SELECT 1 FROM owner_content_removal_private.legacy_receipts WHERE listing_id=target) THEN
  RAISE EXCEPTION 'OWNER_LEGACY_CONTENT_REMOVED' USING ERRCODE='40001'; END IF;
 RETURN CASE WHEN TG_OP='DELETE' THEN OLD ELSE NEW END;
END $legacy_image_guard$;
CREATE TRIGGER owner_legacy_listing_removed BEFORE INSERT OR UPDATE ON public.listings
FOR EACH ROW EXECUTE FUNCTION owner_content_removal_private.guard_legacy_listing();
CREATE TRIGGER owner_legacy_listing_image_removed BEFORE INSERT OR UPDATE OR DELETE ON public.listing_images
FOR EACH ROW EXECUTE FUNCTION owner_content_removal_private.guard_legacy_image();

CREATE FUNCTION public.prepare_my_legacy_listing_removal_v1(p_expected_user_id uuid,p_expected_identity_id uuid,p_listing_id text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $legacy_prepare$
DECLARE target bigint;snapshot jsonb;
BEGIN
 PERFORM owner_content_removal_private.require_actor(p_expected_user_id,p_expected_identity_id);
 target:=owner_content_removal_private.legacy_listing_id(p_listing_id);
 snapshot:=owner_content_removal_private.legacy_snapshot(p_expected_identity_id,target);
 RETURN jsonb_build_object('schema_version',1,'actor_user_id',p_expected_user_id,'identity_id',p_expected_identity_id,
  'listing_id',target::text,'title',snapshot->>'title','revision_hash',snapshot->>'revision_hash');
END $legacy_prepare$;
CREATE FUNCTION public.remove_my_legacy_listing_v1(p_expected_user_id uuid,p_expected_identity_id uuid,p_listing_id text,
 p_expected_revision text,p_request_key uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $legacy_remove$
DECLARE target bigint;r owner_content_removal_private.legacy_receipts;snapshot jsonb;
BEGIN
 PERFORM owner_content_removal_private.require_actor(p_expected_user_id,p_expected_identity_id);
 target:=owner_content_removal_private.legacy_command(p_listing_id,p_expected_revision,p_request_key);
 IF current_setting('transaction_isolation')<>'read committed' THEN
  RAISE EXCEPTION 'OWNER_REMOVAL_READ_COMMITTED_REQUIRED' USING ERRCODE='25001'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-legacy-listing-request:'||p_expected_user_id::text||':'||p_request_key::text,0));
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-legacy-listing-removal:'||target::text,0));
 SELECT * INTO r FROM owner_content_removal_private.legacy_receipts WHERE actor_user_id=p_expected_user_id AND request_key=p_request_key;
 IF FOUND THEN
  PERFORM owner_content_removal_private.match_legacy_receipt(r,p_expected_user_id,p_expected_identity_id,target,p_expected_revision,p_request_key);
  RETURN owner_content_removal_private.legacy_receipt_json(r); END IF;
 IF EXISTS(SELECT 1 FROM owner_content_removal_private.legacy_receipts WHERE listing_id=target) THEN
  RAISE EXCEPTION 'OWNER_LEGACY_REMOVAL_CONFLICT' USING ERRCODE='40001'; END IF;
 snapshot:=owner_content_removal_private.legacy_snapshot(p_expected_identity_id,target);
 IF snapshot->>'revision_hash' IS DISTINCT FROM p_expected_revision THEN
  RAISE EXCEPTION 'OWNER_LEGACY_REMOVAL_CONFLICT' USING ERRCODE='40001'; END IF;
 INSERT INTO owner_content_removal_private.legacy_receipts(actor_user_id,identity_id,listing_id,expected_revision,request_key,retained_urls)
 VALUES(p_expected_user_id,p_expected_identity_id,target,p_expected_revision,p_request_key,
  ARRAY(SELECT jsonb_array_elements_text(snapshot->'retained_urls'))) RETURNING * INTO r;
 PERFORM owner_content_removal_private.apply_legacy_delete(p_expected_user_id,p_expected_identity_id,target);
 RETURN owner_content_removal_private.legacy_receipt_json(r);
END $legacy_remove$;
CREATE FUNCTION public.get_my_legacy_listing_removal_v1(p_expected_user_id uuid,p_expected_identity_id uuid,p_listing_id text,
 p_expected_revision text,p_request_key uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $legacy_read$
DECLARE target bigint;r owner_content_removal_private.legacy_receipts;snapshot jsonb;
BEGIN
 PERFORM owner_content_removal_private.require_actor(p_expected_user_id,p_expected_identity_id);
 target:=owner_content_removal_private.legacy_command(p_listing_id,p_expected_revision,p_request_key);
 SELECT * INTO r FROM owner_content_removal_private.legacy_receipts WHERE actor_user_id=p_expected_user_id AND request_key=p_request_key;
 IF FOUND THEN
  PERFORM owner_content_removal_private.match_legacy_receipt(r,p_expected_user_id,p_expected_identity_id,target,p_expected_revision,p_request_key);
  RETURN owner_content_removal_private.legacy_receipt_json(r); END IF;
 snapshot:=owner_content_removal_private.legacy_snapshot(p_expected_identity_id,target);
 RETURN jsonb_build_object('schema_version',1,'actor_user_id',p_expected_user_id,'identity_id',p_expected_identity_id,
  'listing_id',target::text,'expected_revision',p_expected_revision,'request_key',p_request_key,
  'state','not_found','files_remaining',0,'removed_at',NULL);
END $legacy_read$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA owner_content_removal_private FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION owner_content_removal_private.legacy_delete_authorized(bigint) TO selqiro_listing_final_writer_v1;
REVOKE ALL ON FUNCTION public.prepare_my_legacy_listing_removal_v1(uuid,uuid,text),
 public.remove_my_legacy_listing_v1(uuid,uuid,text,text,uuid),public.get_my_legacy_listing_removal_v1(uuid,uuid,text,text,uuid)
 FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.prepare_my_legacy_listing_removal_v1(uuid,uuid,text),
 public.remove_my_legacy_listing_v1(uuid,uuid,text,text,uuid),public.get_my_legacy_listing_removal_v1(uuid,uuid,text,text,uuid) TO authenticated;

-- The only retained-price-guard change is its DELETE permission predicate.
CREATE OR REPLACE FUNCTION public.guard_listing_price_v2()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
SET search_path = pg_catalog, public, pg_temp
AS $fn$
DECLARE normalized jsonb; changed boolean;
BEGIN
  IF TG_OP = 'TRUNCATE' THEN
    RAISE EXCEPTION 'listing_price_direct_truncate_forbidden' USING ERRCODE='42501';
  END IF;
  IF TG_OP = 'DELETE' THEN
    IF OLD.price_kind IS NOT NULL AND NOT (current_user='selqiro_listing_final_writer_v1'
      AND (public.listing_final_guard_state_v1(OLD.id)='deleting'
        OR owner_content_removal_private.legacy_delete_authorized(OLD.id))) THEN
      RAISE EXCEPTION 'listing_price_direct_delete_forbidden' USING ERRCODE='42501';
    END IF;
    RETURN OLD;
  END IF;
  IF TG_OP = 'INSERT' THEN
    IF NEW.price_revision IS DISTINCT FROM 0 THEN
      RAISE EXCEPTION 'listing_price_revision_server_owned' USING ERRCODE='42501';
    END IF;
    -- Creation has not switched yet. Old raw-price creation remains possible;
    -- no structured create endpoint is exposed by this existing-listing slice.
    IF NEW.price_kind IS NULL THEN
      IF NEW.currency IS NOT NULL THEN
        RAISE EXCEPTION 'listing_price_shape_invalid' USING ERRCODE='22023';
      END IF;
      RETURN NEW;
    END IF;
    IF current_user<>'selqiro_listing_final_writer_v1' THEN
      RAISE EXCEPTION 'listing_price_structured_create_not_enabled' USING ERRCODE='42501';
    END IF;
    normalized:=public.normalize_listing_price_v1(jsonb_build_object('kind',NEW.price_kind,
      'amount',NEW.price_amount::text,'currency',NEW.currency));
    NEW.price_amount:=(normalized->>'amount')::numeric;
    NEW.currency:=normalized->>'currency'; NEW.price:=public.listing_price_legacy_label_v1(normalized);
    NEW.price_revision:=1;
    RETURN NEW;
  END IF;
  IF NEW.price_revision IS DISTINCT FROM OLD.price_revision THEN
    RAISE EXCEPTION 'listing_price_revision_server_owned' USING ERRCODE='42501';
  END IF;
  IF OLD.price_kind IS NOT NULL AND NEW.price_kind IS NULL THEN
    RAISE EXCEPTION 'listing_price_downgrade_forbidden' USING ERRCODE='42501';
  END IF;
  IF OLD.price_kind IS NOT NULL AND
     ROW(NEW.id,NEW.identity_id,NEW.user_id,NEW.created_by_user_id)
     IS DISTINCT FROM ROW(OLD.id,OLD.identity_id,OLD.user_id,OLD.created_by_user_id) THEN
    RAISE EXCEPTION 'listing_price_owner_tuple_immutable' USING ERRCODE='42501';
  END IF;
  changed := ROW(NEW.price_kind,NEW.price_amount,NEW.currency,NEW.price)
    IS DISTINCT FROM ROW(OLD.price_kind,OLD.price_amount,OLD.currency,OLD.price);
  IF NOT changed THEN RETURN NEW; END IF;
  IF (OLD.price_kind IS NOT NULL OR NEW.price_kind IS NOT NULL)
      AND current_user <> 'selqiro_listing_price_writer_v1' THEN
    RAISE EXCEPTION 'listing_price_direct_write_forbidden' USING ERRCODE='42501';
  END IF;
  IF OLD.price_revision = 9223372036854775807 THEN
    RAISE EXCEPTION 'listing_price_revision_exhausted' USING ERRCODE='54000';
  END IF;
  IF NEW.price_kind IS NULL THEN
    IF NEW.currency IS NOT NULL THEN
      RAISE EXCEPTION 'listing_price_shape_invalid' USING ERRCODE='22023';
    END IF;
    NEW.price_revision := OLD.price_revision + 1;
    RETURN NEW;
  END IF;
  normalized := public.normalize_listing_price_v1(jsonb_build_object(
    'kind',NEW.price_kind,'amount',NEW.price_amount::text,'currency',NEW.currency));
  NEW.price_amount := (normalized->>'amount')::numeric;
  NEW.currency := normalized->>'currency';
  NEW.price := public.listing_price_legacy_label_v1(normalized);
  IF ROW(NEW.price_kind,NEW.price_amount,NEW.currency,NEW.price)
     IS DISTINCT FROM ROW(OLD.price_kind,OLD.price_amount,OLD.currency,OLD.price) THEN
    NEW.price_revision := OLD.price_revision + 1;
  END IF;
  RETURN NEW;
END $fn$;

DO $owner_removal_guard$ DECLARE observed text; BEGIN
 SELECT digest INTO observed FROM (
WITH catalog AS (
-- Catalog only; no application content rows, URLs, credentials or provider objects.
WITH wanted(name) AS (VALUES
 ('horse_publication_private.cleanup_object_eligible'),
 ('horse_publication_private.is_public'),
 ('horse_publication_private.lock_cleanup_context'),
 ('jobs_private.require_actor'),
 ('jobs_private.require_available_accounts_v1'),
 ('listing_contact_private.guard_conversation'),
 ('listing_contact_private.guard_message'),
 ('listing_publication_private.close_locked_attempt'),
 ('listing_publication_private.guard_managed_image'),
 ('listing_publication_private.guard_managed_listing'),
 ('listing_publication_private.multipart_object_fully_deleted'),
 ('listing_publication_private.object_cleanup_state'),
 ('listing_publication_private.protect_attempt'),
 ('listing_publication_private.protect_cleanup'),
 ('listing_publication_private.require_actor'),
 ('messaging_private_v2.protect_attached_photo'),
 ('owner_content_removal_private.apply_legacy_delete'),
 ('owner_content_removal_private.files_remaining'),
 ('owner_content_removal_private.guard_job'),
 ('owner_content_removal_private.guard_legacy_image'),
 ('owner_content_removal_private.guard_legacy_listing'),
 ('owner_content_removal_private.guard_service'),
 ('owner_content_removal_private.is_removed'),
 ('owner_content_removal_private.legacy_command'),
 ('owner_content_removal_private.legacy_delete_authorized'),
 ('owner_content_removal_private.legacy_listing_id'),
 ('owner_content_removal_private.legacy_receipt_json'),
 ('owner_content_removal_private.legacy_snapshot'),
 ('owner_content_removal_private.match_legacy_receipt'),
 ('owner_content_removal_private.match_receipt'),
 ('owner_content_removal_private.protect_receipt'),
 ('owner_content_removal_private.receipt_json'),
 ('owner_content_removal_private.reject_removed_write'),
 ('owner_content_removal_private.remove_horse'),
 ('owner_content_removal_private.remove_job'),
 ('owner_content_removal_private.remove_service'),
 ('owner_content_removal_private.require_actor'),
 ('owner_content_removal_private.valid_command'),
 ('profile_location_private.lock_owner'),
 ('profile_location_private.require_account'),
 ('public.current_user_has_identity_access'),
 ('public.get_my_horse_offer_lifecycle_v1'),
 ('public.get_my_horse_offer_v1'),
 ('public.get_my_job_v1'),
 ('public.get_my_job_with_location_v2'),
 ('public.get_my_jobs_v1'),
 ('public.get_my_legacy_listing_removal_v1'),
 ('public.get_my_managed_listing_v2'),
 ('public.get_my_marketplace_items_v1'),
 ('public.get_my_owner_content_removal_v1'),
 ('public.get_my_removed_content_cleanup_v1'),
 ('public.get_my_service_activity_v1'),
 ('public.get_my_service_publication_snapshot_v1'),
 ('public.get_my_service_publications_v1'),
 ('public.get_my_service_publications_v2'),
 ('public.guard_listing_price_v2'),
 ('public.listing_actor_uid_hosted_v1'),
 ('public.listing_contact_is_managed_v1'),
 ('public.listing_final_guard_state_v1'),
 ('public.prepare_my_legacy_listing_removal_v1'),
 ('public.remove_my_legacy_listing_v1'),
 ('public.remove_my_owner_content_v1'),
 ('public.renew_my_service_activity_v1'),
 ('public.set_my_service_activity_v1'),
 ('service_publication_private.cleanup_object_eligible'),
 ('service_publication_private.lock_cleanup_context')
), functions AS (
 SELECT p.*,n.nspname,pg_catalog.pg_get_functiondef(p.oid) definition
 FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
 LEFT JOIN wanted w ON w.name=n.nspname||'.'||p.proname
 WHERE p.prokind='f' AND (w.name IS NOT NULL OR n.nspname='owner_content_removal_private')
), tables(name) AS (VALUES ('public.services'),('public.service_images'),('public.service_store_categories'),
 ('service_publication_private.commands'),('service_publication_private.activity'),('public.horse_offers'),
 ('public.horse_offer_images'),('horse_publication_private.commands'),('public.horse_offer_publication_events'),
 ('public.jobs'),('jobs_private.requests'),('owner_content_removal_private.receipts'),
 ('owner_content_removal_private.legacy_receipts'),('public.listings'),('public.listing_images'),
 ('public.listing_store_categories'),('public.messages'),('public.conversations')),
 rows AS (
 SELECT t.name,c.oid,c.relowner,c.relrowsecurity,c.relforcerowsecurity,c.relkind,c.relacl
 FROM tables t LEFT JOIN pg_catalog.pg_class c ON c.oid=pg_catalog.to_regclass(t.name)
)
SELECT jsonb_build_object(
 'functions',coalesce((SELECT jsonb_agg(jsonb_build_object(
  'signature',f.nspname||'.'||f.proname||'('||pg_catalog.pg_get_function_identity_arguments(f.oid)||')',
  'definition_sha256',encode(sha256(convert_to(f.definition,'UTF8')),'hex'),
  'owner',pg_catalog.pg_get_userbyid(f.proowner),'security_definer',f.prosecdef,
  'acl',coalesce((SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(a.grantee) END,
   'grantor',pg_catalog.pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
   ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type COLLATE "C")
   FROM pg_catalog.aclexplode(coalesce(f.proacl,pg_catalog.acldefault('f',f.proowner))) a),'[]'::jsonb))
  ORDER BY f.nspname COLLATE "C",f.proname COLLATE "C",pg_catalog.pg_get_function_identity_arguments(f.oid) COLLATE "C") FROM functions f),'[]'::jsonb),
 'tables',(SELECT jsonb_agg(jsonb_build_object('name',r.name,'exists',r.oid IS NOT NULL,
  'kind',r.relkind::text,
  'owner',CASE WHEN r.name LIKE 'owner_content_removal_private.%' THEN pg_catalog.pg_get_userbyid(r.relowner) ELSE NULL END,
  'rls',CASE WHEN r.name LIKE 'owner_content_removal_private.%' THEN r.relrowsecurity ELSE NULL END,
  'force_rls',CASE WHEN r.name LIKE 'owner_content_removal_private.%' THEN r.relforcerowsecurity ELSE NULL END,
  'acl',CASE WHEN r.name LIKE 'owner_content_removal_private.%' THEN coalesce((SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN ac.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(ac.grantee) END,
   'privilege',ac.privilege_type,'grantable',ac.is_grantable) ORDER BY CASE WHEN ac.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(ac.grantee) END COLLATE "C",ac.privilege_type COLLATE "C")
   FROM pg_catalog.aclexplode(coalesce(r.relacl,pg_catalog.acldefault('r',r.relowner))) ac),'[]'::jsonb) ELSE NULL END,
  'removal_constraints',CASE WHEN r.name LIKE 'owner_content_removal_private.%' THEN
   coalesce((SELECT jsonb_agg(jsonb_build_object('name',co.conname,'definition',pg_catalog.pg_get_constraintdef(co.oid)) ORDER BY co.conname COLLATE "C")
    FROM pg_catalog.pg_constraint co WHERE co.conrelid=r.oid),'[]'::jsonb) ELSE NULL END,
  'removal_policy_count',CASE WHEN r.name LIKE 'owner_content_removal_private.%' THEN
   (SELECT count(*) FROM pg_catalog.pg_policy p WHERE p.polrelid=r.oid) ELSE NULL END,
  'columns',coalesce((SELECT jsonb_agg(jsonb_build_object('name',a.attname,'type',pg_catalog.format_type(a.atttypid,a.atttypmod),
    'not_null',a.attnotnull,'default',CASE WHEN r.name LIKE 'owner_content_removal_private.%' THEN
      (SELECT pg_catalog.pg_get_expr(d.adbin,d.adrelid) FROM pg_catalog.pg_attrdef d WHERE d.adrelid=r.oid AND d.adnum=a.attnum) ELSE NULL END)
    ORDER BY a.attname COLLATE "C") FROM pg_catalog.pg_attribute a WHERE a.attrelid=r.oid AND a.attnum>0 AND NOT a.attisdropped
    AND (r.name LIKE 'owner_content_removal_private.%' OR a.attname IN('id','identity_id','created_by_user_id','status','edit_revision',
     'service_id','horse_offer_id','job_id','attempt_id','request_key','image_id','object_id','slot_id','actor_user_id','state','result')
     OR (r.name='public.listings' AND a.attname IN('user_id','title','image','price_kind','price_revision'))
     OR (r.name='public.listing_images' AND a.attname IN('listing_id','original_url','medium_url','thumb_url'))
     OR (r.name='public.listing_store_categories' AND a.attname IN('listing_id','store_category_id'))
     OR (r.name='public.messages' AND a.attname IN('listing_id','listing_title','listing_image','listing_price'))
     OR (r.name='public.conversations' AND a.attname IN('listing_id','listing_title_snapshot','listing_image_snapshot','listing_price_snapshot')))),'[]'::jsonb),
  'triggers',coalesce((SELECT jsonb_agg(jsonb_build_object('name',t.tgname,'enabled',t.tgenabled::text,
   'definition_sha256',encode(sha256(convert_to(pg_catalog.pg_get_triggerdef(t.oid),'UTF8')),'hex')) ORDER BY t.tgname COLLATE "C")
   FROM pg_catalog.pg_trigger t WHERE t.tgrelid=r.oid AND NOT t.tgisinternal
    AND (r.name LIKE 'owner_content_removal_private.%' OR t.tgname IN(
     'owner_service_removed','owner_service_image_removed','owner_service_attempt_removed',
     'owner_service_activity_removed','owner_service_category_removed','owner_job_removed','owner_job_request_removed',
     'owner_removal_horse_canonical','owner_removal_horse_images','owner_removal_horse_commands','owner_removal_horse_events',
     'owner_legacy_listing_removed','owner_legacy_listing_image_removed','trg_listing_price_guard_v2',
     'trg_listing_price_truncate_guard_v2','guard_managed_listing','guard_managed_image','guard_managed_image_truncate',
     'guard_listing_contact','protect_attached_message_photo_v2'))
   ),'[]'::jsonb)) ORDER BY r.name COLLATE "C") FROM rows r),
 'legacy_listing_references',coalesce((SELECT jsonb_agg(jsonb_build_object(
   'relation',n.nspname||'.'||c.relname,'name',fk.conname,
   'definition',pg_catalog.pg_get_constraintdef(fk.oid),'validated',fk.convalidated,
   'deferrable',fk.condeferrable,'initially_deferred',fk.condeferred,'delete_action',fk.confdeltype::text)
   ORDER BY n.nspname COLLATE "C",c.relname COLLATE "C",fk.conname COLLATE "C")
   FROM pg_catalog.pg_constraint fk JOIN pg_catalog.pg_class c ON c.oid=fk.conrelid
   JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace
   WHERE fk.contype='f' AND fk.confrelid=pg_catalog.to_regclass('public.listings')),'[]'::jsonb),
 'new_schema',(SELECT jsonb_build_object('owner',pg_catalog.pg_get_userbyid(n.nspowner),
   'acl',coalesce((SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(a.grantee) END,
     'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type COLLATE "C")
     FROM pg_catalog.aclexplode(coalesce(n.nspacl,pg_catalog.acldefault('n',n.nspowner))) a),'[]'::jsonb),
   'relations',(SELECT count(*) FROM pg_catalog.pg_class c WHERE c.relnamespace=n.oid),
   'functions',(SELECT count(*) FROM pg_catalog.pg_proc p WHERE p.pronamespace=n.oid))
   FROM pg_catalog.pg_namespace n WHERE n.nspname='owner_content_removal_private')
) AS result
) SELECT encode(sha256(convert_to(result::text,'UTF8')),'hex') AS digest FROM catalog
) q;
 IF observed IS DISTINCT FROM 'b912f29733823148fedb684c39fa66a1d7640552d513fd7242d3275a44e1cc3d' THEN RAISE EXCEPTION 'OWNER_REMOVAL_CATALOG_CHANGED' USING ERRCODE='55000'; END IF;
END; $owner_removal_guard$;
NOTIFY pgrst,'reload schema';
COMMIT;

-- ACK only after commit; the runner still requires its separate readback.
BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY;
SET LOCAL search_path=pg_catalog;
SET LOCAL timezone='UTC';
SET LOCAL jit=off;
SET LOCAL statement_timeout='25s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='30s';
DO $owner_removal_authority$
BEGIN
 IF current_user<>'postgres' OR NOT has_database_privilege(current_user,current_database(),'CREATE')
  OR NOT has_schema_privilege(current_user,'public','CREATE') THEN
  RAISE EXCEPTION 'OWNER_REMOVAL_INSTALLER_AUTHORITY_REQUIRED' USING ERRCODE='42501'; END IF;
END;
$owner_removal_authority$;
DO $owner_removal_guard$ DECLARE observed text; BEGIN
 SELECT digest INTO observed FROM (
WITH catalog AS (
-- Catalog only; no application content rows, URLs, credentials or provider objects.
WITH wanted(name) AS (VALUES
 ('horse_publication_private.cleanup_object_eligible'),
 ('horse_publication_private.is_public'),
 ('horse_publication_private.lock_cleanup_context'),
 ('jobs_private.require_actor'),
 ('jobs_private.require_available_accounts_v1'),
 ('listing_contact_private.guard_conversation'),
 ('listing_contact_private.guard_message'),
 ('listing_publication_private.close_locked_attempt'),
 ('listing_publication_private.guard_managed_image'),
 ('listing_publication_private.guard_managed_listing'),
 ('listing_publication_private.multipart_object_fully_deleted'),
 ('listing_publication_private.object_cleanup_state'),
 ('listing_publication_private.protect_attempt'),
 ('listing_publication_private.protect_cleanup'),
 ('listing_publication_private.require_actor'),
 ('messaging_private_v2.protect_attached_photo'),
 ('owner_content_removal_private.apply_legacy_delete'),
 ('owner_content_removal_private.files_remaining'),
 ('owner_content_removal_private.guard_job'),
 ('owner_content_removal_private.guard_legacy_image'),
 ('owner_content_removal_private.guard_legacy_listing'),
 ('owner_content_removal_private.guard_service'),
 ('owner_content_removal_private.is_removed'),
 ('owner_content_removal_private.legacy_command'),
 ('owner_content_removal_private.legacy_delete_authorized'),
 ('owner_content_removal_private.legacy_listing_id'),
 ('owner_content_removal_private.legacy_receipt_json'),
 ('owner_content_removal_private.legacy_snapshot'),
 ('owner_content_removal_private.match_legacy_receipt'),
 ('owner_content_removal_private.match_receipt'),
 ('owner_content_removal_private.protect_receipt'),
 ('owner_content_removal_private.receipt_json'),
 ('owner_content_removal_private.reject_removed_write'),
 ('owner_content_removal_private.remove_horse'),
 ('owner_content_removal_private.remove_job'),
 ('owner_content_removal_private.remove_service'),
 ('owner_content_removal_private.require_actor'),
 ('owner_content_removal_private.valid_command'),
 ('profile_location_private.lock_owner'),
 ('profile_location_private.require_account'),
 ('public.current_user_has_identity_access'),
 ('public.get_my_horse_offer_lifecycle_v1'),
 ('public.get_my_horse_offer_v1'),
 ('public.get_my_job_v1'),
 ('public.get_my_job_with_location_v2'),
 ('public.get_my_jobs_v1'),
 ('public.get_my_legacy_listing_removal_v1'),
 ('public.get_my_managed_listing_v2'),
 ('public.get_my_marketplace_items_v1'),
 ('public.get_my_owner_content_removal_v1'),
 ('public.get_my_removed_content_cleanup_v1'),
 ('public.get_my_service_activity_v1'),
 ('public.get_my_service_publication_snapshot_v1'),
 ('public.get_my_service_publications_v1'),
 ('public.get_my_service_publications_v2'),
 ('public.guard_listing_price_v2'),
 ('public.listing_actor_uid_hosted_v1'),
 ('public.listing_contact_is_managed_v1'),
 ('public.listing_final_guard_state_v1'),
 ('public.prepare_my_legacy_listing_removal_v1'),
 ('public.remove_my_legacy_listing_v1'),
 ('public.remove_my_owner_content_v1'),
 ('public.renew_my_service_activity_v1'),
 ('public.set_my_service_activity_v1'),
 ('service_publication_private.cleanup_object_eligible'),
 ('service_publication_private.lock_cleanup_context')
), functions AS (
 SELECT p.*,n.nspname,pg_catalog.pg_get_functiondef(p.oid) definition
 FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
 LEFT JOIN wanted w ON w.name=n.nspname||'.'||p.proname
 WHERE p.prokind='f' AND (w.name IS NOT NULL OR n.nspname='owner_content_removal_private')
), tables(name) AS (VALUES ('public.services'),('public.service_images'),('public.service_store_categories'),
 ('service_publication_private.commands'),('service_publication_private.activity'),('public.horse_offers'),
 ('public.horse_offer_images'),('horse_publication_private.commands'),('public.horse_offer_publication_events'),
 ('public.jobs'),('jobs_private.requests'),('owner_content_removal_private.receipts'),
 ('owner_content_removal_private.legacy_receipts'),('public.listings'),('public.listing_images'),
 ('public.listing_store_categories'),('public.messages'),('public.conversations')),
 rows AS (
 SELECT t.name,c.oid,c.relowner,c.relrowsecurity,c.relforcerowsecurity,c.relkind,c.relacl
 FROM tables t LEFT JOIN pg_catalog.pg_class c ON c.oid=pg_catalog.to_regclass(t.name)
)
SELECT jsonb_build_object(
 'functions',coalesce((SELECT jsonb_agg(jsonb_build_object(
  'signature',f.nspname||'.'||f.proname||'('||pg_catalog.pg_get_function_identity_arguments(f.oid)||')',
  'definition_sha256',encode(sha256(convert_to(f.definition,'UTF8')),'hex'),
  'owner',pg_catalog.pg_get_userbyid(f.proowner),'security_definer',f.prosecdef,
  'acl',coalesce((SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(a.grantee) END,
   'grantor',pg_catalog.pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
   ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type COLLATE "C")
   FROM pg_catalog.aclexplode(coalesce(f.proacl,pg_catalog.acldefault('f',f.proowner))) a),'[]'::jsonb))
  ORDER BY f.nspname COLLATE "C",f.proname COLLATE "C",pg_catalog.pg_get_function_identity_arguments(f.oid) COLLATE "C") FROM functions f),'[]'::jsonb),
 'tables',(SELECT jsonb_agg(jsonb_build_object('name',r.name,'exists',r.oid IS NOT NULL,
  'kind',r.relkind::text,
  'owner',CASE WHEN r.name LIKE 'owner_content_removal_private.%' THEN pg_catalog.pg_get_userbyid(r.relowner) ELSE NULL END,
  'rls',CASE WHEN r.name LIKE 'owner_content_removal_private.%' THEN r.relrowsecurity ELSE NULL END,
  'force_rls',CASE WHEN r.name LIKE 'owner_content_removal_private.%' THEN r.relforcerowsecurity ELSE NULL END,
  'acl',CASE WHEN r.name LIKE 'owner_content_removal_private.%' THEN coalesce((SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN ac.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(ac.grantee) END,
   'privilege',ac.privilege_type,'grantable',ac.is_grantable) ORDER BY CASE WHEN ac.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(ac.grantee) END COLLATE "C",ac.privilege_type COLLATE "C")
   FROM pg_catalog.aclexplode(coalesce(r.relacl,pg_catalog.acldefault('r',r.relowner))) ac),'[]'::jsonb) ELSE NULL END,
  'removal_constraints',CASE WHEN r.name LIKE 'owner_content_removal_private.%' THEN
   coalesce((SELECT jsonb_agg(jsonb_build_object('name',co.conname,'definition',pg_catalog.pg_get_constraintdef(co.oid)) ORDER BY co.conname COLLATE "C")
    FROM pg_catalog.pg_constraint co WHERE co.conrelid=r.oid),'[]'::jsonb) ELSE NULL END,
  'removal_policy_count',CASE WHEN r.name LIKE 'owner_content_removal_private.%' THEN
   (SELECT count(*) FROM pg_catalog.pg_policy p WHERE p.polrelid=r.oid) ELSE NULL END,
  'columns',coalesce((SELECT jsonb_agg(jsonb_build_object('name',a.attname,'type',pg_catalog.format_type(a.atttypid,a.atttypmod),
    'not_null',a.attnotnull,'default',CASE WHEN r.name LIKE 'owner_content_removal_private.%' THEN
      (SELECT pg_catalog.pg_get_expr(d.adbin,d.adrelid) FROM pg_catalog.pg_attrdef d WHERE d.adrelid=r.oid AND d.adnum=a.attnum) ELSE NULL END)
    ORDER BY a.attname COLLATE "C") FROM pg_catalog.pg_attribute a WHERE a.attrelid=r.oid AND a.attnum>0 AND NOT a.attisdropped
    AND (r.name LIKE 'owner_content_removal_private.%' OR a.attname IN('id','identity_id','created_by_user_id','status','edit_revision',
     'service_id','horse_offer_id','job_id','attempt_id','request_key','image_id','object_id','slot_id','actor_user_id','state','result')
     OR (r.name='public.listings' AND a.attname IN('user_id','title','image','price_kind','price_revision'))
     OR (r.name='public.listing_images' AND a.attname IN('listing_id','original_url','medium_url','thumb_url'))
     OR (r.name='public.listing_store_categories' AND a.attname IN('listing_id','store_category_id'))
     OR (r.name='public.messages' AND a.attname IN('listing_id','listing_title','listing_image','listing_price'))
     OR (r.name='public.conversations' AND a.attname IN('listing_id','listing_title_snapshot','listing_image_snapshot','listing_price_snapshot')))),'[]'::jsonb),
  'triggers',coalesce((SELECT jsonb_agg(jsonb_build_object('name',t.tgname,'enabled',t.tgenabled::text,
   'definition_sha256',encode(sha256(convert_to(pg_catalog.pg_get_triggerdef(t.oid),'UTF8')),'hex')) ORDER BY t.tgname COLLATE "C")
   FROM pg_catalog.pg_trigger t WHERE t.tgrelid=r.oid AND NOT t.tgisinternal
    AND (r.name LIKE 'owner_content_removal_private.%' OR t.tgname IN(
     'owner_service_removed','owner_service_image_removed','owner_service_attempt_removed',
     'owner_service_activity_removed','owner_service_category_removed','owner_job_removed','owner_job_request_removed',
     'owner_removal_horse_canonical','owner_removal_horse_images','owner_removal_horse_commands','owner_removal_horse_events',
     'owner_legacy_listing_removed','owner_legacy_listing_image_removed','trg_listing_price_guard_v2',
     'trg_listing_price_truncate_guard_v2','guard_managed_listing','guard_managed_image','guard_managed_image_truncate',
     'guard_listing_contact','protect_attached_message_photo_v2'))
   ),'[]'::jsonb)) ORDER BY r.name COLLATE "C") FROM rows r),
 'legacy_listing_references',coalesce((SELECT jsonb_agg(jsonb_build_object(
   'relation',n.nspname||'.'||c.relname,'name',fk.conname,
   'definition',pg_catalog.pg_get_constraintdef(fk.oid),'validated',fk.convalidated,
   'deferrable',fk.condeferrable,'initially_deferred',fk.condeferred,'delete_action',fk.confdeltype::text)
   ORDER BY n.nspname COLLATE "C",c.relname COLLATE "C",fk.conname COLLATE "C")
   FROM pg_catalog.pg_constraint fk JOIN pg_catalog.pg_class c ON c.oid=fk.conrelid
   JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace
   WHERE fk.contype='f' AND fk.confrelid=pg_catalog.to_regclass('public.listings')),'[]'::jsonb),
 'new_schema',(SELECT jsonb_build_object('owner',pg_catalog.pg_get_userbyid(n.nspowner),
   'acl',coalesce((SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(a.grantee) END,
     'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type COLLATE "C")
     FROM pg_catalog.aclexplode(coalesce(n.nspacl,pg_catalog.acldefault('n',n.nspowner))) a),'[]'::jsonb),
   'relations',(SELECT count(*) FROM pg_catalog.pg_class c WHERE c.relnamespace=n.oid),
   'functions',(SELECT count(*) FROM pg_catalog.pg_proc p WHERE p.pronamespace=n.oid))
   FROM pg_catalog.pg_namespace n WHERE n.nspname='owner_content_removal_private')
) AS result
) SELECT encode(sha256(convert_to(result::text,'UTF8')),'hex') AS digest FROM catalog
) q;
 IF observed IS DISTINCT FROM 'b912f29733823148fedb684c39fa66a1d7640552d513fd7242d3275a44e1cc3d' THEN RAISE EXCEPTION 'OWNER_REMOVAL_CATALOG_CHANGED' USING ERRCODE='55000'; END IF;
END; $owner_removal_guard$;
WITH observed AS (
WITH catalog AS (
-- Catalog only; no application content rows, URLs, credentials or provider objects.
WITH wanted(name) AS (VALUES
 ('horse_publication_private.cleanup_object_eligible'),
 ('horse_publication_private.is_public'),
 ('horse_publication_private.lock_cleanup_context'),
 ('jobs_private.require_actor'),
 ('jobs_private.require_available_accounts_v1'),
 ('listing_contact_private.guard_conversation'),
 ('listing_contact_private.guard_message'),
 ('listing_publication_private.close_locked_attempt'),
 ('listing_publication_private.guard_managed_image'),
 ('listing_publication_private.guard_managed_listing'),
 ('listing_publication_private.multipart_object_fully_deleted'),
 ('listing_publication_private.object_cleanup_state'),
 ('listing_publication_private.protect_attempt'),
 ('listing_publication_private.protect_cleanup'),
 ('listing_publication_private.require_actor'),
 ('messaging_private_v2.protect_attached_photo'),
 ('owner_content_removal_private.apply_legacy_delete'),
 ('owner_content_removal_private.files_remaining'),
 ('owner_content_removal_private.guard_job'),
 ('owner_content_removal_private.guard_legacy_image'),
 ('owner_content_removal_private.guard_legacy_listing'),
 ('owner_content_removal_private.guard_service'),
 ('owner_content_removal_private.is_removed'),
 ('owner_content_removal_private.legacy_command'),
 ('owner_content_removal_private.legacy_delete_authorized'),
 ('owner_content_removal_private.legacy_listing_id'),
 ('owner_content_removal_private.legacy_receipt_json'),
 ('owner_content_removal_private.legacy_snapshot'),
 ('owner_content_removal_private.match_legacy_receipt'),
 ('owner_content_removal_private.match_receipt'),
 ('owner_content_removal_private.protect_receipt'),
 ('owner_content_removal_private.receipt_json'),
 ('owner_content_removal_private.reject_removed_write'),
 ('owner_content_removal_private.remove_horse'),
 ('owner_content_removal_private.remove_job'),
 ('owner_content_removal_private.remove_service'),
 ('owner_content_removal_private.require_actor'),
 ('owner_content_removal_private.valid_command'),
 ('profile_location_private.lock_owner'),
 ('profile_location_private.require_account'),
 ('public.current_user_has_identity_access'),
 ('public.get_my_horse_offer_lifecycle_v1'),
 ('public.get_my_horse_offer_v1'),
 ('public.get_my_job_v1'),
 ('public.get_my_job_with_location_v2'),
 ('public.get_my_jobs_v1'),
 ('public.get_my_legacy_listing_removal_v1'),
 ('public.get_my_managed_listing_v2'),
 ('public.get_my_marketplace_items_v1'),
 ('public.get_my_owner_content_removal_v1'),
 ('public.get_my_removed_content_cleanup_v1'),
 ('public.get_my_service_activity_v1'),
 ('public.get_my_service_publication_snapshot_v1'),
 ('public.get_my_service_publications_v1'),
 ('public.get_my_service_publications_v2'),
 ('public.guard_listing_price_v2'),
 ('public.listing_actor_uid_hosted_v1'),
 ('public.listing_contact_is_managed_v1'),
 ('public.listing_final_guard_state_v1'),
 ('public.prepare_my_legacy_listing_removal_v1'),
 ('public.remove_my_legacy_listing_v1'),
 ('public.remove_my_owner_content_v1'),
 ('public.renew_my_service_activity_v1'),
 ('public.set_my_service_activity_v1'),
 ('service_publication_private.cleanup_object_eligible'),
 ('service_publication_private.lock_cleanup_context')
), functions AS (
 SELECT p.*,n.nspname,pg_catalog.pg_get_functiondef(p.oid) definition
 FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
 LEFT JOIN wanted w ON w.name=n.nspname||'.'||p.proname
 WHERE p.prokind='f' AND (w.name IS NOT NULL OR n.nspname='owner_content_removal_private')
), tables(name) AS (VALUES ('public.services'),('public.service_images'),('public.service_store_categories'),
 ('service_publication_private.commands'),('service_publication_private.activity'),('public.horse_offers'),
 ('public.horse_offer_images'),('horse_publication_private.commands'),('public.horse_offer_publication_events'),
 ('public.jobs'),('jobs_private.requests'),('owner_content_removal_private.receipts'),
 ('owner_content_removal_private.legacy_receipts'),('public.listings'),('public.listing_images'),
 ('public.listing_store_categories'),('public.messages'),('public.conversations')),
 rows AS (
 SELECT t.name,c.oid,c.relowner,c.relrowsecurity,c.relforcerowsecurity,c.relkind,c.relacl
 FROM tables t LEFT JOIN pg_catalog.pg_class c ON c.oid=pg_catalog.to_regclass(t.name)
)
SELECT jsonb_build_object(
 'functions',coalesce((SELECT jsonb_agg(jsonb_build_object(
  'signature',f.nspname||'.'||f.proname||'('||pg_catalog.pg_get_function_identity_arguments(f.oid)||')',
  'definition_sha256',encode(sha256(convert_to(f.definition,'UTF8')),'hex'),
  'owner',pg_catalog.pg_get_userbyid(f.proowner),'security_definer',f.prosecdef,
  'acl',coalesce((SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(a.grantee) END,
   'grantor',pg_catalog.pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
   ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type COLLATE "C")
   FROM pg_catalog.aclexplode(coalesce(f.proacl,pg_catalog.acldefault('f',f.proowner))) a),'[]'::jsonb))
  ORDER BY f.nspname COLLATE "C",f.proname COLLATE "C",pg_catalog.pg_get_function_identity_arguments(f.oid) COLLATE "C") FROM functions f),'[]'::jsonb),
 'tables',(SELECT jsonb_agg(jsonb_build_object('name',r.name,'exists',r.oid IS NOT NULL,
  'kind',r.relkind::text,
  'owner',CASE WHEN r.name LIKE 'owner_content_removal_private.%' THEN pg_catalog.pg_get_userbyid(r.relowner) ELSE NULL END,
  'rls',CASE WHEN r.name LIKE 'owner_content_removal_private.%' THEN r.relrowsecurity ELSE NULL END,
  'force_rls',CASE WHEN r.name LIKE 'owner_content_removal_private.%' THEN r.relforcerowsecurity ELSE NULL END,
  'acl',CASE WHEN r.name LIKE 'owner_content_removal_private.%' THEN coalesce((SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN ac.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(ac.grantee) END,
   'privilege',ac.privilege_type,'grantable',ac.is_grantable) ORDER BY CASE WHEN ac.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(ac.grantee) END COLLATE "C",ac.privilege_type COLLATE "C")
   FROM pg_catalog.aclexplode(coalesce(r.relacl,pg_catalog.acldefault('r',r.relowner))) ac),'[]'::jsonb) ELSE NULL END,
  'removal_constraints',CASE WHEN r.name LIKE 'owner_content_removal_private.%' THEN
   coalesce((SELECT jsonb_agg(jsonb_build_object('name',co.conname,'definition',pg_catalog.pg_get_constraintdef(co.oid)) ORDER BY co.conname COLLATE "C")
    FROM pg_catalog.pg_constraint co WHERE co.conrelid=r.oid),'[]'::jsonb) ELSE NULL END,
  'removal_policy_count',CASE WHEN r.name LIKE 'owner_content_removal_private.%' THEN
   (SELECT count(*) FROM pg_catalog.pg_policy p WHERE p.polrelid=r.oid) ELSE NULL END,
  'columns',coalesce((SELECT jsonb_agg(jsonb_build_object('name',a.attname,'type',pg_catalog.format_type(a.atttypid,a.atttypmod),
    'not_null',a.attnotnull,'default',CASE WHEN r.name LIKE 'owner_content_removal_private.%' THEN
      (SELECT pg_catalog.pg_get_expr(d.adbin,d.adrelid) FROM pg_catalog.pg_attrdef d WHERE d.adrelid=r.oid AND d.adnum=a.attnum) ELSE NULL END)
    ORDER BY a.attname COLLATE "C") FROM pg_catalog.pg_attribute a WHERE a.attrelid=r.oid AND a.attnum>0 AND NOT a.attisdropped
    AND (r.name LIKE 'owner_content_removal_private.%' OR a.attname IN('id','identity_id','created_by_user_id','status','edit_revision',
     'service_id','horse_offer_id','job_id','attempt_id','request_key','image_id','object_id','slot_id','actor_user_id','state','result')
     OR (r.name='public.listings' AND a.attname IN('user_id','title','image','price_kind','price_revision'))
     OR (r.name='public.listing_images' AND a.attname IN('listing_id','original_url','medium_url','thumb_url'))
     OR (r.name='public.listing_store_categories' AND a.attname IN('listing_id','store_category_id'))
     OR (r.name='public.messages' AND a.attname IN('listing_id','listing_title','listing_image','listing_price'))
     OR (r.name='public.conversations' AND a.attname IN('listing_id','listing_title_snapshot','listing_image_snapshot','listing_price_snapshot')))),'[]'::jsonb),
  'triggers',coalesce((SELECT jsonb_agg(jsonb_build_object('name',t.tgname,'enabled',t.tgenabled::text,
   'definition_sha256',encode(sha256(convert_to(pg_catalog.pg_get_triggerdef(t.oid),'UTF8')),'hex')) ORDER BY t.tgname COLLATE "C")
   FROM pg_catalog.pg_trigger t WHERE t.tgrelid=r.oid AND NOT t.tgisinternal
    AND (r.name LIKE 'owner_content_removal_private.%' OR t.tgname IN(
     'owner_service_removed','owner_service_image_removed','owner_service_attempt_removed',
     'owner_service_activity_removed','owner_service_category_removed','owner_job_removed','owner_job_request_removed',
     'owner_removal_horse_canonical','owner_removal_horse_images','owner_removal_horse_commands','owner_removal_horse_events',
     'owner_legacy_listing_removed','owner_legacy_listing_image_removed','trg_listing_price_guard_v2',
     'trg_listing_price_truncate_guard_v2','guard_managed_listing','guard_managed_image','guard_managed_image_truncate',
     'guard_listing_contact','protect_attached_message_photo_v2'))
   ),'[]'::jsonb)) ORDER BY r.name COLLATE "C") FROM rows r),
 'legacy_listing_references',coalesce((SELECT jsonb_agg(jsonb_build_object(
   'relation',n.nspname||'.'||c.relname,'name',fk.conname,
   'definition',pg_catalog.pg_get_constraintdef(fk.oid),'validated',fk.convalidated,
   'deferrable',fk.condeferrable,'initially_deferred',fk.condeferred,'delete_action',fk.confdeltype::text)
   ORDER BY n.nspname COLLATE "C",c.relname COLLATE "C",fk.conname COLLATE "C")
   FROM pg_catalog.pg_constraint fk JOIN pg_catalog.pg_class c ON c.oid=fk.conrelid
   JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace
   WHERE fk.contype='f' AND fk.confrelid=pg_catalog.to_regclass('public.listings')),'[]'::jsonb),
 'new_schema',(SELECT jsonb_build_object('owner',pg_catalog.pg_get_userbyid(n.nspowner),
   'acl',coalesce((SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(a.grantee) END,
     'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type COLLATE "C")
     FROM pg_catalog.aclexplode(coalesce(n.nspacl,pg_catalog.acldefault('n',n.nspowner))) a),'[]'::jsonb),
   'relations',(SELECT count(*) FROM pg_catalog.pg_class c WHERE c.relnamespace=n.oid),
   'functions',(SELECT count(*) FROM pg_catalog.pg_proc p WHERE p.pronamespace=n.oid))
   FROM pg_catalog.pg_namespace n WHERE n.nspname='owner_content_removal_private')
) AS result
) SELECT encode(sha256(convert_to(result::text,'UTF8')),'hex') AS digest FROM catalog
), state AS (SELECT digest,CASE WHEN digest='24e92a0c543bd5ee7f7e4e6784375358c54b859a887cbfddda369afedb6d00ce' THEN 'before' WHEN digest='b912f29733823148fedb684c39fa66a1d7640552d513fd7242d3275a44e1cc3d' THEN 'after' ELSE 'unknown' END AS state FROM observed)
SELECT jsonb_build_object('format','selqiro-owner-content-removal-release-v1',
 'run_nonce','__RUN_NONCE__','stage','apply','state',state,
 'recognized',state IN('before','after'),'removal_verified',state='after','authority_verified',state='after',
 'read_only',false,'baseline_sha256','24e92a0c543bd5ee7f7e4e6784375358c54b859a887cbfddda369afedb6d00ce',
 'installed_sha256',CASE WHEN state='before' THEN NULL ELSE digest END) AS result FROM state;
ROLLBACK;
