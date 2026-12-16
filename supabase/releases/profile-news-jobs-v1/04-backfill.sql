-- Reference-only backfill of finalized managed jobs. A completed publication
-- request must still match the source identity and original saved publication.
-- Paused/closed history is captured with its original time, but live public
-- predicates suppress it until legitimately resumed. Expired and removed jobs
-- never become visible merely because this release is installed.
-- Historical receipts name the publishing actor, not a historical business owner;
-- existing valid history is bound once to the current canonical owner. Later
-- ownership changes cannot adopt captured events, including on backfill replay.
INSERT INTO profile_news_private.job_events(kind,content_id,identity_id,owner_user_id,first_published_at,
 publication_xid,publication_actor_user_id,publication_request_key)
SELECT DISTINCT ON(j.id) 'job',j.id::text,j.identity_id,profile_news_private.canonical_owner(j.identity_id),
 j.published_at,pg_current_xact_id(),r.actor_user_id,r.request_key
FROM public.jobs j JOIN jobs_private.requests r ON r.identity_id=j.identity_id AND r.operation='publish'
 AND r.request->>'job_id'=j.id::text
WHERE j.status IN('published','paused','closed') AND j.published_at IS NOT NULL AND isfinite(j.published_at)
 AND profile_news_private.canonical_owner(j.identity_id) IS NOT NULL
 AND profile_news_private.job_publication_matches(j,r)
 AND NOT owner_content_removal_private.is_removed('job',j.id)
ORDER BY j.id,r.created_at,r.actor_user_id,r.request_key
ON CONFLICT(kind,content_id) DO NOTHING;
