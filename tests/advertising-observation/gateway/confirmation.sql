-- Disposable trial only. Keep proof independent of the hold it removed.
-- Neither the action nor the raw actor, profile, URL or operation ID is stored.
CREATE TABLE advertising_observation_private.confirmation_receipt (
 operation_key bytea PRIMARY KEY CHECK (octet_length(operation_key)=32),
 reviewer_key bytea NOT NULL CHECK (octet_length(reviewer_key)=32),
 review_id uuid NOT NULL REFERENCES advertising_review_private.reviews(id) ON DELETE CASCADE,
 review_version uuid NOT NULL,
 draft_revision uuid NOT NULL,
 destination_sha256 text NOT NULL CHECK (destination_sha256 IN ('__TARGET__','__OTHER_TARGET__')),
 incident_key bytea NOT NULL CHECK (octet_length(incident_key)=32),
 scope_key text NOT NULL CHECK (scope_key ~ '^[0-9a-f]{64}$'),
 confirmed_at bigint NOT NULL CHECK (confirmed_at>0)
);
CREATE INDEX confirmation_receipt_expiry ON advertising_observation_private.confirmation_receipt(confirmed_at);
ALTER TABLE advertising_observation_private.confirmation_receipt ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON advertising_observation_private.confirmation_receipt FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION advertising_observation_private.recovery_reader(actor uuid,ident uuid)
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path=pg_catalog AS $fn$
BEGIN
 PERFORM advertising_drafts_private.require_service();
 RETURN current_setting('transaction_isolation')='read committed' AND current_setting('transaction_read_only')='on'
   AND coalesce(current_setting('fixture.lookup_enabled',true),'on')='on'
   AND advertising_drafts_private.valid_id(actor) AND advertising_drafts_private.valid_id(ident) AND actor<>ident
   AND EXISTS (SELECT 1 FROM public.admin_users u JOIN public.profiles p ON p.id=u.user_id
     WHERE u.user_id=actor AND u.is_active AND p.active_identity_id=ident)
   AND advertising_review_private.owner_available(actor,ident);
END;
$fn$;

-- Recompute the binding from the active session, approved ad and incident.
CREATE FUNCTION advertising_observation_private.receipt_visible(
 actor uuid,ident uuid,rec advertising_observation_private.confirmation_receipt)
RETURNS boolean LANGUAGE sql STABLE STRICT SECURITY INVOKER SET search_path=pg_catalog AS $fn$
 SELECT EXISTS (
   SELECT 1 FROM advertising_review_private.reviews r
   WHERE r.id=rec.review_id AND r.version=rec.review_version AND r.draft_revision=rec.draft_revision
     AND r.status='approved' AND advertising_review_private.owner_available(r.user_id,r.identity_id)
     AND advertising_review_private.is_current(r)
     AND advertising_observation_private.recovery_target(
       advertising_link_safety_private.destination(r))=rec.destination_sha256
     AND advertising_observation_private.case_key(actor,ident,r,rec.incident_key,rec.destination_sha256)=rec.scope_key
 );
$fn$;

-- At most one handle per fixed route. Prefer an authorized live case.
-- A retained handle lets the original reviewer restore the tab after a lost
-- commit acknowledgement. No operation ID, outcome or action is listed.
CREATE FUNCTION public.observation_recovery_cases(actor uuid,ident uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE
 n bigint:=floor(extract(epoch FROM statement_timestamp())*1000)::bigint;
 handles jsonb;
BEGIN
 IF advertising_observation_private.recovery_reader(actor,ident) IS NOT TRUE THEN RETURN NULL; END IF;
 WITH eligible AS (
   SELECT h.destination_sha256 AS target,advertising_observation_private.held_key(actor,ident,h) AS scope,
     advertising_observation_private.incident(h.case_hop) AS incident,NULL::bigint AS confirmed
   FROM advertising_observation_private.destination_hold h
   WHERE h.destination_sha256 IN ('__TARGET__','__OTHER_TARGET__')
     AND advertising_observation_private.find_at(actor,ident,h.destination_sha256) IS NOT NULL
   UNION ALL
   SELECT c.destination_sha256,c.scope_key,c.incident_key,c.confirmed_at
   FROM advertising_observation_private.confirmation_receipt c
   WHERE c.confirmed_at<=n AND c.confirmed_at>n-__RECEIPT_MS__
     AND advertising_observation_private.receipt_visible(actor,ident,c)
 ), chosen AS (
   SELECT DISTINCT ON (target) target,scope,incident FROM eligible
   ORDER BY target,confirmed DESC NULLS FIRST,scope
 )
 SELECT jsonb_agg(jsonb_build_object('caseKey',scope,'reference',upper(left(encode(incident,'hex'),12)))
                  ORDER BY scope) INTO handles FROM chosen;
 RETURN coalesce(handles,'[]'::jsonb);
END;
$fn$;

-- Only the exact operation proves a committed decision. A new block on
-- this destination wins, regardless of what happened on the other route.
CREATE FUNCTION advertising_observation_private.result_at(actor uuid,ident uuid,operation_id uuid,scope text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path=pg_catalog AS $fn$
DECLARE
 n bigint:=floor(extract(epoch FROM statement_timestamp())*1000)::bigint;
 rec advertising_observation_private.confirmation_receipt%ROWTYPE;
 outcome text:='removed';
BEGIN
 IF advertising_observation_private.recovery_reader(actor,ident) IS NOT TRUE
    OR advertising_drafts_private.valid_id(operation_id) IS NOT TRUE OR substr(operation_id::text,15,1)<>'4'
    OR operation_id IN (actor,ident)
 THEN RETURN NULL; END IF;
 SELECT * INTO rec FROM advertising_observation_private.confirmation_receipt
 WHERE operation_key=sha256(uuid_send(operation_id))
   AND reviewer_key=sha256(uuid_send(operation_id)||uuid_send(actor)||uuid_send(ident))
   AND CASE WHEN scope IS NULL THEN destination_sha256='__TARGET__' ELSE scope_key=scope END
   AND confirmed_at<=n AND confirmed_at>n-__RECEIPT_MS__;
 IF NOT FOUND OR advertising_observation_private.receipt_visible(actor,ident,rec) IS NOT TRUE
 THEN RETURN NULL; END IF;
 IF EXISTS (SELECT 1 FROM advertising_observation_private.destination_hold WHERE destination_sha256=rec.destination_sha256)
 THEN outcome:='reblocked'; END IF;
 RETURN jsonb_build_object('operationId',operation_id,'outcome',outcome,'confirmedAt',rec.confirmed_at,'asOf',n);
END;
$fn$;
CREATE FUNCTION public.observation_scoped_result(actor uuid,ident uuid,operation_id uuid,scope text)
RETURNS jsonb LANGUAGE sql STABLE STRICT SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT advertising_observation_private.result_at(actor,ident,operation_id,scope);
$fn$;
CREATE FUNCTION public.observation_confirmation_result(actor uuid,ident uuid,operation_id uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT advertising_observation_private.result_at(actor,ident,operation_id,NULL);
$fn$;
REVOKE ALL ON FUNCTION advertising_observation_private.recovery_reader(uuid,uuid),
 advertising_observation_private.receipt_visible(uuid,uuid,advertising_observation_private.confirmation_receipt),
 advertising_observation_private.result_at(uuid,uuid,uuid,text),
 public.observation_recovery_cases(uuid,uuid),public.observation_scoped_result(uuid,uuid,uuid,text),
 public.observation_confirmation_result(uuid,uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.observation_recovery_cases(uuid,uuid),
 public.observation_scoped_result(uuid,uuid,uuid,text),
 public.observation_confirmation_result(uuid,uuid,uuid) TO service_role;
