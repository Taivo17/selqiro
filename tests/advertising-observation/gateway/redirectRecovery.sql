-- Only the original route uses the disposable TLS origin. The second route
-- has a synthetic witness for recovery tests only. There
-- is no URL input, persisted Location header or public authorization receipt.
ALTER TABLE advertising_observation_private.fixture_redirect
 ADD COLUMN observed_at bigint, ADD COLUMN response_status integer, ADD COLUMN witness bytea,
 ADD CHECK (num_nonnulls(observed_at,response_status,witness)=0 OR
   (num_nonnulls(observed_at,response_status,witness)=3 AND observed_at>0 AND
    observed_at<=created_at AND response_status=302 AND octet_length(witness)=32));
ALTER TABLE advertising_observation_private.destination_hold
 ADD COLUMN warning_until bigint NOT NULL DEFAULT 0 CHECK (warning_until BETWEEN 0 AND 8640000000000000),
 ADD COLUMN observed_at bigint, ADD COLUMN response_status integer, ADD COLUMN witness bytea,
 ADD CHECK (num_nonnulls(observed_at,response_status,witness)=0 OR
   (num_nonnulls(observed_at,response_status,witness)=3 AND observed_at>0 AND
    response_status=302 AND octet_length(witness)=32));

CREATE FUNCTION advertising_observation_private.route_seal(
 parent_binding bytea,hop uuid,seen bigint,status integer,target text)
RETURNS bytea LANGUAGE sql IMMUTABLE STRICT SECURITY INVOKER SET search_path=pg_catalog AS $fn$
 SELECT sha256(parent_binding||uuid_send(hop)||int8send(seen)||int4send(status)||convert_to(target,'UTF8'));
$fn$;
CREATE FUNCTION advertising_observation_private.recheck_key(id uuid)
RETURNS bytea LANGUAGE sql IMMUTABLE STRICT SECURITY INVOKER SET search_path=pg_catalog AS $fn$
 SELECT sha256(convert_to('redirect-recheck-v1','UTF8')||uuid_send(id));
$fn$;
REVOKE ALL ON FUNCTION advertising_observation_private.route_seal(bytea,uuid,bigint,integer,text),
 advertising_observation_private.recheck_key(uuid) FROM PUBLIC,anon,authenticated,service_role;

-- This is a fixed map, never a destination selected by a caller. The
-- second route cannot issue a socket grant or create a live observation.
CREATE FUNCTION advertising_observation_private.recovery_target(origin_hash text)
RETURNS text LANGUAGE sql IMMUTABLE STRICT SECURITY INVOKER SET search_path=pg_catalog AS $fn$
 SELECT CASE origin_hash WHEN '__SOURCE__' THEN '__TARGET__'
                         WHEN '__OTHER_SOURCE__' THEN '__OTHER_TARGET__' END;
$fn$;
REVOKE ALL ON FUNCTION advertising_observation_private.recovery_target(text)
 FROM PUBLIC,anon,authenticated,service_role;

-- One rule across all ads for this exact destination. Even after a
-- warning expires, a check started before its expiry cannot discharge it.
CREATE FUNCTION advertising_observation_private.warning_until(target text)
RETURNS bigint LANGUAGE sql STABLE STRICT SECURITY INVOKER SET search_path=pg_catalog AS $fn$
 SELECT greatest(0,(SELECT h.warning_until FROM advertising_observation_private.destination_hold h
                    WHERE h.destination_sha256=target),
   max(greatest((j.cached_threat->>'expiresAt')::bigint,
     CASE WHEN j.result->>'verdict'='threat_detected' THEN (j.result->>'expiresAt')::bigint END)))
 FROM advertising_link_safety_private.jobs j
 WHERE j.destination_sha256=target AND j.policy_version='web-risk-lookup-v1';
$fn$;
REVOKE ALL ON FUNCTION advertising_observation_private.warning_until(text)
 FROM PUBLIC,anon,authenticated,service_role;

-- Keep only the longest overlapping warning on the existing hold. A job
-- or its ad can be deleted without restoring an earlier clean result.
-- Rotate an outstanding temporary ticket so its late reply cannot erase it.
CREATE FUNCTION advertising_observation_private.keep_warning()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $fn$
DECLARE until_ms bigint:=advertising_observation_private.warning_until(NEW.destination_sha256);
BEGIN
 UPDATE advertising_observation_private.destination_hold h
 SET warning_until=until_ms,recover_after=greatest(h.recover_after,until_ms),
     ticket=CASE WHEN h.ticket IS NOT NULL THEN sha256(uuid_send(gen_random_uuid())) END
 WHERE h.destination_sha256=NEW.destination_sha256 AND h.warning_until<until_ms;
 RETURN NULL;
END;
$fn$;
REVOKE ALL ON FUNCTION advertising_observation_private.keep_warning() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER keep_shared_warning AFTER INSERT OR UPDATE OF result,cached_threat
 ON advertising_link_safety_private.jobs FOR EACH ROW
 WHEN (NEW.cached_threat IS NOT NULL OR NEW.result->>'verdict'='threat_detected')
 EXECUTE FUNCTION advertising_observation_private.keep_warning();

-- The ordinary lease may already be gone. The issuer must prove the same
-- still-current source and admin context again under the usual review locks.
CREATE FUNCTION public.observation_redirect_source(
 actor uuid,ident uuid,review uuid,expected uuid,revision uuid,source_id uuid,hop uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog
 SET lock_timeout='2s' SET statement_timeout='10s' AS $fn$
DECLARE payload jsonb; n bigint; target_hash text;
BEGIN
 payload:=advertising_observation_private.evidence(actor,ident,review,expected,revision,source_id,
   coalesce(current_setting('fixture.lookup_enabled',true),'on')='on');
 target_hash:=advertising_observation_private.recovery_target(
   encode(sha256(convert_to(payload->>'checkedDestinationUrl','UTF8')),'hex'));
 IF target_hash IS NULL THEN RETURN false; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(
   'advertising-link-safety-url:'||target_hash||':web-risk-lookup-v1',0));
 n:=floor(extract(epoch FROM clock_timestamp())*1000)::bigint;
 IF (payload#>>'{lookup,check,result,expiresAt}')::bigint<=n THEN RETURN false; END IF;
 RETURN EXISTS (
   SELECT 1 FROM advertising_observation_private.destination_hold h
   WHERE h.destination_sha256=target_hash AND h.response_status=302
    AND h.case_source=source_id AND h.case_hop=hop
    AND h.observed_at<=n AND h.observed_at>n-__TRACE_MS__
    AND h.witness=advertising_observation_private.route_seal(
      advertising_observation_private.binding(actor,ident,payload),hop,
      h.observed_at,h.response_status,h.destination_sha256)
   FOR UPDATE
 );
END;
$fn$;
REVOKE ALL ON FUNCTION public.observation_redirect_source(uuid,uuid,uuid,uuid,uuid,uuid,uuid)
 FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.observation_redirect_source(uuid,uuid,uuid,uuid,uuid,uuid,uuid)
 TO service_role;

-- Only the trusted issuer writes these transient receipts. Never create a
-- fictitious direct ad, navigation grant, or reusable clean lookup cache.
CREATE TABLE advertising_observation_private.fixture_recheck (
 check_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 destination_sha256 text NOT NULL REFERENCES advertising_observation_private.destination_hold(destination_sha256)
   ON DELETE CASCADE CHECK (destination_sha256 IN ('__TARGET__','__OTHER_TARGET__')),
 request_key bytea UNIQUE NOT NULL CHECK(octet_length(request_key)=32),
 actor_user_id uuid,
 created_at bigint NOT NULL CHECK (created_at>0),
 started_at bigint, finished_at bigint, expires_at bigint,
 state text NOT NULL DEFAULT 'reserved' CHECK (state IN ('reserved','running','failed','threat','clear','interrupted')),
 CHECK ((state='reserved')=(started_at IS NULL)),
 CHECK ((state IN ('reserved','running'))=(finished_at IS NULL)),
 CHECK ((state IN ('clear','threat'))=(expires_at IS NOT NULL)),
 CHECK (started_at>=created_at AND finished_at>=started_at AND expires_at>finished_at),
 CHECK (actor_user_id IS NULL OR state='reserved')
);
ALTER TABLE advertising_observation_private.fixture_recheck ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON advertising_observation_private.fixture_recheck FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER fixture_recheck_charge AFTER INSERT ON advertising_observation_private.fixture_recheck
 FOR EACH ROW EXECUTE FUNCTION advertising_link_safety_private.charge_lookup();
CREATE TRIGGER z_account_charge AFTER INSERT ON advertising_observation_private.fixture_recheck
 FOR EACH ROW EXECUTE FUNCTION advertising_observation_private.charge_account();
