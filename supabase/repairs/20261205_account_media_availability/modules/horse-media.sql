-- Public eligibility uses the current private or business account owner.
-- Existing owner access, publication lineage, response fields and ACLs are retained.
CREATE OR REPLACE FUNCTION horse_publication_private.media_binding(p_attempt uuid,p_ordinal integer,p_public boolean,p_identity uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $f$
 SELECT jsonb_build_object('schema_version',1,'attempt_id',a.id,'ordinal',s.ordinal,
  'bucket_id',o.bucket_id,'object_path',o.object_path,'sha256',encode(g.web_sha256,'hex'),'bytes',g.web_bytes)
 FROM horse_publication_private.commands c JOIN listing_publication_private.attempts a ON a.id=c.attempt_id
 JOIN horse_publication_private.gallery g ON g.attempt_id=a.id AND g.horse_offer_id=c.horse_offer_id
 JOIN public.horse_offers h ON h.id=g.horse_offer_id AND h.identity_id=c.identity_id
 JOIN public.identities identity_row ON identity_row.id=h.identity_id AND identity_row.status='active'
 LEFT JOIN public.business_accounts business ON business.id=identity_row.business_account_id
 JOIN public.horse_offer_images i ON i.id=g.image_id AND i.horse_offer_id=h.id AND i.identity_id=h.identity_id
 JOIN public.horse_offer_publication_events e ON e.id=c.publication_event_id AND e.horse_offer_id=h.id
 JOIN listing_publication_private.slots s ON s.id=g.slot_id AND s.attempt_id=a.id
 JOIN listing_publication_private.objects o ON o.id=g.object_id AND o.slot_id=s.id AND o.attempt_id=a.id AND o.kind='web'
 JOIN listing_publication_private.web_images w ON w.slot_id=s.id AND w.attempt_id=a.id
 WHERE a.id=p_attempt AND s.ordinal=p_ordinal AND a.state='published' AND c.state='published'
  AND a.actor_user_id=c.actor_user_id AND a.identity_id=c.identity_id AND a.request_key=c.request_key
  AND e.identity_id=c.identity_id AND e.actor_user_id=c.actor_user_id AND e.submission_key=a.id AND e.decision='published'
  AND w.state='ready' AND w.ready_id=g.ready_id AND w.ready_at IS NOT NULL
  AND w.intent->>'web_sha256'=encode(g.web_sha256,'hex') AND w.intent->>'web_bytes'=g.web_bytes::text
  AND w.intent->>'source_sha256'=encode(s.expected_source_sha256,'hex') AND w.intent->>'source_bytes'=s.expected_source_bytes::text
  AND o.bucket_id='listing-publication-private' AND o.object_path='v1/'||a.id::text||'/'||s.id::text||'/web-v1.webp'
  AND i.original_url='/api/v2/horse-media/'||a.id::text||'/'||s.ordinal::text
  AND i.medium_url=i.original_url AND i.thumb_url=i.original_url AND i.storage_path=o.object_path
  AND NOT EXISTS(SELECT 1 FROM listing_publication_private.cleanup q WHERE q.object_id=o.id)
  AND CASE WHEN p_public THEN horse_publication_private.is_public(h.id)
   AND account_lifecycle_private.account_is_available(
    CASE WHEN identity_row.type='private' THEN identity_row.user_id
     WHEN identity_row.type='business' THEN business.owner_user_id END)
   ELSE h.identity_id=p_identity END;
$f$;
