CREATE FUNCTION public.claim_advertising_draft_cleanup_v1(p_claim_id uuid)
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
   AND NOT EXISTS(SELECT 1 FROM advertising_drafts_private.drafts d WHERE d.photo_id=a.id)
  ORDER BY coalesce(a.detached_at,a.created_at),a.id LIMIT 2 FOR UPDATE OF a SKIP LOCKED
 ), claimed AS (
  UPDATE advertising_drafts_private.assets a SET status='retired',cleanup_claim_id=p_claim_id,cleanup_claimed_at=now_value
   FROM candidates c WHERE a.id=c.id AND NOT EXISTS(SELECT 1 FROM advertising_drafts_private.drafts d WHERE d.photo_id=a.id)
   RETURNING a.id,a.identity_id,a.object_path
 ) SELECT coalesce(jsonb_agg(jsonb_build_object('photoId',id,'identityId',identity_id,'objectPath',object_path,'claimId',p_claim_id) ORDER BY id),'[]'::jsonb)
  INTO result_value FROM claimed;
 RETURN result_value;
END;
$fn$;
CREATE FUNCTION public.finish_advertising_draft_cleanup_v1(p_photo_id uuid,p_claim_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE a advertising_drafts_private.assets%ROWTYPE;
BEGIN
 PERFORM advertising_drafts_private.require_service();
 IF NOT advertising_drafts_private.valid_id(p_photo_id) OR NOT advertising_drafts_private.valid_id(p_claim_id) THEN
  RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 SELECT * INTO a FROM advertising_drafts_private.assets WHERE id=p_photo_id FOR UPDATE;
 IF NOT FOUND OR a.status<>'retired' OR a.cleanup_claim_id IS DISTINCT FROM p_claim_id
  OR EXISTS(SELECT 1 FROM advertising_drafts_private.drafts d WHERE d.photo_id=a.id) THEN
  RAISE EXCEPTION 'AD_DRAFT_FORBIDDEN' USING ERRCODE='42501'; END IF;
 IF a.deleted_at IS NULL THEN UPDATE advertising_drafts_private.assets SET deleted_at=clock_timestamp() WHERE id=p_photo_id; END IF;
 RETURN jsonb_build_object('photoId',p_photo_id,'claimId',p_claim_id,'status','deleted');
END;
$fn$;
REVOKE ALL ON FUNCTION public.claim_advertising_draft_cleanup_v1(uuid),public.finish_advertising_draft_cleanup_v1(uuid,uuid)
 FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.claim_advertising_draft_cleanup_v1(uuid),public.finish_advertising_draft_cleanup_v1(uuid,uuid) TO service_role;
