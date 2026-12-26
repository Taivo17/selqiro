-- Test bridge only. An explicit authorized check of the exact destination
-- is independent of the redirect, its parent and all old cached proofs.
CREATE FUNCTION advertising_observation_private.recheck_target(
 actor uuid,identity_id uuid,review_id uuid,expected uuid)
RETURNS text LANGUAGE plpgsql SECURITY INVOKER SET search_path=pg_catalog AS $fn$
DECLARE r advertising_review_private.reviews%ROWTYPE;
BEGIN
 IF current_setting('transaction_isolation')<>'read committed' THEN RETURN NULL; END IF;
 r:=advertising_link_safety_private.authorize(actor,identity_id,'admin',review_id);
 IF r.version IS DISTINCT FROM expected OR r.status IS DISTINCT FROM 'approved'
    OR advertising_review_private.is_current(r) IS NOT TRUE THEN RETURN NULL; END IF;
 RETURN advertising_link_safety_private.destination(r);
END;
$fn$;
REVOKE ALL ON FUNCTION advertising_observation_private.recheck_target(uuid,uuid,uuid,uuid)
 FROM PUBLIC,anon,authenticated,service_role;

-- The destination is shared, but a recovery belongs to one incident.
-- An unwitnessed hold can start its first direct check. Once assigned,
-- only that same approved review can retry or confirm it. Missing job
-- evidence never turns an assigned hold back into an unassigned one.
CREATE FUNCTION advertising_observation_private.direct_hold(
 h advertising_observation_private.destination_hold,review uuid,expected uuid)
RETURNS boolean LANGUAGE sql STABLE STRICT SECURITY INVOKER SET search_path=pg_catalog AS $fn$
 SELECT num_nonnulls(h.case_source,h.case_hop,h.witness,h.observed_at,h.response_status)=0
   AND (h.ticket IS NOT NULL OR EXISTS (
     SELECT 1 FROM advertising_link_safety_private.jobs j
     WHERE j.destination_sha256=h.destination_sha256 AND j.policy_version='web-risk-lookup-v1'
       AND j.review_id=review AND j.claim_review_version=expected AND j.source='lookup'
       AND sha256(uuid_send(j.id))=h.recovery
   ));
$fn$;
REVOKE ALL ON FUNCTION advertising_observation_private.direct_hold(
 advertising_observation_private.destination_hold,uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION public.observation_recheck(actor uuid,ident uuid,review uuid,expected uuid,request uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog
 SET lock_timeout='2s' SET statement_timeout='10s' AS $fn$
DECLARE
 target text; answer jsonb; n bigint;
 denied jsonb:=jsonb_build_object('outcome','limited','job',NULL);
BEGIN
 target:=advertising_observation_private.recheck_target(actor,ident,review,expected);
 IF target IS NULL OR advertising_drafts_private.valid_id(request) IS NOT TRUE THEN RETURN denied; END IF;
 -- Match the original review -> request -> destination lock order.
 PERFORM pg_advisory_xact_lock(hashtextextended('advertising-link-safety-request:'||request::text,0));
 PERFORM pg_advisory_xact_lock(hashtextextended('advertising-link-safety-url:'||target||':web-risk-lookup-v1',0));
 n:=floor(extract(epoch FROM clock_timestamp())*1000)::bigint;
 IF EXISTS (SELECT 1 FROM advertising_link_safety_private.jobs WHERE id=request) OR NOT EXISTS (
   SELECT 1 FROM advertising_observation_private.destination_hold h
   WHERE h.destination_sha256=target AND h.recover_after<=n
     AND advertising_observation_private.direct_hold(h,review,expected)
   FOR UPDATE
 ) THEN RETURN denied; END IF;
 -- An old clear must not become a cache hit. If the fresh claim fails,
 -- roll back retirement, any debits and window changes. Keep the hold.
 IF advertising_observation_private.retire_clear(target) IS NOT TRUE
 THEN RAISE EXCEPTION 'CHECK_NOT_READY' USING ERRCODE='P2060'; END IF;
 answer:=advertising_link_safety_private.claim_advertising_link_safety_v1(
   actor,ident,'admin',review,expected,request,'web-risk-lookup-v1');
 IF answer->>'outcome' IS DISTINCT FROM 'claimed' OR answer#>>'{job,source}' IS DISTINCT FROM 'lookup'
    OR answer#>>'{job,state}' IS DISTINCT FROM 'running' OR answer#>>'{job,id}' IS DISTINCT FROM request::text
    OR advertising_observation_private.account_receipt('jobs',request) IS NOT TRUE
 THEN RAISE EXCEPTION 'CHECK_NOT_READY' USING ERRCODE='P2060'; END IF;
 UPDATE advertising_observation_private.destination_hold
 SET written_in=NULL,ticket=NULL,recovery=sha256(uuid_send(request)),recover_after=n+60000
 WHERE destination_sha256=target;
 IF NOT FOUND OR NOT EXISTS (SELECT 1 FROM advertising_observation_private.destination_hold h
    WHERE h.destination_sha256=target AND h.ticket IS NULL AND h.recovery=sha256(uuid_send(request))
      AND advertising_observation_private.direct_hold(h,review,expected))
 THEN RAISE EXCEPTION 'CHECK_NOT_READY' USING ERRCODE='P2060'; END IF;
 RETURN answer;
EXCEPTION WHEN SQLSTATE 'P2060' OR SQLSTATE 'P2020' THEN RETURN denied;
END;
$fn$;

-- No browser-supplied verdict. Read the independently completed direct job
-- back in a separate transaction before opening this target to new requests.
CREATE FUNCTION public.observation_confirm(actor uuid,ident uuid,review uuid,expected uuid,request uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog
 SET lock_timeout='2s' SET statement_timeout='10s' AS $fn$
DECLARE target text; latest jsonb; n bigint;
BEGIN
 target:=advertising_observation_private.recheck_target(actor,ident,review,expected);
 IF target IS NULL OR request IS NULL THEN RETURN false; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('advertising-link-safety-url:'||target||':web-risk-lookup-v1',0));
 latest:=advertising_link_safety_private.read_advertising_link_safety_v1(actor,ident,'admin',review,expected);
 n:=floor(extract(epoch FROM clock_timestamp())*1000)::bigint;
 IF latest#>>'{check,id}' IS DISTINCT FROM request::text OR NOT EXISTS (
   SELECT 1 FROM advertising_link_safety_private.jobs j
   WHERE j.id=request AND j.review_id=review AND j.claim_review_version=expected
     AND j.actor_user_id=actor AND j.actor_identity_id=ident AND j.actor_mode='admin'
     AND j.destination_sha256=target AND j.policy_version='web-risk-lookup-v1'
     AND j.source='lookup' AND j.state='completed' AND j.cached_threat IS NULL
     AND j.result->>'verdict'='no_known_threats' AND advertising_link_safety_private.result_ok(j.result)
     AND j.created_at>=advertising_observation_private.warning_until(target)
     AND j.created_at<=(j.result->>'checkedAt')::bigint AND j.finished_at<=n
     AND (j.result->>'expiresAt')::bigint>n
   FOR SHARE
 ) OR EXISTS (
   SELECT 1 FROM advertising_link_safety_private.jobs j
   WHERE j.destination_sha256=target AND j.id<>request AND
     (j.state IN ('running','completed') AND (j.state='running' OR (j.result->>'expiresAt')::bigint>n)
       OR (j.cached_threat->>'expiresAt')::bigint>n)
 ) THEN RETURN false; END IF;
 DELETE FROM advertising_observation_private.destination_hold h
 WHERE destination_sha256=target AND recovery=sha256(uuid_send(request)) AND ticket IS NULL
   AND advertising_observation_private.direct_hold(h,review,expected)
   AND written_in IS NOT NULL AND written_in<>pg_current_xact_id();
 RETURN FOUND AND NOT EXISTS (SELECT 1 FROM advertising_observation_private.destination_hold WHERE destination_sha256=target);
END;
$fn$;
REVOKE ALL ON FUNCTION public.observation_recheck(uuid,uuid,uuid,uuid,uuid),
 public.observation_confirm(uuid,uuid,uuid,uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.observation_recheck(uuid,uuid,uuid,uuid,uuid),
 public.observation_confirm(uuid,uuid,uuid,uuid,uuid) TO service_role;
