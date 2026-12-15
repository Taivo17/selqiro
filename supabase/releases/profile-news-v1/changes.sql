-- Reviewed additive release: reference ledger, bounded personal views and read RPCs.
-- Existing content, follows, publication receipts and Storage objects are not rewritten.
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

CREATE FUNCTION profile_news_private.require_actor(p_user uuid,p_identity uuid) RETURNS void
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE v_active uuid;v_ok boolean;
BEGIN
 IF auth.role() IS DISTINCT FROM 'authenticated' OR auth.uid() IS DISTINCT FROM p_user OR p_user IS NULL THEN
  RAISE EXCEPTION 'news_auth_changed' USING ERRCODE='42501'; END IF;
 IF NOT profile_announcements_private.valid_id(p_user) OR NOT profile_announcements_private.valid_id(p_identity) THEN
  RAISE EXCEPTION 'news_input_invalid' USING ERRCODE='22023'; END IF;
 SELECT p.active_identity_id,coalesce(i.status='active' AND account_lifecycle_private.account_is_available(p_user)
  AND ((i.type='private' AND i.user_id=p_user AND i.business_account_id IS NULL)
   OR (i.type='business' AND b.owner_user_id=p_user AND b.status='active'
    AND EXISTS(SELECT 1 FROM public.business_members m WHERE m.business_account_id=b.id AND m.user_id=p_user AND m.status='active'))),false)
 INTO v_active,v_ok FROM (SELECT 1) seed LEFT JOIN public.profiles p ON p.id=p_user
 LEFT JOIN public.identities i ON i.id=p.active_identity_id LEFT JOIN public.business_accounts b ON b.id=i.business_account_id;
 IF v_active IS DISTINCT FROM p_identity THEN RAISE EXCEPTION 'news_context_changed' USING ERRCODE='42501'; END IF;
 IF NOT v_ok THEN RAISE EXCEPTION 'news_forbidden' USING ERRCODE='42501'; END IF;
END $fn$;
CREATE FUNCTION profile_news_private.authors(p_user uuid,p_identity uuid)
RETURNS TABLE(identity_id uuid,owner_user_id uuid) LANGUAGE sql STABLE SECURITY DEFINER
SET search_path=pg_catalog SET plan_cache_mode='force_custom_plan' AS $fn$
 WITH candidates AS (
  SELECT p_identity identity_id,p_user owner_user_id
  UNION ALL
  SELECT f.target_identity_id,f.target_user_id FROM profile_following_private.pairs f
  WHERE f.follower_identity_id=p_identity AND f.follower_user_id=p_user AND f.is_following
   AND f.target_identity_id<>p_identity AND f.target_user_id<>p_user
 )
 -- Set-wise equivalent of public_owner plus the News link/hide requirements.
 -- Keep this truth table paired with the pinned public_owner/account predicates.
 SELECT c.identity_id,c.owner_user_id FROM candidates c
 JOIN public.identities i ON i.id=c.identity_id AND i.status='active'
 LEFT JOIN public.business_accounts b ON b.id=i.business_account_id
 JOIN public.identity_profiles ip ON ip.identity_id=i.id AND nullif(btrim(ip.slug),'') IS NOT NULL
 JOIN account_lifecycle_private.account_states s ON s.account_user_id=c.owner_user_id AND s.state='active' AND s.revision>0
 JOIN auth.users u ON u.id=c.owner_user_id AND u.deleted_at IS NULL
  AND (u.banned_until IS NULL OR u.banned_until<=statement_timestamp())
  AND (u.created_at IS NULL OR isfinite(u.created_at))
 WHERE ((i.type='private' AND i.user_id=c.owner_user_id AND i.business_account_id IS NULL)
  OR (i.type='business' AND b.status='active' AND b.owner_user_id=c.owner_user_id))
 AND NOT EXISTS(SELECT 1 FROM public.user_blocks b WHERE
  (b.blocker_id=p_user AND b.blocked_id=c.owner_user_id) OR (b.blocked_id=p_user AND b.blocker_id=c.owner_user_id))
 AND NOT EXISTS(SELECT 1 FROM provider_controls_private.hidden_providers h WHERE h.viewer_user_id=p_user
  AND h.provider_identity_id=c.identity_id AND h.hidden_until>statement_timestamp());
$fn$;
CREATE FUNCTION profile_news_private.eligible(e profile_news_private.events,p_user uuid) RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 IF profile_announcements_private.public_owner(e.identity_id,p_user) IS DISTINCT FROM e.owner_user_id
 OR EXISTS(SELECT 1 FROM provider_controls_private.hidden_providers h WHERE h.viewer_user_id=p_user
  AND h.provider_identity_id=e.identity_id AND h.hidden_until>statement_timestamp()) THEN RETURN false; END IF;
 IF e.kind='listing' THEN
  RETURN EXISTS(SELECT 1 FROM public.listings l WHERE l.id=e.content_id::bigint AND l.identity_id=e.identity_id
   AND l.user_id=e.owner_user_id AND discovery_private.eligible('listing',e.content_id,'{"query":""}'::jsonb,p_user));
 ELSIF e.kind='horse_offer' THEN
  RETURN EXISTS(SELECT 1 FROM public.horse_offers h WHERE h.id=e.content_id::uuid AND h.identity_id=e.identity_id
   AND discovery_private.eligible('horse_offer',e.content_id,'{"query":""}'::jsonb,p_user));
 ELSE
  RETURN EXISTS(SELECT 1 FROM profile_announcements_private.posts p WHERE p.id=e.content_id::uuid
   AND p.identity_id=e.identity_id AND p.user_id=e.owner_user_id AND p.state='published'
   AND NOT EXISTS(SELECT 1 FROM unnest(p.asset_ids) chosen(id)
    LEFT JOIN profile_announcements_private.assets a ON a.id=chosen.id
    WHERE a.id IS NULL OR a.status IS DISTINCT FROM 'ready' OR a.announcement_id IS DISTINCT FROM p.id
     OR a.identity_id IS DISTINCT FROM p.identity_id OR a.user_id IS DISTINCT FROM p.user_id));
 END IF;
END $fn$;
CREATE FUNCTION profile_news_private.publisher(p_identity uuid) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT jsonb_build_object('identityId',i.id,'slug',ip.slug,
  'displayName',coalesce(nullif(btrim(ip.display_name),''),nullif(btrim(i.display_name),''),'Selqiro'),
  'avatarUrl',CASE WHEN ip.avatar_url ~ '^https?://' OR ip.avatar_url ~ '^/[^/]' THEN ip.avatar_url END)
 FROM public.identities i JOIN public.identity_profiles ip ON ip.identity_id=i.id WHERE i.id=p_identity;
$fn$;
CREATE FUNCTION profile_news_private.card(e profile_news_private.events) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog SET TimeZone='UTC' AS $fn$
DECLARE result jsonb;
BEGIN
 IF e.kind='announcement' THEN
  SELECT profile_announcements_private.post_json(p,false) INTO result FROM profile_announcements_private.posts p WHERE p.id=e.content_id::uuid;
 ELSE result:=discovery_private.card(e.kind,e.content_id); END IF;
 RETURN result;
END $fn$;
CREATE FUNCTION profile_news_private.read_view(p_user uuid,p_identity uuid,p_view uuid)
RETURNS profile_news_private.views LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE v profile_news_private.views;
BEGIN
 PERFORM profile_news_private.require_actor(p_user,p_identity);
 SELECT * INTO v FROM profile_news_private.views WHERE id=p_view AND user_id=p_user AND identity_id=p_identity;
 IF NOT FOUND OR v.expires_at<=clock_timestamp() THEN RAISE EXCEPTION 'news_snapshot_expired' USING ERRCODE='22023'; END IF;
 IF v.scope_revision IS DISTINCT FROM coalesce((SELECT revision FROM profile_news_private.scopes WHERE identity_id=p_identity),'00000000-0000-0000-0000-000000000000'::uuid) THEN
  RAISE EXCEPTION 'news_context_changed' USING ERRCODE='40001'; END IF;
 RETURN v;
END $fn$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA profile_news_private FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION profile_news_private.cursor(p_view uuid,p_mode text,p_author uuid,p_group text,p_at timestamptz,p_kind text,p_id text)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path=pg_catalog SET TimeZone='UTC' AS $fn$
 SELECT replace(encode(convert_to(jsonb_build_object('v',1,'view',p_view,'mode',p_mode,'author',p_author,
  'group',p_group,'at',p_at,'kind',p_kind,'id',p_id)::text,'UTF8'),'base64'),E'\n','');
$fn$;
CREATE FUNCTION profile_news_private.parse_cursor(p_cursor text,p_view uuid,p_mode text,p_author uuid,p_group text)
RETURNS jsonb LANGUAGE plpgsql IMMUTABLE SET search_path=pg_catalog AS $fn$
DECLARE c jsonb;t timestamptz;
BEGIN
 IF p_cursor IS NULL THEN RETURN NULL; END IF;
 IF length(p_cursor) NOT BETWEEN 1 AND 2048 OR p_cursor!~'^[A-Za-z0-9+/=]+$' THEN
  RAISE EXCEPTION 'news_snapshot_invalid' USING ERRCODE='22023'; END IF;
 BEGIN c:=convert_from(decode(p_cursor,'base64'),'UTF8')::jsonb;t:=(c->>'at')::timestamptz;
 EXCEPTION WHEN OTHERS THEN RAISE EXCEPTION 'news_snapshot_invalid' USING ERRCODE='22023'; END;
 IF jsonb_typeof(c) IS DISTINCT FROM 'object' THEN RAISE EXCEPTION 'news_snapshot_invalid' USING ERRCODE='22023'; END IF;
 IF (SELECT count(*) FROM jsonb_object_keys(c))<>8
 OR NOT c ?& ARRAY['v','view','mode','author','group','at','kind','id'] OR c->'v' IS DISTINCT FROM '1'::jsonb
 OR c->>'view' IS DISTINCT FROM p_view::text OR c->>'mode' IS DISTINCT FROM p_mode
 OR c->>'author' IS DISTINCT FROM p_author::text OR c->>'group' IS DISTINCT FROM p_group
 OR jsonb_typeof(c->'at') IS DISTINCT FROM 'string' OR t IS NULL OR NOT isfinite(t)
 OR char_length(c->>'at')>40 OR (c->>'at')!~'^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,6})?(Z|[+-]\d{2}:\d{2})$'
 OR jsonb_typeof(c->'id') IS DISTINCT FROM 'string' OR length(c->>'id') NOT BETWEEN 1 AND 64
 OR (p_mode='groups' AND (c->'kind' IS DISTINCT FROM 'null'::jsonb
  OR (c->>'id')!~'^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'))
 OR (p_mode='publisher' AND (jsonb_typeof(c->'kind') IS DISTINCT FROM 'string' OR (p_group='announcements' AND c->>'kind' IS DISTINCT FROM 'announcement')
  OR (p_group='listings' AND c->>'kind' NOT IN('listing','horse_offer'))
  OR (c->>'kind'='listing' AND (c->>'id')!~'^-?[0-9]{1,19}$')
  OR (c->>'kind'<>'listing' AND (c->>'id')!~'^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'))) THEN
  RAISE EXCEPTION 'news_snapshot_invalid' USING ERRCODE='22023'; END IF;
 RETURN c;
END $fn$;
CREATE FUNCTION profile_news_private.envelope(v profile_news_private.views,p_mode text) RETURNS jsonb
LANGUAGE sql IMMUTABLE SET search_path=pg_catalog SET TimeZone='UTC' AS $fn$
 SELECT jsonb_build_object('contract','profile-news-v1','mode',p_mode,'actorUserId',v.user_id,'actorIdentityId',v.identity_id,
  'snapshot',v.id,'windowStart',v.window_start,'windowEnd',v.window_end,'periodOffset',v.period_offset,'expiresAt',v.expires_at);
$fn$;
CREATE FUNCTION profile_news_private.group_card(v profile_news_private.views,p_author uuid,p_owner uuid,p_anchor timestamptz)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog SET TimeZone='UTC' AS $fn$
 WITH offers AS MATERIALIZED(
  SELECT e.* FROM profile_news_private.events e WHERE e.identity_id=p_author AND e.owner_user_id=p_owner
   AND e.kind IN('listing','horse_offer') AND e.first_published_at>=v.window_start AND e.first_published_at<v.window_end
   AND pg_visible_in_snapshot(e.publication_xid,v.publication_snapshot) AND profile_news_private.eligible(e,v.user_id)
  ORDER BY e.first_published_at DESC,e.kind,e.content_id LIMIT 5
 ), notices AS MATERIALIZED(
  SELECT e.* FROM profile_news_private.events e WHERE e.identity_id=p_author AND e.owner_user_id=p_owner
   AND e.kind='announcement' AND e.first_published_at>=v.window_start AND e.first_published_at<v.window_end
   AND pg_visible_in_snapshot(e.publication_xid,v.publication_snapshot) AND profile_news_private.eligible(e,v.user_id)
  ORDER BY e.first_published_at DESC,e.kind,e.content_id LIMIT 2
 )
 SELECT jsonb_build_object('publisher',profile_news_private.publisher(p_author),'anchor',p_anchor,
  'previews',coalesce((SELECT jsonb_agg(profile_news_private.card(p) ORDER BY p.first_published_at DESC,p.kind,p.content_id)
   FROM(SELECT * FROM offers ORDER BY first_published_at DESC,kind,content_id LIMIT 4)p),'[]'::jsonb),
  'announcement',(SELECT profile_news_private.card(n) FROM notices n ORDER BY first_published_at DESC,kind,content_id LIMIT 1),
  'hasMoreListings',(SELECT count(*)>4 FROM offers),'hasMoreAnnouncements',(SELECT count(*)>1 FROM notices));
$fn$;
CREATE FUNCTION public.get_my_profile_news_v1(p_expected_user_id uuid,p_expected_identity_id uuid,p_view_id uuid,p_cursor text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog SET TimeZone='UTC'
SET plan_cache_mode='force_custom_plan' AS $fn$
DECLARE v profile_news_private.views;c jsonb;candidate record;groups jsonb:='[]'::jsonb;
 last_at timestamptz;last_id uuid;more boolean:=false;older boolean;followed boolean;
BEGIN
 v:=profile_news_private.read_view(p_expected_user_id,p_expected_identity_id,p_view_id);
 c:=profile_news_private.parse_cursor(p_cursor,v.id,'groups',NULL,NULL);
 -- One indexed latest-event seek per allowed identity, followed by anchor sort.
 -- Live eligibility is evaluated in that order until eleven eligible groups.
 -- A prolific, removed or hidden author is skipped without an arbitrary cap.
 FOR candidate IN
  WITH authors AS MATERIALIZED(SELECT * FROM profile_news_private.authors(v.user_id,v.identity_id)),
  anchors AS(
   SELECT a.identity_id,a.owner_user_id,latest.first_published_at anchor FROM authors a
   CROSS JOIN LATERAL(SELECT e.first_published_at FROM profile_news_private.events e
    WHERE e.identity_id=a.identity_id AND e.owner_user_id=a.owner_user_id
     AND e.first_published_at>=v.window_start AND e.first_published_at<v.window_end
     AND pg_visible_in_snapshot(e.publication_xid,v.publication_snapshot)
    ORDER BY e.first_published_at DESC,e.kind,e.content_id LIMIT 1)latest
  ) SELECT * FROM anchors a WHERE c IS NULL OR a.anchor<(c->>'at')::timestamptz
   OR (a.anchor=(c->>'at')::timestamptz AND a.identity_id>(c->>'id')::uuid)
  ORDER BY a.anchor DESC,a.identity_id
 LOOP
  IF NOT EXISTS(SELECT 1 FROM profile_news_private.events e WHERE e.identity_id=candidate.identity_id AND e.owner_user_id=candidate.owner_user_id
   AND e.first_published_at>=v.window_start AND e.first_published_at<v.window_end
   AND pg_visible_in_snapshot(e.publication_xid,v.publication_snapshot) AND profile_news_private.eligible(e,v.user_id)) THEN CONTINUE; END IF;
  IF jsonb_array_length(groups)=10 THEN more:=true;EXIT;END IF;
  groups:=groups||jsonb_build_array(profile_news_private.group_card(v,candidate.identity_id,candidate.owner_user_id,candidate.anchor));
  last_at:=candidate.anchor;last_id:=candidate.identity_id;
 END LOOP;
 SELECT EXISTS(SELECT 1 FROM profile_news_private.authors(v.user_id,v.identity_id) WHERE identity_id<>v.identity_id) INTO followed;
 SELECT v.period_offset<5200 AND EXISTS(SELECT 1 FROM profile_news_private.authors(v.user_id,v.identity_id) a WHERE EXISTS(
  SELECT 1 FROM profile_news_private.events e WHERE e.identity_id=a.identity_id AND e.owner_user_id=a.owner_user_id
   AND e.first_published_at<v.window_start AND pg_visible_in_snapshot(e.publication_xid,v.publication_snapshot)
   AND profile_news_private.eligible(e,v.user_id))) INTO older;
 RETURN profile_news_private.envelope(v,'groups')||jsonb_build_object('groups',groups,
  'nextCursor',CASE WHEN more THEN profile_news_private.cursor(v.id,'groups',NULL,NULL,last_at,NULL,last_id::text) END,
  'hasFollowedProfiles',followed,'hasOlder',older);
END $fn$;
CREATE FUNCTION public.get_my_profile_news_author_v1(p_expected_user_id uuid,p_expected_identity_id uuid,p_view_id uuid,
 p_author_id uuid,p_content_group text,p_cursor text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog SET TimeZone='UTC'
SET plan_cache_mode='force_custom_plan' AS $fn$
DECLARE v profile_news_private.views;c jsonb;owner_id uuid;result jsonb;
BEGIN
 v:=profile_news_private.read_view(p_expected_user_id,p_expected_identity_id,p_view_id);
 IF p_content_group IS NULL OR p_content_group NOT IN('listings','announcements') OR p_author_id IS NULL THEN
  RAISE EXCEPTION 'news_input_invalid' USING ERRCODE='22023'; END IF;
 SELECT owner_user_id INTO owner_id FROM profile_news_private.authors(v.user_id,v.identity_id) WHERE identity_id=p_author_id;
 IF owner_id IS NULL THEN RAISE EXCEPTION 'news_author_unavailable' USING ERRCODE='42501'; END IF;
 c:=profile_news_private.parse_cursor(p_cursor,v.id,'publisher',p_author_id,p_content_group);
 WITH selected AS MATERIALIZED(
  SELECT e.* FROM profile_news_private.events e WHERE e.identity_id=p_author_id AND e.owner_user_id=owner_id
   AND ((p_content_group='listings' AND e.kind IN('listing','horse_offer')) OR (p_content_group='announcements' AND e.kind='announcement'))
   AND e.first_published_at>=v.window_start AND e.first_published_at<v.window_end
   AND pg_visible_in_snapshot(e.publication_xid,v.publication_snapshot) AND profile_news_private.eligible(e,v.user_id)
   AND (c IS NULL OR e.first_published_at<(c->>'at')::timestamptz OR (e.first_published_at=(c->>'at')::timestamptz
    AND (e.kind,e.content_id)>(c->>'kind' COLLATE "C",c->>'id' COLLATE "C")))
  ORDER BY e.first_published_at DESC,e.kind,e.content_id LIMIT 25
 ), page AS MATERIALIZED(SELECT * FROM selected ORDER BY first_published_at DESC,kind,content_id LIMIT 24),
 last_row AS(SELECT * FROM page ORDER BY first_published_at,kind DESC,content_id DESC LIMIT 1)
 SELECT profile_news_private.envelope(v,'publisher')||jsonb_build_object('publisher',profile_news_private.publisher(p_author_id),
  'kind',p_content_group,'items',coalesce((SELECT jsonb_agg(profile_news_private.card(p) ORDER BY first_published_at DESC,kind,content_id)
   FROM page p),'[]'::jsonb),'nextCursor',CASE WHEN (SELECT count(*) FROM selected)>24 THEN
   (SELECT profile_news_private.cursor(v.id,'publisher',p_author_id,p_content_group,first_published_at,kind,content_id) FROM last_row) END) INTO result;
 RETURN result;
END $fn$;
CREATE FUNCTION public.start_my_profile_news_v1(p_expected_user_id uuid,p_expected_identity_id uuid,p_period_offset integer DEFAULT 0,p_anchor_view_id uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET TimeZone='UTC' SET lock_timeout='2s' AS $fn$
DECLARE v profile_news_private.views;anchor profile_news_private.views;t timestamptz:=clock_timestamp();root_end timestamptz;captured pg_snapshot;scope_id uuid;
BEGIN
 PERFORM profile_news_private.require_actor(p_expected_user_id,p_expected_identity_id);
 IF p_period_offset IS NULL OR p_period_offset NOT BETWEEN 0 AND 5200 THEN RAISE EXCEPTION 'news_input_invalid' USING ERRCODE='22023'; END IF;
 IF p_anchor_view_id IS NOT NULL THEN
  anchor:=profile_news_private.read_view(p_expected_user_id,p_expected_identity_id,p_anchor_view_id);
  t:=anchor.created_at;root_end:=anchor.window_end+(anchor.period_offset*interval '168 hours');
  captured:=anchor.publication_snapshot;scope_id:=anchor.scope_revision;
 ELSE
  captured:=pg_current_snapshot();t:=clock_timestamp();root_end:=t;
  scope_id:=coalesce((SELECT revision FROM profile_news_private.scopes WHERE identity_id=p_expected_identity_id),'00000000-0000-0000-0000-000000000000'::uuid);
 END IF;
 -- Bound disposable view metadata per account; this limits live tokens, never
 -- content or history. Invalidated/expired tokens can always create a new view.
 PERFORM pg_advisory_xact_lock(hashtextextended('profile-news-view:'||p_expected_user_id::text,0));
 DELETE FROM profile_news_private.views WHERE id IN(
  SELECT id FROM profile_news_private.views WHERE user_id=p_expected_user_id
  ORDER BY created_at DESC,id OFFSET 31);
 INSERT INTO profile_news_private.views(user_id,identity_id,scope_revision,publication_snapshot,window_start,window_end,period_offset,created_at,expires_at)
 SELECT p_expected_user_id,p_expected_identity_id,
  scope_id,captured,root_end-((p_period_offset+1)*interval '168 hours'),root_end-(p_period_offset*interval '168 hours'),p_period_offset,t,t+interval '30 minutes'
 RETURNING * INTO v;
 RETURN public.get_my_profile_news_v1(p_expected_user_id,p_expected_identity_id,v.id,NULL);
END $fn$;
CREATE FUNCTION public.check_my_profile_news_v1(p_expected_user_id uuid,p_expected_identity_id uuid,p_view_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE v profile_news_private.views;fresh boolean;
BEGIN
 v:=profile_news_private.read_view(p_expected_user_id,p_expected_identity_id,p_view_id);
 SELECT EXISTS(SELECT 1 FROM profile_news_private.authors(v.user_id,v.identity_id) a WHERE EXISTS(
  SELECT 1 FROM profile_news_private.events e WHERE e.identity_id=a.identity_id AND e.owner_user_id=a.owner_user_id
   AND e.first_published_at>=v.window_start AND e.first_published_at<CASE WHEN v.period_offset=0 THEN statement_timestamp() ELSE v.window_end END
   AND (NOT pg_visible_in_snapshot(e.publication_xid,v.publication_snapshot) OR (v.period_offset=0 AND e.first_published_at>=v.window_end))
   AND profile_news_private.eligible(e,v.user_id))) INTO fresh;
 RETURN jsonb_build_object('contract','profile-news-v1','mode','refresh-check','actorUserId',v.user_id,
  'actorIdentityId',v.identity_id,'snapshot',v.id,'hasNew',fresh);
END $fn$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA profile_news_private FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.start_my_profile_news_v1(uuid,uuid,integer,uuid),public.get_my_profile_news_v1(uuid,uuid,uuid,text),
 public.get_my_profile_news_author_v1(uuid,uuid,uuid,uuid,text,text),public.check_my_profile_news_v1(uuid,uuid,uuid)
 FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.start_my_profile_news_v1(uuid,uuid,integer,uuid),public.get_my_profile_news_v1(uuid,uuid,uuid,text),
 public.get_my_profile_news_author_v1(uuid,uuid,uuid,uuid,text,text),public.check_my_profile_news_v1(uuid,uuid,uuid) TO authenticated;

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
