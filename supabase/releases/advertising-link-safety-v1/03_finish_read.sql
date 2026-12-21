CREATE FUNCTION public.finish_advertising_link_safety_v1(p_actor_user_id uuid,p_identity_id uuid,p_actor_mode text,
 p_review_id uuid,p_expected_version uuid,p_job_id uuid,p_result jsonb,p_error text,p_retry_after_ms integer DEFAULT 60000)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' SET statement_timeout='10s' AS $fn$
DECLARE r advertising_review_private.reviews%ROWTYPE; j advertising_link_safety_private.jobs%ROWTYPE;
 h text; stale_value boolean; n bigint:=floor(extract(epoch FROM statement_timestamp())*1000)::bigint; finish_time bigint;
BEGIN
 r:=advertising_link_safety_private.authorize(p_actor_user_id,p_identity_id,p_actor_mode,p_review_id);
 IF NOT advertising_drafts_private.valid_id(p_expected_version) OR NOT advertising_drafts_private.valid_id(p_job_id)
  OR p_retry_after_ms IS NULL OR p_retry_after_ms NOT BETWEEN 0 AND 3600000 THEN RAISE EXCEPTION 'AD_LINK_SAFETY_INVALID' USING ERRCODE='22023'; END IF;
 SELECT * INTO j FROM advertising_link_safety_private.jobs WHERE id=p_job_id;
 IF NOT FOUND OR j.actor_user_id<>p_actor_user_id OR j.actor_identity_id<>p_identity_id OR j.actor_mode<>p_actor_mode
  OR j.review_id<>p_review_id OR j.claim_review_version<>p_expected_version OR j.source<>'lookup' THEN
  RAISE EXCEPTION 'AD_REVIEW_FORBIDDEN' USING ERRCODE='42501'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('advertising-link-safety-url:'||j.destination_sha256||':'||j.policy_version,0));
 SELECT * INTO j FROM advertising_link_safety_private.jobs WHERE id=p_job_id FOR UPDATE;
 IF (p_error IS NULL AND advertising_link_safety_private.result_ok(p_result) IS NOT TRUE)
  OR (p_error IS NOT NULL AND (p_error NOT IN ('provider_unavailable','provider_failed','invalid_result','invalid_url','timeout','interrupted') OR p_result IS NOT NULL)) THEN
  RAISE EXCEPTION 'AD_LINK_SAFETY_INVALID' USING ERRCODE='22023'; END IF;
 h:=encode(sha256(convert_to(jsonb_build_object('result',p_result,'error',p_error,'retryAfterMs',p_retry_after_ms)::text,'UTF8')),'hex');
 stale_value:=r.draft_revision<>j.draft_revision OR r.snapshot_sha256<>j.snapshot_sha256 OR r.status NOT IN ('pending','approved')
  OR NOT advertising_review_private.is_current(r) OR advertising_link_safety_private.destination(r) IS DISTINCT FROM j.destination_sha256;
 IF j.state<>'running' THEN
  IF j.finish_sha256<>h THEN RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='40001'; END IF;
  IF stale_value THEN RETURN advertising_link_safety_private.job_projection(j)||jsonb_build_object('state','stale','result',NULL,'error','stale','retryAt',NULL); END IF;
  RETURN advertising_link_safety_private.job_projection(j);
 END IF;
 IF p_result IS NOT NULL AND ((p_result->>'checkedAt')::bigint<j.created_at-30000 OR (p_result->>'checkedAt')::bigint>n+30000
  OR (p_result->>'expiresAt')::bigint<=n) THEN RAISE EXCEPTION 'AD_LINK_SAFETY_INVALID' USING ERRCODE='22023'; END IF;
 finish_time:=greatest(n,j.created_at,coalesce((p_result->>'checkedAt')::bigint,n));
 UPDATE advertising_link_safety_private.jobs SET state=CASE WHEN stale_value THEN 'stale' WHEN p_error IS NULL THEN 'completed'
   WHEN p_error IN ('interrupted','timeout','provider_failed') THEN 'unknown' ELSE 'failed' END,
  finished_at=finish_time,result=CASE WHEN stale_value THEN NULL ELSE p_result END,error=CASE WHEN stale_value THEN 'stale' ELSE p_error END,
  cached_threat=CASE WHEN p_result->>'verdict'='threat_detected' THEN p_result ELSE NULL END,
  finish_sha256=h WHERE id=j.id RETURNING * INTO j;
 IF p_error IS NOT NULL AND p_error NOT IN ('invalid_url','interrupted') THEN PERFORM advertising_link_safety_private.backoff(n,p_retry_after_ms);
 ELSIF p_error IS NULL THEN UPDATE advertising_link_safety_private.provider_state SET failures=0,blocked_until=0
  WHERE singleton AND last_failure_at<j.created_at; END IF;
 RETURN advertising_link_safety_private.job_projection(j);
END;
$fn$;
CREATE FUNCTION public.read_advertising_link_safety_v1(p_actor_user_id uuid,p_identity_id uuid,p_actor_mode text,p_review_id uuid,p_expected_version uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' SET statement_timeout='10s' AS $fn$
DECLARE r advertising_review_private.reviews%ROWTYPE; j advertising_link_safety_private.jobs%ROWTYPE;
BEGIN
 r:=advertising_link_safety_private.authorize(p_actor_user_id,p_identity_id,p_actor_mode,p_review_id);
 IF NOT advertising_drafts_private.valid_id(p_expected_version) THEN RAISE EXCEPTION 'AD_LINK_SAFETY_INVALID' USING ERRCODE='22023'; END IF;
 IF r.version<>p_expected_version OR NOT advertising_review_private.is_current(r) THEN RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='40001'; END IF;
 IF r.status IN ('pending','approved') THEN
  SELECT * INTO j FROM advertising_link_safety_private.jobs WHERE review_id=r.id AND draft_revision=r.draft_revision
   AND snapshot_sha256=r.snapshot_sha256 AND destination_sha256=advertising_link_safety_private.destination(r) AND policy_version='web-risk-lookup-v1'
   ORDER BY created_at DESC,id DESC LIMIT 1;
 END IF;
 RETURN jsonb_build_object('reviewId',r.id,'reviewVersion',r.version,'draftRevision',r.draft_revision,
  'check',advertising_link_safety_private.job_projection(j),'scope','submitted_url_only','publishable',false);
END;
$fn$;
REVOKE ALL ON FUNCTION public.finish_advertising_link_safety_v1(uuid,uuid,text,uuid,uuid,uuid,jsonb,text,integer),
 public.read_advertising_link_safety_v1(uuid,uuid,text,uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.finish_advertising_link_safety_v1(uuid,uuid,text,uuid,uuid,uuid,jsonb,text,integer),
 public.read_advertising_link_safety_v1(uuid,uuid,text,uuid,uuid) TO service_role;
