-- Disposable direct checks only. Keep the pinned rule for comparison and
-- for all its existing restrictions. A URL ticket alone cannot assign a job.
ALTER FUNCTION advertising_observation_private.direct_hold(
 advertising_observation_private.destination_hold,uuid,uuid) RENAME TO direct_hold_base;

CREATE FUNCTION advertising_observation_private.direct_hold(
 h advertising_observation_private.destination_hold,review uuid,expected uuid)
RETURNS boolean LANGUAGE sql STABLE STRICT SECURITY INVOKER SET search_path=pg_catalog AS $fn$
 SELECT advertising_observation_private.direct_hold_base($1,$2,$3)
    AND EXISTS (
      SELECT 1 FROM advertising_review_private.reviews r
      JOIN advertising_link_safety_private.jobs j ON j.review_id=r.id AND j.claim_review_version=r.version
        AND j.draft_revision=r.draft_revision AND j.snapshot_sha256=r.snapshot_sha256
      JOIN advertising_observation_private.reservations a ON a.check_id=j.id
      WHERE r.id=$2 AND r.version=$3 AND r.status='approved' AND advertising_review_private.is_current(r)
        AND j.policy_version='web-risk-lookup-v1' AND j.source='lookup'
        AND j.destination_sha256=h.destination_sha256
        AND j.destination_sha256=advertising_link_safety_private.destination(r)
        AND sha256(uuid_send(j.id)||uuid_send(a.reservation_id))=h.origin_key
    );
$fn$;
REVOKE ALL ON FUNCTION advertising_observation_private.direct_hold(
 advertising_observation_private.destination_hold,uuid,uuid),
 advertising_observation_private.direct_hold_base(
 advertising_observation_private.destination_hold,uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
