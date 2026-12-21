CREATE FUNCTION advertising_review_ai_private.review_projection(p jsonb) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT CASE WHEN p IS NULL OR p='null'::jsonb THEN p ELSE p||jsonb_build_object(
  'communicationLanguage',(SELECT communication_language FROM advertising_review_ai_private.review_metadata WHERE review_id=(p->>'id')::uuid),
  'reasonBundle',(SELECT reason_bundle FROM advertising_review_ai_private.review_metadata WHERE review_id=(p->>'id')::uuid)) END;
$fn$;
CREATE FUNCTION advertising_review_ai_private.job_projection(j advertising_review_ai_private.jobs) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT CASE WHEN j.id IS NULL THEN NULL ELSE jsonb_build_object('id',j.id,'kind',j.kind,'reviewId',j.review_id,
  'reviewVersion',j.review_version,'state',CASE WHEN j.state='running' AND j.created_at<floor(extract(epoch FROM statement_timestamp())*1000)::bigint-90000 THEN 'failed' ELSE j.state END,
  'createdAt',j.created_at,'finishedAt',j.finished_at,'policyVersion',j.policy_version,'model',j.model,'result',j.result,
  'error',CASE WHEN j.state='running' AND j.created_at<floor(extract(epoch FROM statement_timestamp())*1000)::bigint-90000 THEN 'interrupted' ELSE j.error END) END;
$fn$;
CREATE FUNCTION advertising_review_ai_private.authorize(p_user uuid,p_identity uuid,p_mode text,p_review uuid)
RETURNS advertising_review_private.reviews LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE r advertising_review_private.reviews%ROWTYPE;
BEGIN
 IF p_mode='admin' THEN PERFORM advertising_review_private.require_admin(p_user,p_identity);
 ELSIF p_mode='owner' THEN PERFORM advertising_drafts_private.require_actor(p_user,p_identity);
 ELSE RAISE EXCEPTION 'AD_REVIEW_AI_INVALID' USING ERRCODE='22023'; END IF;
 r:=advertising_review_private.lock_review(p_review);
 IF p_mode='owner' AND (r.user_id<>p_user OR r.identity_id<>p_identity) THEN
  RAISE EXCEPTION 'AD_REVIEW_FORBIDDEN' USING ERRCODE='42501'; END IF;
 RETURN r;
END;
$fn$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA advertising_review_ai_private FROM PUBLIC,anon,authenticated,service_role;
