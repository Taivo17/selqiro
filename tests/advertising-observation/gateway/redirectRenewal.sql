-- Disposable fixture only. A renewal spends a NEW ordinary observation.
-- It never extends a reservation or reuses the spent source job.
CREATE TABLE advertising_observation_private.fixture_renewal (
 reservation_id uuid PRIMARY KEY REFERENCES advertising_observation_private.reservations(reservation_id)
   ON DELETE CASCADE,
 hold_key bytea NOT NULL CHECK(octet_length(hold_key)=32)
);
ALTER TABLE advertising_observation_private.fixture_renewal ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON advertising_observation_private.fixture_renewal FROM PUBLIC,anon,authenticated,service_role;

-- Any change to the original hold while the socket is open invalidates this
-- attempt, including a parallel direct check or a newly recorded warning.
CREATE FUNCTION advertising_observation_private.renewal_key(h advertising_observation_private.destination_hold)
RETURNS bytea LANGUAGE sql IMMUTABLE STRICT SECURITY INVOKER SET search_path=pg_catalog AS $fn$
 SELECT sha256(convert_to(jsonb_build_array('renewal-v1',h.destination_sha256,
   encode(h.ticket,'hex'),encode(h.recovery,'hex'),h.written_in::text,h.recover_after,
   h.observed_at,h.response_status,encode(h.witness,'hex'),h.case_source,h.case_hop)::text,'UTF8'));
$fn$;
REVOKE ALL ON FUNCTION advertising_observation_private.renewal_key(advertising_observation_private.destination_hold)
 FROM PUBLIC,anon,authenticated,service_role;

-- The service may claim a direct-only lease or reread it. It cannot
-- provide a Location, claim it saw a response, or update the hold here.
CREATE FUNCTION public.observation_renewal_lease(
 actor uuid,ident uuid,review uuid,expected uuid,revision uuid,
 fresh_id uuid,previous_id uuid,hop uuid,lease_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog
 SET lock_timeout='2s' SET statement_timeout='10s' AS $fn$
DECLARE
 enabled boolean:=coalesce(current_setting('fixture.lookup_enabled',true),'on')='on';
 payload jsonb; old_payload jsonb; plan jsonb; n bigint; bound bytea;
 previous advertising_link_safety_private.jobs%ROWTYPE;
 held advertising_observation_private.destination_hold%ROWTYPE;
BEGIN
 IF fresh_id=previous_id OR hop IN (fresh_id,previous_id)
    OR advertising_drafts_private.valid_id(hop) IS NOT TRUE THEN RETURN NULL; END IF;
 payload:=advertising_observation_private.evidence(actor,ident,review,expected,revision,fresh_id,enabled);
 IF encode(sha256(convert_to(payload->>'checkedDestinationUrl','UTF8')),'hex')
    IS DISTINCT FROM '__SOURCE__' THEN RETURN NULL; END IF;

 -- Only the latest clean direct lookup authorizes this GET. Reconstruct the
 -- older binding solely to check provenance of the expired hop. No search
 -- for a substitute ad or fallback to an old clean access decision.
 SELECT j.* INTO previous FROM advertising_link_safety_private.jobs j
 JOIN advertising_link_safety_private.jobs fresh ON fresh.id=fresh_id
 WHERE j.id=previous_id AND j.review_id=review AND j.draft_revision=revision
   AND j.snapshot_sha256=fresh.snapshot_sha256 AND j.destination_sha256='__SOURCE__'
   AND j.policy_version=fresh.policy_version AND j.source='lookup' AND j.state='completed'
   AND j.cached_threat IS NULL AND j.result->>'verdict'='no_known_threats'
   AND advertising_link_safety_private.result_ok(j.result)
 FOR SHARE OF j;
 IF NOT FOUND THEN RETURN NULL; END IF;
 old_payload:=jsonb_set(payload,'{lookup,check}',advertising_link_safety_private.job_projection(previous));

 PERFORM pg_advisory_xact_lock(hashtextextended(
   'advertising-link-safety-url:__TARGET__:web-risk-lookup-v1',0));
 SELECT * INTO held FROM advertising_observation_private.destination_hold
 WHERE destination_sha256='__TARGET__' FOR UPDATE;
 IF NOT FOUND OR held.witness IS NULL OR held.response_status IS DISTINCT FROM 302 THEN RETURN NULL; END IF;
 n:=floor(extract(epoch FROM clock_timestamp())*1000)::bigint;
 IF held.case_source IS DISTINCT FROM previous_id OR held.case_hop IS DISTINCT FROM hop
    OR held.observed_at>n-__TRACE_MS__ OR held.recover_after>n
    OR previous.finished_at>held.observed_at
    OR (previous.result->>'checkedAt')::bigint>held.observed_at
    OR (previous.result->>'expiresAt')::bigint<=held.observed_at
    OR (payload#>>'{lookup,check,createdAt}')::bigint<=held.observed_at
    OR (payload#>>'{lookup,check,result,expiresAt}')::bigint<=n
    OR held.witness IS DISTINCT FROM advertising_observation_private.route_seal(
       advertising_observation_private.binding(actor,ident,old_payload),hop,
       held.observed_at,held.response_status,held.destination_sha256)
    OR EXISTS (SELECT 1 FROM advertising_observation_private.lookup_window
               WHERE destination_sha256=held.destination_sha256 AND retry_at>n)
 THEN RETURN NULL; END IF;

 bound:=advertising_observation_private.renewal_key(held);
 IF lease_id IS NULL THEN
   plan:=advertising_observation_private.take(actor,ident,review,expected,revision,fresh_id,enabled);
   IF plan IS NULL THEN RETURN NULL; END IF;
   INSERT INTO advertising_observation_private.fixture_renewal(reservation_id,hold_key)
   VALUES ((plan->>'reservationId')::uuid,bound);
   IF NOT FOUND OR NOT EXISTS (SELECT 1 FROM advertising_observation_private.fixture_renewal
       WHERE reservation_id=(plan->>'reservationId')::uuid AND hold_key=bound)
   THEN RAISE EXCEPTION 'RENEWAL_UNAVAILABLE' USING ERRCODE='55000'; END IF;
   RETURN plan;
 END IF;
 IF NOT EXISTS (SELECT 1 FROM advertising_observation_private.fixture_renewal
               WHERE reservation_id=lease_id AND hold_key=bound FOR SHARE) THEN RETURN NULL; END IF;
 RETURN advertising_observation_private.read(actor,ident,review,expected,revision,fresh_id,lease_id,enabled);
END;
$fn$;
REVOKE ALL ON FUNCTION public.observation_renewal_lease(uuid,uuid,uuid,uuid,uuid,uuid,uuid,uuid,uuid)
 FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.observation_renewal_lease(uuid,uuid,uuid,uuid,uuid,uuid,uuid,uuid,uuid)
 TO service_role;
