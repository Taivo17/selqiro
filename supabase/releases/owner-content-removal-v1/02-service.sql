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
