CREATE FUNCTION listing_terms_private.edit_snapshot(p_row public.listings)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE v_terms jsonb;v_revision bigint;
BEGIN
 SELECT listing_terms_private.project_terms(t.transaction_kind,t.rental_period),t.revision
 INTO v_terms,v_revision FROM listing_terms_private.listing_terms t WHERE t.listing_id=p_row.id;
 RETURN public.listing_basics_snapshot_v1(p_row)||jsonb_build_object(
  'schema_version',2,'terms',v_terms,'terms_revision',coalesce(v_revision,0)::text,
  'category_path',listing_terms_private.category_path(p_row));
END;
$fn$;

CREATE OR REPLACE FUNCTION public.get_my_listing_edit_v1(
 p_listing_id text,p_expected_identity_id uuid,p_expected_actor_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path=pg_catalog,public,auth,pg_temp SET lock_timeout='2s' AS $fn$
DECLARE v_actor uuid:=public.listing_actor_uid_hosted_v1();v_row public.listings;
BEGIN
 IF v_actor IS NULL OR p_expected_actor_id IS DISTINCT FROM v_actor THEN
  RAISE EXCEPTION 'listing_edit_actor_changed' USING ERRCODE='42501'; END IF;
 v_row:=offer_location_private.lock_listing_details_v1(p_listing_id,p_expected_identity_id,v_actor,false);
 RETURN jsonb_build_object('schema_version',2,'actor_id',v_actor::text,
  'snapshot',listing_terms_private.edit_snapshot(v_row));
END;
$fn$;

CREATE FUNCTION public.save_my_listing_edit_with_terms_v1(
 p_listing_id text,p_expected_identity_id uuid,p_expected_actor_id uuid,
 p_expected_basics jsonb,p_basics jsonb,p_terms_change jsonb DEFAULT NULL,
 p_expected_terms_revision text DEFAULT NULL,p_price_change jsonb DEFAULT NULL,p_expected_price_revision text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE v_actor uuid:=public.listing_actor_uid_hosted_v1();v_row public.listings;
 v_old_terms jsonb;v_new_terms jsonb;v_revision bigint;v_result jsonb;v_pair boolean;
 v_changed boolean:=false;v_price jsonb;
BEGIN
 IF v_actor IS NULL OR p_expected_actor_id IS DISTINCT FROM v_actor THEN
  RAISE EXCEPTION 'listing_edit_actor_changed' USING ERRCODE='42501'; END IF;
 v_pair:=p_terms_change IS NOT NULL OR p_expected_terms_revision IS NOT NULL
  OR p_price_change IS NOT NULL OR p_expected_price_revision IS NOT NULL;
 IF v_pair AND (p_expected_terms_revision IS NULL OR p_price_change IS NULL OR p_expected_price_revision IS NULL) THEN
  RAISE EXCEPTION 'listing_terms_change_pair_required' USING ERRCODE='22023'; END IF;
 -- This closed helper locks account, profile, identity, immutable attempt,
 -- publication and listing in the same order as the details editor.
 v_row:=offer_location_private.lock_listing_details_v1(p_listing_id,p_expected_identity_id,v_actor,true);
 SELECT listing_terms_private.project_terms(t.transaction_kind,t.rental_period),t.revision
 INTO v_old_terms,v_revision FROM listing_terms_private.listing_terms t WHERE t.listing_id=v_row.id FOR UPDATE;
 v_revision:=coalesce(v_revision,0);
 IF v_pair THEN
  IF length(p_expected_terms_revision)>19 OR p_expected_terms_revision !~ '^(0|[1-9][0-9]*)$'
   OR p_expected_terms_revision::numeric>9223372036854775807 THEN
   RAISE EXCEPTION 'listing_terms_revision_invalid' USING ERRCODE='22023'; END IF;
  IF p_expected_terms_revision::bigint IS DISTINCT FROM v_revision THEN
   RAISE EXCEPTION 'listing_terms_conflict' USING ERRCODE='40001'; END IF;
  v_price:=public.normalize_listing_price_v1(p_price_change);
  IF p_terms_change IS NULL THEN
   IF v_old_terms IS NOT NULL THEN RAISE EXCEPTION 'listing_terms_invalid' USING ERRCODE='22023'; END IF;
   v_new_terms:=NULL;
  ELSE
   v_new_terms:=listing_terms_private.normalize_terms(p_terms_change);
   PERFORM listing_terms_private.assert_compatible(v_new_terms,v_price,listing_terms_private.category_path(v_row));
  END IF;
  v_changed:=v_new_terms IS DISTINCT FROM v_old_terms;
 END IF;
 -- This retained helper checks the basic-field baseline and the money revision
 -- before accepting no-ops, and delegates money writes to the dedicated writer.
 v_result:=public.save_my_listing_basics_v1(p_listing_id,p_expected_identity_id,
  p_expected_basics,p_basics,p_price_change,p_expected_price_revision);
 IF v_changed THEN
  IF v_revision=0 THEN
   INSERT INTO listing_terms_private.listing_terms(listing_id,transaction_kind,rental_period,revision)
   VALUES(v_row.id,v_new_terms->>'transaction_kind',v_new_terms->>'rental_period',1);
  ELSE
   UPDATE listing_terms_private.listing_terms SET transaction_kind=v_new_terms->>'transaction_kind',
    rental_period=v_new_terms->>'rental_period',revision=revision+1 WHERE listing_id=v_row.id;
  END IF;
 END IF;
 SELECT * INTO v_row FROM public.listings WHERE id=v_row.id;
 RETURN jsonb_build_object('schema_version',2,'actor_id',v_actor::text,
  'snapshot',listing_terms_private.edit_snapshot(v_row),
  'basics_changed',v_result->'basics_changed','price_changed',v_result->'price_changed','terms_changed',v_changed);
END;
$fn$;
