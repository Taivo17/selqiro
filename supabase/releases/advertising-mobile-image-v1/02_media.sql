-- Both attached roles are protected from cleanup and count as attached for upload admission.
CREATE OR REPLACE FUNCTION public.begin_my_advertising_draft_photo_v1(p_actor_user_id uuid,p_identity_id uuid,
 p_draft_id uuid,p_photo_id uuid,p_expected_revision uuid,p_name text,p_last_modified bigint,
 p_source_sha256 text,p_source_bytes integer,p_source_mime text)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE a advertising_drafts_private.assets%ROWTYPE; current_revision uuid; now_value timestamptz;
BEGIN
 PERFORM advertising_drafts_private.require_actor(p_actor_user_id,p_identity_id);
 IF NOT advertising_drafts_private.valid_id(p_draft_id) OR NOT advertising_drafts_private.valid_id(p_photo_id)
  OR (p_expected_revision IS NOT NULL AND NOT advertising_drafts_private.valid_id(p_expected_revision))
  OR p_name IS NULL OR advertising_drafts_private.utf16_length(p_name)>255 OR p_name~'[[:cntrl:]]'
  OR p_last_modified IS NULL OR p_last_modified NOT BETWEEN 0 AND 8640000000000000
  OR p_source_sha256 IS NULL OR p_source_sha256!~'^[0-9a-f]{64}$' OR p_source_bytes IS NULL
  OR p_source_bytes NOT BETWEEN 1 AND 2097152 OR p_source_mime IS NULL OR p_source_mime NOT IN ('image/jpeg','image/png','image/webp') THEN
  RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 SELECT * INTO a FROM advertising_drafts_private.assets WHERE id=p_photo_id FOR UPDATE;
 IF FOUND THEN
  IF a.user_id IS DISTINCT FROM p_actor_user_id OR a.identity_id IS DISTINCT FROM p_identity_id
   OR a.draft_id IS DISTINCT FROM p_draft_id OR a.base_revision IS DISTINCT FROM p_expected_revision
   OR a.name IS DISTINCT FROM p_name OR a.last_modified IS DISTINCT FROM p_last_modified
   OR a.source_sha256 IS DISTINCT FROM p_source_sha256 OR a.source_bytes IS DISTINCT FROM p_source_bytes
   OR a.source_mime IS DISTINCT FROM p_source_mime OR a.status='retired' THEN
   RAISE EXCEPTION 'AD_DRAFT_FORBIDDEN' USING ERRCODE='42501'; END IF;
  RETURN advertising_drafts_private.asset_json(a);
 END IF;
 SELECT revision INTO current_revision FROM advertising_drafts_private.drafts
  WHERE user_id=p_actor_user_id AND identity_id=p_identity_id;
 IF current_revision IS DISTINCT FROM p_expected_revision THEN RAISE EXCEPTION 'AD_DRAFT_CONFLICT' USING ERRCODE='40001'; END IF;
 now_value:=clock_timestamp();
 IF (SELECT count(*) FROM advertising_drafts_private.assets WHERE user_id=p_actor_user_id AND created_at>now_value-interval '1 hour')>=30
  OR (SELECT count(*) FROM advertising_drafts_private.assets other WHERE other.user_id=p_actor_user_id AND other.status<>'retired'
   AND NOT EXISTS(SELECT 1 FROM advertising_drafts_private.drafts d WHERE d.user_id=other.user_id AND d.identity_id=other.identity_id AND other.id IN (d.photo_id,d.mobile_photo_id)))>=8 THEN
  RAISE EXCEPTION 'AD_DRAFT_LIMIT' USING ERRCODE='54000'; END IF;
 INSERT INTO advertising_drafts_private.assets(id,draft_id,user_id,identity_id,base_revision,object_path,name,last_modified,
  source_sha256,source_bytes,source_mime,status,created_at)
 VALUES(p_photo_id,p_draft_id,p_actor_user_id,p_identity_id,p_expected_revision,
  'advertising-drafts-v1/'||p_identity_id::text||'/'||p_photo_id::text||'.webp',p_name,p_last_modified,
  p_source_sha256,p_source_bytes,p_source_mime,'reserved',now_value) RETURNING * INTO a;
 RETURN advertising_drafts_private.asset_json(a);
END;
$fn$;

CREATE OR REPLACE FUNCTION public.get_my_advertising_draft_media_v1(p_actor_user_id uuid,p_identity_id uuid,p_revision uuid,p_photo_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE chosen advertising_drafts_private.assets%ROWTYPE;
BEGIN
 PERFORM advertising_drafts_private.require_actor(p_actor_user_id,p_identity_id);
 SELECT a.* INTO chosen FROM advertising_drafts_private.drafts d JOIN advertising_drafts_private.assets a
  ON a.id IN (d.photo_id,d.mobile_photo_id) AND a.draft_id=d.draft_id AND a.user_id=d.user_id AND a.identity_id=d.identity_id
 WHERE d.user_id=p_actor_user_id AND d.identity_id=p_identity_id AND d.revision=p_revision AND a.id=p_photo_id
  AND a.status='ready' AND a.cleanup_claim_id IS NULL AND a.deleted_at IS NULL;
 IF NOT FOUND THEN RAISE EXCEPTION 'AD_DRAFT_FORBIDDEN' USING ERRCODE='42501'; END IF;
 RETURN advertising_drafts_private.asset_json(chosen);
END;
$fn$;

CREATE OR REPLACE FUNCTION public.claim_advertising_draft_cleanup_v1(p_claim_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE now_value timestamptz; result_value jsonb;
BEGIN
 PERFORM advertising_drafts_private.require_service();
 IF NOT advertising_drafts_private.valid_id(p_claim_id) THEN RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 -- One bounded global pass, even when many owner operations finish together.
 IF NOT pg_try_advisory_xact_lock(818120203662001::bigint) THEN RETURN '[]'::jsonb; END IF;
 now_value:=clock_timestamp();
 IF EXISTS(SELECT 1 FROM advertising_drafts_private.cleanup_batches WHERE claim_id=p_claim_id) THEN
  SELECT coalesce(jsonb_agg(jsonb_build_object('photoId',a.id,'identityId',a.identity_id,'objectPath',a.object_path,'claimId',p_claim_id) ORDER BY a.id),'[]'::jsonb)
   INTO result_value FROM advertising_drafts_private.assets a WHERE cleanup_claim_id=p_claim_id AND deleted_at IS NULL;
  RETURN result_value;
 END IF;
 IF EXISTS(SELECT 1 FROM advertising_drafts_private.cleanup_batches WHERE created_at>now_value-interval '5 seconds') THEN RETURN '[]'::jsonb; END IF;
 DELETE FROM advertising_drafts_private.cleanup_batches WHERE created_at<now_value-interval '1 day';
 INSERT INTO advertising_drafts_private.cleanup_batches(claim_id,created_at) VALUES(p_claim_id,now_value);
 WITH candidates AS (
  SELECT a.id FROM advertising_drafts_private.assets a
  WHERE a.deleted_at IS NULL
   AND coalesce(a.detached_at,a.created_at)<=now_value-interval '24 hours'
   AND (a.write_deadline IS NULL OR a.write_deadline<=now_value-interval '5 minutes')
   AND (a.cleanup_claimed_at IS NULL OR a.cleanup_claimed_at<=now_value-interval '5 minutes')
   AND NOT EXISTS(SELECT 1 FROM advertising_drafts_private.drafts d WHERE a.id IN (d.photo_id,d.mobile_photo_id))
  ORDER BY coalesce(a.detached_at,a.created_at),a.id LIMIT 2 FOR UPDATE OF a SKIP LOCKED
 ), claimed AS (
  UPDATE advertising_drafts_private.assets a SET status='retired',cleanup_claim_id=p_claim_id,cleanup_claimed_at=now_value
   FROM candidates c WHERE a.id=c.id AND NOT EXISTS(SELECT 1 FROM advertising_drafts_private.drafts d WHERE a.id IN (d.photo_id,d.mobile_photo_id))
   RETURNING a.id,a.identity_id,a.object_path
 ) SELECT coalesce(jsonb_agg(jsonb_build_object('photoId',id,'identityId',identity_id,'objectPath',object_path,'claimId',p_claim_id) ORDER BY id),'[]'::jsonb)
  INTO result_value FROM claimed;
 RETURN result_value;
END;
$fn$;

CREATE OR REPLACE FUNCTION public.finish_advertising_draft_cleanup_v1(p_photo_id uuid,p_claim_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE a advertising_drafts_private.assets%ROWTYPE;
BEGIN
 PERFORM advertising_drafts_private.require_service();
 IF NOT advertising_drafts_private.valid_id(p_photo_id) OR NOT advertising_drafts_private.valid_id(p_claim_id) THEN
  RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 SELECT * INTO a FROM advertising_drafts_private.assets WHERE id=p_photo_id FOR UPDATE;
 IF NOT FOUND OR a.status<>'retired' OR a.cleanup_claim_id IS DISTINCT FROM p_claim_id
  OR EXISTS(SELECT 1 FROM advertising_drafts_private.drafts d WHERE a.id IN (d.photo_id,d.mobile_photo_id)) THEN
  RAISE EXCEPTION 'AD_DRAFT_FORBIDDEN' USING ERRCODE='42501'; END IF;
 IF a.deleted_at IS NULL THEN UPDATE advertising_drafts_private.assets SET deleted_at=clock_timestamp() WHERE id=p_photo_id; END IF;
 RETURN jsonb_build_object('photoId',p_photo_id,'claimId',p_claim_id,'status','deleted');
END;
$fn$;
