-- Ordinary listings created before managed publication retain bigint IDs. They
-- receive their own immutable removal receipt; no publication is fabricated.
CREATE TABLE owner_content_removal_private.legacy_receipts (
 actor_user_id uuid NOT NULL,identity_id uuid NOT NULL,listing_id bigint NOT NULL CHECK(listing_id>0),
 expected_revision text NOT NULL CHECK(expected_revision ~ '^[0-9a-f]{64}$'),
 request_key uuid NOT NULL CHECK(request_key<>'00000000-0000-0000-0000-000000000000'::uuid),
 retained_urls text[] NOT NULL DEFAULT ARRAY[]::text[],
 removed_at timestamptz NOT NULL DEFAULT clock_timestamp() CHECK(isfinite(removed_at)),
 PRIMARY KEY(actor_user_id,request_key),UNIQUE(listing_id)
);
ALTER TABLE owner_content_removal_private.legacy_receipts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON owner_content_removal_private.legacy_receipts FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER owner_legacy_receipt_immutable BEFORE UPDATE OR DELETE ON owner_content_removal_private.legacy_receipts
FOR EACH ROW EXECUTE FUNCTION owner_content_removal_private.protect_receipt();
CREATE TRIGGER owner_legacy_receipt_no_truncate BEFORE TRUNCATE ON owner_content_removal_private.legacy_receipts
FOR EACH STATEMENT EXECUTE FUNCTION owner_content_removal_private.protect_receipt();

CREATE FUNCTION owner_content_removal_private.legacy_listing_id(p_id text) RETURNS bigint
LANGUAGE plpgsql IMMUTABLE SET search_path=pg_catalog AS $legacy_id$
BEGIN
 IF p_id IS NULL OR p_id !~ '^[1-9][0-9]{0,18}$' OR p_id::numeric>9223372036854775807 THEN
  RAISE EXCEPTION 'OWNER_LEGACY_REMOVAL_INPUT' USING ERRCODE='22023'; END IF;
 RETURN p_id::bigint;
END $legacy_id$;
CREATE FUNCTION owner_content_removal_private.legacy_command(p_id text,p_revision text,p_request uuid) RETURNS bigint
LANGUAGE plpgsql IMMUTABLE SET search_path=pg_catalog AS $legacy_command$
BEGIN
 IF p_revision IS NULL OR p_revision !~ '^[0-9a-f]{64}$' OR p_request IS NULL
  OR p_request='00000000-0000-0000-0000-000000000000'::uuid THEN
  RAISE EXCEPTION 'OWNER_LEGACY_REMOVAL_INPUT' USING ERRCODE='22023'; END IF;
 RETURN owner_content_removal_private.legacy_listing_id(p_id);
END $legacy_command$;
CREATE FUNCTION owner_content_removal_private.legacy_snapshot(p_identity uuid,p_listing bigint) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $legacy_snapshot$
DECLARE item public.listings;images jsonb;urls text[];
BEGIN
 SELECT l.* INTO item FROM public.listings l WHERE l.id=p_listing AND l.identity_id=p_identity FOR UPDATE;
 IF NOT FOUND OR EXISTS(SELECT 1 FROM listing_publication_private.publications WHERE listing_id=p_listing)
  OR EXISTS(SELECT 1 FROM owner_content_removal_private.legacy_receipts WHERE listing_id=p_listing) THEN
  RAISE EXCEPTION 'OWNER_LEGACY_REMOVAL_UNAVAILABLE' USING ERRCODE='42501'; END IF;
 IF (SELECT count(*) FROM (SELECT id FROM public.listing_images WHERE listing_id=p_listing LIMIT 501) q)>500 THEN
  RAISE EXCEPTION 'OWNER_LEGACY_REMOVAL_IMAGE_LIMIT' USING ERRCODE='54000'; END IF;
 PERFORM 1 FROM public.listing_images WHERE listing_id=p_listing ORDER BY id FOR UPDATE;
 SELECT coalesce(jsonb_agg(to_jsonb(i) ORDER BY i.id),'[]'::jsonb) INTO images FROM public.listing_images i WHERE i.listing_id=p_listing;
 SELECT coalesce(array_agg(value ORDER BY value COLLATE "C"),ARRAY[]::text[]) INTO urls FROM (
  SELECT DISTINCT value FROM (
   SELECT item.image value UNION ALL
   SELECT unnest(ARRAY[i.original_url,i.medium_url,i.thumb_url]) FROM public.listing_images i WHERE i.listing_id=p_listing
  ) refs WHERE nullif(btrim(value),'') IS NOT NULL
 ) distinct_refs;
 RETURN jsonb_build_object('title',coalesce(item.title,''),'retained_urls',to_jsonb(urls),
  'revision_hash',encode(sha256(convert_to(jsonb_build_object('listing',to_jsonb(item),'images',images)::text,'UTF8')),'hex'));
END $legacy_snapshot$;
CREATE FUNCTION owner_content_removal_private.legacy_receipt_json(r owner_content_removal_private.legacy_receipts) RETURNS jsonb
LANGUAGE sql STABLE SET search_path=pg_catalog AS $legacy_receipt$
 SELECT jsonb_build_object('schema_version',1,'actor_user_id',r.actor_user_id,'identity_id',r.identity_id,
  'listing_id',r.listing_id::text,'expected_revision',r.expected_revision,'request_key',r.request_key,
  'state','removed','files_remaining',cardinality(r.retained_urls),
  'removed_at',to_char(r.removed_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'));
$legacy_receipt$;
CREATE FUNCTION owner_content_removal_private.match_legacy_receipt(r owner_content_removal_private.legacy_receipts,
 p_user uuid,p_identity uuid,p_listing bigint,p_revision text,p_request uuid) RETURNS void
LANGUAGE plpgsql IMMUTABLE SET search_path=pg_catalog AS $legacy_match$
BEGIN
 IF ROW(r.actor_user_id,r.identity_id,r.listing_id,r.expected_revision,r.request_key)
  IS DISTINCT FROM ROW(p_user,p_identity,p_listing,p_revision,p_request) THEN
  RAISE EXCEPTION 'OWNER_LEGACY_REMOVAL_CONFLICT' USING ERRCODE='40001'; END IF;
END $legacy_match$;

-- The exact removal marker exists only in the same transaction before the
-- canonical DELETE, or after the canonical row has gone. This grants no general
-- bypass of the existing structured-price or managed-publication guards.
CREATE FUNCTION owner_content_removal_private.legacy_delete_authorized(p_listing bigint) RETURNS boolean
LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path=pg_catalog AS $legacy_authorized$
 SELECT auth.role()='authenticated' AND EXISTS(
  SELECT 1 FROM owner_content_removal_private.legacy_receipts r JOIN public.listings l
   ON l.id=r.listing_id AND l.identity_id=r.identity_id
  WHERE r.listing_id=p_listing AND r.actor_user_id=auth.uid()
   AND NOT EXISTS(SELECT 1 FROM listing_publication_private.publications p WHERE p.listing_id=p_listing));
$legacy_authorized$;
CREATE FUNCTION owner_content_removal_private.apply_legacy_delete(p_user uuid,p_identity uuid,p_listing bigint) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $legacy_delete$
BEGIN
 IF public.listing_actor_uid_hosted_v1() IS DISTINCT FROM p_user OR owner_content_removal_private.legacy_delete_authorized(p_listing) IS DISTINCT FROM true THEN
  RAISE EXCEPTION 'OWNER_LEGACY_REMOVAL_FORBIDDEN' USING ERRCODE='42501'; END IF;
 -- Same bounded snapshot cleanup as accepted managed listing deletion. Written
 -- messages and conversations survive; their obsolete listing cards are cleared.
 IF (SELECT count(*) FROM (SELECT id FROM public.messages WHERE listing_id=p_listing LIMIT 501) q)>500
  OR (SELECT count(*) FROM (SELECT id FROM public.conversations WHERE listing_id=p_listing LIMIT 501) q)>500 THEN
  RAISE EXCEPTION 'publication_message_cleanup_limit' USING ERRCODE='54000'; END IF;
 UPDATE public.conversations SET listing_title_snapshot=NULL,listing_image_snapshot=NULL,listing_price_snapshot=NULL WHERE listing_id=p_listing;
 UPDATE public.messages SET listing_title=NULL,listing_image=NULL,listing_price=NULL WHERE listing_id=p_listing;
 DELETE FROM public.listing_images WHERE listing_id=p_listing;
 DELETE FROM public.listings WHERE id=p_listing AND identity_id=p_identity;
 IF NOT FOUND THEN RAISE EXCEPTION 'OWNER_LEGACY_REMOVAL_UNAVAILABLE' USING ERRCODE='42501'; END IF;
END $legacy_delete$;
GRANT CREATE ON SCHEMA owner_content_removal_private TO selqiro_listing_final_writer_v1;
ALTER FUNCTION owner_content_removal_private.apply_legacy_delete(uuid,uuid,bigint) OWNER TO selqiro_listing_final_writer_v1;
REVOKE CREATE ON SCHEMA owner_content_removal_private FROM selqiro_listing_final_writer_v1;

CREATE FUNCTION owner_content_removal_private.guard_legacy_listing() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $legacy_guard$
BEGIN
 IF TG_OP='INSERT' THEN
  -- A concurrent INSERT of the removed numeric ID must wait for its receipt;
  -- a unique-index wait alone would run this BEFORE trigger too early.
  PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-legacy-listing-removal:'||NEW.id::text,0));
 END IF;
 IF EXISTS(SELECT 1 FROM owner_content_removal_private.legacy_receipts WHERE listing_id=NEW.id) THEN
  RAISE EXCEPTION 'OWNER_LEGACY_CONTENT_REMOVED' USING ERRCODE='40001'; END IF;
 RETURN NEW;
END $legacy_guard$;
CREATE FUNCTION owner_content_removal_private.guard_legacy_image() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $legacy_image_guard$
DECLARE target bigint;
BEGIN
 IF TG_OP='UPDATE' AND NEW.listing_id IS DISTINCT FROM OLD.listing_id THEN
  RAISE EXCEPTION 'OWNER_LEGACY_IMAGE_BINDING' USING ERRCODE='42501'; END IF;
 target:=CASE WHEN TG_OP='DELETE' THEN OLD.listing_id ELSE NEW.listing_id END;
 -- Managed photo authority keeps its existing lock order and cleanup protocol.
 IF EXISTS(SELECT 1 FROM listing_publication_private.publications WHERE listing_id=target) THEN
  RETURN CASE WHEN TG_OP='DELETE' THEN OLD ELSE NEW END; END IF;
 PERFORM 1 FROM public.listings WHERE id=target FOR UPDATE;
 IF TG_OP<>'DELETE' AND EXISTS(SELECT 1 FROM owner_content_removal_private.legacy_receipts WHERE listing_id=target) THEN
  RAISE EXCEPTION 'OWNER_LEGACY_CONTENT_REMOVED' USING ERRCODE='40001'; END IF;
 RETURN CASE WHEN TG_OP='DELETE' THEN OLD ELSE NEW END;
END $legacy_image_guard$;
CREATE TRIGGER owner_legacy_listing_removed BEFORE INSERT OR UPDATE ON public.listings
FOR EACH ROW EXECUTE FUNCTION owner_content_removal_private.guard_legacy_listing();
CREATE TRIGGER owner_legacy_listing_image_removed BEFORE INSERT OR UPDATE OR DELETE ON public.listing_images
FOR EACH ROW EXECUTE FUNCTION owner_content_removal_private.guard_legacy_image();

CREATE FUNCTION public.prepare_my_legacy_listing_removal_v1(p_expected_user_id uuid,p_expected_identity_id uuid,p_listing_id text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $legacy_prepare$
DECLARE target bigint;snapshot jsonb;
BEGIN
 PERFORM owner_content_removal_private.require_actor(p_expected_user_id,p_expected_identity_id);
 target:=owner_content_removal_private.legacy_listing_id(p_listing_id);
 snapshot:=owner_content_removal_private.legacy_snapshot(p_expected_identity_id,target);
 RETURN jsonb_build_object('schema_version',1,'actor_user_id',p_expected_user_id,'identity_id',p_expected_identity_id,
  'listing_id',target::text,'title',snapshot->>'title','revision_hash',snapshot->>'revision_hash');
END $legacy_prepare$;
CREATE FUNCTION public.remove_my_legacy_listing_v1(p_expected_user_id uuid,p_expected_identity_id uuid,p_listing_id text,
 p_expected_revision text,p_request_key uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $legacy_remove$
DECLARE target bigint;r owner_content_removal_private.legacy_receipts;snapshot jsonb;
BEGIN
 PERFORM owner_content_removal_private.require_actor(p_expected_user_id,p_expected_identity_id);
 target:=owner_content_removal_private.legacy_command(p_listing_id,p_expected_revision,p_request_key);
 IF current_setting('transaction_isolation')<>'read committed' THEN
  RAISE EXCEPTION 'OWNER_REMOVAL_READ_COMMITTED_REQUIRED' USING ERRCODE='25001'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-legacy-listing-request:'||p_expected_user_id::text||':'||p_request_key::text,0));
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-legacy-listing-removal:'||target::text,0));
 SELECT * INTO r FROM owner_content_removal_private.legacy_receipts WHERE actor_user_id=p_expected_user_id AND request_key=p_request_key;
 IF FOUND THEN
  PERFORM owner_content_removal_private.match_legacy_receipt(r,p_expected_user_id,p_expected_identity_id,target,p_expected_revision,p_request_key);
  RETURN owner_content_removal_private.legacy_receipt_json(r); END IF;
 IF EXISTS(SELECT 1 FROM owner_content_removal_private.legacy_receipts WHERE listing_id=target) THEN
  RAISE EXCEPTION 'OWNER_LEGACY_REMOVAL_CONFLICT' USING ERRCODE='40001'; END IF;
 snapshot:=owner_content_removal_private.legacy_snapshot(p_expected_identity_id,target);
 IF snapshot->>'revision_hash' IS DISTINCT FROM p_expected_revision THEN
  RAISE EXCEPTION 'OWNER_LEGACY_REMOVAL_CONFLICT' USING ERRCODE='40001'; END IF;
 INSERT INTO owner_content_removal_private.legacy_receipts(actor_user_id,identity_id,listing_id,expected_revision,request_key,retained_urls)
 VALUES(p_expected_user_id,p_expected_identity_id,target,p_expected_revision,p_request_key,
  ARRAY(SELECT jsonb_array_elements_text(snapshot->'retained_urls'))) RETURNING * INTO r;
 PERFORM owner_content_removal_private.apply_legacy_delete(p_expected_user_id,p_expected_identity_id,target);
 RETURN owner_content_removal_private.legacy_receipt_json(r);
END $legacy_remove$;
CREATE FUNCTION public.get_my_legacy_listing_removal_v1(p_expected_user_id uuid,p_expected_identity_id uuid,p_listing_id text,
 p_expected_revision text,p_request_key uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $legacy_read$
DECLARE target bigint;r owner_content_removal_private.legacy_receipts;snapshot jsonb;
BEGIN
 PERFORM owner_content_removal_private.require_actor(p_expected_user_id,p_expected_identity_id);
 target:=owner_content_removal_private.legacy_command(p_listing_id,p_expected_revision,p_request_key);
 SELECT * INTO r FROM owner_content_removal_private.legacy_receipts WHERE actor_user_id=p_expected_user_id AND request_key=p_request_key;
 IF FOUND THEN
  PERFORM owner_content_removal_private.match_legacy_receipt(r,p_expected_user_id,p_expected_identity_id,target,p_expected_revision,p_request_key);
  RETURN owner_content_removal_private.legacy_receipt_json(r); END IF;
 snapshot:=owner_content_removal_private.legacy_snapshot(p_expected_identity_id,target);
 RETURN jsonb_build_object('schema_version',1,'actor_user_id',p_expected_user_id,'identity_id',p_expected_identity_id,
  'listing_id',target::text,'expected_revision',p_expected_revision,'request_key',p_request_key,
  'state','not_found','files_remaining',0,'removed_at',NULL);
END $legacy_read$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA owner_content_removal_private FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION owner_content_removal_private.legacy_delete_authorized(bigint) TO selqiro_listing_final_writer_v1;
REVOKE ALL ON FUNCTION public.prepare_my_legacy_listing_removal_v1(uuid,uuid,text),
 public.remove_my_legacy_listing_v1(uuid,uuid,text,text,uuid),public.get_my_legacy_listing_removal_v1(uuid,uuid,text,text,uuid)
 FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.prepare_my_legacy_listing_removal_v1(uuid,uuid,text),
 public.remove_my_legacy_listing_v1(uuid,uuid,text,text,uuid),public.get_my_legacy_listing_removal_v1(uuid,uuid,text,text,uuid) TO authenticated;

-- The only retained-price-guard change is its DELETE permission predicate.
CREATE OR REPLACE FUNCTION public.guard_listing_price_v2()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
SET search_path = pg_catalog, public, pg_temp
AS $fn$
DECLARE normalized jsonb; changed boolean;
BEGIN
  IF TG_OP = 'TRUNCATE' THEN
    RAISE EXCEPTION 'listing_price_direct_truncate_forbidden' USING ERRCODE='42501';
  END IF;
  IF TG_OP = 'DELETE' THEN
    IF OLD.price_kind IS NOT NULL AND NOT (current_user='selqiro_listing_final_writer_v1'
      AND (public.listing_final_guard_state_v1(OLD.id)='deleting'
        OR owner_content_removal_private.legacy_delete_authorized(OLD.id))) THEN
      RAISE EXCEPTION 'listing_price_direct_delete_forbidden' USING ERRCODE='42501';
    END IF;
    RETURN OLD;
  END IF;
  IF TG_OP = 'INSERT' THEN
    IF NEW.price_revision IS DISTINCT FROM 0 THEN
      RAISE EXCEPTION 'listing_price_revision_server_owned' USING ERRCODE='42501';
    END IF;
    -- Creation has not switched yet. Old raw-price creation remains possible;
    -- no structured create endpoint is exposed by this existing-listing slice.
    IF NEW.price_kind IS NULL THEN
      IF NEW.currency IS NOT NULL THEN
        RAISE EXCEPTION 'listing_price_shape_invalid' USING ERRCODE='22023';
      END IF;
      RETURN NEW;
    END IF;
    IF current_user<>'selqiro_listing_final_writer_v1' THEN
      RAISE EXCEPTION 'listing_price_structured_create_not_enabled' USING ERRCODE='42501';
    END IF;
    normalized:=public.normalize_listing_price_v1(jsonb_build_object('kind',NEW.price_kind,
      'amount',NEW.price_amount::text,'currency',NEW.currency));
    NEW.price_amount:=(normalized->>'amount')::numeric;
    NEW.currency:=normalized->>'currency'; NEW.price:=public.listing_price_legacy_label_v1(normalized);
    NEW.price_revision:=1;
    RETURN NEW;
  END IF;
  IF NEW.price_revision IS DISTINCT FROM OLD.price_revision THEN
    RAISE EXCEPTION 'listing_price_revision_server_owned' USING ERRCODE='42501';
  END IF;
  IF OLD.price_kind IS NOT NULL AND NEW.price_kind IS NULL THEN
    RAISE EXCEPTION 'listing_price_downgrade_forbidden' USING ERRCODE='42501';
  END IF;
  IF OLD.price_kind IS NOT NULL AND
     ROW(NEW.id,NEW.identity_id,NEW.user_id,NEW.created_by_user_id)
     IS DISTINCT FROM ROW(OLD.id,OLD.identity_id,OLD.user_id,OLD.created_by_user_id) THEN
    RAISE EXCEPTION 'listing_price_owner_tuple_immutable' USING ERRCODE='42501';
  END IF;
  changed := ROW(NEW.price_kind,NEW.price_amount,NEW.currency,NEW.price)
    IS DISTINCT FROM ROW(OLD.price_kind,OLD.price_amount,OLD.currency,OLD.price);
  IF NOT changed THEN RETURN NEW; END IF;
  IF (OLD.price_kind IS NOT NULL OR NEW.price_kind IS NOT NULL)
      AND current_user <> 'selqiro_listing_price_writer_v1' THEN
    RAISE EXCEPTION 'listing_price_direct_write_forbidden' USING ERRCODE='42501';
  END IF;
  IF OLD.price_revision = 9223372036854775807 THEN
    RAISE EXCEPTION 'listing_price_revision_exhausted' USING ERRCODE='54000';
  END IF;
  IF NEW.price_kind IS NULL THEN
    IF NEW.currency IS NOT NULL THEN
      RAISE EXCEPTION 'listing_price_shape_invalid' USING ERRCODE='22023';
    END IF;
    NEW.price_revision := OLD.price_revision + 1;
    RETURN NEW;
  END IF;
  normalized := public.normalize_listing_price_v1(jsonb_build_object(
    'kind',NEW.price_kind,'amount',NEW.price_amount::text,'currency',NEW.currency));
  NEW.price_amount := (normalized->>'amount')::numeric;
  NEW.currency := normalized->>'currency';
  NEW.price := public.listing_price_legacy_label_v1(normalized);
  IF ROW(NEW.price_kind,NEW.price_amount,NEW.currency,NEW.price)
     IS DISTINCT FROM ROW(OLD.price_kind,OLD.price_amount,OLD.currency,OLD.price) THEN
    NEW.price_revision := OLD.price_revision + 1;
  END IF;
  RETURN NEW;
END $fn$;
