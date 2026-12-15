-- A separate immutable ledger preserves every installed v1 reader and cursor.
-- Only finalized managed service publications enter News; no legacy migration.
CREATE TABLE profile_news_private.service_events (
 kind text COLLATE "C" NOT NULL DEFAULT 'service' CHECK(kind='service'),
 content_id text COLLATE "C" NOT NULL CHECK(length(content_id) BETWEEN 1 AND 64),
 identity_id uuid NOT NULL REFERENCES public.identities(id) ON DELETE CASCADE,
 owner_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 first_published_at timestamptz NOT NULL CHECK(isfinite(first_published_at)),
 publication_xid xid8 NOT NULL,
 PRIMARY KEY(kind,content_id)
);
CREATE INDEX profile_news_author_services ON profile_news_private.service_events
 (identity_id,owner_user_id,first_published_at DESC,kind,content_id);
ALTER TABLE profile_news_private.service_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE profile_news_private.service_events FROM PUBLIC,anon,authenticated,service_role;
CREATE TABLE profile_news_private.views_v2 (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 identity_id uuid NOT NULL REFERENCES public.identities(id) ON DELETE CASCADE,
 scope_revision uuid NOT NULL,
 publication_snapshot pg_snapshot NOT NULL,
 window_start timestamptz NOT NULL,
 window_end timestamptz NOT NULL,
 period_offset integer NOT NULL CHECK(period_offset BETWEEN 0 AND 5200),
 created_at timestamptz NOT NULL,
 expires_at timestamptz NOT NULL,
 CHECK(isfinite(window_start) AND isfinite(window_end) AND window_end-window_start=interval '168 hours'),
 CHECK(isfinite(created_at) AND expires_at=created_at+interval '30 minutes')
);
CREATE INDEX profile_news_views_v2_owner ON profile_news_private.views_v2(user_id,created_at DESC,id);
ALTER TABLE profile_news_private.views_v2 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE profile_news_private.views_v2 FROM PUBLIC,anon,authenticated,service_role;

CREATE VIEW profile_news_private.events_v2 AS
 SELECT kind,content_id,identity_id,owner_user_id,first_published_at,publication_xid FROM profile_news_private.events
 UNION ALL
 SELECT kind,content_id,identity_id,owner_user_id,first_published_at,publication_xid FROM profile_news_private.service_events;
REVOKE ALL ON TABLE profile_news_private.events_v2 FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION profile_news_private.capture_service_event() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE s public.services;v_owner uuid;
BEGIN
 IF NEW.state IS DISTINCT FROM 'published' OR NEW.publication_event_id IS NULL THEN RETURN NEW; END IF;
 SELECT * INTO s FROM public.services WHERE id=NEW.service_id AND identity_id=NEW.identity_id;
 IF NOT FOUND OR s.status NOT IN('published','archived') OR s.published_at IS NULL OR NOT isfinite(s.published_at) THEN RETURN NEW; END IF;
 v_owner:=profile_news_private.canonical_owner(s.identity_id);
 IF v_owner IS NULL OR NOT EXISTS(SELECT 1 FROM service_publication_private.heads h
   JOIN service_publication_private.events e ON e.id=h.event_id AND e.service_id=h.service_id
   WHERE h.service_id=s.id AND e.id=NEW.publication_event_id AND e.submission_key=NEW.attempt_id
    AND e.identity_id=s.identity_id AND e.actor_user_id=NEW.actor_user_id AND e.decision='published')
  OR NOT service_publication_private.has_current_publication(s.id) THEN RETURN NEW; END IF;
 -- The command becomes published only after the immutable final receipt and
 -- head are present. The source preserves the actual first-published time.
 -- A business member may be the actor; News ownership belongs to the identity
 -- and is captured independently from that actor, once, under its current owner.
 INSERT INTO profile_news_private.service_events(kind,content_id,identity_id,owner_user_id,first_published_at,publication_xid)
 VALUES('service',s.id::text,s.identity_id,v_owner,s.published_at,pg_current_xact_id())
 ON CONFLICT(kind,content_id) DO NOTHING;
 RETURN NEW;
END $fn$;
CREATE TRIGGER profile_news_service_first AFTER INSERT OR UPDATE OF state ON service_publication_private.commands
 FOR EACH ROW EXECUTE FUNCTION profile_news_private.capture_service_event();
CREATE TRIGGER profile_news_service_event_immutable BEFORE UPDATE ON profile_news_private.service_events
 FOR EACH ROW EXECUTE FUNCTION profile_news_private.preserve_event();
REVOKE ALL ON FUNCTION profile_news_private.capture_service_event() FROM PUBLIC,anon,authenticated,service_role;
