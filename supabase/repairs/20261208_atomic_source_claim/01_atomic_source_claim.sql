-- Compose only the existing SOURCE verified record and WEB processing claim.
-- The trusted server must first complete the bounded authenticated full-object
-- GET, byte count and SHA-256 comparison. No provider IO occurs in SQL.
-- SECURITY INVOKER adds no table or private-schema authority: the retained
-- SECURITY DEFINER APIs execute under their existing, distinct owners.
CREATE FUNCTION public.record_listing_multipart_source_claim_v1(
 p_expected_user_id uuid,p_expected_identity_id uuid,p_attempt_id uuid,
 p_slot_id uuid,p_request_key uuid,p_observed_sha256 text,p_observed_bytes integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER
SET search_path=pg_catalog,pg_temp SET lock_timeout='2s' SET timezone='UTC' AS $f$
DECLARE verified_session jsonb; claimed_image jsonb;
BEGIN
 IF current_setting('role',true) IS DISTINCT FROM 'service_role' THEN
  RAISE EXCEPTION 'publication_upload_service_required' USING ERRCODE='42501';
 END IF;
 verified_session:=public.record_listing_multipart_verified_v2(
  p_expected_user_id,p_expected_identity_id,p_attempt_id,p_slot_id,p_request_key,
  'source',p_observed_sha256,p_observed_bytes);
 claimed_image:=public.claim_listing_web_image_v1(
  p_expected_user_id,p_expected_identity_id,p_attempt_id,p_slot_id,p_request_key);
 RETURN jsonb_build_object('session',verified_session,'claim',claimed_image);
END $f$;
ALTER FUNCTION public.record_listing_multipart_source_claim_v1(uuid,uuid,uuid,uuid,uuid,text,integer) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.record_listing_multipart_source_claim_v1(uuid,uuid,uuid,uuid,uuid,text,integer)
 FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.record_listing_multipart_source_claim_v1(uuid,uuid,uuid,uuid,uuid,text,integer)
 TO service_role;
