-- Only for the disposable native test, inside redirectBudget()'s transaction.
-- The signed release and its lookup-only authorization path remain unchanged.
DO $guard$
BEGIN
 -- Retain the original loopback fixture. A missing inet address alone
 -- must never qualify a session as the private, socket-only fixture.
 IF (inet_server_addr() = inet '127.0.0.1' OR (
       inet_server_addr() IS NULL AND inet_client_addr() IS NULL
       AND current_setting('listen_addresses')=''
       AND current_setting('port')='5432'
       AND current_setting('unix_socket_permissions')='0700'
       AND current_setting('unix_socket_directories') ~ '^/tmp/selqiro-advertising-fixture-[a-zA-Z0-9]{6}$'
       AND current_setting('data_directory')=current_setting('unix_socket_directories')||'/data'
    )) IS NOT TRUE
    OR current_setting('data_directory') !~ '/selqiro-advertising-fixture-[a-zA-Z0-9]+/data$'
    OR current_setting('transaction_isolation') <> 'read committed'
 THEN RAISE EXCEPTION 'disposable_fixture_required'; END IF;
END;
$guard$;

LOCK TABLE advertising_link_safety_private.jobs,
           advertising_link_safety_private.lookup_budget IN SHARE ROW EXCLUSIVE MODE;

-- No account, profile, review or destination identifiers. No cascading deletes.
-- A fresh salt and empty buckets replace the old set on the first new UTC charge.
CREATE TABLE advertising_observation_private.account_day (
 singleton boolean PRIMARY KEY CHECK (singleton),
 utc_day date NOT NULL CHECK (isfinite(utc_day)),
 salt uuid NOT NULL DEFAULT gen_random_uuid(),
 receipt bytea CHECK (octet_length(receipt)=32)
);
CREATE TABLE advertising_observation_private.account_usage (
 bucket bytea PRIMARY KEY CHECK (octet_length(bucket)=32),
 used integer NOT NULL CHECK (used BETWEEN 1 AND 20)
);
ALTER TABLE advertising_observation_private.account_day ENABLE ROW LEVEL SECURITY;
ALTER TABLE advertising_observation_private.account_usage ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON advertising_observation_private.account_day, advertising_observation_private.account_usage
 FROM PUBLIC, anon, authenticated, service_role;

-- A missing attribution cannot be reconstructed from the global total.
-- Refuse an ambiguous installation instead of silently giving capacity back.
DO $seed$
DECLARE
 d date := (clock_timestamp() AT TIME ZONE 'UTC')::date;
 start_ms bigint := (d - DATE '1970-01-01')::bigint * 86400000;
 seed uuid;
BEGIN
 INSERT INTO advertising_observation_private.account_day(singleton,utc_day)
 VALUES(true,d) RETURNING salt INTO seed;
 INSERT INTO advertising_observation_private.account_usage(bucket,used)
 SELECT advertising_observation_private.usage_key(seed,'lookup-actor',actor_user_id::text),count(*)::integer
 FROM advertising_link_safety_private.jobs
 WHERE source='lookup' AND created_at>=start_ms GROUP BY actor_user_id;
 IF EXISTS (SELECT 1 FROM advertising_link_safety_private.jobs
            WHERE source='lookup' AND created_at>=start_ms+86400000)
    OR NOT EXISTS (
      SELECT 1 FROM advertising_link_safety_private.lookup_budget
      WHERE singleton AND utc_day<=d AND (CASE WHEN utc_day=d THEN reservations ELSE 0 END)=
        (SELECT coalesce(sum(used),0) FROM advertising_observation_private.account_usage))
    OR (clock_timestamp() AT TIME ZONE 'UTC')::date<>d
 THEN RAISE EXCEPTION 'ACCOUNT_SEED_UNCERTAIN' USING ERRCODE='55000'; END IF;
END;
$seed$;

-- Both existing AFTER INSERT triggers first lock and increment lookup_budget.
-- Their transaction retains that lock through this debit and the receipt check.
CREATE FUNCTION advertising_observation_private.charge_account()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $charge$
DECLARE
 d date := DATE '1970-01-01' + (NEW.created_at / 86400000)::integer;
 g advertising_observation_private.account_day%ROWTYPE;
 total integer; actor uuid; operation uuid; account_key bytea; binding bytea;
BEGIN
 IF TG_RELID='advertising_link_safety_private.jobs'::regclass THEN
   actor:=NEW.actor_user_id;
   operation:=NEW.id;
 ELSIF TG_RELID='advertising_observation_private.fixture_recheck'::regclass THEN
   actor:=NEW.actor_user_id;
   operation:=NEW.check_id;
   binding:=advertising_observation_private.recheck_key(NEW.check_id);
 ELSIF TG_RELID='advertising_observation_private.fixture_redirect'::regclass THEN
   SELECT j.actor_user_id INTO actor
   FROM advertising_observation_private.reservations r
   JOIN advertising_link_safety_private.jobs j ON j.id=r.check_id
   WHERE r.reservation_id=NEW.parent_id AND j.source='lookup' AND j.state='completed'
     AND r.issued_at<=clock_timestamp() AND r.expires_at>clock_timestamp();
   operation:=NEW.check_id;
   binding:=advertising_observation_private.pending_key(NEW.parent_id,NEW.check_id);
 END IF;
 SELECT reservations INTO total FROM advertising_link_safety_private.lookup_budget
 WHERE singleton AND utc_day=d FOR UPDATE;
 SELECT * INTO g FROM advertising_observation_private.account_day WHERE singleton FOR UPDATE;
 IF total IS NULL OR g.utc_day IS NULL OR g.utc_day>d OR actor IS NULL OR operation IS NULL
    OR (clock_timestamp() AT TIME ZONE 'UTC')::date<>d
 THEN RAISE EXCEPTION 'AD_LINK_SAFETY_UNAVAILABLE' USING ERRCODE='55000'; END IF;
 IF g.utc_day<d THEN
   DELETE FROM advertising_observation_private.account_usage;
   g.salt:=gen_random_uuid();
 END IF;
 IF total<>1+(SELECT coalesce(sum(used),0) FROM advertising_observation_private.account_usage)
 THEN RAISE EXCEPTION 'AD_LINK_SAFETY_UNAVAILABLE' USING ERRCODE='55000'; END IF;

 account_key:=advertising_observation_private.usage_key(g.salt,'lookup-actor',actor::text);
 INSERT INTO advertising_observation_private.account_usage AS a(bucket,used)
 VALUES(account_key,1) ON CONFLICT(bucket) DO UPDATE SET used=a.used+1 WHERE a.used<20;
 IF NOT FOUND THEN RAISE EXCEPTION 'LOOKUP_ACCOUNT_LIMIT' USING ERRCODE='P2020'; END IF;
 PERFORM advertising_observation_private.take_window(NEW.destination_sha256,binding);
 UPDATE advertising_observation_private.account_day SET utc_day=d,salt=g.salt,
   receipt=advertising_observation_private.usage_key(g.salt,TG_TABLE_NAME,operation::text)
 WHERE singleton;
 RETURN NULL;
END;
$charge$;
REVOKE ALL ON FUNCTION advertising_observation_private.charge_account()
 FROM PUBLIC, anon, authenticated, service_role;

-- PostgreSQL orders triggers of the same kind by name. z_ follows both
-- advertising_lookup_budget and fixture_redirect_charge.
CREATE TRIGGER z_account_charge AFTER INSERT ON advertising_link_safety_private.jobs
 FOR EACH ROW WHEN (NEW.source='lookup')
 EXECUTE FUNCTION advertising_observation_private.charge_account();
CREATE TRIGGER z_account_charge AFTER INSERT ON advertising_observation_private.fixture_redirect
 FOR EACH ROW EXECUTE FUNCTION advertising_observation_private.charge_account();

-- A missing/disabled hook must never produce a dispatchable claim.
CREATE FUNCTION advertising_observation_private.account_receipt(kind text,operation uuid)
RETURNS boolean LANGUAGE sql VOLATILE SECURITY INVOKER SET search_path=pg_catalog AS $receipt$
 SELECT EXISTS (
   SELECT 1 FROM advertising_observation_private.account_day d
   JOIN advertising_link_safety_private.lookup_budget b ON b.singleton AND b.utc_day=d.utc_day
   WHERE d.singleton AND d.utc_day=(clock_timestamp() AT TIME ZONE 'UTC')::date
     AND d.receipt=advertising_observation_private.usage_key(d.salt,kind,operation::text)
     AND b.reservations=(SELECT coalesce(sum(used),0) FROM advertising_observation_private.account_usage)
 );
$receipt$;
REVOKE ALL ON FUNCTION advertising_observation_private.account_receipt(text,uuid)
 FROM PUBLIC, anon, authenticated, service_role;

-- Preserve the actual direct claim, including authorization, cache and replay.
-- Only this local wrapper is callable by the original service role.
ALTER FUNCTION public.claim_advertising_link_safety_v1(uuid,uuid,text,uuid,uuid,uuid,text)
 SET SCHEMA advertising_link_safety_private;
REVOKE ALL ON FUNCTION advertising_link_safety_private.claim_advertising_link_safety_v1(uuid,uuid,text,uuid,uuid,uuid,text)
 FROM PUBLIC, anon, authenticated, service_role;
CREATE FUNCTION public.claim_advertising_link_safety_v1(
 p_actor_user_id uuid, p_identity_id uuid, p_actor_mode text, p_review_id uuid,
 p_expected_version uuid, p_request_id uuid, p_policy_version text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog
 SET lock_timeout='2s' SET statement_timeout='10s' AS $claim$
DECLARE answer jsonb;
BEGIN
 IF current_setting('transaction_isolation')<>'read committed'
 THEN RAISE EXCEPTION 'AD_LINK_SAFETY_UNAVAILABLE' USING ERRCODE='55000'; END IF;
 answer:=advertising_link_safety_private.claim_advertising_link_safety_v1(
   p_actor_user_id,p_identity_id,p_actor_mode,p_review_id,p_expected_version,p_request_id,p_policy_version);
 -- Also covers request-ID replays, which can return before the URL lock.
 -- Raise within the subtransaction to undo a new cache row or debit.
 IF EXISTS (
   SELECT 1 FROM advertising_link_safety_private.jobs j
   JOIN advertising_observation_private.destination_hold h USING (destination_sha256)
   WHERE j.id=(answer#>>'{job,id}')::uuid
 ) OR advertising_observation_private.mask_held(answer->'job') IS DISTINCT FROM answer->'job'
 THEN RAISE EXCEPTION 'LOOKUP_URL_LIMIT' USING ERRCODE='P2060'; END IF;
 IF answer->>'outcome'='claimed'
    AND advertising_observation_private.account_receipt('jobs',p_request_id) IS NOT TRUE
 THEN RAISE EXCEPTION 'AD_LINK_SAFETY_UNAVAILABLE' USING ERRCODE='55000'; END IF;
 RETURN answer;
EXCEPTION WHEN SQLSTATE 'P2020' OR SQLSTATE 'P2060' THEN
 -- The failed insert and its global charge have both rolled back.
 RETURN jsonb_build_object('outcome','limited','job',NULL);
END;
$claim$;
REVOKE ALL ON FUNCTION public.claim_advertising_link_safety_v1(uuid,uuid,text,uuid,uuid,uuid,text)
 FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.claim_advertising_link_safety_v1(uuid,uuid,text,uuid,uuid,uuid,text)
 TO service_role;
