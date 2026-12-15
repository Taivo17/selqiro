-- Existing published canonical rows only. No draft adoption and no source time
-- rewrite. Baseline events become visible together when this installation commits.
INSERT INTO profile_news_private.events(kind,content_id,identity_id,owner_user_id,first_published_at,publication_xid)
SELECT 'listing',l.id::text,l.identity_id,owner.id,l.created_at,pg_current_xact_id()
FROM public.listings l CROSS JOIN LATERAL(SELECT profile_news_private.canonical_owner(l.identity_id) id)owner
WHERE l.status IN('active','paused','sold') AND l.identity_id IS NOT NULL AND owner.id IS NOT NULL
 AND l.user_id=owner.id AND l.created_at IS NOT NULL AND isfinite(l.created_at)
UNION ALL
SELECT 'horse_offer',h.id::text,h.identity_id,owner.id,h.published_at,pg_current_xact_id()
FROM public.horse_offers h CROSS JOIN LATERAL(SELECT profile_news_private.canonical_owner(h.identity_id) id)owner
WHERE h.published_at IS NOT NULL AND isfinite(h.published_at) AND h.identity_id IS NOT NULL AND owner.id IS NOT NULL
 AND h.status IN('published','paused','closed','archived')
UNION ALL
SELECT 'announcement',p.id::text,p.identity_id,p.user_id,p.first_published_at,pg_current_xact_id()
FROM profile_announcements_private.posts p WHERE p.first_published_at IS NOT NULL AND isfinite(p.first_published_at)
 AND p.user_id=profile_news_private.canonical_owner(p.identity_id)
ON CONFLICT(kind,content_id) DO NOTHING;
