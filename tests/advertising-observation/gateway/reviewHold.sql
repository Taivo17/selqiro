-- Only installed in the disposable fixture. Resolve the visible review
-- before asking for the status. Two different reviews can use the same URL.
CREATE FUNCTION public.observation_read_review_hold(
 actor uuid,ident uuid,review uuid,expected uuid,revision uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 PERFORM advertising_drafts_private.require_service();
 -- One statement snapshot. find_at rechecks the read-only transaction,
 -- administrator, active identity, approved draft and full route witness.
 -- The primary keys on review, target and source select at most one case.
 RETURN (
   SELECT advertising_observation_private.find_at(actor,ident,h.destination_sha256)
   FROM advertising_review_private.reviews r
   JOIN advertising_observation_private.destination_hold h
     ON h.destination_sha256=advertising_observation_private.recovery_target(
       advertising_link_safety_private.destination(r))
   JOIN advertising_link_safety_private.jobs j
     ON j.id=h.case_source AND j.review_id=r.id AND j.draft_revision=r.draft_revision
   WHERE r.id=$3 AND r.version=$4 AND r.draft_revision=$5 AND r.status='approved'
 );
END;
$fn$;
REVOKE ALL ON FUNCTION public.observation_read_review_hold(uuid,uuid,uuid,uuid,uuid)
 FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.observation_read_review_hold(uuid,uuid,uuid,uuid,uuid) TO service_role;
