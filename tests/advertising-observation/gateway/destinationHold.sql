-- Installed only inside redirectBudget's guarded disposable DB transaction.
-- One fixed policy. No parent FK, account identifier, raw URL or TTL.
CREATE TABLE advertising_observation_private.destination_hold (
 destination_sha256 text PRIMARY KEY CHECK (destination_sha256 ~ '^[0-9a-f]{64}$'),
 ticket bytea CHECK (octet_length(ticket)=32),
 recovery bytea CHECK (octet_length(recovery)=32),
 written_in xid8 CHECK (written_in IS NULL OR recovery IS NOT NULL),
 recover_after bigint NOT NULL CHECK (recover_after>0),
 CHECK ((ticket IS NULL) <> (recovery IS NULL))
);
ALTER TABLE advertising_observation_private.destination_hold ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON advertising_observation_private.destination_hold FROM PUBLIC,anon,authenticated,service_role;

-- Both normal settlement and a separately charged recovery retire old
-- evidence under the same URL lock. A skipped row must abort the transition.
CREATE FUNCTION advertising_observation_private.retire_clear(target text)
RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $fn$
BEGIN
 UPDATE advertising_link_safety_private.jobs SET state='stale',result=NULL,error='stale'
 WHERE destination_sha256=target AND policy_version='web-risk-lookup-v1'
   AND state='completed' AND result->>'verdict'='no_known_threats';
 UPDATE advertising_observation_private.fixture_redirect SET is_clear=false,revoked=true
 WHERE destination_sha256=target AND (is_clear OR NOT revoked);
 RETURN NOT EXISTS (
   SELECT 1 FROM advertising_link_safety_private.jobs WHERE destination_sha256=target
    AND policy_version='web-risk-lookup-v1' AND state='completed' AND result->>'verdict'='no_known_threats'
 ) AND NOT EXISTS (
   SELECT 1 FROM advertising_observation_private.fixture_redirect
   WHERE destination_sha256=target AND (is_clear OR NOT revoked)
 );
END;
$fn$;

-- Keep the underlying projection unchanged. Observation evidence compares the
-- authorized read below with the original job, so a held lease fails too.
CREATE FUNCTION advertising_observation_private.mask_held(job jsonb)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY INVOKER SET search_path=pg_catalog AS $fn$
BEGIN
 IF job#>>'{result,verdict}'='no_known_threats' AND NOT EXISTS (
   SELECT 1 FROM advertising_link_safety_private.jobs j
   WHERE j.id=(job->>'id')::uuid AND j.state='completed' AND j.result=job->'result'
     AND NOT EXISTS (SELECT 1 FROM advertising_observation_private.destination_hold h
                      WHERE h.destination_sha256=j.destination_sha256)
 ) THEN
   RETURN job || jsonb_build_object('state','stale','error','stale','result',NULL,'retryAt',NULL);
 END IF;
 RETURN job;
END;
$fn$;
REVOKE ALL ON FUNCTION advertising_observation_private.retire_clear(text),
 advertising_observation_private.mask_held(jsonb) FROM PUBLIC,anon,authenticated,service_role;

-- Retain the original permission, review and idempotency checks. There is
-- no second public path to an unmasked read or finish replay.
ALTER FUNCTION public.read_advertising_link_safety_v1(uuid,uuid,text,uuid,uuid)
 SET SCHEMA advertising_link_safety_private;
ALTER FUNCTION public.finish_advertising_link_safety_v1(uuid,uuid,text,uuid,uuid,uuid,jsonb,text,integer)
 SET SCHEMA advertising_link_safety_private;
REVOKE ALL ON FUNCTION advertising_link_safety_private.read_advertising_link_safety_v1(uuid,uuid,text,uuid,uuid),
 advertising_link_safety_private.finish_advertising_link_safety_v1(uuid,uuid,text,uuid,uuid,uuid,jsonb,text,integer)
 FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION public.read_advertising_link_safety_v1(
 p_actor_user_id uuid,p_identity_id uuid,p_actor_mode text,p_review_id uuid,p_expected_version uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog
 SET lock_timeout='2s' SET statement_timeout='10s' AS $fn$
DECLARE answer jsonb;
BEGIN
 IF current_setting('transaction_isolation')<>'read committed'
 THEN RAISE EXCEPTION 'AD_LINK_SAFETY_UNAVAILABLE' USING ERRCODE='55000'; END IF;
 answer:=advertising_link_safety_private.read_advertising_link_safety_v1($1,$2,$3,$4,$5);
 RETURN jsonb_set(answer,'{check}',advertising_observation_private.mask_held(answer->'check'));
END;
$fn$;
CREATE FUNCTION public.finish_advertising_link_safety_v1(
 p_actor_user_id uuid,p_identity_id uuid,p_actor_mode text,p_review_id uuid,p_expected_version uuid,
 p_job_id uuid,p_result jsonb,p_error text,p_retry_after_ms integer DEFAULT 60000)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog
 SET lock_timeout='2s' SET statement_timeout='10s' AS $fn$
DECLARE answer jsonb;
BEGIN
 IF current_setting('transaction_isolation')<>'read committed'
 THEN RAISE EXCEPTION 'AD_LINK_SAFETY_UNAVAILABLE' USING ERRCODE='55000'; END IF;
 answer:=advertising_link_safety_private.finish_advertising_link_safety_v1($1,$2,$3,$4,$5,$6,$7,$8,$9);
 -- Bind the first clean completion to its top-level transaction. A replay
 -- must not let a caller manufacture a separate read in that same transaction.
 IF answer#>>'{result,verdict}'='no_known_threats' THEN
   UPDATE advertising_observation_private.destination_hold h SET written_in=pg_current_xact_id()
   FROM advertising_link_safety_private.jobs j WHERE j.id=p_job_id AND h.destination_sha256=j.destination_sha256
     AND h.recovery=sha256(uuid_send(p_job_id)) AND h.written_in IS NULL;
 END IF;
 RETURN advertising_observation_private.mask_held(answer);
END;
$fn$;
REVOKE ALL ON FUNCTION public.read_advertising_link_safety_v1(uuid,uuid,text,uuid,uuid),
 public.finish_advertising_link_safety_v1(uuid,uuid,text,uuid,uuid,uuid,jsonb,text,integer)
 FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.read_advertising_link_safety_v1(uuid,uuid,text,uuid,uuid),
 public.finish_advertising_link_safety_v1(uuid,uuid,text,uuid,uuid,uuid,jsonb,text,integer)
 TO service_role;
