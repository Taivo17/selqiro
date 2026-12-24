-- Run inside the guarded, READ COMMITTED release transaction.
-- Wait for old writes, then seed and attach the trigger without a write gap.
LOCK TABLE advertising_link_safety_private.jobs IN SHARE ROW EXCLUSIVE MODE;

CREATE TABLE advertising_link_safety_private.lookup_budget (
 singleton boolean PRIMARY KEY CHECK (singleton),
 utc_day date NOT NULL CHECK (isfinite(utc_day) AND utc_day >= DATE '1970-01-01'),
 reservations integer NOT NULL CHECK (reservations BETWEEN 0 AND 500)
);
ALTER TABLE advertising_link_safety_private.lookup_budget ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON advertising_link_safety_private.lookup_budget FROM PUBLIC, anon, authenticated, service_role;

DO $seed$
DECLARE
 d date := (clock_timestamp() AT TIME ZONE 'UTC')::date;
 starts bigint := (d - DATE '1970-01-01')::bigint * 86400000;
BEGIN
 IF current_setting('transaction_isolation') <> 'read committed'
    OR EXISTS (SELECT 1 FROM advertising_link_safety_private.jobs
                WHERE source = 'lookup' AND created_at >= starts + 86400000) THEN
  RAISE EXCEPTION 'AD_LINK_SAFETY_UNAVAILABLE' USING ERRCODE = '55000';
 END IF;
 INSERT INTO advertising_link_safety_private.lookup_budget(singleton, utc_day, reservations)
 SELECT true, d, count(*) FROM advertising_link_safety_private.jobs
 WHERE source = 'lookup' AND created_at >= starts AND created_at < starts + 86400000;
END;
$seed$;

-- Every actual insert is counted once, even by an old claim in flight at
-- installation. A rollback undoes both writes. Completion and deletion never
-- decrement the singleton. The claim runs as the owner of the private tables.
CREATE FUNCTION advertising_link_safety_private.charge_lookup()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog AS $charge$
DECLARE
 d date := DATE '1970-01-01' + (NEW.created_at / 86400000)::integer;
BEGIN
 UPDATE advertising_link_safety_private.lookup_budget
 SET utc_day = d, reservations = CASE WHEN utc_day = d THEN reservations + 1 ELSE 1 END
 WHERE singleton AND (utc_day < d OR (utc_day = d AND reservations < 500));
 -- A claim crossing UTC midnight must not spend yesterday's unused capacity.
 IF NOT FOUND OR d <> (clock_timestamp() AT TIME ZONE 'UTC')::date THEN
  RAISE EXCEPTION 'AD_LINK_SAFETY_UNAVAILABLE' USING ERRCODE = '55000';
 END IF;
 RETURN NULL;
END;
$charge$;
REVOKE ALL ON FUNCTION advertising_link_safety_private.charge_lookup()
 FROM PUBLIC, anon, authenticated, service_role;

CREATE TRIGGER advertising_lookup_budget
 AFTER INSERT ON advertising_link_safety_private.jobs
 FOR EACH ROW WHEN (NEW.source = 'lookup')
 EXECUTE FUNCTION advertising_link_safety_private.charge_lookup();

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
 request_day date := DATE '1970-01-01' + (n/86400000)::integer;
 budget_day date; used_slots integer;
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
 -- Lock order stays provider_state -> lookup_budget. Missing or inconsistent
 -- accounting cannot grant an external lookup. Cached reads above cost nothing.
 SELECT utc_day, reservations INTO budget_day, used_slots
 FROM advertising_link_safety_private.lookup_budget WHERE singleton FOR UPDATE;
 IF NOT FOUND OR budget_day > request_day OR request_day <> (clock_timestamp() AT TIME ZONE 'UTC')::date THEN
  RAISE EXCEPTION 'AD_LINK_SAFETY_UNAVAILABLE' USING ERRCODE='55000';
 END IF;
 IF budget_day < request_day THEN used_slots:=0; END IF;
 IF (SELECT count(*) FROM advertising_link_safety_private.jobs WHERE source='lookup' AND created_at>=day_start)>used_slots THEN
  RAISE EXCEPTION 'AD_LINK_SAFETY_UNAVAILABLE' USING ERRCODE='55000';
 END IF;
 IF blocked>n OR used_slots>=500
  OR (SELECT count(*) FROM advertising_link_safety_private.jobs WHERE source='lookup' AND actor_user_id=p_actor_user_id AND created_at>=day_start)>=20
  OR EXISTS(SELECT 1 FROM advertising_link_safety_private.jobs WHERE destination_sha256=url_hash AND policy_version=p_policy_version
    AND source='lookup' AND created_at>n-60000) THEN RETURN jsonb_build_object('outcome','limited','job',NULL); END IF;
 INSERT INTO advertising_link_safety_private.jobs(id,actor_user_id,actor_identity_id,actor_mode,review_id,claim_review_version,
  draft_revision,snapshot_sha256,destination_sha256,policy_version,command_sha256,source,state,created_at)
 VALUES(p_request_id,p_actor_user_id,p_identity_id,p_actor_mode,r.id,r.version,r.draft_revision,r.snapshot_sha256,url_hash,p_policy_version,h,'lookup','running',n) RETURNING * INTO j;
 -- Do not grant the caller a dispatch if the trigger is missing or disabled.
 IF NOT EXISTS (SELECT 1 FROM advertising_link_safety_private.lookup_budget
               WHERE singleton AND utc_day=request_day AND reservations=used_slots+1) THEN
  RAISE EXCEPTION 'AD_LINK_SAFETY_UNAVAILABLE' USING ERRCODE='55000';
 END IF;
 RETURN jsonb_build_object('outcome','claimed','job',advertising_link_safety_private.job_projection(j));
END;
$function$;
