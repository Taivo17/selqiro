-- Public eligibility uses the current private or business account owner.
-- Existing owner access, publication lineage, response fields and ACLs are retained.
CREATE OR REPLACE FUNCTION public.get_public_listing_media_binding_v1(p_attempt_id uuid,p_ordinal integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,auth,pg_temp AS $f$
DECLARE v jsonb;
BEGIN
 PERFORM listing_publication_private.require_upload_service();
 IF p_ordinal IS NULL OR p_ordinal NOT BETWEEN 0 AND 9 THEN RETURN NULL; END IF;
 SELECT jsonb_build_object('schema_version',1,'attempt_id',g.media_attempt_id,'ordinal',g.media_ordinal,'bucket_id',o.bucket_id,
  'object_path',o.object_path,'sha256',w.intent->>'web_sha256','bytes',(w.intent->>'web_bytes')::integer) INTO v
 FROM listing_publication_private.publications p JOIN listing_publication_private.attempts a ON a.id=p.attempt_id
 JOIN public.listings l ON l.id=p.listing_id JOIN public.identities i ON i.id=l.identity_id
 LEFT JOIN public.business_accounts business ON business.id=i.business_account_id
 JOIN LATERAL listing_publication_private.managed_image_origins_v1(a.id) g
  ON g.media_attempt_id=p_attempt_id AND g.media_ordinal=p_ordinal
 JOIN listing_publication_private.attempts origin ON origin.id=g.media_attempt_id AND origin.state='published' AND origin.identity_id=a.identity_id
 JOIN listing_publication_private.slots s ON s.id=g.slot_id
 JOIN listing_publication_private.objects o ON o.slot_id=s.id AND o.attempt_id=g.media_attempt_id AND o.kind='web'
 JOIN listing_publication_private.web_images w ON w.slot_id=s.id AND w.attempt_id=g.media_attempt_id AND (g.attached_ready_id IS NULL OR g.attached_ready_id=w.ready_id) AND w.state='ready'
 JOIN public.listing_images li ON li.listing_id=l.id AND li.sort_order=g.ordinal AND li.user_id=a.actor_user_id
  AND li.original_url=g.canonical_url
  AND li.medium_url=li.original_url AND li.thumb_url=li.original_url
 WHERE a.id=listing_publication_private.managed_image_root_v1(p_attempt_id) AND a.state='published' AND p.state='published' AND l.status='active'
  AND l.active_until>clock_timestamp() AND i.status='active' AND l.identity_id=a.identity_id
  AND account_lifecycle_private.account_is_available(
   CASE WHEN i.type='private' THEN i.user_id WHEN i.type='business' THEN business.owner_user_id END)
  AND NOT EXISTS(SELECT 1 FROM listing_publication_private.cleanup c WHERE c.object_id=o.id);
 RETURN v;
END $f$;
