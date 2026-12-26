-- Only the isolated issuer for the single fixed redirect installs this.
-- Keep proof of a committed decision independent of the hold it removed.
-- Neither the action nor the raw actor, profile, URL or operation ID is stored.
CREATE TABLE advertising_observation_private.confirmation_receipt (
 operation_key bytea PRIMARY KEY CHECK (octet_length(operation_key)=32),
 reviewer_key bytea NOT NULL CHECK (octet_length(reviewer_key)=32),
 review_id uuid NOT NULL REFERENCES advertising_review_private.reviews(id) ON DELETE CASCADE,
 review_version uuid NOT NULL,
 draft_revision uuid NOT NULL,
 confirmed_at bigint NOT NULL CHECK (confirmed_at>0)
);
CREATE INDEX confirmation_receipt_expiry ON advertising_observation_private.confirmation_receipt(confirmed_at);
ALTER TABLE advertising_observation_private.confirmation_receipt ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON advertising_observation_private.confirmation_receipt FROM PUBLIC,anon,authenticated,service_role;

-- This snapshot never runs a provider check, takes a lease, deletes anything
-- or extends retention. No receipt (even with no hold) means no proof.
CREATE FUNCTION public.observation_confirmation_result(actor uuid,ident uuid,operation_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE
 n bigint:=floor(extract(epoch FROM statement_timestamp())*1000)::bigint;
 rec advertising_observation_private.confirmation_receipt%ROWTYPE;
 r advertising_review_private.reviews%ROWTYPE;
 outcome text:='removed';
BEGIN
 PERFORM advertising_drafts_private.require_service();
 IF current_setting('transaction_isolation')<>'read committed' OR current_setting('transaction_read_only')<>'on'
    OR coalesce(current_setting('fixture.lookup_enabled',true),'on')<>'on'
    OR advertising_drafts_private.valid_id(actor) IS NOT TRUE
    OR advertising_drafts_private.valid_id(ident) IS NOT TRUE OR actor=ident
    OR advertising_drafts_private.valid_id(operation_id) IS NOT TRUE OR substr(operation_id::text,15,1)<>'4'
    OR operation_id IN (actor,ident)
 THEN RETURN NULL; END IF;
 IF NOT EXISTS (
   SELECT 1 FROM public.admin_users u JOIN public.profiles p ON p.id=u.user_id
   WHERE u.user_id=actor AND u.is_active AND p.active_identity_id=ident
 ) OR advertising_review_private.owner_available(actor,ident) IS NOT TRUE THEN RETURN NULL; END IF;
 SELECT * INTO rec FROM advertising_observation_private.confirmation_receipt
 WHERE operation_key=sha256(uuid_send(operation_id))
   AND reviewer_key=sha256(uuid_send(operation_id)||uuid_send(actor)||uuid_send(ident))
   AND confirmed_at<=n AND confirmed_at>n-__RECEIPT_MS__;
 IF NOT FOUND THEN RETURN NULL; END IF;
 SELECT * INTO r FROM advertising_review_private.reviews
 WHERE id=rec.review_id AND version=rec.review_version AND draft_revision=rec.draft_revision AND status='approved';
 IF NOT FOUND OR advertising_review_private.owner_available(r.user_id,r.identity_id) IS NOT TRUE
    OR advertising_review_private.is_current(r) IS NOT TRUE
    OR advertising_link_safety_private.destination(r) IS DISTINCT FROM '__SOURCE__'
 THEN RETURN NULL; END IF;
 -- A new hold always wins. Expose no details about the other incident.
 IF EXISTS (SELECT 1 FROM advertising_observation_private.destination_hold WHERE destination_sha256='__TARGET__')
 THEN outcome:='reblocked'; END IF;
 RETURN jsonb_build_object('operationId',operation_id,'outcome',outcome,'confirmedAt',rec.confirmed_at,'asOf',n);
END;
$fn$;
REVOKE ALL ON FUNCTION public.observation_confirmation_result(uuid,uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.observation_confirmation_result(uuid,uuid,uuid) TO service_role;
