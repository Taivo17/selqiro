-- Only installed by the disposable issuer. Keep the two lookup keys on the
-- hold itself. A lease or job can disappear without cascading to the hold.
-- An unwitnessed hold has no discoverable case. Never infer one from a URL.
ALTER TABLE advertising_observation_private.destination_hold
 ADD COLUMN case_source uuid,
 ADD COLUMN case_hop uuid,
 ADD CHECK ((case_source IS NULL AND case_hop IS NULL) OR
   (advertising_drafts_private.valid_id(case_source) AND
    advertising_drafts_private.valid_id(case_hop) AND case_source<>case_hop));

-- Keep the display label separate from the opaque case key. Neither
-- identifies a user to the browser or serves as authorization.
CREATE FUNCTION advertising_observation_private.incident(hop uuid)
RETURNS bytea LANGUAGE sql IMMUTABLE STRICT SECURITY INVOKER SET search_path=pg_catalog AS $fn$
 SELECT sha256(convert_to('case-display-v1','UTF8')||uuid_send(hop));
$fn$;
CREATE FUNCTION advertising_observation_private.case_key(
 actor uuid,ident uuid,r advertising_review_private.reviews,incident bytea,target_hash text)
RETURNS text LANGUAGE sql IMMUTABLE STRICT SECURITY INVOKER SET search_path=pg_catalog AS $fn$
 SELECT encode(sha256(convert_to('case-scope-v1','UTF8')||uuid_send(actor)||uuid_send(ident)||
   uuid_send(r.id)||uuid_send(r.version)||uuid_send(r.draft_revision)||incident||decode(target_hash,'hex')),'hex');
$fn$;

-- Recompute the binding on the current hold. No case is selected by
-- position, a display label or an operation identifier.
CREATE FUNCTION advertising_observation_private.held_key(
 actor uuid,ident uuid,h advertising_observation_private.destination_hold)
RETURNS text LANGUAGE sql STABLE STRICT SECURITY INVOKER SET search_path=pg_catalog AS $fn$
 SELECT advertising_observation_private.case_key(actor,ident,r,
   advertising_observation_private.incident(h.case_hop),h.destination_sha256)
 FROM advertising_link_safety_private.jobs j
 JOIN advertising_review_private.reviews r ON r.id=j.review_id AND r.draft_revision=j.draft_revision
 WHERE j.id=h.case_source AND advertising_observation_private.recovery_target(j.destination_sha256)=h.destination_sha256;
$fn$;
REVOKE ALL ON FUNCTION advertising_observation_private.incident(uuid),
 advertising_observation_private.case_key(uuid,uuid,advertising_review_private.reviews,bytea,text),
 advertising_observation_private.held_key(uuid,uuid,advertising_observation_private.destination_hold)
 FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION advertising_observation_private.find_at(actor uuid,ident uuid,target_hash text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path=pg_catalog AS $fn$
DECLARE
 ref uuid;
 snapshot jsonb;
BEGIN
 PERFORM advertising_drafts_private.require_service();
 IF current_setting('transaction_isolation')<>'read committed' OR current_setting('transaction_read_only')<>'on'
    OR coalesce(current_setting('fixture.lookup_enabled',true),'on')<>'on'
    OR advertising_drafts_private.valid_id(actor) IS NOT TRUE
    OR advertising_drafts_private.valid_id(ident) IS NOT TRUE OR actor=ident
 THEN RETURN NULL; END IF;

 -- The status function revalidates the administrator, profile, advertiser,
 -- review, draft and full route witness in this same statement snapshot.
 -- The candidate keys alone confer no access, even to another active admin.
 SELECT h.case_hop,public.observation_redirect_status(
    actor,ident,r.id,r.version,j.draft_revision,h.case_source,h.case_hop)
 INTO ref,snapshot
 FROM advertising_observation_private.destination_hold h
 JOIN advertising_link_safety_private.jobs j ON j.id=h.case_source
 JOIN advertising_review_private.reviews r ON r.id=j.review_id
 WHERE h.destination_sha256=target_hash AND h.witness IS NOT NULL AND h.case_hop IS NOT NULL
   AND advertising_observation_private.recovery_target(j.destination_sha256)=target_hash AND r.draft_revision=j.draft_revision;
 IF NOT FOUND OR snapshot IS NULL OR snapshot->'blocked' IS DISTINCT FROM 'true'::jsonb
    OR snapshot->'canNavigate' IS DISTINCT FROM 'false'::jsonb
    OR snapshot->'publishable' IS DISTINCT FROM 'false'::jsonb
 THEN RETURN NULL; END IF;
 -- Stable across renewal. A display label only, never accepted as input.
 RETURN jsonb_build_object('reference',upper(left(encode(
   advertising_observation_private.incident(ref),'hex'),12)), 'status',snapshot);
END;
$fn$;
REVOKE ALL ON FUNCTION advertising_observation_private.find_at(uuid,uuid,text) FROM PUBLIC,anon,authenticated,service_role;

-- Preserve the original single-case API. Never fall through to a sibling.
CREATE FUNCTION public.observation_find_redirect_case(actor uuid,ident uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT advertising_observation_private.find_at(actor,ident,'__TARGET__');
$fn$;
REVOKE ALL ON FUNCTION public.observation_find_redirect_case(uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.observation_find_redirect_case(uuid,uuid) TO service_role;
