-- Exact accepted PostgreSQL definitions. Only intentional AD_DRAFT_CONFLICT /
-- AD_REVIEW_CONFLICT SQLSTATE changes from retryable 40001 to terminal PT409.
-- Version, current-snapshot, ownership, asset and decision guards remain unchanged.
CREATE OR REPLACE FUNCTION public.begin_my_advertising_draft_photo_v1(p_actor_user_id uuid, p_identity_id uuid, p_draft_id uuid, p_photo_id uuid, p_expected_revision uuid, p_name text, p_last_modified bigint, p_source_sha256 text, p_source_bytes integer, p_source_mime text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
 SET lock_timeout TO '2s'
AS $function$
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
 IF current_revision IS DISTINCT FROM p_expected_revision THEN RAISE EXCEPTION 'AD_DRAFT_CONFLICT' USING ERRCODE='PT409'; END IF;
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
$function$;

CREATE OR REPLACE FUNCTION public.claim_advertising_link_safety_v1(p_actor_user_id uuid, p_identity_id uuid, p_actor_mode text, p_review_id uuid, p_expected_version uuid, p_request_id uuid, p_policy_version text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
 SET lock_timeout TO '2s'
 SET statement_timeout TO '10s'
AS $function$
DECLARE r advertising_review_private.reviews%ROWTYPE; j advertising_link_safety_private.jobs%ROWTYPE;
 cached advertising_link_safety_private.jobs%ROWTYPE; running advertising_link_safety_private.jobs%ROWTYPE; cached_result jsonb;
 url_hash text; h text; n bigint:=floor(extract(epoch FROM statement_timestamp())*1000)::bigint; day_start bigint;
 blocked bigint;
BEGIN
 r:=advertising_link_safety_private.authorize(p_actor_user_id,p_identity_id,p_actor_mode,p_review_id);
 IF NOT advertising_drafts_private.valid_id(p_expected_version) OR NOT advertising_drafts_private.valid_id(p_request_id)
  OR p_policy_version IS DISTINCT FROM 'web-risk-lookup-v1' THEN RAISE EXCEPTION 'AD_LINK_SAFETY_INVALID' USING ERRCODE='22023'; END IF;
 IF r.version<>p_expected_version OR r.status NOT IN ('pending','approved') OR NOT advertising_review_private.is_current(r) THEN
  RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='PT409'; END IF;
 url_hash:=advertising_link_safety_private.destination(r);
 IF url_hash IS NULL THEN RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='PT409'; END IF;
 h:=encode(sha256(convert_to(jsonb_build_object('actor',p_actor_user_id,'identity',p_identity_id,'mode',p_actor_mode,
  'review',p_review_id,'version',p_expected_version,'policy',p_policy_version,'destination',url_hash)::text,'UTF8')),'hex');
 PERFORM pg_advisory_xact_lock(hashtextextended('advertising-link-safety-request:'||p_request_id::text,0));
 SELECT * INTO j FROM advertising_link_safety_private.jobs WHERE id=p_request_id;
 IF FOUND THEN
  IF j.command_sha256<>h THEN RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='PT409'; END IF;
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
$function$;

CREATE OR REPLACE FUNCTION public.claim_advertising_review_ai_v1(p_actor_user_id uuid, p_identity_id uuid, p_actor_mode text, p_review_id uuid, p_expected_version uuid, p_request_id uuid, p_kind text, p_policy_version text, p_model text, p_input jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
 SET lock_timeout TO '2s'
 SET statement_timeout TO '10s'
AS $function$
DECLARE r advertising_review_private.reviews%ROWTYPE; j advertising_review_ai_private.jobs%ROWTYPE; h text;
 now_value bigint:=floor(extract(epoch FROM statement_timestamp())*1000)::bigint; day_start bigint; language_value text;
BEGIN
 r:=advertising_review_ai_private.authorize(p_actor_user_id,p_identity_id,p_actor_mode,p_review_id);
 IF NOT advertising_drafts_private.valid_id(p_expected_version) OR NOT advertising_drafts_private.valid_id(p_request_id)
  OR advertising_review_ai_private.input_ok(p_kind,p_input) IS NOT TRUE OR p_kind IS NULL
  OR p_policy_version IS NULL OR p_policy_version !~ '^[A-Za-z0-9._-]{1,100}$'
  OR p_model IS NULL OR p_model !~ '^[A-Za-z0-9._-]{1,100}$'
  OR (p_actor_mode='owner' AND p_kind<>'analysis') THEN RAISE EXCEPTION 'AD_REVIEW_AI_INVALID' USING ERRCODE='22023'; END IF;
 IF r.version<>p_expected_version OR r.status<>'pending' OR NOT advertising_review_private.is_current(r) THEN
  RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='PT409'; END IF;
 IF p_kind='composition' THEN
  SELECT communication_language INTO language_value FROM advertising_review_ai_private.review_metadata WHERE review_id=r.id;
  IF language_value IS NOT NULL AND language_value<>p_input->>'targetLanguage' THEN RAISE EXCEPTION 'AD_REVIEW_AI_INVALID' USING ERRCODE='22023'; END IF;
 END IF;
 h:=encode(sha256(convert_to(jsonb_build_object('actor',p_actor_user_id,'identity',p_identity_id,'mode',p_actor_mode,
  'review',p_review_id,'version',p_expected_version,'kind',p_kind,'policy',p_policy_version,'model',p_model,'input',p_input)::text,'UTF8')),'hex');
 PERFORM pg_advisory_xact_lock(hashtextextended('advertising-review-ai-request:'||p_request_id::text,0));
 SELECT * INTO j FROM advertising_review_ai_private.jobs WHERE id=p_request_id;
 IF FOUND THEN
  IF j.command_sha256<>h THEN RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='PT409'; END IF;
  RETURN jsonb_build_object('outcome','existing','job',advertising_review_ai_private.job_projection(j));
 END IF;
 -- A durable running reservation never expires into a second provider call.
 -- An interrupted display is informational; an unknown outcome remains reserved.
 SELECT * INTO j FROM advertising_review_ai_private.jobs
  WHERE review_id=r.id AND review_version=r.version AND kind=p_kind
   AND ((p_kind='analysis' AND (state='running' OR (state='completed' AND policy_version=p_policy_version AND model=p_model)))
    OR (p_kind='composition' AND actor_user_id=p_actor_user_id AND state IN ('running','completed')
     AND policy_version=p_policy_version AND model=p_model AND input=p_input))
  ORDER BY created_at DESC,id DESC LIMIT 1;
 IF FOUND THEN RETURN jsonb_build_object('outcome','existing','job',advertising_review_ai_private.job_projection(j)); END IF;
 -- Global serialization closes the different-review admission race. Counters
 -- count reservations, including failures and uncertain writes, before I/O.
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-advertising-review-ai-budget-v1',0));
 day_start:=(now_value/86400000)*86400000;
 IF (SELECT count(*) FROM advertising_review_ai_private.jobs WHERE created_at>=day_start)>=100
  OR (SELECT count(*) FROM advertising_review_ai_private.jobs WHERE actor_user_id=p_actor_user_id AND created_at>=day_start)>=20
  OR (p_kind='analysis' AND (SELECT count(*) FROM advertising_review_ai_private.jobs WHERE review_id=r.id AND review_version=r.version AND kind='analysis' AND policy_version=p_policy_version)>=2)
  OR (p_kind='composition' AND (SELECT count(*) FROM advertising_review_ai_private.jobs WHERE review_id=r.id AND actor_user_id=p_actor_user_id AND kind='composition')>=10) THEN
  RETURN jsonb_build_object('outcome','limited','job',NULL);
 END IF;
 INSERT INTO advertising_review_ai_private.jobs(id,actor_user_id,actor_identity_id,actor_mode,review_id,review_version,draft_revision,snapshot_sha256,kind,policy_version,model,input,command_sha256,state,created_at)
 VALUES(p_request_id,p_actor_user_id,p_identity_id,p_actor_mode,r.id,r.version,r.draft_revision,r.snapshot_sha256,p_kind,p_policy_version,p_model,p_input,h,'running',now_value) RETURNING * INTO j;
 RETURN jsonb_build_object('outcome','claimed','job',advertising_review_ai_private.job_projection(j));
END;
$function$;

CREATE OR REPLACE FUNCTION public.decide_advertising_review_v1(p_actor_user_id uuid, p_identity_id uuid, p_review_id uuid, p_expected_version uuid, p_decision text, p_reason text, p_request_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
 SET lock_timeout TO '2s'
 SET statement_timeout TO '10s'
AS $function$
DECLARE r advertising_review_private.reviews%ROWTYPE; c advertising_review_private.commands%ROWTYPE;
 command_hash text; now_value bigint;
BEGIN
 PERFORM advertising_review_private.require_admin(p_actor_user_id,p_identity_id);
 IF NOT advertising_drafts_private.valid_id(p_review_id) OR NOT advertising_drafts_private.valid_id(p_expected_version)
  OR NOT advertising_drafts_private.valid_id(p_request_id) OR p_expected_version=p_request_id OR p_decision IS NULL
  OR p_decision NOT IN ('approved','needs_changes')
  OR (p_decision='needs_changes' AND p_reason IS NULL)
  OR (p_reason IS NOT NULL AND (p_reason<>btrim(p_reason,E' \t\r\n\f\v'||U&'\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF')
  OR advertising_drafts_private.utf16_length(p_reason) NOT BETWEEN 10 AND 1000
  OR regexp_replace(p_reason,E'[\t\r\n]','','g') ~ '[[:cntrl:]]')) THEN
  RAISE EXCEPTION 'AD_REVIEW_INVALID' USING ERRCODE='22023'; END IF;
 command_hash:=encode(sha256(convert_to(jsonb_build_object('reviewId',p_review_id,'expectedVersion',p_expected_version,
  'decision',p_decision,'reason',p_reason)::text,'UTF8')),'hex');
 PERFORM pg_advisory_xact_lock(hashtextextended('advertising-review-command:'||p_request_id::text,0));
 SELECT * INTO c FROM advertising_review_private.commands WHERE request_id=p_request_id;
 IF FOUND THEN
  IF c.kind<>'decide' OR c.actor_user_id<>p_actor_user_id OR c.identity_id<>p_identity_id
   OR c.review_id<>p_review_id OR c.command_sha256<>command_hash THEN
   RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='PT409'; END IF;
  r:=advertising_review_private.lock_review(p_review_id);
  RETURN jsonb_build_object('outcome','replayed','review',advertising_review_private.projection(r));
 END IF;
 r:=advertising_review_private.lock_review(p_review_id);
 IF r.version<>p_expected_version OR r.status<>'pending' OR NOT advertising_review_private.is_current(r) THEN
  RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='PT409'; END IF;
 now_value:=floor(extract(epoch FROM clock_timestamp())*1000)::bigint;
 IF (SELECT count(*) FROM advertising_review_private.commands WHERE actor_user_id=p_actor_user_id AND kind='decide' AND created_at>now_value-86400000)>=1000 THEN
  RAISE EXCEPTION 'AD_REVIEW_LIMIT' USING ERRCODE='54000'; END IF;
 UPDATE advertising_review_private.reviews SET version=p_request_id,status=p_decision,reason=p_reason,
  decided_at=greatest(now_value,submitted_at),decided_by=p_actor_user_id WHERE id=p_review_id RETURNING * INTO r;
 INSERT INTO advertising_review_private.commands(request_id,actor_user_id,identity_id,kind,review_id,command_sha256,created_at)
  VALUES(p_request_id,p_actor_user_id,p_identity_id,'decide',p_review_id,command_hash,now_value);
 RETURN jsonb_build_object('outcome','applied','review',advertising_review_private.projection(r));
END;
$function$;

CREATE OR REPLACE FUNCTION public.decide_advertising_review_v2(p_actor_user_id uuid, p_identity_id uuid, p_review_id uuid, p_expected_version uuid, p_decision text, p_reason text, p_request_id uuid, p_reason_bundle jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
 SET lock_timeout TO '2s'
 SET statement_timeout TO '10s'
AS $function$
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
  RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='PT409'; END IF;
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
$function$;

CREATE OR REPLACE FUNCTION public.finish_advertising_link_safety_v1(p_actor_user_id uuid, p_identity_id uuid, p_actor_mode text, p_review_id uuid, p_expected_version uuid, p_job_id uuid, p_result jsonb, p_error text, p_retry_after_ms integer DEFAULT 60000)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
 SET lock_timeout TO '2s'
 SET statement_timeout TO '10s'
AS $function$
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
  IF j.finish_sha256<>h THEN RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='PT409'; END IF;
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
$function$;

CREATE OR REPLACE FUNCTION public.finish_advertising_review_ai_v1(p_actor_user_id uuid, p_identity_id uuid, p_actor_mode text, p_review_id uuid, p_expected_version uuid, p_job_id uuid, p_result jsonb, p_error text, p_usage jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
 SET lock_timeout TO '2s'
 SET statement_timeout TO '10s'
AS $function$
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
  IF j.finish_sha256<>h THEN RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='PT409'; END IF;
  IF stale_value THEN RETURN advertising_review_ai_private.job_projection(j)||jsonb_build_object('state','stale','result',NULL,'error','stale'); END IF;
  RETURN advertising_review_ai_private.job_projection(j);
 END IF;
 UPDATE advertising_review_ai_private.jobs SET
  state=CASE WHEN stale_value THEN 'stale' WHEN p_error IS NULL THEN 'completed' ELSE 'failed' END,
  finished_at=greatest(now_value,created_at),result=CASE WHEN stale_value THEN NULL ELSE p_result END,
  error=CASE WHEN stale_value THEN 'stale' ELSE p_error END,usage=p_usage,finish_sha256=h WHERE id=j.id RETURNING * INTO j;
 RETURN advertising_review_ai_private.job_projection(j);
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_advertising_review_photo_v1(p_actor_user_id uuid, p_identity_id uuid, p_review_id uuid, p_expected_version uuid, p_photo_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
 SET lock_timeout TO '2s'
 SET statement_timeout TO '10s'
AS $function$
DECLARE r advertising_review_private.reviews%ROWTYPE; a advertising_drafts_private.assets%ROWTYPE;
BEGIN
 PERFORM advertising_review_private.require_admin(p_actor_user_id,p_identity_id);
 IF NOT advertising_drafts_private.valid_id(p_expected_version) OR NOT advertising_drafts_private.valid_id(p_photo_id) THEN
  RAISE EXCEPTION 'AD_REVIEW_INVALID' USING ERRCODE='22023'; END IF;
 r:=advertising_review_private.lock_review(p_review_id);
 IF r.version<>p_expected_version OR NOT advertising_review_private.is_current(r)
  OR NOT EXISTS(SELECT 1 FROM advertising_drafts_private.drafts d WHERE d.user_id=r.user_id
   AND d.identity_id=r.identity_id AND d.revision=r.draft_revision AND p_photo_id IN (d.photo_id,d.mobile_photo_id)) THEN
  RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='PT409'; END IF;
 SELECT * INTO a FROM advertising_drafts_private.assets WHERE id=p_photo_id AND user_id=r.user_id AND identity_id=r.identity_id
  AND draft_id=r.draft_id AND status='ready' AND cleanup_claim_id IS NULL AND deleted_at IS NULL FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'AD_REVIEW_FORBIDDEN' USING ERRCODE='42501'; END IF;
 RETURN jsonb_build_object('reviewId',r.id,'version',r.version,'identityId',r.identity_id,'photo',advertising_drafts_private.photo_json(a),'objectPath',a.object_path);
END;
$function$;

CREATE OR REPLACE FUNCTION public.prepare_advertising_draft_photo_v1(p_actor_user_id uuid, p_identity_id uuid, p_draft_id uuid, p_photo_id uuid, p_source_sha256 text, p_source_bytes integer, p_sha256 text, p_bytes integer, p_width integer, p_height integer, p_write_token uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
 SET lock_timeout TO '2s'
AS $function$
DECLARE a advertising_drafts_private.assets%ROWTYPE; current_revision uuid; allowed boolean:=false; now_value timestamptz;
BEGIN
 PERFORM advertising_drafts_private.require_actor(p_actor_user_id,p_identity_id);
 IF p_sha256 IS NULL OR p_sha256!~'^[0-9a-f]{64}$' OR p_bytes IS NULL OR p_bytes NOT BETWEEN 1 AND 4194304
  OR p_width IS NULL OR p_width NOT BETWEEN 1 AND 2048 OR p_height IS NULL OR p_height NOT BETWEEN 1 AND 2048
  OR NOT advertising_drafts_private.valid_id(p_write_token) THEN RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 SELECT * INTO a FROM advertising_drafts_private.assets WHERE id=p_photo_id FOR UPDATE;
 IF NOT FOUND OR a.user_id IS DISTINCT FROM p_actor_user_id OR a.identity_id IS DISTINCT FROM p_identity_id
  OR a.draft_id IS DISTINCT FROM p_draft_id OR a.source_sha256 IS DISTINCT FROM p_source_sha256
  OR a.source_bytes IS DISTINCT FROM p_source_bytes OR a.status='retired' OR a.cleanup_claim_id IS NOT NULL THEN
  RAISE EXCEPTION 'AD_DRAFT_FORBIDDEN' USING ERRCODE='42501'; END IF;
 IF a.status='reserved' THEN
  SELECT revision INTO current_revision FROM advertising_drafts_private.drafts WHERE user_id=p_actor_user_id AND identity_id=p_identity_id;
  IF current_revision IS DISTINCT FROM a.base_revision THEN RAISE EXCEPTION 'AD_DRAFT_CONFLICT' USING ERRCODE='PT409'; END IF;
  now_value:=clock_timestamp();
  UPDATE advertising_drafts_private.assets SET status='writing',sha256=p_sha256,bytes=p_bytes,width=p_width,height=p_height,
   write_token=p_write_token,write_started_at=now_value,write_deadline=now_value+interval '2 minutes'
   WHERE id=p_photo_id RETURNING * INTO a;
  allowed:=true;
 ELSIF a.sha256 IS DISTINCT FROM p_sha256 OR a.bytes IS DISTINCT FROM p_bytes OR a.width IS DISTINCT FROM p_width OR a.height IS DISTINCT FROM p_height THEN
  RAISE EXCEPTION 'AD_DRAFT_CONFLICT' USING ERRCODE='PT409';
 END IF;
 RETURN advertising_drafts_private.asset_json(a)||jsonb_build_object('writeAllowed',allowed);
END;
$function$;

CREATE OR REPLACE FUNCTION public.read_advertising_link_safety_v1(p_actor_user_id uuid, p_identity_id uuid, p_actor_mode text, p_review_id uuid, p_expected_version uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
 SET lock_timeout TO '2s'
 SET statement_timeout TO '10s'
AS $function$
DECLARE r advertising_review_private.reviews%ROWTYPE; j advertising_link_safety_private.jobs%ROWTYPE;
BEGIN
 r:=advertising_link_safety_private.authorize(p_actor_user_id,p_identity_id,p_actor_mode,p_review_id);
 IF NOT advertising_drafts_private.valid_id(p_expected_version) THEN RAISE EXCEPTION 'AD_LINK_SAFETY_INVALID' USING ERRCODE='22023'; END IF;
 IF r.version<>p_expected_version OR NOT advertising_review_private.is_current(r) THEN RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='PT409'; END IF;
 IF r.status IN ('pending','approved') THEN
  SELECT * INTO j FROM advertising_link_safety_private.jobs WHERE review_id=r.id AND draft_revision=r.draft_revision
   AND snapshot_sha256=r.snapshot_sha256 AND destination_sha256=advertising_link_safety_private.destination(r) AND policy_version='web-risk-lookup-v1'
   ORDER BY created_at DESC,id DESC LIMIT 1;
 END IF;
 RETURN jsonb_build_object('reviewId',r.id,'reviewVersion',r.version,'draftRevision',r.draft_revision,
  'check',advertising_link_safety_private.job_projection(j),'scope','submitted_url_only','publishable',false);
END;
$function$;

CREATE OR REPLACE FUNCTION public.read_advertising_review_ai_v1(p_actor_user_id uuid, p_identity_id uuid, p_review_id uuid, p_expected_version uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
 SET lock_timeout TO '2s'
 SET statement_timeout TO '10s'
AS $function$
DECLARE r advertising_review_private.reviews%ROWTYPE; analysis_value advertising_review_ai_private.jobs%ROWTYPE; composition_value advertising_review_ai_private.jobs%ROWTYPE;
BEGIN
 r:=advertising_review_ai_private.authorize(p_actor_user_id,p_identity_id,'admin',p_review_id);
 IF NOT advertising_drafts_private.valid_id(p_expected_version) THEN RAISE EXCEPTION 'AD_REVIEW_AI_INVALID' USING ERRCODE='22023'; END IF;
 IF r.version<>p_expected_version OR NOT advertising_review_private.is_current(r) THEN RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='PT409'; END IF;
 SELECT * INTO analysis_value FROM advertising_review_ai_private.jobs WHERE review_id=r.id AND review_version=r.version AND kind='analysis' AND snapshot_sha256=r.snapshot_sha256
  ORDER BY created_at DESC,id DESC LIMIT 1;
 SELECT * INTO composition_value FROM advertising_review_ai_private.jobs WHERE review_id=r.id AND review_version=r.version AND kind='composition' AND actor_user_id=p_actor_user_id AND snapshot_sha256=r.snapshot_sha256
  ORDER BY created_at DESC,id DESC LIMIT 1;
 RETURN jsonb_build_object('reviewId',r.id,'reviewVersion',r.version,'analysis',advertising_review_ai_private.job_projection(analysis_value),
  'composition',advertising_review_ai_private.job_projection(composition_value));
END;
$function$;

CREATE OR REPLACE FUNCTION public.save_my_advertising_draft_v1(p_actor_user_id uuid, p_identity_id uuid, p_expected_revision uuid, p_next_revision uuid, p_draft jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
 SET lock_timeout TO '2s'
AS $function$
DECLARE d advertising_drafts_private.drafts%ROWTYPE; old_photo uuid; old_mobile_photo uuid; chosen_draft uuid; chosen_revision uuid;
 chosen_photo uuid; chosen_mobile_photo uuid; chosen_fields text; chosen_location jsonb; f jsonb; chosen_center uuid;
 operation_hash text; prior_hash text; now_value timestamptz;
BEGIN
 PERFORM advertising_drafts_private.require_actor(p_actor_user_id,p_identity_id);
 IF NOT advertising_drafts_private.valid_id(p_next_revision)
  OR (p_expected_revision IS NOT NULL AND NOT advertising_drafts_private.valid_id(p_expected_revision))
  OR p_next_revision IS NOT DISTINCT FROM p_expected_revision THEN
  RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 IF p_draft IS NOT NULL AND jsonb_typeof(p_draft)<>'null' THEN
  IF jsonb_typeof(p_draft) IS DISTINCT FROM 'object' OR (SELECT count(*) FROM jsonb_object_keys(p_draft))<>(CASE WHEN p_draft ? 'mobilePhotoId' THEN 5 ELSE 4 END)
   OR NOT (p_draft ?& ARRAY['draftId','contentRevision','fields','photoId'])
   OR jsonb_typeof(p_draft->'draftId') IS DISTINCT FROM 'string'
   OR jsonb_typeof(p_draft->'contentRevision') IS DISTINCT FROM 'string'
   OR jsonb_typeof(p_draft->'fields') IS DISTINCT FROM 'string'
   OR jsonb_typeof(p_draft->'photoId') NOT IN ('string','null')
   OR (p_draft ? 'mobilePhotoId' AND jsonb_typeof(p_draft->'mobilePhotoId') NOT IN ('string','null')) THEN
   RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
  BEGIN
   chosen_draft:=(p_draft->>'draftId')::uuid; chosen_revision:=(p_draft->>'contentRevision')::uuid;
   chosen_photo:=(p_draft->>'photoId')::uuid; chosen_mobile_photo:=(p_draft->>'mobilePhotoId')::uuid;
  EXCEPTION WHEN OTHERS THEN RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END;
  chosen_fields:=p_draft->>'fields';
  IF NOT advertising_drafts_private.valid_id(chosen_draft) OR NOT advertising_drafts_private.valid_id(chosen_revision)
   OR (chosen_photo IS NOT NULL AND NOT advertising_drafts_private.valid_id(chosen_photo))
   OR (chosen_mobile_photo IS NOT NULL AND (NOT advertising_drafts_private.valid_id(chosen_mobile_photo)
    OR chosen_photo IS NULL OR chosen_mobile_photo=chosen_photo))
   OR NOT advertising_drafts_private.valid_fields(chosen_fields) THEN
   RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 END IF;
 operation_hash:=encode(sha256(convert_to(jsonb_build_object('expectedRevision',p_expected_revision,
  'nextRevision',p_next_revision,'draft',p_draft)::text,'UTF8')),'hex');
 SELECT * INTO d FROM advertising_drafts_private.drafts WHERE user_id=p_actor_user_id AND identity_id=p_identity_id FOR UPDATE;
 SELECT command_sha256 INTO prior_hash FROM advertising_drafts_private.operations
  WHERE user_id=p_actor_user_id AND identity_id=p_identity_id AND revision=p_next_revision;
 IF FOUND THEN
  IF prior_hash IS DISTINCT FROM operation_hash THEN RAISE EXCEPTION 'AD_DRAFT_CONFLICT' USING ERRCODE='PT409'; END IF;
  RETURN jsonb_build_object('outcome',CASE WHEN d.revision=p_next_revision THEN 'replayed' ELSE 'conflict' END,
   'record',advertising_drafts_private.record_json(d));
 END IF;
 IF d.revision IS DISTINCT FROM p_expected_revision THEN
  RETURN jsonb_build_object('outcome','conflict','record',advertising_drafts_private.record_json(d)); END IF;
 IF (SELECT count(*) FROM advertising_drafts_private.operations
  WHERE user_id=p_actor_user_id AND created_at>clock_timestamp()-interval '24 hours')>=1000 THEN
  RAISE EXCEPTION 'AD_DRAFT_LIMIT' USING ERRCODE='54000'; END IF;
 IF chosen_fields IS NOT NULL THEN
  f:=chosen_fields::jsonb->'fields';
  IF f->>'scope'='local' AND f->>'centerId'<>'' THEN
   chosen_center:=(f->>'centerId')::uuid;
   -- The provider selection endpoint created this immutable coarse center.
   -- Browser coordinates/free text never enter the stored geographic snapshot.
   SELECT c.location INTO chosen_location FROM discovery_private.centers c
    WHERE c.id=chosen_center AND c.country_code=f->>'countryCode'
     AND c.location->>'country_code'=f->>'countryCode'
     AND c.location->>'source_kind'='city' AND c.location->>'precision'='locality';
   IF NOT FOUND THEN RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
  END IF;
 END IF;
 old_photo:=d.photo_id; old_mobile_photo:=d.mobile_photo_id;
 -- A cached legacy caller does not know the phone role. Omission retains it;
 -- current clients send an explicit UUID or null. A tombstone removes both.
 IF chosen_draft IS NOT NULL AND NOT (p_draft ? 'mobilePhotoId') THEN chosen_mobile_photo:=d.mobile_photo_id; END IF;
 IF chosen_mobile_photo IS NOT NULL AND (chosen_photo IS NULL OR chosen_mobile_photo=chosen_photo) THEN
  RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 -- Deterministic asset locks serialize attachment against cleanup. A cleanup
 -- claim first retires the asset, so a later save cannot bring it back.
 PERFORM 1 FROM advertising_drafts_private.assets a WHERE a.id IN (old_photo,old_mobile_photo,chosen_photo,chosen_mobile_photo) ORDER BY a.id FOR UPDATE;
 IF EXISTS(SELECT 1 FROM unnest(ARRAY[chosen_photo,chosen_mobile_photo]) chosen(id) WHERE chosen.id IS NOT NULL
  AND NOT EXISTS(SELECT 1 FROM advertising_drafts_private.assets a WHERE a.id=chosen.id
   AND a.user_id=p_actor_user_id AND a.identity_id=p_identity_id AND a.draft_id=chosen_draft
   AND a.status='ready' AND a.cleanup_claim_id IS NULL AND a.deleted_at IS NULL)) THEN
  RAISE EXCEPTION 'AD_DRAFT_IMAGE_NOT_READY' USING ERRCODE='42501'; END IF;
 now_value:=clock_timestamp();
 INSERT INTO advertising_drafts_private.drafts(user_id,identity_id,revision,draft_id,content_revision,fields,photo_id,mobile_photo_id,location,updated_at)
  VALUES(p_actor_user_id,p_identity_id,p_next_revision,chosen_draft,chosen_revision,chosen_fields,chosen_photo,chosen_mobile_photo,chosen_location,now_value)
  ON CONFLICT(user_id,identity_id) DO UPDATE SET revision=excluded.revision,draft_id=excluded.draft_id,
   content_revision=excluded.content_revision,fields=excluded.fields,photo_id=excluded.photo_id,mobile_photo_id=excluded.mobile_photo_id,
   location=excluded.location,updated_at=excluded.updated_at RETURNING * INTO d;
 UPDATE advertising_drafts_private.assets SET detached_at=now_value WHERE id IN (old_photo,old_mobile_photo)
  AND id IS DISTINCT FROM chosen_photo AND id IS DISTINCT FROM chosen_mobile_photo;
 UPDATE advertising_drafts_private.assets SET detached_at=NULL WHERE id IN (chosen_photo,chosen_mobile_photo);
 INSERT INTO advertising_drafts_private.operations(user_id,identity_id,revision,command_sha256,created_at)
  VALUES(p_actor_user_id,p_identity_id,p_next_revision,operation_hash,now_value);
 RETURN jsonb_build_object('outcome','applied','record',advertising_drafts_private.record_json(d));
END;
$function$;

CREATE OR REPLACE FUNCTION public.submit_my_advertising_review_v1(p_actor_user_id uuid, p_identity_id uuid, p_expected_revision uuid, p_draft_id uuid, p_content_revision uuid, p_request_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
 SET lock_timeout TO '2s'
 SET statement_timeout TO '10s'
AS $function$
DECLARE d advertising_drafts_private.drafts%ROWTYPE; r advertising_review_private.reviews%ROWTYPE;
 c advertising_review_private.commands%ROWTYPE; command_hash text; now_value bigint; outcome_value text:='applied';
BEGIN
 PERFORM advertising_drafts_private.require_actor(p_actor_user_id,p_identity_id);
 IF NOT advertising_drafts_private.valid_id(p_expected_revision) OR NOT advertising_drafts_private.valid_id(p_draft_id)
  OR NOT advertising_drafts_private.valid_id(p_content_revision) OR NOT advertising_drafts_private.valid_id(p_request_id) THEN
  RAISE EXCEPTION 'AD_REVIEW_INVALID' USING ERRCODE='22023'; END IF;
 command_hash:=encode(sha256(convert_to(jsonb_build_object('revision',p_expected_revision,'draftId',p_draft_id,
  'contentRevision',p_content_revision)::text,'UTF8')),'hex');
 PERFORM pg_advisory_xact_lock(hashtextextended('advertising-review-command:'||p_request_id::text,0));
 SELECT * INTO c FROM advertising_review_private.commands WHERE request_id=p_request_id;
 IF FOUND THEN
  IF c.kind<>'submit' OR c.actor_user_id<>p_actor_user_id OR c.identity_id<>p_identity_id OR c.command_sha256<>command_hash THEN
   RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='PT409'; END IF;
  SELECT * INTO r FROM advertising_review_private.reviews WHERE id=c.review_id;
  RETURN jsonb_build_object('outcome','replayed','review',advertising_review_private.projection(r));
 END IF;
 SELECT * INTO d FROM advertising_drafts_private.drafts WHERE user_id=p_actor_user_id AND identity_id=p_identity_id FOR UPDATE;
 IF d.revision IS DISTINCT FROM p_expected_revision OR d.draft_id IS DISTINCT FROM p_draft_id OR d.content_revision IS DISTINCT FROM p_content_revision THEN
  RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='PT409'; END IF;
 IF NOT advertising_review_private.valid_complete(d) THEN RAISE EXCEPTION 'AD_REVIEW_INCOMPLETE' USING ERRCODE='22023'; END IF;
 now_value:=floor(extract(epoch FROM clock_timestamp())*1000)::bigint;
 IF (SELECT count(*) FROM advertising_review_private.commands WHERE actor_user_id=p_actor_user_id AND kind='submit' AND created_at>now_value-86400000)>=100 THEN
  RAISE EXCEPTION 'AD_REVIEW_LIMIT' USING ERRCODE='54000'; END IF;
 SELECT * INTO r FROM advertising_review_private.reviews WHERE user_id=p_actor_user_id AND identity_id=p_identity_id AND draft_revision=p_expected_revision;
 IF FOUND THEN outcome_value:='existing';
 ELSE
  INSERT INTO advertising_review_private.reviews(id,version,user_id,identity_id,draft_revision,draft_id,content_revision,photo_id,snapshot_sha256,status,submitted_at)
   VALUES(p_request_id,p_request_id,p_actor_user_id,p_identity_id,p_expected_revision,p_draft_id,p_content_revision,d.photo_id,
    advertising_review_private.snapshot(d),'pending',now_value) RETURNING * INTO r;
 END IF;
 INSERT INTO advertising_review_private.commands(request_id,actor_user_id,identity_id,kind,review_id,command_sha256,created_at)
  VALUES(p_request_id,p_actor_user_id,p_identity_id,'submit',r.id,command_hash,now_value);
 RETURN jsonb_build_object('outcome',outcome_value,'review',advertising_review_private.projection(r));
END;
$function$;

CREATE OR REPLACE FUNCTION public.submit_my_advertising_review_v2(p_actor_user_id uuid, p_identity_id uuid, p_expected_revision uuid, p_draft_id uuid, p_content_revision uuid, p_request_id uuid, p_communication_language text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
 SET lock_timeout TO '2s'
 SET statement_timeout TO '10s'
AS $function$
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
  RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='PT409'; END IF;
 v:=public.submit_my_advertising_review_v1(p_actor_user_id,p_identity_id,p_expected_revision,p_draft_id,p_content_revision,p_request_id);
 review_value:=(v->'review'->>'id')::uuid;
 SELECT communication_language INTO language_value FROM advertising_review_ai_private.review_metadata WHERE review_id=review_value;
 IF FOUND AND language_value IS DISTINCT FROM p_communication_language THEN RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='PT409'; END IF;
 -- A pre-v2 submission has no language. Only a null-language v2 retry can reuse it.
 IF NOT FOUND AND v->>'outcome'<>'applied' AND p_communication_language IS NOT NULL THEN
  RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='PT409'; END IF;
 INSERT INTO advertising_review_ai_private.review_metadata(review_id,communication_language) VALUES(review_value,p_communication_language) ON CONFLICT DO NOTHING;
 INSERT INTO advertising_review_ai_private.command_bindings VALUES(p_request_id,h) ON CONFLICT DO NOTHING;
 RETURN jsonb_set(v,'{review}',advertising_review_ai_private.review_projection(v->'review'));
END;
$function$;
