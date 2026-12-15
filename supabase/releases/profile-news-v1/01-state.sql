-- Reference-only first-publication ledger. No card content or private media.
CREATE SCHEMA profile_news_private AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA profile_news_private FROM PUBLIC,anon,authenticated,service_role;
CREATE TABLE profile_news_private.events (
 kind text COLLATE "C" NOT NULL CHECK(kind IN('listing','horse_offer','announcement')),
 content_id text COLLATE "C" NOT NULL CHECK(length(content_id) BETWEEN 1 AND 64),
 identity_id uuid NOT NULL REFERENCES public.identities(id) ON DELETE CASCADE,
 owner_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 first_published_at timestamptz NOT NULL CHECK(isfinite(first_published_at)),
 publication_xid xid8 NOT NULL,
 PRIMARY KEY(kind,content_id)
);
CREATE INDEX profile_news_author_events ON profile_news_private.events
 (identity_id,owner_user_id,first_published_at DESC,kind,content_id);
CREATE TABLE profile_news_private.scopes (
 identity_id uuid PRIMARY KEY REFERENCES public.identities(id) ON DELETE CASCADE,
 revision uuid NOT NULL
);
CREATE TABLE profile_news_private.views (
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
CREATE INDEX profile_news_views_owner ON profile_news_private.views(user_id,created_at DESC,id);
ALTER TABLE profile_news_private.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE profile_news_private.scopes ENABLE ROW LEVEL SECURITY;
ALTER TABLE profile_news_private.views ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA profile_news_private FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION profile_news_private.canonical_owner(p_identity uuid) RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT CASE WHEN i.type='private' THEN i.user_id WHEN i.type='business' THEN b.owner_user_id END
 FROM public.identities i LEFT JOIN public.business_accounts b ON b.id=i.business_account_id
 WHERE i.id=p_identity;
$fn$;
CREATE FUNCTION profile_news_private.capture_event() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE v_kind text:=TG_ARGV[0]; v_identity uuid; v_owner uuid; v_id text; v_at timestamptz;
BEGIN
 IF v_kind='listing' THEN
  IF NEW.status IS DISTINCT FROM 'active' THEN RETURN NEW; END IF;
  v_identity:=NEW.identity_id;v_id:=NEW.id::text;v_at:=NEW.created_at;
 ELSIF v_kind='horse_offer' THEN
  IF NEW.status IS DISTINCT FROM 'published' OR NEW.published_at IS NULL THEN RETURN NEW; END IF;
  v_identity:=NEW.identity_id;v_id:=NEW.id::text;v_at:=NEW.published_at;
 ELSIF v_kind='announcement' THEN
  IF NEW.state IS DISTINCT FROM 'published' OR NEW.first_published_at IS NULL THEN RETURN NEW; END IF;
  v_identity:=NEW.identity_id;v_id:=NEW.id::text;v_at:=NEW.first_published_at;
 ELSE RAISE EXCEPTION 'news_capture_invalid'; END IF;
 v_owner:=profile_news_private.canonical_owner(v_identity);
 IF v_owner IS NULL OR v_at IS NULL OR NOT isfinite(v_at) THEN RETURN NEW; END IF;
 -- Canonical insertion may precede the final receipt inside this same
 -- publication transaction. Readers, not this trigger, check finality.
 INSERT INTO profile_news_private.events(kind,content_id,identity_id,owner_user_id,first_published_at,publication_xid)
 VALUES(v_kind,v_id,v_identity,v_owner,v_at,pg_current_xact_id()) ON CONFLICT(kind,content_id) DO NOTHING;
 RETURN NEW;
END $fn$;
CREATE TRIGGER profile_news_listing_first AFTER INSERT OR UPDATE OF status ON public.listings
 FOR EACH ROW EXECUTE FUNCTION profile_news_private.capture_event('listing');
CREATE TRIGGER profile_news_horse_first AFTER INSERT OR UPDATE OF status,published_at ON public.horse_offers
 FOR EACH ROW EXECUTE FUNCTION profile_news_private.capture_event('horse_offer');
CREATE TRIGGER profile_news_announcement_first AFTER INSERT OR UPDATE OF state,first_published_at ON profile_announcements_private.posts
 FOR EACH ROW EXECUTE FUNCTION profile_news_private.capture_event('announcement');
CREATE FUNCTION profile_news_private.preserve_event() RETURNS trigger
LANGUAGE plpgsql SET search_path=pg_catalog AS $fn$
BEGIN RAISE EXCEPTION 'news_event_immutable' USING ERRCODE='55000'; END $fn$;
CREATE TRIGGER profile_news_event_immutable BEFORE UPDATE ON profile_news_private.events
 FOR EACH ROW EXECUTE FUNCTION profile_news_private.preserve_event();
CREATE FUNCTION profile_news_private.invalidate_follow_scope() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE v_identity uuid:=CASE WHEN TG_OP='DELETE' THEN OLD.follower_identity_id ELSE NEW.follower_identity_id END;
BEGIN
 INSERT INTO profile_news_private.scopes(identity_id,revision)
 SELECT v_identity,gen_random_uuid() WHERE EXISTS(SELECT 1 FROM public.identities WHERE id=v_identity)
 ON CONFLICT(identity_id) DO UPDATE SET revision=excluded.revision;
 IF TG_OP='UPDATE' AND NEW.follower_identity_id IS DISTINCT FROM OLD.follower_identity_id THEN
  INSERT INTO profile_news_private.scopes(identity_id,revision)
  SELECT OLD.follower_identity_id,gen_random_uuid() WHERE EXISTS(SELECT 1 FROM public.identities WHERE id=OLD.follower_identity_id)
  ON CONFLICT(identity_id) DO UPDATE SET revision=excluded.revision;
 END IF;
 RETURN CASE WHEN TG_OP='DELETE' THEN OLD ELSE NEW END;
END $fn$;
CREATE TRIGGER profile_news_follow_scope AFTER INSERT OR UPDATE OR DELETE ON profile_following_private.pairs
 FOR EACH ROW EXECUTE FUNCTION profile_news_private.invalidate_follow_scope();
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA profile_news_private FROM PUBLIC,anon,authenticated,service_role;
