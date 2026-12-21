CREATE FUNCTION public.finish_advertising_review_ai_v1(p_actor_user_id uuid,p_identity_id uuid,p_actor_mode text,p_review_id uuid,p_expected_version uuid,p_job_id uuid,p_result jsonb,p_error text,p_usage jsonb)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' SET statement_timeout='10s' AS $fn$
DECLARE r advertising_review_private.reviews%ROWTYPE; j advertising_review_ai_private.jobs%ROWTYPE; h text; stale_value boolean;
 now_value bigint:=floor(extract(epoch FROM statement_timestamp())*1000)::bigint;
BEGIN
 r:=advertising_review_ai_private.authorize(p_actor_user_id,p_identity_id,p_actor_mode,p_review_id);
 IF NOT advertising_drafts_private.valid_id(p_expected_version) OR NOT advertising_drafts_private.valid_id(p_job_id)
  OR advertising_review_ai_private.usage_ok(p_usage) IS NOT TRUE THEN RAISE EXCEPTION 'AD_REVIEW_AI_INVALID' USING ERRCODE='22023'; END IF;
 SELECT * INTO j FROM advertising_review_ai_private.jobs WHERE id=p_job_id FOR UPDATE;
 IF NOT FOUND OR j.actor_user_id<>p_actor_user_id OR j.actor_identity_id<>p_identity_id OR j.actor_mode<>p_actor_mode
  OR j.review_id<>p_review_id OR j.review_version<>p_expected_version THEN RAISE EXCEPTION 'AD_REVIEW_FORBIDDEN' USING ERRCODE='42501'; END IF;
 IF (p_error IS NULL AND advertising_review_ai_private.result_ok(j.kind,j.input,p_result) IS NOT TRUE)
  OR (p_error IS NOT NULL AND (p_error NOT IN ('provider_unavailable','provider_failed','invalid_result','timeout','interrupted') OR p_result IS NOT NULL)) THEN
  RAISE EXCEPTION 'AD_REVIEW_AI_INVALID' USING ERRCODE='22023'; END IF;
 h:=encode(sha256(convert_to(jsonb_build_object('result',p_result,'error',p_error,'usage',p_usage)::text,'UTF8')),'hex');
 stale_value:=r.version<>j.review_version OR r.draft_revision<>j.draft_revision OR r.snapshot_sha256<>j.snapshot_sha256
  OR r.status<>'pending' OR NOT advertising_review_private.is_current(r);
 IF j.state<>'running' THEN
  IF j.finish_sha256<>h THEN RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='40001'; END IF;
  IF stale_value THEN RETURN advertising_review_ai_private.job_projection(j)||jsonb_build_object('state','stale','result',NULL,'error','stale'); END IF;
  RETURN advertising_review_ai_private.job_projection(j);
 END IF;
 UPDATE advertising_review_ai_private.jobs SET
  state=CASE WHEN stale_value THEN 'stale' WHEN p_error IS NULL THEN 'completed' ELSE 'failed' END,
  finished_at=greatest(now_value,created_at),result=CASE WHEN stale_value THEN NULL ELSE p_result END,
  error=CASE WHEN stale_value THEN 'stale' ELSE p_error END,usage=p_usage,finish_sha256=h WHERE id=j.id RETURNING * INTO j;
 RETURN advertising_review_ai_private.job_projection(j);
END;
$fn$;
CREATE FUNCTION public.read_advertising_review_ai_v1(p_actor_user_id uuid,p_identity_id uuid,p_review_id uuid,p_expected_version uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' SET statement_timeout='10s' AS $fn$
DECLARE r advertising_review_private.reviews%ROWTYPE; analysis_value advertising_review_ai_private.jobs%ROWTYPE; composition_value advertising_review_ai_private.jobs%ROWTYPE;
BEGIN
 r:=advertising_review_ai_private.authorize(p_actor_user_id,p_identity_id,'admin',p_review_id);
 IF NOT advertising_drafts_private.valid_id(p_expected_version) THEN RAISE EXCEPTION 'AD_REVIEW_AI_INVALID' USING ERRCODE='22023'; END IF;
 IF r.version<>p_expected_version OR NOT advertising_review_private.is_current(r) THEN RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='40001'; END IF;
 SELECT * INTO analysis_value FROM advertising_review_ai_private.jobs WHERE review_id=r.id AND review_version=r.version AND kind='analysis' AND snapshot_sha256=r.snapshot_sha256
  ORDER BY created_at DESC,id DESC LIMIT 1;
 SELECT * INTO composition_value FROM advertising_review_ai_private.jobs WHERE review_id=r.id AND review_version=r.version AND kind='composition' AND actor_user_id=p_actor_user_id AND snapshot_sha256=r.snapshot_sha256
  ORDER BY created_at DESC,id DESC LIMIT 1;
 RETURN jsonb_build_object('reviewId',r.id,'reviewVersion',r.version,'analysis',advertising_review_ai_private.job_projection(analysis_value),
  'composition',advertising_review_ai_private.job_projection(composition_value));
END;
$fn$;
REVOKE ALL ON FUNCTION public.finish_advertising_review_ai_v1(uuid,uuid,text,uuid,uuid,uuid,jsonb,text,jsonb),public.read_advertising_review_ai_v1(uuid,uuid,uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.finish_advertising_review_ai_v1(uuid,uuid,text,uuid,uuid,uuid,jsonb,text,jsonb),public.read_advertising_review_ai_v1(uuid,uuid,uuid,uuid) TO service_role;
