-- Uninstalled candidate. Test in one disposable transaction, after lookup-budget-v1.
-- No RPC, caller grants, automatic work, outbound requests or advertising decisions.
CREATE SCHEMA advertising_observation_private AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA advertising_observation_private FROM PUBLIC, anon, authenticated, service_role;

-- The winning insert consumes the grant. It cannot be renewed, even on timeout.
-- The actor is bound by the digest. Losing an admin must not release a live job.
CREATE TABLE advertising_observation_private.reservations (
 check_id uuid PRIMARY KEY REFERENCES advertising_link_safety_private.jobs(id) ON DELETE CASCADE,
 reservation_id uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
 binding bytea NOT NULL CHECK (octet_length(binding) = 32),
 issued_at timestamptz NOT NULL,
 expires_at timestamptz NOT NULL,
 CHECK (isfinite(issued_at) AND isfinite(expires_at) AND expires_at > issued_at
        AND expires_at <= issued_at + interval '60 seconds')
);
ALTER TABLE advertising_observation_private.reservations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON advertising_observation_private.reservations FROM PUBLIC, anon, authenticated, service_role;

-- Rebuild the transient payload on every call. p_configured comes from the
-- trusted service, never from a browser or a worker. No URL parameter.
CREATE FUNCTION advertising_observation_private.evidence(
 p_actor_user_id uuid, p_identity_id uuid, p_review_id uuid, p_review_version uuid,
 p_draft_revision uuid, p_check_id uuid, p_configured boolean)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY INVOKER
SET search_path = pg_catalog SET lock_timeout = '2s' AS $evidence$
DECLARE
 r advertising_review_private.reviews%ROWTYPE;
 j advertising_link_safety_private.jobs%ROWTYPE;
 target text; fingerprint text; latest jsonb; n bigint;
BEGIN
 IF p_configured IS NOT TRUE OR current_setting('transaction_isolation') <> 'read committed'
    OR NOT advertising_drafts_private.valid_id(p_review_version)
    OR NOT advertising_drafts_private.valid_id(p_draft_revision)
    OR NOT advertising_drafts_private.valid_id(p_check_id) THEN RETURN NULL; END IF;
 -- Existing service, admin, active identity, owner, draft and review locks first.
 r := advertising_link_safety_private.authorize(p_actor_user_id,p_identity_id,'admin',p_review_id);
 IF r.version IS DISTINCT FROM p_review_version OR r.draft_revision IS DISTINCT FROM p_draft_revision
    OR r.status IS DISTINCT FROM 'approved' OR advertising_review_private.is_current(r) IS NOT TRUE
 THEN RETURN NULL; END IF;
 SELECT d.fields::jsonb->'fields'->>'destinationUrl' INTO target
 FROM advertising_drafts_private.drafts d
 WHERE d.user_id=r.user_id AND d.identity_id=r.identity_id AND d.revision=r.draft_revision;
 IF target IS NULL OR target='' THEN RETURN NULL; END IF;
 fingerprint := encode(sha256(convert_to(target,'UTF8')),'hex');
 -- Share the URL lock with existing claim/finish. Never look past a newer
 -- result, including a failed job or a cache hit, to find an older clean one.
 PERFORM pg_advisory_xact_lock(hashtextextended(
   'advertising-link-safety-url:'||fingerprint||':web-risk-lookup-v1',0));
 latest := public.read_advertising_link_safety_v1(
   p_actor_user_id,p_identity_id,'admin',p_review_id,p_review_version);
 IF latest#>>'{check,id}' IS DISTINCT FROM p_check_id::text THEN RETURN NULL; END IF;
 SELECT * INTO j FROM advertising_link_safety_private.jobs
 WHERE id=p_check_id AND review_id=r.id AND draft_revision=r.draft_revision
   AND snapshot_sha256=r.snapshot_sha256 AND destination_sha256=fingerprint
   AND policy_version='web-risk-lookup-v1' FOR SHARE;
 IF NOT FOUND OR j.source<>'lookup' OR j.state<>'completed' OR j.cached_threat IS NOT NULL
    OR advertising_link_safety_private.result_ok(j.result) IS NOT TRUE
    OR j.result->>'verdict' IS DISTINCT FROM 'no_known_threats'
    OR latest->'check' IS DISTINCT FROM advertising_link_safety_private.job_projection(j)
 THEN RETURN NULL; END IF;
 n := floor(extract(epoch FROM clock_timestamp())*1000)::bigint;
 IF j.finished_at IS NULL OR j.finished_at>n OR (j.result->>'checkedAt')::bigint>n
    OR (j.result->>'expiresAt')::bigint<=n THEN RETURN NULL; END IF;
 -- UUID ordering breaks ties for display, but does not prove which job
 -- was actually later. Reject ambiguous timestamps for this exact review.
 IF EXISTS (
   SELECT 1 FROM advertising_link_safety_private.jobs sibling
   WHERE sibling.review_id=j.review_id AND sibling.draft_revision=j.draft_revision
    AND sibling.snapshot_sha256=j.snapshot_sha256 AND sibling.destination_sha256=fingerprint
    AND sibling.policy_version=j.policy_version AND sibling.created_at=j.created_at AND sibling.id<>j.id
 ) THEN RETURN NULL; END IF;
 -- Other reviews of this URL may hold a current warning, even after an edit.
 IF EXISTS (
   SELECT 1 FROM advertising_link_safety_private.jobs x
   WHERE x.destination_sha256=fingerprint AND x.policy_version=j.policy_version AND
   (x.state='running' OR (x.cached_threat->>'expiresAt')::bigint>n OR
    (x.result->>'verdict'='threat_detected' AND (x.result->>'expiresAt')::bigint>n))
 ) THEN RETURN NULL; END IF;
 RETURN jsonb_build_object('policy','ad-destination-v1','redirects','[]'::jsonb,
   'saved',jsonb_build_object('reviewId',r.id,'reviewVersion',r.version,
      'draftRevision',r.draft_revision,'destinationUrl',target),
   'checkedDestinationUrl',target,'lookup',latest||jsonb_build_object('configured',p_configured));
EXCEPTION WHEN insufficient_privilege OR invalid_parameter_value OR SQLSTATE 'PT409' THEN RETURN NULL;
END;
$evidence$;

CREATE FUNCTION advertising_observation_private.binding(p_user uuid,p_identity uuid,p_payload jsonb)
RETURNS bytea LANGUAGE sql IMMUTABLE STRICT SECURITY INVOKER SET search_path = pg_catalog AS $binding$
 SELECT sha256(convert_to(jsonb_build_array(p_user,p_identity,p_payload)::text,'UTF8'))
$binding$;

CREATE FUNCTION advertising_observation_private.project(
 p_payload jsonb,p_row advertising_observation_private.reservations)
RETURNS jsonb LANGUAGE sql VOLATILE STRICT SECURITY INVOKER SET search_path = pg_catalog AS $project$
 SELECT CASE WHEN p_row.issued_at<=clock_timestamp() AND p_row.expires_at>clock_timestamp()
   AND floor(extract(epoch FROM p_row.expires_at)*1000)<=(p_payload#>>'{lookup,check,result,expiresAt}')::bigint
 THEN p_payload || jsonb_build_object('reservationId',p_row.reservation_id,
   'issuedAt',floor(extract(epoch FROM p_row.issued_at)*1000)::bigint,
   'expiresAt',floor(extract(epoch FROM p_row.expires_at)*1000)::bigint) END
$project$;

CREATE FUNCTION advertising_observation_private.take(
 p_actor_user_id uuid, p_identity_id uuid, p_review_id uuid, p_review_version uuid,
 p_draft_revision uuid, p_check_id uuid, p_configured boolean)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY INVOKER
SET search_path = pg_catalog SET lock_timeout = '2s' AS $take$
DECLARE
 payload jsonb; started timestamptz; deadline timestamptz;
 entry advertising_observation_private.reservations%ROWTYPE;
BEGIN
 payload := advertising_observation_private.evidence(p_actor_user_id,p_identity_id,
   p_review_id,p_review_version,p_draft_revision,p_check_id,p_configured);
 IF payload IS NULL THEN RETURN NULL; END IF;
 started := date_trunc('milliseconds',clock_timestamp());
 deadline := least(started+interval '60 seconds',
   to_timestamp((payload#>>'{lookup,check,result,expiresAt}')::numeric/1000));
 IF deadline<=started THEN RETURN NULL; END IF;
 INSERT INTO advertising_observation_private.reservations(check_id,binding,issued_at,expires_at)
 VALUES(p_check_id,advertising_observation_private.binding(p_actor_user_id,p_identity_id,payload),started,deadline)
 ON CONFLICT (check_id) DO NOTHING RETURNING * INTO entry;
 IF NOT FOUND THEN RETURN NULL; END IF;
 RETURN advertising_observation_private.project(payload,entry);
END;
$take$;

-- Re-check only. Missing or unknown reservation IDs can never acquire a grant.
CREATE FUNCTION advertising_observation_private.read(
 p_actor_user_id uuid, p_identity_id uuid, p_review_id uuid, p_review_version uuid,
 p_draft_revision uuid, p_check_id uuid, p_reservation_id uuid, p_configured boolean)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY INVOKER
SET search_path = pg_catalog SET lock_timeout = '2s' AS $read$
DECLARE payload jsonb; entry advertising_observation_private.reservations%ROWTYPE;
BEGIN
 IF NOT advertising_drafts_private.valid_id(p_reservation_id) THEN RETURN NULL; END IF;
 payload := advertising_observation_private.evidence(p_actor_user_id,p_identity_id,
   p_review_id,p_review_version,p_draft_revision,p_check_id,p_configured);
 IF payload IS NULL THEN RETURN NULL; END IF;
 SELECT * INTO entry FROM advertising_observation_private.reservations
 WHERE check_id=p_check_id AND reservation_id=p_reservation_id
   AND binding=advertising_observation_private.binding(p_actor_user_id,p_identity_id,payload)
 FOR SHARE;
 IF NOT FOUND THEN RETURN NULL; END IF;
 RETURN advertising_observation_private.project(payload,entry);
END;
$read$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA advertising_observation_private FROM PUBLIC, anon, authenticated, service_role;
