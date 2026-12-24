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

-- An admission is spent even if the review, job or reservation later disappears.
-- No foreign keys, raw account identifiers, hosts, paths or query strings.
CREATE TABLE advertising_observation_private.usage_events (
 check_key bytea PRIMARY KEY CHECK (octet_length(check_key)=32),
 owner_key bytea NOT NULL CHECK (octet_length(owner_key)=32),
 host_key bytea NOT NULL CHECK (octet_length(host_key)=32),
 issued_at timestamptz NOT NULL CHECK (isfinite(issued_at))
);
CREATE TABLE advertising_observation_private.clock_state (
 singleton boolean PRIMARY KEY CHECK (singleton),
 salt uuid NOT NULL DEFAULT gen_random_uuid(),
 last_issued_at timestamptz,
 event_count integer NOT NULL CHECK (event_count BETWEEN 0 AND 200),
 CHECK ((event_count=0 AND last_issued_at IS NULL)
    OR (event_count>0 AND last_issued_at IS NOT NULL AND isfinite(last_issued_at)))
);
INSERT INTO advertising_observation_private.clock_state(singleton,event_count) VALUES(true,0);
ALTER TABLE advertising_observation_private.usage_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE advertising_observation_private.clock_state ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON advertising_observation_private.usage_events, advertising_observation_private.clock_state
 FROM PUBLIC, anon, authenticated, service_role;

-- Bound the bucket to one DNS host, never to the full URL or a caller's label.
-- Only ASCII authorities (including A-labels) can be canonicalized here.
-- Exact target validation by reviewDestinationTarget is still required before I/O.
CREATE FUNCTION advertising_observation_private.quota_host(p_target text)
RETURNS text LANGUAGE plpgsql IMMUTABLE STRICT SECURITY INVOKER SET search_path = pg_catalog AS $host$
DECLARE authority text; host text; label text;
BEGIN
 IF lower(left(p_target,8) COLLATE "C") <> 'https://' OR length(p_target)>2048
    OR p_target COLLATE "C" ~ '[[:cntrl:][:space:]]' OR strpos(p_target,chr(92))>0
 THEN RETURN NULL; END IF;
 authority := substring(substr(p_target,9) COLLATE "C" FROM '^[^/?#]+');
 IF authority IS NULL OR authority COLLATE "C" !~ '^[A-Za-z0-9.-]+(:443)?$' THEN RETURN NULL; END IF;
 host := lower(split_part(authority,':',1) COLLATE "C");
 IF length(host)>253 OR host COLLATE "C" !~ '[.]([a-z]{2,63}|xn--[a-z0-9-]{2,59})$'
    OR host COLLATE "C" ~ '[.](localhost|local|internal|lan|home|test|invalid|onion|arpa)$'
 THEN RETURN NULL; END IF;
 FOREACH label IN ARRAY string_to_array(host,'.') LOOP
   IF length(label) NOT BETWEEN 1 AND 63 OR left(label,1)='-' OR right(label,1)='-'
   THEN RETURN NULL; END IF;
 END LOOP;
 RETURN host;
END;
$host$;

CREATE FUNCTION advertising_observation_private.usage_key(p_salt uuid,p_kind text,p_value text)
RETURNS bytea LANGUAGE sql IMMUTABLE STRICT SECURITY INVOKER SET search_path = pg_catalog AS $key$
 SELECT sha256(uuid_send(p_salt)||convert_to(p_kind||':'||p_value,'UTF8'))
$key$;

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
 payload jsonb; started timestamptz; deadline timestamptz; cutoff timestamptz;
 entry advertising_observation_private.reservations%ROWTYPE;
 guard advertising_observation_private.clock_state%ROWTYPE;
 advertiser uuid; host text; owner_bucket bytea; host_bucket bytea; job_bucket bytea;
 usage record; projected jsonb;
BEGIN
 payload := advertising_observation_private.evidence(p_actor_user_id,p_identity_id,
   p_review_id,p_review_version,p_draft_revision,p_check_id,p_configured);
 IF payload IS NULL THEN RETURN NULL; END IF;
 -- evidence() retains the review lock. Count the advertiser across all profiles
 -- and administrators. No budget key is supplied by the worker or browser.
 SELECT user_id INTO advertiser FROM advertising_review_private.reviews WHERE id=p_review_id;
 host := advertising_observation_private.quota_host(payload->>'checkedDestinationUrl');
 IF advertiser IS NULL OR host IS NULL THEN RETURN NULL; END IF;

 -- Serialize *all* scopes last. Use fresh statements and the post-wait clock
 -- under READ COMMITTED. No network operation is part of this transaction.
 SELECT * INTO guard FROM advertising_observation_private.clock_state WHERE singleton FOR UPDATE;
 IF NOT FOUND THEN RETURN NULL; END IF;
 started := date_trunc('milliseconds',clock_timestamp());
 deadline := least(started+interval '60 seconds',
   to_timestamp((payload#>>'{lookup,check,result,expiresAt}')::numeric/1000));
 IF deadline<=started OR guard.last_issued_at>started THEN RETURN NULL; END IF;
 cutoff := started-interval '24 hours';
 owner_bucket := advertising_observation_private.usage_key(guard.salt,'owner',advertiser::text);
 host_bucket := advertising_observation_private.usage_key(guard.salt,'host',host);
 job_bucket := advertising_observation_private.usage_key(guard.salt,'check',p_check_id::text);

 -- One bounded scan of at most 200 receipts. Keep the high-water mark and
 -- physical count consistent even when older entries have just aged out.
 SELECT count(*) AS stored, max(issued_at) AS latest,
   count(*) FILTER (WHERE issued_at>cutoff) AS total_day,
   count(*) FILTER (WHERE issued_at>started-interval '60 seconds') AS total_minute,
   count(*) FILTER (WHERE owner_key=owner_bucket AND issued_at>cutoff) AS owner_day,
   max(issued_at) FILTER (WHERE owner_key=owner_bucket) AS last_owner,
   count(*) FILTER (WHERE host_key=host_bucket AND issued_at>cutoff) AS host_day,
   max(issued_at) FILTER (WHERE host_key=host_bucket) AS last_host,
   count(*) FILTER (WHERE check_key=job_bucket AND issued_at>cutoff) AS repeats
 INTO usage FROM advertising_observation_private.usage_events;
 IF usage.stored<>guard.event_count OR usage.latest IS DISTINCT FROM guard.last_issued_at
    OR usage.repeats>0 OR usage.total_day>=200 OR usage.total_minute>=10
    OR usage.owner_day>=10 OR usage.last_owner>started-interval '60 seconds'
    OR usage.host_day>=20 OR usage.last_host>started-interval '5 minutes'
 THEN RETURN NULL; END IF;

 INSERT INTO advertising_observation_private.reservations(check_id,binding,issued_at,expires_at)
 VALUES(p_check_id,advertising_observation_private.binding(p_actor_user_id,p_identity_id,payload),started,deadline)
 ON CONFLICT (check_id) DO NOTHING RETURNING * INTO entry;
 IF NOT FOUND THEN RETURN NULL; END IF;

 -- A denial never spends a slot. An error rolls back all three writes.
 DELETE FROM advertising_observation_private.usage_events WHERE issued_at<=cutoff;
 INSERT INTO advertising_observation_private.usage_events(check_key,owner_key,host_key,issued_at)
 VALUES(job_bucket,owner_bucket,host_bucket,started);
 UPDATE advertising_observation_private.clock_state
 SET last_issued_at=started, event_count=usage.total_day+1 WHERE singleton;
 -- Require the actual charge before returning a URL, even if a future
 -- trigger suppresses a write without raising a database error.
 IF NOT FOUND OR NOT EXISTS (
   SELECT 1 FROM advertising_observation_private.clock_state c
   JOIN advertising_observation_private.usage_events e ON e.check_key=job_bucket
   WHERE c.singleton AND c.salt=guard.salt AND c.last_issued_at=started
    AND c.event_count=usage.total_day+1
    AND c.event_count=(SELECT count(*) FROM advertising_observation_private.usage_events)
    AND e.issued_at=started AND e.owner_key=owner_bucket AND e.host_key=host_bucket
 ) THEN RAISE EXCEPTION 'AD_OBSERVATION_UNAVAILABLE' USING ERRCODE='55000'; END IF;
 -- Expiry can occur during the writes. No response was handed out yet:
 -- abort this transaction, unlike losing the response after a confirmed commit.
 projected := advertising_observation_private.project(payload,entry);
 IF projected IS NULL OR entry.issued_at<>started OR entry.expires_at<>deadline
 THEN RAISE EXCEPTION 'AD_OBSERVATION_UNAVAILABLE' USING ERRCODE='55000'; END IF;
 RETURN projected;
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
 -- Renewal is impossible. A read needs its original receipt and does not
 -- consume another slot, even when every applicable window is full.
 IF NOT EXISTS (
   SELECT 1 FROM advertising_observation_private.clock_state g
   JOIN advertising_observation_private.usage_events e
    ON e.check_key=advertising_observation_private.usage_key(g.salt,'check',p_check_id::text)
   WHERE g.singleton AND e.issued_at=entry.issued_at AND g.last_issued_at>=entry.issued_at
     AND g.last_issued_at<=clock_timestamp()
     AND g.event_count=(SELECT count(*) FROM advertising_observation_private.usage_events)
 ) THEN RETURN NULL; END IF;
 RETURN advertising_observation_private.project(payload,entry);
END;
$read$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA advertising_observation_private FROM PUBLIC, anon, authenticated, service_role;
