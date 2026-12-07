-- Add one transaction boundary around the existing, independently protected
-- WEB verification and ready transitions. No provider IO occurs in SQL.
-- The trusted server must complete the bounded authenticated full-object
-- GET, byte count and SHA-256 comparison before calling this capability.
-- SECURITY INVOKER deliberately adds no table or private-schema authority:
-- each retained SECURITY DEFINER API still executes as its original owner.
CREATE FUNCTION public.record_listing_multipart_web_ready_v1(
 p_expected_user_id uuid,p_expected_identity_id uuid,p_attempt_id uuid,
 p_slot_id uuid,p_request_key uuid,p_job_id uuid,
 p_observed_sha256 text,p_observed_bytes integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER
SET search_path=pg_catalog,pg_temp SET lock_timeout='2s' SET timezone='UTC' AS $f$
DECLARE verified_session jsonb; ready_result jsonb;
BEGIN
 IF current_setting('role',true) IS DISTINCT FROM 'service_role' THEN
  RAISE EXCEPTION 'publication_upload_service_required' USING ERRCODE='42501';
 END IF;
 verified_session:=public.record_listing_multipart_verified_v2(
  p_expected_user_id,p_expected_identity_id,p_attempt_id,p_slot_id,p_request_key,
  'web',p_observed_sha256,p_observed_bytes);
 ready_result:=public.record_listing_web_ready_v1(
  p_expected_user_id,p_expected_identity_id,p_attempt_id,p_slot_id,p_job_id,
  p_observed_sha256,p_observed_bytes);
 RETURN jsonb_build_object('session',verified_session,'receipt',ready_result->'receipt');
END $f$;
ALTER FUNCTION public.record_listing_multipart_web_ready_v1(uuid,uuid,uuid,uuid,uuid,uuid,text,integer) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.record_listing_multipart_web_ready_v1(uuid,uuid,uuid,uuid,uuid,uuid,text,integer)
 FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.record_listing_multipart_web_ready_v1(uuid,uuid,uuid,uuid,uuid,uuid,text,integer)
 TO service_role;
