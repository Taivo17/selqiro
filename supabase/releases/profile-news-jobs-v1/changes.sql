-- Reviewed additive release: separate job ledger, v3 readers and canonical managed publisher avatars.
-- Existing content, follows, publication receipts and Storage objects are not rewritten.
-- Jobs have a separate immutable first-publication ledger. The accepted v1/v2
-- News ledgers, view tokens, readers and content source rows remain intact.
CREATE TABLE profile_news_private.job_events (
 kind text COLLATE "C" NOT NULL DEFAULT 'job' CHECK(kind='job'),
 content_id text COLLATE "C" NOT NULL CHECK(length(content_id) BETWEEN 1 AND 64),
 identity_id uuid NOT NULL REFERENCES public.identities(id) ON DELETE CASCADE,
 owner_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 first_published_at timestamptz NOT NULL CHECK(isfinite(first_published_at)),
 publication_xid xid8 NOT NULL,
 publication_actor_user_id uuid NOT NULL,
 publication_request_key uuid NOT NULL,
 PRIMARY KEY(kind,content_id)
);
CREATE INDEX profile_news_author_jobs ON profile_news_private.job_events
 (identity_id,owner_user_id,first_published_at DESC,kind,content_id);
ALTER TABLE profile_news_private.job_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE profile_news_private.job_events FROM PUBLIC,anon,authenticated,service_role;
CREATE TABLE profile_news_private.views_v3 (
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
CREATE INDEX profile_news_views_v3_owner ON profile_news_private.views_v3(user_id,created_at DESC,id);
ALTER TABLE profile_news_private.views_v3 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE profile_news_private.views_v3 FROM PUBLIC,anon,authenticated,service_role;


CREATE VIEW profile_news_private.events_v3 AS
 SELECT kind,content_id,identity_id,owner_user_id,first_published_at,publication_xid FROM profile_news_private.events_v2
 UNION ALL
 SELECT kind,content_id,identity_id,owner_user_id,first_published_at,publication_xid FROM profile_news_private.job_events;
REVOKE ALL ON TABLE profile_news_private.events_v3 FROM PUBLIC,anon,authenticated,service_role;

-- A completed canonical publish request is the job's final publication receipt.
-- Saved publish time is immutable in the accepted writer across edits, renewals
-- and status changes. Never derive News history from created/updated/install time.
CREATE FUNCTION profile_news_private.job_publication_matches(j public.jobs,r jobs_private.requests) RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE saved jsonb:=r.result->'job';published timestamptz;deadline timestamptz;
BEGIN
 IF j.id IS NULL OR j.status NOT IN('published','paused','closed') OR j.published_at IS NULL
  OR NOT isfinite(j.published_at) OR r.operation IS DISTINCT FROM 'publish'
  OR r.identity_id IS DISTINCT FROM j.identity_id OR r.actor_user_id IS NULL OR r.request_key IS NULL
  OR r.request->>'job_id' IS DISTINCT FROM j.id::text
  OR r.request_hash IS DISTINCT FROM sha256(convert_to(jsonb_build_object('identity',r.identity_id,'operation',r.operation,'request',r.request)::text,'UTF8'))
  OR r.result->'schema_version' IS DISTINCT FROM '1'::jsonb OR r.result->>'operation' IS DISTINCT FROM 'publish'
  OR r.result->>'actor_user_id' IS DISTINCT FROM r.actor_user_id::text
  OR r.result->>'identity_id' IS DISTINCT FROM j.identity_id::text
  OR r.result->>'request_key' IS DISTINCT FROM r.request_key::text
  OR r.result->'changed' IS DISTINCT FROM 'true'::jsonb
  OR saved->'schema_version' IS DISTINCT FROM '1'::jsonb OR saved->>'content_type' IS DISTINCT FROM 'job'
  OR saved->>'job_id' IS DISTINCT FROM j.id::text OR saved->>'identity_id' IS DISTINCT FROM j.identity_id::text
  OR saved->>'actor_user_id' IS DISTINCT FROM r.actor_user_id::text OR saved->>'status' IS DISTINCT FROM 'published'
  OR r.request->>'expected_revision' IS NULL OR saved->>'edit_revision' IS NULL
  OR (r.request->>'expected_revision')!~'^[1-9][0-9]{0,18}$'
  OR (saved->>'edit_revision')!~'^[1-9][0-9]{0,18}$'
  OR (saved->>'edit_revision')::bigint IS DISTINCT FROM (r.request->>'expected_revision')::bigint+1 THEN RETURN false; END IF;
 published:=(saved->>'published_at')::timestamptz;deadline:=(saved->>'active_until')::timestamptz;
 RETURN coalesce(published=j.published_at AND isfinite(published) AND isfinite(deadline) AND deadline>published,false);
 EXCEPTION WHEN invalid_text_representation OR invalid_datetime_format OR datetime_field_overflow OR numeric_value_out_of_range THEN RETURN false;
END $fn$;
CREATE FUNCTION profile_news_private.capture_job_event() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE j public.jobs;v_owner uuid;
BEGIN
 IF NEW.operation IS DISTINCT FROM 'publish' THEN RETURN NEW; END IF;
 SELECT * INTO j FROM public.jobs WHERE id=CASE WHEN (NEW.request->>'job_id') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN (NEW.request->>'job_id')::uuid END AND identity_id=NEW.identity_id;
 IF NOT FOUND OR NOT profile_news_private.job_publication_matches(j,NEW)
  OR owner_content_removal_private.is_removed('job',j.id) THEN RETURN NEW; END IF;
 v_owner:=profile_news_private.canonical_owner(j.identity_id);
 IF v_owner IS NULL THEN RETURN NEW; END IF;
 -- The AFTER INSERT observes the fully saved source and receipt in their one
 -- canonical publication transaction. A member actor does not replace the owner.
 INSERT INTO profile_news_private.job_events(kind,content_id,identity_id,owner_user_id,first_published_at,
  publication_xid,publication_actor_user_id,publication_request_key)
 VALUES('job',j.id::text,j.identity_id,v_owner,j.published_at,pg_current_xact_id(),NEW.actor_user_id,NEW.request_key)
 ON CONFLICT(kind,content_id) DO NOTHING;
 RETURN NEW;
END $fn$;
CREATE TRIGGER profile_news_job_first AFTER INSERT ON jobs_private.requests
 FOR EACH ROW EXECUTE FUNCTION profile_news_private.capture_job_event();
CREATE TRIGGER profile_news_job_event_immutable BEFORE UPDATE ON profile_news_private.job_events
 FOR EACH ROW EXECUTE FUNCTION profile_news_private.preserve_event();
REVOKE ALL ON FUNCTION profile_news_private.job_publication_matches(public.jobs,jobs_private.requests),
 profile_news_private.capture_job_event() FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION profile_news_private.eligible_v3(e profile_news_private.events_v3,p_user uuid) RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 IF e.kind<>'job' THEN
  RETURN profile_news_private.eligible_v2(ROW(e.kind,e.content_id,e.identity_id,e.owner_user_id,e.first_published_at,e.publication_xid)::profile_news_private.events_v2,p_user);
 END IF;
 IF profile_announcements_private.public_owner(e.identity_id,p_user) IS DISTINCT FROM e.owner_user_id
  OR owner_content_removal_private.is_removed('job',e.content_id::uuid)
  OR EXISTS(SELECT 1 FROM provider_controls_private.hidden_providers h WHERE h.viewer_user_id=p_user
   AND h.provider_identity_id=e.identity_id AND h.hidden_until>statement_timestamp()) THEN RETURN false; END IF;
 -- Use the canonical public job predicates without a discovery locality filter:
 -- News includes on-site, hybrid and remote work, and both employment and tasks.
 RETURN EXISTS(SELECT 1 FROM public.jobs j
  JOIN profile_news_private.job_events captured ON captured.kind='job' AND captured.content_id=j.id::text
  JOIN jobs_private.requests receipt ON receipt.actor_user_id=captured.publication_actor_user_id
   AND receipt.request_key=captured.publication_request_key
  WHERE j.id=e.content_id::uuid AND j.identity_id=e.identity_id AND j.published_at=e.first_published_at
   AND captured.identity_id=e.identity_id AND captured.owner_user_id=e.owner_user_id
   AND profile_news_private.canonical_owner(j.identity_id)=e.owner_user_id
   AND jobs_private.is_public(j) AND jobs_private.visible_to_viewer(j.identity_id)
   AND profile_news_private.job_publication_matches(j,receipt));
END $fn$;
CREATE FUNCTION profile_news_private.card_v3(e profile_news_private.events_v3) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog SET TimeZone='UTC' AS $fn$
DECLARE result jsonb;
BEGIN
 IF e.kind<>'job' THEN
  RETURN profile_news_private.card_v2(ROW(e.kind,e.content_id,e.identity_id,e.owner_user_id,e.first_published_at,e.publication_xid)::profile_news_private.events_v2);
 END IF;
 SELECT jobs_private.public_fields(j) INTO result FROM public.jobs j WHERE j.id=e.content_id::uuid;
 -- The public job schema is retained; only its preview description is bounded.
 -- Full descriptions remain in the job detail and source content is not changed.
 RETURN jsonb_set(result,'{content,description}',to_jsonb(btrim(left(result#>>'{content,description}',280),U&'\0009\000a\000b\000c\000d\0020\00a0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200a\2028\2029\202f\205f\3000\feff')));
END $fn$;
REVOKE ALL ON FUNCTION profile_news_private.eligible_v3(profile_news_private.events_v3,uuid),
 profile_news_private.card_v3(profile_news_private.events_v3) FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION profile_news_private.read_view_v3(p_user uuid,p_identity uuid,p_view uuid)
RETURNS profile_news_private.views_v3 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE v profile_news_private.views_v3;
BEGIN
 PERFORM profile_news_private.require_actor(p_user,p_identity);
 SELECT * INTO v FROM profile_news_private.views_v3 WHERE id=p_view AND user_id=p_user AND identity_id=p_identity;
 IF NOT FOUND OR v.expires_at<=clock_timestamp() THEN RAISE EXCEPTION 'news_snapshot_expired' USING ERRCODE='22023'; END IF;
 IF v.scope_revision IS DISTINCT FROM coalesce((SELECT revision FROM profile_news_private.scopes WHERE identity_id=p_identity),'00000000-0000-0000-0000-000000000000'::uuid) THEN
  RAISE EXCEPTION 'news_context_changed' USING ERRCODE='40001'; END IF;
 RETURN v;
END $fn$;
REVOKE ALL ON FUNCTION profile_news_private.read_view_v3(uuid,uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION profile_news_private.cursor_v3(p_view uuid,p_mode text,p_author uuid,p_group text,p_at timestamptz,p_kind text,p_id text)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path=pg_catalog SET TimeZone='UTC' AS $fn$
 SELECT replace(encode(convert_to(jsonb_build_object('v',3,'view',p_view,'mode',p_mode,'author',p_author,
  'group',p_group,'at',p_at,'kind',p_kind,'id',p_id)::text,'UTF8'),'base64'),E'\n','');
$fn$;
CREATE FUNCTION profile_news_private.parse_cursor_v3(p_cursor text,p_view uuid,p_mode text,p_author uuid,p_group text)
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
 OR NOT c ?& ARRAY['v','view','mode','author','group','at','kind','id'] OR c->'v' IS DISTINCT FROM '3'::jsonb
 OR c->>'view' IS DISTINCT FROM p_view::text OR c->>'mode' IS DISTINCT FROM p_mode
 OR c->>'author' IS DISTINCT FROM p_author::text OR c->>'group' IS DISTINCT FROM p_group
 OR jsonb_typeof(c->'at') IS DISTINCT FROM 'string' OR t IS NULL OR NOT isfinite(t)
 OR char_length(c->>'at')>40 OR (c->>'at')!~'^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,6})?(Z|[+-]\d{2}:\d{2})$'
 OR jsonb_typeof(c->'id') IS DISTINCT FROM 'string' OR length(c->>'id') NOT BETWEEN 1 AND 64
 OR (p_mode='groups' AND (c->'kind' IS DISTINCT FROM 'null'::jsonb
  OR (c->>'id')!~'^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'))
 OR (p_mode='publisher' AND (jsonb_typeof(c->'kind') IS DISTINCT FROM 'string' OR (p_group='announcements' AND c->>'kind' IS DISTINCT FROM 'announcement')
  OR p_group NOT IN('listings','services','jobs','announcements')
  OR (p_group='services' AND c->>'kind' IS DISTINCT FROM 'service')
  OR (p_group='jobs' AND c->>'kind' IS DISTINCT FROM 'job')
  OR (p_group='listings' AND c->>'kind' NOT IN('listing','horse_offer'))
  OR (c->>'kind'='listing' AND (c->>'id')!~'^-?[0-9]{1,19}$')
  OR (c->>'kind' IN('service','job') AND ((c->>'id')!~'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' OR c->>'id'='00000000-0000-0000-0000-000000000000'))
  OR (c->>'kind' NOT IN('listing','service','job') AND (c->>'id')!~'^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'))) THEN
  RAISE EXCEPTION 'news_snapshot_invalid' USING ERRCODE='22023'; END IF;
 RETURN c;
END $fn$;
CREATE FUNCTION profile_news_private.envelope_v3(v profile_news_private.views_v3,p_mode text) RETURNS jsonb
LANGUAGE sql IMMUTABLE SET search_path=pg_catalog SET TimeZone='UTC' AS $fn$
 SELECT jsonb_build_object('contract','profile-news-v3','mode',p_mode,'actorUserId',v.user_id,'actorIdentityId',v.identity_id,
  'snapshot',v.id,'windowStart',v.window_start,'windowEnd',v.window_end,'periodOffset',v.period_offset,'expiresAt',v.expires_at);
$fn$;
CREATE FUNCTION profile_news_private.group_card_v3(v profile_news_private.views_v3,p_author uuid,p_owner uuid,p_anchor timestamptz)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog SET TimeZone='UTC' AS $fn$
 WITH offers AS MATERIALIZED(
  SELECT e.* FROM profile_news_private.events_v3 e WHERE e.identity_id=p_author AND e.owner_user_id=p_owner
   AND e.kind IN('listing','horse_offer') AND e.first_published_at>=v.window_start AND e.first_published_at<v.window_end
   AND pg_visible_in_snapshot(e.publication_xid,v.publication_snapshot) AND profile_news_private.eligible_v3(e,v.user_id)
  ORDER BY e.first_published_at DESC,e.kind,e.content_id LIMIT 5
 ), services AS MATERIALIZED(
  SELECT e.* FROM profile_news_private.events_v3 e WHERE e.identity_id=p_author AND e.owner_user_id=p_owner
   AND e.kind='service' AND e.first_published_at>=v.window_start AND e.first_published_at<v.window_end
   AND pg_visible_in_snapshot(e.publication_xid,v.publication_snapshot) AND profile_news_private.eligible_v3(e,v.user_id)
  ORDER BY e.first_published_at DESC,e.kind,e.content_id LIMIT 5
 ), jobs AS MATERIALIZED(
  SELECT e.* FROM profile_news_private.events_v3 e WHERE e.identity_id=p_author AND e.owner_user_id=p_owner
   AND e.kind='job' AND e.first_published_at>=v.window_start AND e.first_published_at<v.window_end
   AND pg_visible_in_snapshot(e.publication_xid,v.publication_snapshot) AND profile_news_private.eligible_v3(e,v.user_id)
  ORDER BY e.first_published_at DESC,e.kind,e.content_id LIMIT 5
 ), notices AS MATERIALIZED(
  SELECT e.* FROM profile_news_private.events_v3 e WHERE e.identity_id=p_author AND e.owner_user_id=p_owner
   AND e.kind='announcement' AND e.first_published_at>=v.window_start AND e.first_published_at<v.window_end
   AND pg_visible_in_snapshot(e.publication_xid,v.publication_snapshot) AND profile_news_private.eligible_v3(e,v.user_id)
  ORDER BY e.first_published_at DESC,e.kind,e.content_id LIMIT 2
 )
 SELECT jsonb_build_object('publisher',profile_news_private.publisher(p_author),'anchor',p_anchor,
  'previews',coalesce((SELECT jsonb_agg(profile_news_private.card_v3(p) ORDER BY p.first_published_at DESC,p.kind,p.content_id)
   FROM(SELECT * FROM offers ORDER BY first_published_at DESC,kind,content_id LIMIT 4)p),'[]'::jsonb),
  'services',coalesce((SELECT jsonb_agg(profile_news_private.card_v3(s) ORDER BY s.first_published_at DESC,s.kind,s.content_id)
   FROM(SELECT * FROM services ORDER BY first_published_at DESC,kind,content_id LIMIT 4)s),'[]'::jsonb),
  'hasMoreServices',(SELECT count(*)>4 FROM services),
  'jobs',coalesce((SELECT jsonb_agg(profile_news_private.card_v3(j) ORDER BY j.first_published_at DESC,j.kind,j.content_id)
   FROM(SELECT * FROM jobs ORDER BY first_published_at DESC,kind,content_id LIMIT 4)j),'[]'::jsonb),
  'hasMoreJobs',(SELECT count(*)>4 FROM jobs),
  'announcement',(SELECT profile_news_private.card_v3(n) FROM notices n ORDER BY first_published_at DESC,kind,content_id LIMIT 1),
  'hasMoreListings',(SELECT count(*)>4 FROM offers),'hasMoreAnnouncements',(SELECT count(*)>1 FROM notices));
$fn$;
CREATE FUNCTION public.get_my_profile_news_v3(p_expected_user_id uuid,p_expected_identity_id uuid,p_view_id uuid,p_cursor text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog SET TimeZone='UTC'
SET plan_cache_mode='force_custom_plan' AS $fn$
DECLARE v profile_news_private.views_v3;c jsonb;candidate record;groups jsonb:='[]'::jsonb;
 last_at timestamptz;last_id uuid;more boolean:=false;older boolean;followed boolean;
BEGIN
 v:=profile_news_private.read_view_v3(p_expected_user_id,p_expected_identity_id,p_view_id);
 c:=profile_news_private.parse_cursor_v3(p_cursor,v.id,'groups',NULL,NULL);
 -- One indexed latest-event seek per allowed identity, followed by anchor sort.
 -- Live eligibility is evaluated in that order until eleven eligible groups.
 -- A prolific, removed or hidden author is skipped without an arbitrary cap.
 FOR candidate IN
  WITH authors AS MATERIALIZED(SELECT * FROM profile_news_private.authors(v.user_id,v.identity_id)),
  anchors AS(
   SELECT a.identity_id,a.owner_user_id,latest.first_published_at anchor FROM authors a
   CROSS JOIN LATERAL(SELECT e.first_published_at FROM profile_news_private.events_v3 e
    WHERE e.identity_id=a.identity_id AND e.owner_user_id=a.owner_user_id
     AND e.first_published_at>=v.window_start AND e.first_published_at<v.window_end
     AND pg_visible_in_snapshot(e.publication_xid,v.publication_snapshot)
    ORDER BY e.first_published_at DESC,e.kind,e.content_id LIMIT 1)latest
  ) SELECT * FROM anchors a WHERE c IS NULL OR a.anchor<(c->>'at')::timestamptz
   OR (a.anchor=(c->>'at')::timestamptz AND a.identity_id>(c->>'id')::uuid)
  ORDER BY a.anchor DESC,a.identity_id
 LOOP
  IF NOT EXISTS(SELECT 1 FROM profile_news_private.events_v3 e WHERE e.identity_id=candidate.identity_id AND e.owner_user_id=candidate.owner_user_id
   AND e.first_published_at>=v.window_start AND e.first_published_at<v.window_end
   AND pg_visible_in_snapshot(e.publication_xid,v.publication_snapshot) AND profile_news_private.eligible_v3(e,v.user_id)) THEN CONTINUE; END IF;
  IF jsonb_array_length(groups)=10 THEN more:=true;EXIT;END IF;
  groups:=groups||jsonb_build_array(profile_news_private.group_card_v3(v,candidate.identity_id,candidate.owner_user_id,candidate.anchor));
  last_at:=candidate.anchor;last_id:=candidate.identity_id;
 END LOOP;
 SELECT EXISTS(SELECT 1 FROM profile_news_private.authors(v.user_id,v.identity_id) WHERE identity_id<>v.identity_id) INTO followed;
 SELECT v.period_offset<5200 AND EXISTS(SELECT 1 FROM profile_news_private.authors(v.user_id,v.identity_id) a WHERE EXISTS(
  SELECT 1 FROM profile_news_private.events_v3 e WHERE e.identity_id=a.identity_id AND e.owner_user_id=a.owner_user_id
   AND e.first_published_at<v.window_start AND pg_visible_in_snapshot(e.publication_xid,v.publication_snapshot)
   AND profile_news_private.eligible_v3(e,v.user_id))) INTO older;
 RETURN profile_news_private.envelope_v3(v,'groups')||jsonb_build_object('groups',groups,
  'nextCursor',CASE WHEN more THEN profile_news_private.cursor_v3(v.id,'groups',NULL,NULL,last_at,NULL,last_id::text) END,
  'hasFollowedProfiles',followed,'hasOlder',older);
END $fn$;
CREATE FUNCTION public.get_my_profile_news_author_v3(p_expected_user_id uuid,p_expected_identity_id uuid,p_view_id uuid,
 p_author_id uuid,p_content_group text,p_cursor text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog SET TimeZone='UTC'
SET plan_cache_mode='force_custom_plan' AS $fn$
DECLARE v profile_news_private.views_v3;c jsonb;owner_id uuid;result jsonb;
BEGIN
 v:=profile_news_private.read_view_v3(p_expected_user_id,p_expected_identity_id,p_view_id);
 IF p_content_group IS NULL OR p_content_group NOT IN('listings','services','jobs','announcements') OR p_author_id IS NULL THEN
  RAISE EXCEPTION 'news_input_invalid' USING ERRCODE='22023'; END IF;
 SELECT owner_user_id INTO owner_id FROM profile_news_private.authors(v.user_id,v.identity_id) WHERE identity_id=p_author_id;
 IF owner_id IS NULL THEN RAISE EXCEPTION 'news_author_unavailable' USING ERRCODE='42501'; END IF;
 c:=profile_news_private.parse_cursor_v3(p_cursor,v.id,'publisher',p_author_id,p_content_group);
 WITH selected AS MATERIALIZED(
  SELECT e.* FROM profile_news_private.events_v3 e WHERE e.identity_id=p_author_id AND e.owner_user_id=owner_id
   AND ((p_content_group='listings' AND e.kind IN('listing','horse_offer')) OR (p_content_group='services' AND e.kind='service') OR (p_content_group='jobs' AND e.kind='job') OR (p_content_group='announcements' AND e.kind='announcement'))
   AND e.first_published_at>=v.window_start AND e.first_published_at<v.window_end
   AND pg_visible_in_snapshot(e.publication_xid,v.publication_snapshot) AND profile_news_private.eligible_v3(e,v.user_id)
   AND (c IS NULL OR e.first_published_at<(c->>'at')::timestamptz OR (e.first_published_at=(c->>'at')::timestamptz
    AND (e.kind,e.content_id)>(c->>'kind' COLLATE "C",c->>'id' COLLATE "C")))
  ORDER BY e.first_published_at DESC,e.kind,e.content_id LIMIT 25
 ), page AS MATERIALIZED(SELECT * FROM selected ORDER BY first_published_at DESC,kind,content_id LIMIT 24),
 last_row AS(SELECT * FROM page ORDER BY first_published_at,kind DESC,content_id DESC LIMIT 1)
 SELECT profile_news_private.envelope_v3(v,'publisher')||jsonb_build_object('publisher',profile_news_private.publisher(p_author_id),
  'kind',p_content_group,'items',coalesce((SELECT jsonb_agg(profile_news_private.card_v3(p) ORDER BY first_published_at DESC,kind,content_id)
   FROM page p),'[]'::jsonb),'nextCursor',CASE WHEN (SELECT count(*) FROM selected)>24 THEN
   (SELECT profile_news_private.cursor_v3(v.id,'publisher',p_author_id,p_content_group,first_published_at,kind,content_id) FROM last_row) END) INTO result;
 RETURN result;
END $fn$;
CREATE FUNCTION public.start_my_profile_news_v3(p_expected_user_id uuid,p_expected_identity_id uuid,p_period_offset integer DEFAULT 0,p_anchor_view_id uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET TimeZone='UTC' SET lock_timeout='2s' AS $fn$
DECLARE v profile_news_private.views_v3;anchor profile_news_private.views_v3;t timestamptz:=clock_timestamp();root_end timestamptz;captured pg_snapshot;scope_id uuid;
BEGIN
 PERFORM profile_news_private.require_actor(p_expected_user_id,p_expected_identity_id);
 IF p_period_offset IS NULL OR p_period_offset NOT BETWEEN 0 AND 5200 THEN RAISE EXCEPTION 'news_input_invalid' USING ERRCODE='22023'; END IF;
 IF p_anchor_view_id IS NOT NULL THEN
  anchor:=profile_news_private.read_view_v3(p_expected_user_id,p_expected_identity_id,p_anchor_view_id);
  t:=anchor.created_at;root_end:=anchor.window_end+(anchor.period_offset*interval '168 hours');
  captured:=anchor.publication_snapshot;scope_id:=anchor.scope_revision;
 ELSE
  captured:=pg_current_snapshot();t:=clock_timestamp();root_end:=t;
  scope_id:=coalesce((SELECT revision FROM profile_news_private.scopes WHERE identity_id=p_expected_identity_id),'00000000-0000-0000-0000-000000000000'::uuid);
 END IF;
 -- Bound disposable view metadata per account; this limits live tokens, never
 -- content or history. Invalidated/expired tokens can always create a new view.
 PERFORM pg_advisory_xact_lock(hashtextextended('profile-news-view:'||p_expected_user_id::text,0));
 DELETE FROM profile_news_private.views_v3 WHERE id IN(
  SELECT id FROM profile_news_private.views_v3 WHERE user_id=p_expected_user_id
  ORDER BY created_at DESC,id OFFSET 31);
 INSERT INTO profile_news_private.views_v3(user_id,identity_id,scope_revision,publication_snapshot,window_start,window_end,period_offset,created_at,expires_at)
 SELECT p_expected_user_id,p_expected_identity_id,
  scope_id,captured,root_end-((p_period_offset+1)*interval '168 hours'),root_end-(p_period_offset*interval '168 hours'),p_period_offset,t,t+interval '30 minutes'
 RETURNING * INTO v;
 RETURN public.get_my_profile_news_v3(p_expected_user_id,p_expected_identity_id,v.id,NULL);
END $fn$;
CREATE FUNCTION public.check_my_profile_news_v3(p_expected_user_id uuid,p_expected_identity_id uuid,p_view_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE v profile_news_private.views_v3;fresh boolean;
BEGIN
 v:=profile_news_private.read_view_v3(p_expected_user_id,p_expected_identity_id,p_view_id);
 SELECT EXISTS(SELECT 1 FROM profile_news_private.authors(v.user_id,v.identity_id) a WHERE EXISTS(
  SELECT 1 FROM profile_news_private.events_v3 e WHERE e.identity_id=a.identity_id AND e.owner_user_id=a.owner_user_id
   AND e.first_published_at>=v.window_start AND e.first_published_at<CASE WHEN v.period_offset=0 THEN statement_timestamp() ELSE v.window_end END
   AND (NOT pg_visible_in_snapshot(e.publication_xid,v.publication_snapshot) OR (v.period_offset=0 AND e.first_published_at>=v.window_end))
   AND profile_news_private.eligible_v3(e,v.user_id))) INTO fresh;
 RETURN jsonb_build_object('contract','profile-news-v3','mode','refresh-check','actorUserId',v.user_id,
  'actorIdentityId',v.identity_id,'snapshot',v.id,'hasNew',fresh);
END $fn$;
REVOKE ALL ON FUNCTION profile_news_private.cursor_v3(uuid,text,uuid,text,timestamptz,text,text),
 profile_news_private.parse_cursor_v3(text,uuid,text,uuid,text),profile_news_private.envelope_v3(profile_news_private.views_v3,text),
 profile_news_private.group_card_v3(profile_news_private.views_v3,uuid,uuid,timestamptz) FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.start_my_profile_news_v3(uuid,uuid,integer,uuid),public.get_my_profile_news_v3(uuid,uuid,uuid,text),
 public.get_my_profile_news_author_v3(uuid,uuid,uuid,uuid,text,text),public.check_my_profile_news_v3(uuid,uuid,uuid)
 FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.start_my_profile_news_v3(uuid,uuid,integer,uuid),public.get_my_profile_news_v3(uuid,uuid,uuid,text),
 public.get_my_profile_news_author_v3(uuid,uuid,uuid,uuid,text,text),public.check_my_profile_news_v3(uuid,uuid,uuid) TO authenticated;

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

-- Intentional shared presentation fix: all retained and new News readers use
-- the current public media projection. Managed removal/missing assets are NULL;
-- only the canonical helper may choose a valid unmanaged legacy fallback.
-- No media object, profile row, event, ordering key or publication time changes.
CREATE OR REPLACE FUNCTION profile_news_private.publisher(p_identity uuid) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT jsonb_build_object('identityId',i.id,'slug',ip.slug,
  'displayName',coalesce(nullif(btrim(ip.display_name),''),nullif(btrim(i.display_name),''),'Selqiro'),
  'avatarUrl',profile_media_private.slot_url(i.id,'avatar'))
 FROM public.identities i JOIN public.identity_profiles ip ON ip.identity_id=i.id WHERE i.id=p_identity;
$fn$;
REVOKE ALL ON FUNCTION profile_news_private.publisher(uuid) FROM PUBLIC,anon,authenticated,service_role;
