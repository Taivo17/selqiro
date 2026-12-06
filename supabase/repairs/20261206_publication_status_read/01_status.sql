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

-- Status reads retain the canonical actor checks and row-lock order. A shared
-- profile lock permits concurrent reads and still conflicts with a writer or
-- active-identity change. Canonical write helpers remain unchanged.
CREATE FUNCTION listing_publication_private.require_status_actor_v1(
 p_expected_user_id uuid,p_expected_identity_id uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER
SET search_path=pg_catalog,public,auth,pg_temp AS $fn$
DECLARE actor uuid;active_id uuid;identity_row public.identities%ROWTYPE;
BEGIN
 IF current_setting('transaction_isolation')<>'read committed' THEN
  RAISE EXCEPTION 'publication_read_committed_required' USING ERRCODE='25001';
 END IF;
 IF public.listing_actor_uid_hosted_v1() IS NULL
 OR p_expected_user_id IS NULL
 OR public.listing_actor_uid_hosted_v1() IS DISTINCT FROM p_expected_user_id THEN
  RAISE EXCEPTION 'publication_account_changed' USING ERRCODE='42501';
 END IF;
 actor:=public.listing_actor_uid_hosted_v1();
 PERFORM listing_publication_private.assert_hosted_preview_actor(actor);
 IF actor IS NULL OR p_expected_identity_id IS NULL THEN
  RAISE EXCEPTION 'listing_price_identity_required' USING ERRCODE='42501';
 END IF;
 SELECT p.active_identity_id INTO active_id FROM public.profiles p
 WHERE p.id=actor FOR SHARE;
 IF active_id IS NULL OR active_id IS DISTINCT FROM p_expected_identity_id THEN
  RAISE EXCEPTION 'listing_price_identity_changed' USING ERRCODE='42501';
 END IF;
 SELECT i.* INTO identity_row FROM public.identities i
 WHERE i.id=active_id AND i.status='active' FOR SHARE;
 IF NOT FOUND THEN
  RAISE EXCEPTION 'listing_price_identity_forbidden' USING ERRCODE='42501';
 END IF;
 IF identity_row.type='business' THEN
  PERFORM 1 FROM public.business_members m
  WHERE m.business_account_id=identity_row.business_account_id
    AND m.user_id=actor AND m.status='active' FOR SHARE;
  IF NOT FOUND THEN
   RAISE EXCEPTION 'listing_price_identity_forbidden' USING ERRCODE='42501';
  END IF;
 END IF;
 IF public.current_user_has_identity_access(active_id) IS DISTINCT FROM true THEN
  RAISE EXCEPTION 'listing_price_identity_forbidden' USING ERRCODE='42501';
 END IF;
 RETURN active_id;
END $fn$;

REVOKE ALL ON FUNCTION listing_publication_private.require_status_actor_v1(uuid,uuid)
 FROM PUBLIC,anon,authenticated,service_role;

CREATE OR REPLACE FUNCTION public.get_my_listing_publication_journey_v2(
 p_expected_user_id uuid,p_expected_identity_id uuid,p_request_key uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path=pg_catalog,pg_temp AS $f$
DECLARE a listing_publication_private.attempts; BEGIN
 PERFORM listing_publication_private.require_status_actor_v1(p_expected_user_id,p_expected_identity_id);
 SELECT * INTO a FROM listing_publication_private.attempts
 WHERE actor_user_id=p_expected_user_id AND identity_id=p_expected_identity_id AND request_key=p_request_key FOR SHARE;
 IF NOT FOUND THEN RETURN jsonb_build_object('snapshot',NULL,'receipt',NULL,'intent_closed',EXISTS(
  SELECT 1 FROM listing_publication_private.closed_journey_requests WHERE actor_user_id=p_expected_user_id
  AND identity_id=p_expected_identity_id AND request_key=p_request_key)); END IF;
 PERFORM listing_publication_private.assert_non_horse_attempt_v1(a.id);
 RETURN jsonb_build_object('snapshot',listing_publication_private.snapshot(a.id),
   'receipt',listing_publication_private.final_receipt(a.id),'intent_closed',a.state IN('cancelled','expired','deleted'));
END $f$;
