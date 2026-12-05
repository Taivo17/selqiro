-- Ordinary listing terms are private metadata. Existing payloads and rows are not backfilled.
CREATE SCHEMA listing_terms_private AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA listing_terms_private FROM PUBLIC,anon,authenticated,service_role;

CREATE TABLE listing_terms_private.attempt_terms (
 attempt_id uuid PRIMARY KEY REFERENCES listing_publication_private.attempts(id) ON DELETE RESTRICT,
 transaction_kind text NOT NULL CHECK(transaction_kind IN ('sale','wanted','free_transfer','rent')),
 rental_period text CHECK(rental_period IN ('hour','day','week','month','year')),
 CHECK(transaction_kind='rent' OR rental_period IS NULL)
);
CREATE TABLE listing_terms_private.listing_terms (
 listing_id bigint PRIMARY KEY REFERENCES public.listings(id) ON DELETE CASCADE,
 transaction_kind text NOT NULL CHECK(transaction_kind IN ('sale','wanted','free_transfer','rent')),
 rental_period text CHECK(rental_period IN ('hour','day','week','month','year')),
 revision bigint NOT NULL CHECK(revision>0),
 CHECK(transaction_kind='rent' OR rental_period IS NULL)
);
ALTER TABLE listing_terms_private.attempt_terms ENABLE ROW LEVEL SECURITY;
ALTER TABLE listing_terms_private.listing_terms ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA listing_terms_private FROM PUBLIC,anon,authenticated,service_role;
CREATE INDEX listing_terms_kind_listing_idx ON listing_terms_private.listing_terms(transaction_kind,listing_id);

CREATE FUNCTION listing_terms_private.project_terms(p_kind text,p_period text)
RETURNS jsonb LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $fn$
 SELECT CASE WHEN p_kind IS NULL THEN NULL ELSE
 jsonb_build_object('version',1,'transaction_kind',p_kind,'rental_period',p_period) END;
$fn$;

CREATE FUNCTION listing_terms_private.normalize_terms(p_terms jsonb)
RETURNS jsonb LANGUAGE plpgsql IMMUTABLE SET search_path=pg_catalog AS $fn$
DECLARE v_kind text; v_period text;
BEGIN
 IF p_terms IS NULL OR jsonb_typeof(p_terms) IS DISTINCT FROM 'object'
  OR (SELECT count(*) FROM jsonb_object_keys(p_terms))<>3
  OR NOT(p_terms ?& ARRAY['version','transaction_kind','rental_period'])
  OR p_terms->'version' IS DISTINCT FROM '1'::jsonb
  OR jsonb_typeof(p_terms->'transaction_kind') IS DISTINCT FROM 'string'
  OR jsonb_typeof(p_terms->'rental_period') NOT IN ('string','null') THEN
  RAISE EXCEPTION 'listing_terms_invalid' USING ERRCODE='22023'; END IF;
 v_kind:=p_terms->>'transaction_kind';v_period:=p_terms->>'rental_period';
 IF v_kind NOT IN ('sale','wanted','free_transfer','rent')
  OR (v_period IS NOT NULL AND v_period NOT IN ('hour','day','week','month','year'))
  OR (v_kind<>'rent' AND v_period IS NOT NULL) THEN
  RAISE EXCEPTION 'listing_terms_invalid' USING ERRCODE='22023'; END IF;
 RETURN listing_terms_private.project_terms(v_kind,v_period);
END;
$fn$;

CREATE FUNCTION listing_terms_private.category_path(p_row public.listings)
RETURNS jsonb LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $fn$
 SELECT to_jsonb(array_remove(ARRAY[p_row.category,nullif(p_row.subcategory,''),
  CASE WHEN jsonb_typeof(p_row.details->'detailCategory')='string'
   THEN nullif(p_row.details->>'detailCategory','') END],NULL));
$fn$;

-- rental_allowed() is generated from the single versioned JSON policy in 02_policy.sql.
CREATE FUNCTION listing_terms_private.assert_compatible(p_terms jsonb,p_price jsonb,p_path jsonb)
RETURNS void LANGUAGE plpgsql IMMUTABLE SET search_path=pg_catalog AS $fn$
DECLARE v_terms jsonb;v_price jsonb;
BEGIN
 v_terms:=listing_terms_private.normalize_terms(p_terms);
 v_price:=public.normalize_listing_price_v1(p_price);
 IF public.listing_create_category_path_valid_v1(p_path) IS DISTINCT FROM true THEN
  RAISE EXCEPTION 'listing_terms_category_invalid' USING ERRCODE='22023'; END IF;
 IF v_terms->>'transaction_kind'='free_transfer' THEN
  IF v_price->>'kind'<>'free' THEN
   RAISE EXCEPTION 'listing_terms_price_invalid' USING ERRCODE='22023'; END IF;
 ELSIF v_price->>'kind' NOT IN ('fixed','negotiable','unspecified') THEN
  RAISE EXCEPTION 'listing_terms_price_invalid' USING ERRCODE='22023';
 END IF;
 IF v_terms->>'transaction_kind'='rent' THEN
  IF listing_terms_private.rental_allowed(p_path) IS DISTINCT FROM true THEN
   RAISE EXCEPTION 'listing_terms_category_invalid' USING ERRCODE='22023'; END IF;
  IF v_price->>'kind'='fixed' AND v_terms->>'rental_period' IS NULL THEN
   RAISE EXCEPTION 'listing_terms_price_invalid' USING ERRCODE='22023'; END IF;
 END IF;
END;
$fn$;

CREATE FUNCTION listing_terms_private.protect_attempt_terms()
RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $fn$
BEGIN
 RAISE EXCEPTION 'listing_terms_immutable_attempt' USING ERRCODE='55000';
END;
$fn$;
CREATE TRIGGER immutable_attempt_terms BEFORE UPDATE OR DELETE OR TRUNCATE
 ON listing_terms_private.attempt_terms FOR EACH STATEMENT
 EXECUTE FUNCTION listing_terms_private.protect_attempt_terms();

CREATE FUNCTION listing_terms_private.protect_current_revision()
RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $fn$
BEGIN
 IF TG_OP='INSERT' THEN
  IF NEW.revision<>1 THEN RAISE EXCEPTION 'listing_terms_revision_invalid' USING ERRCODE='22023'; END IF;
 ELSE
  IF NEW.listing_id<>OLD.listing_id OR NEW.revision<>OLD.revision+1
   OR ROW(NEW.transaction_kind,NEW.rental_period) IS NOT DISTINCT FROM ROW(OLD.transaction_kind,OLD.rental_period) THEN
   RAISE EXCEPTION 'listing_terms_revision_invalid' USING ERRCODE='22023'; END IF;
 END IF;
 RETURN NEW;
END;
$fn$;
CREATE TRIGGER protect_terms_revision BEFORE INSERT OR UPDATE
 ON listing_terms_private.listing_terms FOR EACH ROW
 EXECUTE FUNCTION listing_terms_private.protect_current_revision();

CREATE FUNCTION listing_terms_private.check_current_tuple()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE v_id bigint;v_row public.listings;v_terms jsonb;
BEGIN
 IF TG_TABLE_SCHEMA='listing_terms_private' THEN v_id:=NEW.listing_id; ELSE v_id:=NEW.id; END IF;
 SELECT * INTO v_row FROM public.listings WHERE id=v_id;
 IF NOT FOUND THEN RETURN NULL; END IF;
 SELECT listing_terms_private.project_terms(t.transaction_kind,t.rental_period) INTO v_terms
 FROM listing_terms_private.listing_terms t WHERE t.listing_id=v_id;
 IF v_terms IS NOT NULL THEN
  PERFORM listing_terms_private.assert_compatible(v_terms,
   jsonb_build_object('kind',v_row.price_kind,'amount',CASE WHEN v_row.price_amount IS NULL THEN NULL
    ELSE public.listing_price_snapshot_v1(v_row.price_kind,v_row.price_amount,v_row.currency,
     v_row.price_revision,v_row.price)->>'amount' END,'currency',v_row.currency),
   listing_terms_private.category_path(v_row));
 END IF;
 RETURN NULL;
END;
$fn$;
CREATE CONSTRAINT TRIGGER listing_terms_tuple_consistent AFTER INSERT OR UPDATE
 ON listing_terms_private.listing_terms DEFERRABLE INITIALLY DEFERRED
 FOR EACH ROW EXECUTE FUNCTION listing_terms_private.check_current_tuple();
CREATE CONSTRAINT TRIGGER listing_terms_money_consistent AFTER UPDATE OF price_kind,price_amount,currency,category,subcategory,details
 ON public.listings DEFERRABLE INITIALLY DEFERRED
 FOR EACH ROW EXECUTE FUNCTION listing_terms_private.check_current_tuple();

REVOKE ALL ON ALL FUNCTIONS IN SCHEMA listing_terms_private FROM PUBLIC,anon,authenticated,service_role;
