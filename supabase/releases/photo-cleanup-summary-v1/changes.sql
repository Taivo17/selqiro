-- Replace only the informational summary. Authorization and all deletion proof
-- helpers remain unchanged. The caller's planner settings are restored on exit.
CREATE OR REPLACE FUNCTION public.get_my_listing_cleanup_summary_v1(p_expected_user_id uuid,p_expected_identity_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path=pg_catalog,public,auth,pg_temp SET lock_timeout='2s'
SET join_collapse_limit=1 AS $f$
BEGIN
 PERFORM listing_publication_private.require_actor(p_expected_user_id,p_expected_identity_id);
 RETURN (
  WITH scoped_objects AS MATERIALIZED (
   SELECT o.id,o.reserved_bytes,c.state,c.enqueued_at,m.problem
   FROM listing_publication_private.attempts a
   JOIN listing_publication_private.objects o ON o.attempt_id=a.id
   LEFT JOIN listing_publication_private.cleanup c ON c.object_id=o.id
   LEFT JOIN listing_publication_private.multipart_sessions m ON m.object_id=o.id
   WHERE a.actor_user_id=p_expected_user_id AND a.identity_id=p_expected_identity_id
  ), observed_objects AS MATERIALIZED (
   SELECT s.*,listing_publication_private.multipart_object_fully_deleted(s.id) AS fully_deleted
   FROM scoped_objects s
  )
  SELECT jsonb_build_object('schema_version',1,
   'pending',count(*) FILTER(WHERE state IN('pending','retry_wait','in_flight')
      OR (state='deleted' AND NOT fully_deleted)),
   'blocked',count(*) FILTER(WHERE state='blocked_write_settlement'),
   'needs_attention',count(*) FILTER(WHERE state='needs_attention'
      OR (problem IS NOT NULL AND NOT fully_deleted)),
   'oldest_pending_seconds',coalesce(floor(extract(epoch FROM clock_timestamp()
      -min(enqueued_at) FILTER(WHERE NOT fully_deleted)))::bigint,0),
   'reserved_bytes',coalesce(sum(reserved_bytes) FILTER(WHERE NOT fully_deleted),0))
  FROM observed_objects
 );
END $f$;
