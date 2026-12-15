-- Reference-only backfill of finalized managed services. Never substitute
-- created_at, updated_at, activity rollout time or installation time for the
-- service's saved first publication. Existing source rows are not rewritten.
-- Receipts identify the publishing actor (possibly a business member), not a
-- historical business owner. Installation captures the current canonical owner
-- of this currently valid public history; subsequent owner changes cannot adopt
-- the immutable captured event, even after a new follow is created.
INSERT INTO profile_news_private.service_events(kind,content_id,identity_id,owner_user_id,first_published_at,publication_xid)
SELECT 'service',s.id::text,s.identity_id,profile_news_private.canonical_owner(s.identity_id),s.published_at,pg_current_xact_id()
FROM public.services s
JOIN service_publication_private.heads h ON h.service_id=s.id
JOIN service_publication_private.events e ON e.id=h.event_id AND e.service_id=s.id AND e.identity_id=s.identity_id
JOIN service_publication_private.commands c ON c.attempt_id=e.submission_key AND c.service_id=s.id
 AND c.identity_id=s.identity_id AND c.actor_user_id=e.actor_user_id AND c.state='published' AND c.publication_event_id=e.id
WHERE s.status IN('published','archived') AND s.published_at IS NOT NULL AND isfinite(s.published_at)
 AND e.decision='published' AND profile_news_private.canonical_owner(s.identity_id) IS NOT NULL
 AND service_publication_private.has_current_publication(s.id)
 AND NOT owner_content_removal_private.is_removed('service',s.id)
ON CONFLICT(kind,content_id) DO NOTHING;
