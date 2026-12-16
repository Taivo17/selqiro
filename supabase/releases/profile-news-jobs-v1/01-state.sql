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
