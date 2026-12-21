-- New wrappers add metadata; the original six review RPCs retain exact bodies and JSON.
CREATE FUNCTION public.get_my_advertising_review_v2(p_actor_user_id uuid,p_identity_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' SET statement_timeout='10s' AS $fn$
DECLARE v jsonb;
BEGIN
 v:=public.get_my_advertising_review_v1(p_actor_user_id,p_identity_id);
 RETURN jsonb_set(v,'{review}',coalesce(advertising_review_ai_private.review_projection(v->'review'),'null'::jsonb));
END;
$fn$;
CREATE FUNCTION public.submit_my_advertising_review_v2(p_actor_user_id uuid,p_identity_id uuid,p_expected_revision uuid,p_draft_id uuid,p_content_revision uuid,p_request_id uuid,p_communication_language text)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' SET statement_timeout='10s' AS $fn$
DECLARE v jsonb; h text; prior text; language_value text; review_value uuid;
BEGIN
 PERFORM advertising_drafts_private.require_actor(p_actor_user_id,p_identity_id);
 IF p_communication_language IS NOT NULL AND NOT advertising_review_ai_private.language(p_communication_language) THEN
  RAISE EXCEPTION 'AD_REVIEW_AI_INVALID' USING ERRCODE='22023'; END IF;
 h:=encode(sha256(convert_to(jsonb_build_object('revision',p_expected_revision,'draftId',p_draft_id,'contentRevision',p_content_revision,
  'communicationLanguage',p_communication_language)::text,'UTF8')),'hex');
 PERFORM pg_advisory_xact_lock(hashtextextended('advertising-review-command:'||p_request_id::text,0));
 SELECT command_sha256 INTO prior FROM advertising_review_ai_private.command_bindings WHERE request_id=p_request_id;
 IF (prior IS NOT NULL AND prior<>h) OR (prior IS NULL AND EXISTS(SELECT 1 FROM advertising_review_private.commands WHERE request_id=p_request_id)) THEN
  RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='40001'; END IF;
 v:=public.submit_my_advertising_review_v1(p_actor_user_id,p_identity_id,p_expected_revision,p_draft_id,p_content_revision,p_request_id);
 review_value:=(v->'review'->>'id')::uuid;
 SELECT communication_language INTO language_value FROM advertising_review_ai_private.review_metadata WHERE review_id=review_value;
 IF FOUND AND language_value IS DISTINCT FROM p_communication_language THEN RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='40001'; END IF;
 -- A pre-v2 submission has no language. Only a null-language v2 retry can reuse it.
 IF NOT FOUND AND v->>'outcome'<>'applied' AND p_communication_language IS NOT NULL THEN
  RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='40001'; END IF;
 INSERT INTO advertising_review_ai_private.review_metadata(review_id,communication_language) VALUES(review_value,p_communication_language) ON CONFLICT DO NOTHING;
 INSERT INTO advertising_review_ai_private.command_bindings VALUES(p_request_id,h) ON CONFLICT DO NOTHING;
 RETURN jsonb_set(v,'{review}',advertising_review_ai_private.review_projection(v->'review'));
END;
$fn$;
CREATE FUNCTION public.get_advertising_review_queue_v2(p_actor_user_id uuid,p_identity_id uuid,p_after_submitted_at bigint,p_after_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' SET statement_timeout='10s' AS $fn$
DECLARE v jsonb; items jsonb;
BEGIN
 v:=public.get_advertising_review_queue_v1(p_actor_user_id,p_identity_id,p_after_submitted_at,p_after_id);
 SELECT coalesce(jsonb_agg(jsonb_set(item,'{review}',advertising_review_ai_private.review_projection(item->'review')) ORDER BY n),'[]'::jsonb)
  INTO items FROM jsonb_array_elements(v->'items') WITH ORDINALITY AS q(item,n);
 RETURN jsonb_set(v,'{items}',items);
END;
$fn$;
CREATE FUNCTION public.get_advertising_review_detail_v2(p_actor_user_id uuid,p_identity_id uuid,p_review_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' SET statement_timeout='10s' AS $fn$
DECLARE v jsonb;
BEGIN
 v:=public.get_advertising_review_detail_v1(p_actor_user_id,p_identity_id,p_review_id);
 RETURN jsonb_set(v,'{review}',advertising_review_ai_private.review_projection(v->'review'));
END;
$fn$;
CREATE FUNCTION public.decide_advertising_review_v2(p_actor_user_id uuid,p_identity_id uuid,p_review_id uuid,p_expected_version uuid,p_decision text,p_reason text,p_request_id uuid,p_reason_bundle jsonb)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' SET statement_timeout='10s' AS $fn$
DECLARE v jsonb; h text; prior text; r advertising_review_private.reviews%ROWTYPE; language_value text;
BEGIN
 PERFORM advertising_review_private.require_admin(p_actor_user_id,p_identity_id);
 IF (p_decision='approved' AND (p_reason IS NOT NULL OR p_reason_bundle IS NOT NULL))
  OR (p_reason_bundle IS NOT NULL AND (advertising_review_ai_private.bundle(p_reason_bundle) IS NOT TRUE OR p_decision<>'needs_changes'
   OR p_reason IS DISTINCT FROM p_reason_bundle->>'translatedText')) THEN RAISE EXCEPTION 'AD_REVIEW_AI_INVALID' USING ERRCODE='22023'; END IF;
 h:=encode(sha256(convert_to(jsonb_build_object('reviewId',p_review_id,'expectedVersion',p_expected_version,'decision',p_decision,'reason',p_reason,'reasonBundle',p_reason_bundle)::text,'UTF8')),'hex');
 PERFORM pg_advisory_xact_lock(hashtextextended('advertising-review-command:'||p_request_id::text,0));
 SELECT command_sha256 INTO prior FROM advertising_review_ai_private.command_bindings WHERE request_id=p_request_id;
 IF (prior IS NOT NULL AND prior<>h) OR (prior IS NULL AND EXISTS(SELECT 1 FROM advertising_review_private.commands WHERE request_id=p_request_id)) THEN
  RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='40001'; END IF;
 r:=advertising_review_private.lock_review(p_review_id);
 SELECT communication_language INTO language_value FROM advertising_review_ai_private.review_metadata WHERE review_id=p_review_id;
 IF p_reason_bundle IS NOT NULL AND language_value IS NOT NULL AND language_value<>p_reason_bundle->>'targetLanguage' THEN
  RAISE EXCEPTION 'AD_REVIEW_AI_INVALID' USING ERRCODE='22023'; END IF;
 v:=public.decide_advertising_review_v1(p_actor_user_id,p_identity_id,p_review_id,p_expected_version,p_decision,p_reason,p_request_id);
 IF v->>'outcome'='applied' THEN
  INSERT INTO advertising_review_ai_private.review_metadata(review_id,reason_bundle) VALUES(p_review_id,p_reason_bundle)
   ON CONFLICT(review_id) DO UPDATE SET reason_bundle=EXCLUDED.reason_bundle;
 END IF;
 INSERT INTO advertising_review_ai_private.command_bindings VALUES(p_request_id,h) ON CONFLICT DO NOTHING;
 RETURN jsonb_set(v,'{review}',advertising_review_ai_private.review_projection(v->'review'));
END;
$fn$;
REVOKE ALL ON FUNCTION public.get_my_advertising_review_v2(uuid,uuid),public.submit_my_advertising_review_v2(uuid,uuid,uuid,uuid,uuid,uuid,text),
 public.get_advertising_review_queue_v2(uuid,uuid,bigint,uuid),public.get_advertising_review_detail_v2(uuid,uuid,uuid),
 public.decide_advertising_review_v2(uuid,uuid,uuid,uuid,text,text,uuid,jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.get_my_advertising_review_v2(uuid,uuid),public.submit_my_advertising_review_v2(uuid,uuid,uuid,uuid,uuid,uuid,text),
 public.get_advertising_review_queue_v2(uuid,uuid,bigint,uuid),public.get_advertising_review_detail_v2(uuid,uuid,uuid),
 public.decide_advertising_review_v2(uuid,uuid,uuid,uuid,text,text,uuid,jsonb) TO service_role;
