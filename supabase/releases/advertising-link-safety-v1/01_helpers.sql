CREATE FUNCTION advertising_link_safety_private.authorize(p_user uuid,p_identity uuid,p_mode text,p_review uuid)
RETURNS advertising_review_private.reviews LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE r advertising_review_private.reviews%ROWTYPE;
BEGIN
 IF p_mode='admin' THEN PERFORM advertising_review_private.require_admin(p_user,p_identity);
 ELSIF p_mode='owner' THEN PERFORM advertising_drafts_private.require_actor(p_user,p_identity);
 ELSE RAISE EXCEPTION 'AD_LINK_SAFETY_INVALID' USING ERRCODE='22023'; END IF;
 r:=advertising_review_private.lock_review(p_review);
 IF p_mode='owner' AND (r.user_id<>p_user OR r.identity_id<>p_identity) THEN
  RAISE EXCEPTION 'AD_REVIEW_FORBIDDEN' USING ERRCODE='42501'; END IF;
 RETURN r;
END;
$fn$;
CREATE FUNCTION advertising_link_safety_private.destination(r advertising_review_private.reviews) RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT encode(sha256(convert_to(d.fields::jsonb->'fields'->>'destinationUrl','UTF8')),'hex')
 FROM advertising_drafts_private.drafts d WHERE d.user_id=r.user_id AND d.identity_id=r.identity_id AND d.revision=r.draft_revision;
$fn$;
CREATE FUNCTION advertising_link_safety_private.result_ok(p jsonb) RETURNS boolean
LANGUAGE plpgsql IMMUTABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE checked numeric; expires numeric; threats jsonb; n integer;
BEGIN
 IF p IS NULL OR jsonb_typeof(p)<>'object' OR (SELECT array_agg(k ORDER BY k) FROM jsonb_object_keys(p) k)
  IS DISTINCT FROM ARRAY['checkedAt','expiresAt','threatTypes','verdict']::text[] THEN RETURN false; END IF;
 IF jsonb_typeof(p->'checkedAt')<>'number' OR jsonb_typeof(p->'expiresAt')<>'number'
  OR jsonb_typeof(p->'threatTypes')<>'array' OR jsonb_typeof(p->'verdict')<>'string' THEN RETURN false; END IF;
 checked:=(p->>'checkedAt')::numeric; expires:=(p->>'expiresAt')::numeric; threats:=p->'threatTypes';
 IF checked<>trunc(checked) OR expires<>trunc(expires) OR checked<0 OR expires>8640000000000000 OR expires<=checked THEN RETURN false; END IF;
 n:=jsonb_array_length(threats);
 IF n>3 OR (SELECT count(DISTINCT value) FROM jsonb_array_elements(threats))<>n
  OR EXISTS(SELECT 1 FROM jsonb_array_elements(threats) WHERE jsonb_typeof(value)<>'string'
   OR value#>>'{}' NOT IN ('MALWARE','SOCIAL_ENGINEERING','UNWANTED_SOFTWARE')) THEN RETURN false; END IF;
 RETURN (p->>'verdict'='no_known_threats' AND n=0 AND expires=checked+3600000)
  OR (p->>'verdict'='threat_detected' AND n>0);
END;
$fn$;
CREATE FUNCTION advertising_link_safety_private.job_projection(j advertising_link_safety_private.jobs) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT CASE WHEN j.id IS NULL THEN NULL ELSE jsonb_build_object('id',j.id,'reviewId',j.review_id,'draftRevision',j.draft_revision,
  'policyVersion',j.policy_version,'state',CASE WHEN j.state='running' AND j.created_at<=floor(extract(epoch FROM statement_timestamp())*1000)::bigint-60000 THEN 'unknown' ELSE j.state END,
  'createdAt',j.created_at,'finishedAt',j.finished_at,'result',j.result,
  'retryAt',CASE WHEN j.state IN ('running','unknown','failed') THEN greatest(j.created_at+60000,
    coalesce((SELECT blocked_until FROM advertising_link_safety_private.provider_state WHERE singleton),0)) ELSE NULL END,
  'error',CASE WHEN j.state='running' AND j.created_at<=floor(extract(epoch FROM statement_timestamp())*1000)::bigint-60000 THEN 'interrupted' ELSE j.error END,'source',j.source) END;
$fn$;
CREATE FUNCTION advertising_link_safety_private.backoff(p_now bigint,p_delay integer) RETURNS void
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE n integer;
BEGIN
 SELECT failures INTO n FROM advertising_link_safety_private.provider_state WHERE singleton FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'AD_LINK_SAFETY_UNAVAILABLE' USING ERRCODE='55000'; END IF;
 n:=least(16,n+1);
 UPDATE advertising_link_safety_private.provider_state SET failures=n,last_failure_at=greatest(last_failure_at,p_now),
  blocked_until=greatest(blocked_until,least(8640000000000000,p_now+greatest(60000,least(3600000,coalesce(p_delay,60000)),
   least(3600000,(60000*power(2,least(n-1,6)))::bigint)))) WHERE singleton;
END;
$fn$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA advertising_link_safety_private FROM PUBLIC,anon,authenticated,service_role;
