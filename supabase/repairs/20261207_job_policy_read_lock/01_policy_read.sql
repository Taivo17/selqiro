-- Read-only job form policy snapshot. Mutation authority and consent checks
-- keep their existing transaction locks; this RPC takes no row/table write lock.
CREATE OR REPLACE FUNCTION public.get_my_job_policies_v1(
 p_expected_user_id uuid,p_expected_identity_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path=pg_catalog,pg_temp SET timezone='UTC' SET lock_timeout='2s' AS $f$
DECLARE
 actor uuid;
 active_id uuid;
 identity_row public.identities%ROWTYPE;
 config listing_publication_private.hosted_preview_settings%ROWTYPE;
 documents jsonb;
 read_time timestamptz:=statement_timestamp();
BEGIN
 -- Preserve the shared actor contract and its refusal order without taking row locks.
 IF current_setting('transaction_isolation')<>'read committed' THEN
  RAISE EXCEPTION 'publication_read_committed_required' USING ERRCODE='25001';
 END IF;
 actor:=public.listing_actor_uid_hosted_v1();
 IF actor IS NULL OR p_expected_user_id IS NULL OR actor IS DISTINCT FROM p_expected_user_id THEN
  RAISE EXCEPTION 'publication_account_changed' USING ERRCODE='42501';
 END IF;

 SELECT * INTO config FROM listing_publication_private.hosted_preview_settings WHERE singleton;
 IF NOT FOUND OR NOT config.enabled OR NOT config.release_ready
  OR config.storage_authority_version IS DISTINCT FROM 'source-part-rfc3986-v1'
  OR NOT listing_publication_private.hosted_storage_contract_ready() THEN
  RAISE EXCEPTION 'publication_hosted_preview_disabled' USING ERRCODE='55000';
 END IF;
 PERFORM 1 FROM listing_publication_private.hosted_preview_actors WHERE actor_user_id=actor;
 IF NOT FOUND THEN
  RAISE EXCEPTION 'publication_hosted_preview_actor_forbidden' USING ERRCODE='42501';
 END IF;
 IF p_expected_identity_id IS NULL THEN
  RAISE EXCEPTION 'listing_price_identity_required' USING ERRCODE='42501';
 END IF;

 SELECT p.active_identity_id INTO active_id FROM public.profiles p WHERE p.id=actor;
 IF active_id IS NULL OR active_id IS DISTINCT FROM p_expected_identity_id THEN
  RAISE EXCEPTION 'listing_price_identity_changed' USING ERRCODE='42501';
 END IF;
 SELECT i.* INTO identity_row FROM public.identities i WHERE i.id=active_id AND i.status='active';
 IF NOT FOUND THEN
  RAISE EXCEPTION 'listing_price_identity_forbidden' USING ERRCODE='42501';
 END IF;
 IF identity_row.type='business' THEN
  PERFORM 1 FROM public.business_members m WHERE m.business_account_id=identity_row.business_account_id
   AND m.user_id=actor AND m.status='active';
  IF NOT FOUND THEN
   RAISE EXCEPTION 'listing_price_identity_forbidden' USING ERRCODE='42501';
  END IF;
 END IF;
 IF public.current_user_has_identity_access(active_id) IS DISTINCT FROM true THEN
  RAISE EXCEPTION 'listing_price_identity_forbidden' USING ERRCODE='42501';
 END IF;

 -- Preserve the job-specific private/business rules after the shared checks.
 IF identity_row.type='private' THEN
  IF identity_row.user_id IS DISTINCT FROM p_expected_user_id OR identity_row.business_account_id IS NOT NULL THEN
   RAISE EXCEPTION 'job_identity_forbidden' USING ERRCODE='42501';
  END IF;
  PERFORM 1 FROM public.profiles WHERE id=p_expected_user_id;
  IF NOT FOUND THEN
   RAISE EXCEPTION 'job_identity_unavailable' USING ERRCODE='42501';
  END IF;
 ELSIF identity_row.type='business' THEN
  PERFORM 1 FROM public.business_accounts WHERE id=identity_row.business_account_id AND status='active';
  IF NOT FOUND THEN
   RAISE EXCEPTION 'job_business_unavailable' USING ERRCODE='42501';
  END IF;
  PERFORM 1 FROM public.business_members WHERE business_account_id=identity_row.business_account_id
   AND user_id=p_expected_user_id AND status='active';
  IF NOT FOUND THEN
   RAISE EXCEPTION 'job_business_forbidden' USING ERRCODE='42501';
  END IF;
 ELSE
  RAISE EXCEPTION 'job_identity_forbidden' USING ERRCODE='42501';
 END IF;

 -- Only a statement snapshot is needed to show the current policy text.
 -- Save/publish recheck the user's exact consent against current locked policy
 -- versions; a returned snapshot never grants permission to publish by itself.
 IF EXISTS(SELECT 1 FROM public.publication_policy_documents p WHERE p.status='active'
 AND 'job'=ANY(p.applies_to_content_types) AND p.effective_from<=read_time
 AND (p.effective_until IS NULL OR p.effective_until>read_time) AND p.country_code IS NOT NULL) THEN
  RAISE EXCEPTION 'job_policy_country_scope_unresolved' USING ERRCODE='55000';
 END IF;
 SELECT coalesce(jsonb_agg(jsonb_build_object('documentId',p.id,'version',p.policy_version,'contentHash',p.content_hash,
 'title',p.title,'body',p.body_text,'locale',p.locale) ORDER BY p.id),'[]'::jsonb) INTO documents
 FROM public.publication_policy_documents p WHERE p.status='active' AND p.locale='et-EE' AND p.country_code IS NULL
 AND 'job'=ANY(p.applies_to_content_types) AND p.requires_user_acceptance AND p.effective_from<=read_time
 AND (p.effective_until IS NULL OR p.effective_until>read_time);
 IF jsonb_array_length(documents) NOT BETWEEN 1 AND 20 OR NOT EXISTS(SELECT 1 FROM public.publication_policy_documents p
 WHERE p.policy_key='marketplace-general' AND p.id IN(SELECT (x->>'documentId')::uuid FROM jsonb_array_elements(documents) x)) THEN
  RAISE EXCEPTION 'job_policy_unavailable' USING ERRCODE='55000';
 END IF;
 RETURN jsonb_build_object('schema_version',1,'actor_user_id',p_expected_user_id,'identity_id',p_expected_identity_id,
  'documents',documents);
END $f$;
