-- Lookup-only destination evidence. No publication, review decision or Energy authority.
CREATE SCHEMA advertising_link_safety_private AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA advertising_link_safety_private FROM PUBLIC,anon,authenticated,service_role;
CREATE TABLE advertising_link_safety_private.jobs (
 id uuid PRIMARY KEY,
 actor_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 actor_identity_id uuid NOT NULL REFERENCES public.identities(id) ON DELETE CASCADE,
 actor_mode text NOT NULL CHECK(actor_mode IN ('owner','admin')),
 review_id uuid NOT NULL REFERENCES advertising_review_private.reviews(id) ON DELETE CASCADE,
 claim_review_version uuid NOT NULL,
 draft_revision uuid NOT NULL,
 snapshot_sha256 text NOT NULL CHECK(snapshot_sha256 ~ '^[0-9a-f]{64}$'),
 destination_sha256 text NOT NULL CHECK(destination_sha256 ~ '^[0-9a-f]{64}$'),
 policy_version text NOT NULL CHECK(policy_version='web-risk-lookup-v1'),
 command_sha256 text NOT NULL CHECK(command_sha256 ~ '^[0-9a-f]{64}$'),
 source text NOT NULL CHECK(source IN ('lookup','cache')),
 state text NOT NULL CHECK(state IN ('running','completed','failed','stale','unknown')),
 created_at bigint NOT NULL CHECK(created_at BETWEEN 0 AND 8640000000000000),
 finished_at bigint CHECK(finished_at BETWEEN created_at AND 8640000000000000),
 result jsonb,
 -- Provider-positive evidence survives a stale review, but is never projected
 -- as that review's result. It can only seed a newly authorized URL binding.
 cached_threat jsonb,
 error text CHECK(error IN ('provider_unavailable','provider_failed','invalid_result','invalid_url','timeout','interrupted','stale')),
 finish_sha256 text CHECK(finish_sha256 ~ '^[0-9a-f]{64}$'),
 CHECK(cached_threat IS NULL OR (source='lookup' AND state IN ('completed','stale')
  AND jsonb_typeof(cached_threat)='object' AND cached_threat->>'verdict'='threat_detected') IS TRUE),
 CHECK((state='running' AND source='lookup' AND finished_at IS NULL AND result IS NULL AND error IS NULL AND finish_sha256 IS NULL)
  OR (state='completed' AND finished_at IS NOT NULL AND result IS NOT NULL AND error IS NULL AND finish_sha256 IS NOT NULL)
  OR (state='failed' AND source='lookup' AND finished_at IS NOT NULL AND result IS NULL AND error IN ('provider_unavailable','invalid_result','invalid_url') AND finish_sha256 IS NOT NULL)
  OR (state='stale' AND finished_at IS NOT NULL AND result IS NULL AND error='stale' AND finish_sha256 IS NOT NULL)
  OR (state='unknown' AND source='lookup' AND finished_at IS NOT NULL AND result IS NULL AND error IN ('interrupted','timeout','provider_failed') AND finish_sha256 IS NOT NULL))
);
CREATE INDEX advertising_link_safety_review ON advertising_link_safety_private.jobs(review_id,draft_revision,created_at DESC,id DESC);
CREATE INDEX advertising_link_safety_url ON advertising_link_safety_private.jobs(destination_sha256,policy_version,created_at DESC,id DESC);
CREATE UNIQUE INDEX advertising_link_safety_running_url ON advertising_link_safety_private.jobs(destination_sha256,policy_version) WHERE source='lookup' AND state='running';
CREATE INDEX advertising_link_safety_budget ON advertising_link_safety_private.jobs(created_at,actor_user_id) WHERE source='lookup';
CREATE TABLE advertising_link_safety_private.provider_state (
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
 failures integer NOT NULL DEFAULT 0 CHECK(failures BETWEEN 0 AND 16),
 blocked_until bigint NOT NULL DEFAULT 0 CHECK(blocked_until BETWEEN 0 AND 8640000000000000),
 last_failure_at bigint NOT NULL DEFAULT 0 CHECK(last_failure_at BETWEEN 0 AND 8640000000000000)
);
INSERT INTO advertising_link_safety_private.provider_state(singleton) VALUES(true);
ALTER TABLE advertising_link_safety_private.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE advertising_link_safety_private.provider_state ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA advertising_link_safety_private FROM PUBLIC,anon,authenticated,service_role;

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

CREATE FUNCTION public.claim_advertising_link_safety_v1(p_actor_user_id uuid,p_identity_id uuid,p_actor_mode text,
 p_review_id uuid,p_expected_version uuid,p_request_id uuid,p_policy_version text)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' SET statement_timeout='10s' AS $fn$
DECLARE r advertising_review_private.reviews%ROWTYPE; j advertising_link_safety_private.jobs%ROWTYPE;
 cached advertising_link_safety_private.jobs%ROWTYPE; running advertising_link_safety_private.jobs%ROWTYPE; cached_result jsonb;
 url_hash text; h text; n bigint:=floor(extract(epoch FROM statement_timestamp())*1000)::bigint; day_start bigint;
 blocked bigint;
BEGIN
 r:=advertising_link_safety_private.authorize(p_actor_user_id,p_identity_id,p_actor_mode,p_review_id);
 IF NOT advertising_drafts_private.valid_id(p_expected_version) OR NOT advertising_drafts_private.valid_id(p_request_id)
  OR p_policy_version IS DISTINCT FROM 'web-risk-lookup-v1' THEN RAISE EXCEPTION 'AD_LINK_SAFETY_INVALID' USING ERRCODE='22023'; END IF;
 IF r.version<>p_expected_version OR r.status NOT IN ('pending','approved') OR NOT advertising_review_private.is_current(r) THEN
  RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='40001'; END IF;
 url_hash:=advertising_link_safety_private.destination(r);
 IF url_hash IS NULL THEN RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='40001'; END IF;
 h:=encode(sha256(convert_to(jsonb_build_object('actor',p_actor_user_id,'identity',p_identity_id,'mode',p_actor_mode,
  'review',p_review_id,'version',p_expected_version,'policy',p_policy_version,'destination',url_hash)::text,'UTF8')),'hex');
 PERFORM pg_advisory_xact_lock(hashtextextended('advertising-link-safety-request:'||p_request_id::text,0));
 SELECT * INTO j FROM advertising_link_safety_private.jobs WHERE id=p_request_id;
 IF FOUND THEN
  IF j.command_sha256<>h THEN RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='40001'; END IF;
  RETURN jsonb_build_object('outcome','existing','job',advertising_link_safety_private.job_projection(j));
 END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('advertising-link-safety-url:'||url_hash||':'||p_policy_version,0));
 -- A current positive provider response must be reused until its exact expiry.
 -- A no-match conclusion is reusable only for this identical saved review.
 SELECT * INTO cached FROM advertising_link_safety_private.jobs WHERE destination_sha256=url_hash AND policy_version=p_policy_version
  AND ((cached_threat IS NOT NULL AND (cached_threat->>'expiresAt')::bigint>n)
   OR (state='completed' AND (result->>'expiresAt')::bigint>n
    AND (result->>'verdict'='threat_detected' OR (review_id=r.id AND draft_revision=r.draft_revision AND snapshot_sha256=r.snapshot_sha256))))
  ORDER BY (coalesce(cached_threat,result)->>'verdict'='threat_detected') DESC,created_at DESC,id DESC LIMIT 1;
 SELECT * INTO running FROM advertising_link_safety_private.jobs WHERE destination_sha256=url_hash AND policy_version=p_policy_version
  AND source='lookup' AND state='running' ORDER BY created_at DESC,id DESC LIMIT 1 FOR UPDATE;
 IF running.id IS NOT NULL AND running.created_at>n-60000 THEN
  IF running.review_id=r.id AND running.draft_revision=r.draft_revision AND running.snapshot_sha256=r.snapshot_sha256 THEN
   RETURN jsonb_build_object('outcome','existing','job',advertising_link_safety_private.job_projection(running)); END IF;
  RETURN jsonb_build_object('outcome','limited','job',NULL);
 END IF;
 IF running.id IS NOT NULL THEN
  -- Only an explicit fresh claim retires an interrupted reservation. A read or
  -- the passage of time alone never schedules another provider operation.
  UPDATE advertising_link_safety_private.jobs SET state='unknown',finished_at=n,error='interrupted',
   finish_sha256=encode(sha256(convert_to('interrupted:'||id::text,'UTF8')),'hex') WHERE id=running.id;
  PERFORM advertising_link_safety_private.backoff(running.created_at,60000);
 END IF;
 -- All admission counts, including uncertain requests, are serialized before I/O.
 SELECT blocked_until INTO blocked FROM advertising_link_safety_private.provider_state WHERE singleton FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'AD_LINK_SAFETY_UNAVAILABLE' USING ERRCODE='55000'; END IF;
 day_start:=(n/86400000)*86400000;
 IF (SELECT count(*) FROM advertising_link_safety_private.jobs WHERE created_at>=day_start)>=2000
  OR (SELECT count(*) FROM advertising_link_safety_private.jobs WHERE actor_user_id=p_actor_user_id AND created_at>=day_start)>=100 THEN
  RETURN jsonb_build_object('outcome','limited','job',NULL); END IF;
 IF cached.id IS NOT NULL THEN
  cached_result:=coalesce(cached.cached_threat,cached.result);
  INSERT INTO advertising_link_safety_private.jobs(id,actor_user_id,actor_identity_id,actor_mode,review_id,claim_review_version,
   draft_revision,snapshot_sha256,destination_sha256,policy_version,command_sha256,source,state,created_at,finished_at,result,finish_sha256)
  VALUES(p_request_id,p_actor_user_id,p_identity_id,p_actor_mode,r.id,r.version,r.draft_revision,r.snapshot_sha256,url_hash,p_policy_version,h,
   'cache','completed',n,greatest(n,(cached_result->>'checkedAt')::bigint),cached_result,
   encode(sha256(convert_to(cached_result::text,'UTF8')),'hex')) RETURNING * INTO j;
  RETURN jsonb_build_object('outcome','existing','job',advertising_link_safety_private.job_projection(j));
 END IF;
 IF blocked>n OR (SELECT count(*) FROM advertising_link_safety_private.jobs WHERE source='lookup' AND created_at>=day_start)>=500
  OR (SELECT count(*) FROM advertising_link_safety_private.jobs WHERE source='lookup' AND actor_user_id=p_actor_user_id AND created_at>=day_start)>=20
  OR EXISTS(SELECT 1 FROM advertising_link_safety_private.jobs WHERE destination_sha256=url_hash AND policy_version=p_policy_version
    AND source='lookup' AND created_at>n-60000) THEN RETURN jsonb_build_object('outcome','limited','job',NULL); END IF;
 INSERT INTO advertising_link_safety_private.jobs(id,actor_user_id,actor_identity_id,actor_mode,review_id,claim_review_version,
  draft_revision,snapshot_sha256,destination_sha256,policy_version,command_sha256,source,state,created_at)
 VALUES(p_request_id,p_actor_user_id,p_identity_id,p_actor_mode,r.id,r.version,r.draft_revision,r.snapshot_sha256,url_hash,p_policy_version,h,'lookup','running',n) RETURNING * INTO j;
 RETURN jsonb_build_object('outcome','claimed','job',advertising_link_safety_private.job_projection(j));
END;
$fn$;
REVOKE ALL ON FUNCTION public.claim_advertising_link_safety_v1(uuid,uuid,text,uuid,uuid,uuid,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.claim_advertising_link_safety_v1(uuid,uuid,text,uuid,uuid,uuid,text) TO service_role;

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
