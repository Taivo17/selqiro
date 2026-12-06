-- Keep the authoritative receipt unchanged while bounding expensive proof work
-- to the exact publication family. The proof itself is intentionally unchanged.
CREATE OR REPLACE FUNCTION listing_publication_private.final_receipt(p_attempt uuid)
RETURNS jsonb LANGUAGE sql
SET search_path=pg_catalog,pg_temp
SET join_collapse_limit=1 AS $f$
 WITH target AS MATERIALIZED (
  SELECT a.id,a.request_key,a.actor_user_id,a.identity_id,
   p.listing_id,p.state AS publication_state,p.published_at
  FROM listing_publication_private.publications p
  JOIN listing_publication_private.attempts a ON a.id=p.attempt_id
  WHERE a.id=p_attempt
 ), family AS MATERIALIZED (
  SELECT f.attempt_id FROM target t
  CROSS JOIN LATERAL listing_publication_private.managed_image_family_v1(t.id) f
 ), scoped_objects AS MATERIALIZED (
  SELECT o.id,
   (t.publication_state='deleting' OR(o.kind='source' AND c.reason='published_source')) AS count_for_files
  FROM target t
  JOIN listing_publication_private.objects o
   ON o.attempt_id IN(SELECT attempt_id FROM family)
  LEFT JOIN listing_publication_private.cleanup c ON c.object_id=o.id
  WHERE t.publication_state IS DISTINCT FROM 'published'
   OR(o.kind='source' AND c.reason='published_source')
 ), deletion_facts AS MATERIALIZED (
  SELECT o.id,o.count_for_files,
   listing_publication_private.multipart_object_fully_deleted(o.id) AS fully_deleted
  FROM scoped_objects o
 ), remaining AS (
  SELECT count(*) FILTER(WHERE NOT fully_deleted) AS total,
   count(*) FILTER(WHERE count_for_files AND NOT fully_deleted) AS files
  FROM deletion_facts
 )
 SELECT jsonb_build_object(
  'schema_version',1,'attempt_id',t.id,'request_key',t.request_key,
  'actor_user_id',t.actor_user_id,'identity_id',t.identity_id,'listing_id',t.listing_id::text,
  'state',CASE WHEN t.publication_state='published' THEN 'published'
   WHEN r.total>0 THEN 'deleting' ELSE 'deleted' END,
  'published_at',to_char(t.published_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
  'content_deleted',t.publication_state='deleting','files_remaining',r.files)
 FROM target t CROSS JOIN remaining r;
$f$;
