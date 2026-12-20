CREATE FUNCTION public.get_advertising_review_queue_v1(p_actor_user_id uuid,p_identity_id uuid,p_after_submitted_at bigint,p_after_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' SET statement_timeout='10s' AS $fn$
DECLARE items jsonb:='[]'::jsonb; cursor_value jsonb; row_value record; n integer:=0;
BEGIN
 PERFORM advertising_review_private.require_admin(p_actor_user_id,p_identity_id);
 IF (p_after_submitted_at IS NULL)<>(p_after_id IS NULL) OR (p_after_id IS NOT NULL AND
  (NOT advertising_drafts_private.valid_id(p_after_id) OR p_after_submitted_at NOT BETWEEN 0 AND 8640000000000000)) THEN
  RAISE EXCEPTION 'AD_REVIEW_INVALID' USING ERRCODE='22023'; END IF;
 FOR row_value IN SELECT r,d.fields FROM advertising_review_private.reviews r
  JOIN advertising_drafts_private.drafts d ON d.user_id=r.user_id AND d.identity_id=r.identity_id AND d.revision=r.draft_revision
  WHERE r.status='pending' AND (p_after_id IS NULL OR (r.submitted_at,r.id)>(p_after_submitted_at,p_after_id))
   AND advertising_review_private.owner_available(r.user_id,r.identity_id) AND advertising_review_private.is_current(r)
  ORDER BY r.submitted_at,r.id LIMIT 21 LOOP
  n:=n+1; IF n>20 THEN EXIT; END IF;
  items:=items||jsonb_build_array(jsonb_build_object('review',advertising_review_private.projection(row_value.r),
   'identityId',(row_value.r).identity_id,'advertiserName',row_value.fields::jsonb->'fields'->>'advertiserName',
   'countryCode',row_value.fields::jsonb->'fields'->>'countryCode','surface',row_value.fields::jsonb->'fields'->>'surface',
   'scope',row_value.fields::jsonb->'fields'->>'scope'));
  cursor_value:=jsonb_build_object('submittedAt',(row_value.r).submitted_at,'id',(row_value.r).id);
 END LOOP;
 RETURN jsonb_build_object('items',items,'nextCursor',CASE WHEN n>20 THEN cursor_value ELSE NULL END);
END;
$fn$;
CREATE FUNCTION advertising_review_private.lock_review(p_id uuid) RETURNS advertising_review_private.reviews
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE r advertising_review_private.reviews%ROWTYPE;
BEGIN
 IF NOT advertising_drafts_private.valid_id(p_id) THEN RAISE EXCEPTION 'AD_REVIEW_INVALID' USING ERRCODE='22023'; END IF;
 SELECT * INTO r FROM advertising_review_private.reviews WHERE id=p_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'AD_REVIEW_FORBIDDEN' USING ERRCODE='42501'; END IF;
 PERFORM advertising_review_private.lock_subject(r.user_id,r.identity_id);
 -- All mutations take the draft lock before the review lock. A concurrent
 -- owner save cannot replace any bytes while an administrator decides.
 PERFORM 1 FROM advertising_drafts_private.drafts WHERE user_id=r.user_id AND identity_id=r.identity_id FOR SHARE;
 SELECT * INTO r FROM advertising_review_private.reviews WHERE id=p_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'AD_REVIEW_FORBIDDEN' USING ERRCODE='42501'; END IF;
 RETURN r;
END;
$fn$;
CREATE FUNCTION public.get_advertising_review_detail_v1(p_actor_user_id uuid,p_identity_id uuid,p_review_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' SET statement_timeout='10s' AS $fn$
DECLARE r advertising_review_private.reviews%ROWTYPE; d advertising_drafts_private.drafts%ROWTYPE;
BEGIN
 PERFORM advertising_review_private.require_admin(p_actor_user_id,p_identity_id);
 r:=advertising_review_private.lock_review(p_review_id);
 IF advertising_review_private.is_current(r) THEN
  SELECT * INTO d FROM advertising_drafts_private.drafts WHERE user_id=r.user_id AND identity_id=r.identity_id;
 END IF;
 RETURN jsonb_build_object('review',advertising_review_private.projection(r),'record',advertising_drafts_private.record_json(d),'identityId',r.identity_id);
END;
$fn$;
CREATE FUNCTION public.get_advertising_review_photo_v1(p_actor_user_id uuid,p_identity_id uuid,p_review_id uuid,p_expected_version uuid,p_photo_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' SET statement_timeout='10s' AS $fn$
DECLARE r advertising_review_private.reviews%ROWTYPE; a advertising_drafts_private.assets%ROWTYPE;
BEGIN
 PERFORM advertising_review_private.require_admin(p_actor_user_id,p_identity_id);
 IF NOT advertising_drafts_private.valid_id(p_expected_version) OR NOT advertising_drafts_private.valid_id(p_photo_id) THEN
  RAISE EXCEPTION 'AD_REVIEW_INVALID' USING ERRCODE='22023'; END IF;
 r:=advertising_review_private.lock_review(p_review_id);
 IF r.version<>p_expected_version OR r.photo_id<>p_photo_id OR NOT advertising_review_private.is_current(r) THEN
  RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='40001'; END IF;
 SELECT * INTO a FROM advertising_drafts_private.assets WHERE id=r.photo_id AND user_id=r.user_id AND identity_id=r.identity_id
  AND draft_id=r.draft_id AND status='ready' AND cleanup_claim_id IS NULL AND deleted_at IS NULL FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'AD_REVIEW_FORBIDDEN' USING ERRCODE='42501'; END IF;
 RETURN jsonb_build_object('reviewId',r.id,'version',r.version,'identityId',r.identity_id,'photo',advertising_drafts_private.photo_json(a),'objectPath',a.object_path);
END;
$fn$;
REVOKE ALL ON FUNCTION advertising_review_private.lock_review(uuid) FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.get_advertising_review_queue_v1(uuid,uuid,bigint,uuid),public.get_advertising_review_detail_v1(uuid,uuid,uuid),
 public.get_advertising_review_photo_v1(uuid,uuid,uuid,uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.get_advertising_review_queue_v1(uuid,uuid,bigint,uuid),public.get_advertising_review_detail_v1(uuid,uuid,uuid),
 public.get_advertising_review_photo_v1(uuid,uuid,uuid,uuid,uuid) TO service_role;
