-- Local fixture only. An opaque version check, never an access grant.
-- The existing private key changes on every attempt, settlement and renewal.
-- Confirmation additionally binds the exact persisted clean receipt.
CREATE FUNCTION advertising_observation_private.case_proof(
 actor uuid,ident uuid,h advertising_observation_private.destination_hold,kind text,issued bigint)
RETURNS text LANGUAGE sql STABLE STRICT SECURITY INVOKER SET search_path=pg_catalog AS $fn$
 SELECT encode(sha256(convert_to('held-case-v1/'||kind,'UTF8')||int8send(issued)||
   uuid_send(actor)||uuid_send(ident)||advertising_observation_private.renewal_key(h)||
   CASE WHEN kind='recheck' THEN ''::bytea WHEN kind='confirm' THEN (
     SELECT a.request_key FROM advertising_observation_private.fixture_recheck a
     WHERE a.destination_sha256=h.destination_sha256 AND a.state='clear'
       AND advertising_observation_private.recheck_key(a.check_id)=h.recovery
   ) END),'hex');
$fn$;
REVOKE ALL ON FUNCTION advertising_observation_private.case_proof(
 uuid,uuid,advertising_observation_private.destination_hold,text,bigint)
 FROM PUBLIC,anon,authenticated,service_role;

-- Discovery still uses its existing read-only role, actor, review and
-- witness checks. A read does not reserve anything, even when a step exists.
CREATE FUNCTION public.observation_review_redirect_case(actor uuid,ident uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE
 found_case jsonb; proposed jsonb; kind text; issued bigint; proof text;
BEGIN
 found_case:=public.observation_find_redirect_case(actor,ident);
 IF found_case IS NULL THEN RETURN NULL; END IF;
 kind:=found_case#>>'{status,next}';
 IF kind IN ('recheck','confirm') THEN
   issued:=(found_case#>>'{status,asOf}')::bigint;
   SELECT advertising_observation_private.case_proof(actor,ident,h,kind,issued)
     INTO proof FROM advertising_observation_private.destination_hold h
     WHERE h.destination_sha256='__TARGET__';
   IF proof IS NULL THEN RETURN NULL; END IF;
   proposed:=jsonb_build_object('kind',kind,'issuedAt',issued,'proof',proof);
 END IF;
 RETURN jsonb_build_object('record',found_case,'action',proposed);
END;
$fn$;
REVOKE ALL ON FUNCTION public.observation_review_redirect_case(uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.observation_review_redirect_case(uuid,uuid) TO service_role;
