-- Only installed by the disposable issuer. Keep the two lookup keys on the
-- hold itself. A lease or job can disappear without cascading to the hold.
-- An unwitnessed hold has no discoverable case. Never infer one from a URL.
ALTER TABLE advertising_observation_private.destination_hold
 ADD COLUMN case_source uuid,
 ADD COLUMN case_hop uuid,
 ADD CHECK ((case_source IS NULL AND case_hop IS NULL) OR
   (advertising_drafts_private.valid_id(case_source) AND
    advertising_drafts_private.valid_id(case_hop) AND case_source<>case_hop));

-- One supported origin and redirect in this trial. The caller supplies only
-- the authenticated account and its expected active identity. No directory,
-- arbitrary lookups, new authorization grants or mutation privileges.
CREATE FUNCTION public.observation_find_redirect_case(actor uuid,ident uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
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
 WHERE h.destination_sha256='__TARGET__' AND h.witness IS NOT NULL AND h.case_hop IS NOT NULL
   AND j.destination_sha256='__SOURCE__' AND r.draft_revision=j.draft_revision;
 IF NOT FOUND OR snapshot IS NULL OR snapshot->'blocked' IS DISTINCT FROM 'true'::jsonb
    OR snapshot->'canNavigate' IS DISTINCT FROM 'false'::jsonb
    OR snapshot->'publishable' IS DISTINCT FROM 'false'::jsonb
 THEN RETURN NULL; END IF;
 -- Stable across renewal. A display label only, never accepted as input.
 RETURN jsonb_build_object('reference',upper(left(encode(sha256(
    convert_to('case-display-v1','UTF8')||uuid_send(ref)),'hex'),12)), 'status',snapshot);
END;
$fn$;
REVOKE ALL ON FUNCTION public.observation_find_redirect_case(uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.observation_find_redirect_case(uuid,uuid) TO service_role;
