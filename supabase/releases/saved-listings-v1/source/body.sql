CREATE SCHEMA saved_listings_private AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA saved_listings_private FROM PUBLIC,anon,authenticated,service_role;

-- Store references only. The public listing remains the single source for the card.
CREATE TABLE saved_listings_private.entries (
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 identity_id uuid NOT NULL REFERENCES public.identities(id) ON DELETE CASCADE,
 listing_id bigint NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
 saved_at timestamptz NOT NULL,
 expires_at timestamptz NOT NULL,
 PRIMARY KEY (user_id,identity_id,listing_id),
 CHECK (isfinite(saved_at) AND isfinite(expires_at)
   AND saved_at<expires_at AND expires_at<=saved_at+interval '2160 hours')
);
ALTER TABLE saved_listings_private.entries ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE saved_listings_private.entries FROM PUBLIC,anon,authenticated,service_role;
CREATE INDEX saved_by_profile ON saved_listings_private.entries(identity_id,user_id,saved_at DESC,listing_id DESC);
CREATE INDEX saved_by_listing ON saved_listings_private.entries(listing_id);
CREATE INDEX saved_by_expiry ON saved_listings_private.entries(expires_at);

-- Physical cleanup is bounded. The visibility predicate does not depend on a sweep.
CREATE FUNCTION saved_listings_private.sweep(batch_size integer) RETURNS bigint
LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path=pg_catalog AS $sweep$
 WITH due AS (
  SELECT ctid FROM saved_listings_private.entries WHERE expires_at<=statement_timestamp()
  ORDER BY expires_at LIMIT greatest(0,least(batch_size,2000)) FOR UPDATE SKIP LOCKED
 ), removed AS (
  DELETE FROM saved_listings_private.entries e USING due WHERE e.ctid=due.ctid RETURNING 1
 )
 SELECT count(*) FROM removed
$sweep$;

-- A pause, sale, expiry gap or ownership change invalidates every earlier save.
-- Extending a still-live listing never moves the 90-day limit.
CREATE FUNCTION saved_listings_private.listing_changed() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $change$
DECLARE t timestamptz:=clock_timestamp();
BEGIN
 IF NEW.status IS DISTINCT FROM 'active' OR OLD.status IS DISTINCT FROM 'active'
  OR NEW.identity_id IS DISTINCT FROM OLD.identity_id OR NEW.user_id IS DISTINCT FROM OLD.user_id
  OR OLD.active_until<=t OR NEW.active_until<=t THEN
  DELETE FROM saved_listings_private.entries WHERE listing_id=OLD.id;
 ELSIF OLD.active_until IS DISTINCT FROM NEW.active_until THEN
  UPDATE saved_listings_private.entries
   SET expires_at=least(saved_at+interval '2160 hours',NEW.active_until)
   WHERE listing_id=OLD.id AND expires_at>t
     AND expires_at IS DISTINCT FROM least(saved_at+interval '2160 hours',NEW.active_until);
 END IF;
 RETURN NULL;
END;
$change$;
CREATE TRIGGER saved_listings_invalidate_v1 AFTER UPDATE ON public.listings
 FOR EACH ROW WHEN (OLD.status IS DISTINCT FROM NEW.status OR OLD.active_until IS DISTINCT FROM NEW.active_until
 OR OLD.identity_id IS DISTINCT FROM NEW.identity_id OR OLD.user_id IS DISTINCT FROM NEW.user_id)
 EXECUTE FUNCTION saved_listings_private.listing_changed();

-- Use the current detail reader, with the viewer's additional hide filter and
-- both directions of account blocking. A save is never an access right.
CREATE FUNCTION saved_listings_private.detail(viewer uuid,target bigint) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $visible$
 SELECT d.result FROM public.listings l
 CROSS JOIN LATERAL (SELECT public.get_public_listing_detail_v1(l.id::text) AS result OFFSET 0) d
 WHERE l.id=target AND l.status='active' AND (l.active_until IS NULL OR l.active_until>clock_timestamp())
  AND NOT EXISTS(SELECT 1 FROM provider_controls_private.hidden_providers h WHERE h.viewer_user_id=viewer
    AND h.provider_identity_id=l.identity_id AND h.hidden_until>statement_timestamp())
  AND NOT EXISTS(SELECT 1 FROM public.user_blocks b WHERE (b.blocker_id=viewer AND b.blocked_id=l.user_id)
    OR (b.blocked_id=viewer AND b.blocker_id=l.user_id))
  AND d.result->>'content_scope'='public_ordinary_listing_detail' AND d.result->>'schema_version'='2'
  AND d.result#>>'{item,content_id}'=target::text
$visible$;

CREATE FUNCTION saved_listings_private.page(viewer uuid,profile uuid,after_key text) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog SET timezone='UTC' AS $page$
DECLARE
 start_at timestamptz:='infinity'; start_id bigint:=0; row_data record; detail jsonb;
 entries jsonb:='[]'; next_key text; last_key text;
BEGIN
 IF after_key IS NOT NULL THEN
  BEGIN
   IF char_length(after_key)>41 OR after_key !~ '^[0-9]{20}:(0|-?[1-9][0-9]{0,18})$' THEN
    RAISE EXCEPTION 'SAVED_INPUT' USING ERRCODE='PT400';
   END IF;
   start_at:=to_timestamp(left(after_key,20),'YYYYMMDDHH24MISSUS');
   start_id:=substring(after_key FROM 22)::bigint;
   IF to_char(start_at,'YYYYMMDDHH24MISSUS')<>left(after_key,20) THEN
    RAISE EXCEPTION 'SAVED_INPUT' USING ERRCODE='PT400';
   END IF;
  EXCEPTION WHEN data_exception THEN RAISE EXCEPTION 'SAVED_INPUT' USING ERRCODE='PT400';
  END;
 END IF;
 -- Stable keyset pagination. The cursor references the last returned item and
 -- remains usable if that save is removed. Never expose a hidden listing ID.
 FOR row_data IN
  SELECT e.listing_id,e.saved_at,e.expires_at FROM saved_listings_private.entries e
   WHERE e.identity_id=profile AND e.user_id=viewer AND e.expires_at>statement_timestamp()
    AND (e.saved_at,e.listing_id)<(start_at,start_id)
   ORDER BY e.saved_at DESC,e.listing_id DESC
 LOOP
  detail:=saved_listings_private.detail(viewer,row_data.listing_id);
  CONTINUE WHEN detail IS NULL OR row_data.expires_at<=clock_timestamp();
  IF jsonb_array_length(entries)=12 THEN next_key:=last_key; EXIT; END IF;
  entries:=entries||jsonb_build_array(jsonb_build_object('listing_id',row_data.listing_id::text,
    'expires_at',row_data.expires_at,'detail',detail));
  last_key:=to_char(row_data.saved_at,'YYYYMMDDHH24MISSUS')||':'||row_data.listing_id::text;
 END LOOP;
 RETURN jsonb_build_object('action','list','items',entries,'cursor',next_key);
END;
$page$;

CREATE FUNCTION public.saved_listings_v1(
 p_user_id text,p_identity_id text,p_action text,p_listing_id text DEFAULT NULL,p_cursor text DEFAULT NULL
) RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path=pg_catalog SET lock_timeout='2s' SET timezone='UTC' AS $rpc$
DECLARE viewer uuid:=auth.uid(); profile uuid; target bigint;
 end_at timestamptz; t timestamptz; expiry timestamptz;
BEGIN
 IF current_setting('transaction_isolation')<>'read committed' OR auth.role() IS DISTINCT FROM 'authenticated'
  OR viewer IS NULL OR viewer::text IS DISTINCT FROM p_user_id OR p_identity_id IS NULL
  OR p_identity_id !~ '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$' THEN
  RAISE EXCEPTION 'SAVED_CONTEXT' USING ERRCODE='PT403';
 END IF;
 profile:=p_identity_id::uuid;
 IF p_action IS NULL OR p_action NOT IN ('list','status','save','remove')
  OR (p_action='list') IS DISTINCT FROM (p_listing_id IS NULL)
  OR (p_action<>'list' AND p_cursor IS NOT NULL) THEN
  RAISE EXCEPTION 'SAVED_INPUT' USING ERRCODE='PT400';
 END IF;
 IF p_action<>'list' THEN
  IF char_length(p_listing_id)>20 OR p_listing_id !~ '^(0|-?[1-9][0-9]{0,18})$' THEN
   RAISE EXCEPTION 'SAVED_INPUT' USING ERRCODE='PT400';
  END IF;
  BEGIN target:=p_listing_id::bigint;
  EXCEPTION WHEN numeric_value_out_of_range THEN RAISE EXCEPTION 'SAVED_INPUT' USING ERRCODE='PT400'; END;
 END IF;
 -- Existing authenticated owner lock validates account status, active profile,
 -- private ownership or business ownership and active membership atomically.
 BEGIN
  PERFORM profile_location_private.lock_owner(viewer,profile);
 EXCEPTION WHEN insufficient_privilege THEN RAISE EXCEPTION 'SAVED_CONTEXT' USING ERRCODE='PT403';
 END;
 IF p_action='save' THEN
  -- Same ordering as seller updates (listing before saves). A concurrent pause
  -- either wins this check or waits and deletes this entry in its transaction.
  SELECT l.active_until INTO end_at FROM public.listings l WHERE l.id=target AND l.status='active' FOR SHARE;
  IF NOT FOUND OR saved_listings_private.detail(viewer,target) IS NULL THEN
   RAISE EXCEPTION 'SAVED_UNAVAILABLE' USING ERRCODE='PT404';
  END IF;
 END IF;
 PERFORM saved_listings_private.sweep(16);
 IF p_action='list' THEN RETURN saved_listings_private.page(viewer,profile,p_cursor); END IF;
 t:=clock_timestamp();
 DELETE FROM saved_listings_private.entries e
  WHERE e.user_id=viewer AND e.identity_id=profile AND e.listing_id=target
    AND (p_action='remove' OR e.expires_at<=t);
 IF p_action='save' THEN
  IF end_at<=t THEN RAISE EXCEPTION 'SAVED_UNAVAILABLE' USING ERRCODE='PT404'; END IF;
  INSERT INTO saved_listings_private.entries(user_id,identity_id,listing_id,saved_at,expires_at)
   VALUES(viewer,profile,target,t,least(t+interval '2160 hours',end_at))
   ON CONFLICT (user_id,identity_id,listing_id) DO NOTHING;
 END IF;
 SELECT e.expires_at INTO expiry FROM saved_listings_private.entries e
  WHERE e.user_id=viewer AND e.identity_id=profile AND e.listing_id=target AND e.expires_at>clock_timestamp();
 IF expiry IS NOT NULL AND p_action='status' AND saved_listings_private.detail(viewer,target) IS NULL THEN expiry:=NULL; END IF;
 RETURN jsonb_build_object('action',p_action,'saved',expiry IS NOT NULL,'expires_at',expiry);
END;
$rpc$;

REVOKE ALL ON ALL FUNCTIONS IN SCHEMA saved_listings_private FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.saved_listings_v1(text,text,text,text,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.saved_listings_v1(text,text,text,text,text) TO authenticated;
