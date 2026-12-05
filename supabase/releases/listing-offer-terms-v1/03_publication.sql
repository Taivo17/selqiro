CREATE FUNCTION listing_terms_private.enrich_snapshot(p_snapshot jsonb)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE v_terms jsonb;
BEGIN
 IF p_snapshot IS NULL OR p_snapshot='null'::jsonb THEN RETURN NULL; END IF;
 SELECT listing_terms_private.project_terms(t.transaction_kind,t.rental_period) INTO v_terms
 FROM listing_terms_private.attempt_terms t WHERE t.attempt_id=(p_snapshot->>'attempt_id')::uuid;
 RETURN p_snapshot||jsonb_build_object('schema_version',2,'terms',v_terms);
END;
$fn$;

CREATE FUNCTION public.prepare_my_listing_publication_with_terms_v1(
 p_expected_user_id uuid,p_expected_identity_id uuid,p_request_key uuid,
 p_input jsonb,p_images jsonb,p_location_command jsonb,p_terms jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE v_terms jsonb;v_existing jsonb;v_attempt uuid;v_result jsonb;v_input jsonb;
BEGIN
 IF auth.uid() IS NULL OR auth.uid() IS DISTINCT FROM p_expected_user_id THEN
  RAISE EXCEPTION 'listing_edit_actor_changed' USING ERRCODE='42501'; END IF;
 -- Same account/profile/identity lock order as the existing location prepare.
 PERFORM profile_location_private.lock_owner(p_expected_user_id,p_expected_identity_id);
 v_terms:=listing_terms_private.normalize_terms(p_terms);
 v_input:=public.normalize_listing_creation_v1(p_input);
 PERFORM listing_terms_private.assert_compatible(v_terms,v_input->'price',v_input->'category_path');
 SELECT a.id,listing_terms_private.project_terms(t.transaction_kind,t.rental_period)
 INTO v_attempt,v_existing FROM listing_publication_private.attempts a
 LEFT JOIN listing_terms_private.attempt_terms t ON t.attempt_id=a.id
 WHERE a.actor_user_id=p_expected_user_id AND a.request_key=p_request_key FOR UPDATE OF a;
 IF v_attempt IS NOT NULL THEN
  IF v_existing IS NULL THEN RAISE EXCEPTION 'listing_terms_attachment_required' USING ERRCODE='22023'; END IF;
  IF v_existing IS DISTINCT FROM v_terms THEN
   RAISE EXCEPTION 'listing_terms_replay_conflict' USING ERRCODE='22023'; END IF;
 END IF;
 -- The existing prepare still verifies the original content/image fingerprint.
 v_result:=public.prepare_my_listing_publication_with_location_v1(
  p_expected_user_id,p_expected_identity_id,p_request_key,p_input,p_images,p_location_command);
 IF v_attempt IS NULL AND v_result->>'replayed'='true' THEN
  RAISE EXCEPTION 'listing_terms_attachment_required' USING ERRCODE='22023'; END IF;
 v_attempt:=(v_result->>'attempt_id')::uuid;
 IF v_attempt IS NULL OR NOT EXISTS(SELECT 1 FROM listing_publication_private.attempts a
  WHERE a.id=v_attempt AND a.actor_user_id=p_expected_user_id AND a.identity_id=p_expected_identity_id
   AND a.request_key=p_request_key) THEN
  RAISE EXCEPTION 'listing_terms_attempt_mismatch' USING ERRCODE='55000'; END IF;
 INSERT INTO listing_terms_private.attempt_terms(attempt_id,transaction_kind,rental_period)
 VALUES(v_attempt,v_terms->>'transaction_kind',v_terms->>'rental_period') ON CONFLICT(attempt_id) DO NOTHING;
 IF NOT EXISTS(SELECT 1 FROM listing_terms_private.attempt_terms t WHERE t.attempt_id=v_attempt
  AND listing_terms_private.project_terms(t.transaction_kind,t.rental_period)=v_terms) THEN
  RAISE EXCEPTION 'listing_terms_replay_conflict' USING ERRCODE='22023'; END IF;
 RETURN listing_terms_private.enrich_snapshot(v_result);
END;
$fn$;

CREATE FUNCTION public.get_my_listing_publication_journey_with_terms_v1(
 p_expected_user_id uuid,p_expected_identity_id uuid,p_request_key uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE v_result jsonb;
BEGIN
 v_result:=public.get_my_listing_publication_journey_v2(p_expected_user_id,p_expected_identity_id,p_request_key);
 RETURN jsonb_build_object('schema_version',3,'snapshot',listing_terms_private.enrich_snapshot(v_result->'snapshot'),
  'receipt',v_result->'receipt','intent_closed',v_result->'intent_closed');
END;
$fn$;

CREATE FUNCTION public.cancel_my_listing_publication_journey_with_terms_v1(
 p_expected_user_id uuid,p_expected_identity_id uuid,p_request_key uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE v_result jsonb;
BEGIN
 v_result:=public.cancel_my_listing_publication_journey_v2(p_expected_user_id,p_expected_identity_id,p_request_key);
 RETURN jsonb_build_object('schema_version',3,'snapshot',listing_terms_private.enrich_snapshot(v_result->'snapshot'),
  'receipt',v_result->'receipt','intent_closed',v_result->'intent_closed');
END;
$fn$;

CREATE FUNCTION listing_terms_private.attach_published_terms()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE v_terms jsonb;v_row public.listings;v_user uuid;v_identity uuid;
BEGIN
 SELECT listing_terms_private.project_terms(t.transaction_kind,t.rental_period),a.actor_user_id,a.identity_id
 INTO v_terms,v_user,v_identity FROM listing_terms_private.attempt_terms t
 JOIN listing_publication_private.attempts a ON a.id=t.attempt_id WHERE t.attempt_id=NEW.attempt_id;
 IF NOT FOUND THEN RETURN NEW; END IF; -- Immutable historical intent remains valid without new terms.
 SELECT * INTO v_row FROM public.listings WHERE id=NEW.listing_id;
 IF NOT FOUND OR NEW.state IS DISTINCT FROM 'published' OR v_row.identity_id IS DISTINCT FROM v_identity
  OR v_row.created_by_user_id IS DISTINCT FROM v_user THEN
  RAISE EXCEPTION 'listing_terms_attempt_mismatch' USING ERRCODE='55000'; END IF;
 PERFORM listing_terms_private.assert_compatible(v_terms,
  jsonb_build_object('kind',v_row.price_kind,'amount',public.listing_price_snapshot_v1(
   v_row.price_kind,v_row.price_amount,v_row.currency,v_row.price_revision,v_row.price)->>'amount','currency',v_row.currency),
  listing_terms_private.category_path(v_row));
 INSERT INTO listing_terms_private.listing_terms(listing_id,transaction_kind,rental_period,revision)
 VALUES(NEW.listing_id,v_terms->>'transaction_kind',v_terms->>'rental_period',1);
 RETURN NEW;
END;
$fn$;
CREATE TRIGGER attach_listing_offer_terms AFTER INSERT ON listing_publication_private.publications
 FOR EACH ROW EXECUTE FUNCTION listing_terms_private.attach_published_terms();
