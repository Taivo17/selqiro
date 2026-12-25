-- Only inside the guarded local fixture transaction, with jobs already locked.
-- A single policy is accepted by the direct claim and the synthetic issuer.
-- Never attach the window to the job or to the daily counter by a foreign key.
LOCK TABLE advertising_observation_private.fixture_redirect IN SHARE ROW EXCLUSIVE MODE;
CREATE TABLE advertising_observation_private.lookup_window (
 destination_sha256 text PRIMARY KEY CHECK (destination_sha256 ~ '^[0-9a-f]{64}$'),
 retry_at bigint NOT NULL CHECK (retry_at BETWEEN 1 AND 8640000000000000),
 pending bytea CHECK (octet_length(pending)=32),
 started_at bigint CHECK (started_at IS NULL OR (started_at>=0 AND started_at<retry_at AND pending IS NOT NULL)),
 -- Retain the binding only for a one-way correction during the same minute.
 -- No raw identifiers, result details or new authorization.
 clear_key bytea CHECK (clear_key IS NULL OR (octet_length(clear_key)=32 AND pending IS NULL AND started_at IS NULL))
);
ALTER TABLE advertising_observation_private.lookup_window ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON advertising_observation_private.lookup_window FROM PUBLIC, anon, authenticated, service_role;

-- Include the previous UTC day if it overlaps the last minute. A cache entry
-- never extends the original lookup, even when created during installation.
INSERT INTO advertising_observation_private.lookup_window(destination_sha256,retry_at)
 SELECT destination_sha256,max(created_at)+60000
 FROM advertising_link_safety_private.jobs
 WHERE source='lookup' AND created_at>floor(extract(epoch FROM statement_timestamp())*1000)::bigint-60000
 GROUP BY destination_sha256;

-- This executes in the existing account hook before the dispatch receipt.
-- An active window raises inside the same transaction as both counter writes.
CREATE FUNCTION advertising_observation_private.take_window(target text, binding bytea)
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $fn$
DECLARE n bigint := floor(extract(epoch FROM clock_timestamp())*1000)::bigint;
BEGIN
 DELETE FROM advertising_observation_private.lookup_window WHERE retry_at<=n;
 INSERT INTO advertising_observation_private.lookup_window(destination_sha256,retry_at,pending)
 VALUES(target,n+60000,binding) ON CONFLICT(destination_sha256) DO NOTHING;
 IF NOT FOUND THEN RAISE EXCEPTION 'LOOKUP_URL_LIMIT' USING ERRCODE='P2060'; END IF;
END;
$fn$;
REVOKE ALL ON FUNCTION advertising_observation_private.take_window(text,bytea)
 FROM PUBLIC, anon, authenticated, service_role;

-- The check token permits one settlement even if its parent is deleted while
-- the provider is working. It cannot grant an HTTP connection by itself.
CREATE FUNCTION advertising_observation_private.pending_key(parent_id uuid, check_id uuid)
RETURNS bytea LANGUAGE sql IMMUTABLE STRICT SECURITY INVOKER SET search_path=pg_catalog AS $fn$
 SELECT sha256(uuid_send(parent_id)||uuid_send(check_id));
$fn$;
REVOKE ALL ON FUNCTION advertising_observation_private.pending_key(uuid,uuid)
 FROM PUBLIC, anon, authenticated, service_role;
