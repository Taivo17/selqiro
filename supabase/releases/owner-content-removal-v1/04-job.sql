-- Jobs keep their immutable request and message-card lineage. A removed draft
-- remains a draft internally (date constraints); the tombstone hides all statuses.
CREATE FUNCTION owner_content_removal_private.remove_job(p_user uuid,p_identity uuid,p_id uuid,p_revision bigint)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET lock_timeout='2s' AS $remove_job$
DECLARE j public.jobs%ROWTYPE;account_owner uuid;
BEGIN
 PERFORM profile_location_private.lock_owner(p_user,p_identity);
 PERFORM jobs_private.require_actor(p_user,p_identity);
 SELECT CASE WHEN i.type='private' THEN i.user_id WHEN i.type='business' THEN b.owner_user_id END
 INTO account_owner FROM public.identities i LEFT JOIN public.business_accounts b ON b.id=i.business_account_id WHERE i.id=p_identity;
 PERFORM jobs_private.require_available_accounts_v1(p_user,account_owner);
 SELECT * INTO j FROM public.jobs WHERE id=p_id AND identity_id=p_identity FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'job_unavailable' USING ERRCODE='42501';END IF;
 IF p_revision IS NULL OR j.edit_revision IS DISTINCT FROM p_revision THEN
  RAISE EXCEPTION 'job_edit_conflict' USING ERRCODE='40001';END IF;
 IF EXISTS(SELECT 1 FROM owner_content_removal_private.receipts WHERE content_type='job' AND content_id=p_id) THEN
  RAISE EXCEPTION 'owner_content_removed' USING ERRCODE='42501';END IF;
 UPDATE public.jobs SET status=CASE WHEN status='draft' THEN 'draft' ELSE 'closed' END,
  edit_revision=edit_revision+1,updated_at=clock_timestamp()
 WHERE id=p_id AND identity_id=p_identity AND edit_revision=p_revision;
 IF NOT FOUND THEN RAISE EXCEPTION 'job_edit_conflict' USING ERRCODE='40001';END IF;
 RETURN 0;
END $remove_job$;
REVOKE ALL ON FUNCTION owner_content_removal_private.remove_job(uuid,uuid,uuid,bigint) FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION owner_content_removal_private.guard_job() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $guard_job$
DECLARE job_id uuid;
BEGIN
 IF TG_TABLE_SCHEMA='public' AND TG_TABLE_NAME='jobs' THEN job_id:=OLD.id;
 ELSE
  job_id:=(NEW.result->'job'->>'job_id')::uuid;
  PERFORM 1 FROM public.jobs WHERE id=job_id FOR UPDATE;
 END IF;
 IF EXISTS(SELECT 1 FROM owner_content_removal_private.receipts r WHERE r.content_type='job' AND r.content_id=job_id) THEN
  RAISE EXCEPTION 'owner_content_removed' USING ERRCODE='42501';END IF;
 RETURN CASE WHEN TG_OP='DELETE' THEN OLD ELSE NEW END;
END $guard_job$;
REVOKE ALL ON FUNCTION owner_content_removal_private.guard_job() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER owner_job_removed BEFORE UPDATE OR DELETE ON public.jobs FOR EACH ROW EXECUTE FUNCTION owner_content_removal_private.guard_job();
CREATE TRIGGER owner_job_request_removed BEFORE INSERT ON jobs_private.requests FOR EACH ROW EXECUTE FUNCTION owner_content_removal_private.guard_job();


CREATE OR REPLACE FUNCTION public.get_my_job_v1(p_expected_user_id uuid,p_expected_identity_id uuid,p_job_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET timezone='UTC' SET lock_timeout='2s' AS $f$
DECLARE j public.jobs%ROWTYPE;
BEGIN
 PERFORM jobs_private.require_actor(p_expected_user_id,p_expected_identity_id);
 SELECT owned.* INTO j FROM public.jobs owned WHERE owned.id=p_job_id AND owned.identity_id=p_expected_identity_id AND NOT EXISTS(SELECT 1 FROM owner_content_removal_private.receipts r WHERE r.content_type='job' AND r.content_id=owned.id);
 IF NOT FOUND THEN RAISE EXCEPTION 'job_unavailable' USING ERRCODE='42501';END IF;
 RETURN jobs_private.owner_fields(j,p_expected_user_id);
END $f$;

CREATE OR REPLACE FUNCTION public.get_my_job_with_location_v2(p_expected_user_id uuid,p_expected_identity_id uuid,p_job_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET timezone='UTC' SET lock_timeout='2s' AS $job_location_read$
DECLARE reply jsonb;
BEGIN
 PERFORM jobs_private.require_actor(p_expected_user_id,p_expected_identity_id);
 -- One statement snapshot keeps the old owner record and its point in the same revision.
 SELECT jsonb_build_object('job',jobs_private.owner_fields(j,p_expected_user_id),'location',b.location) INTO reply
 FROM public.jobs j LEFT JOIN offer_location_private.job_locations l ON l.job_id=j.id
 LEFT JOIN offer_location_private.command_locations b ON b.binding_id=l.binding_id
  AND b.offer_kind='job' AND b.identity_id=j.identity_id
 WHERE j.id=p_job_id AND j.identity_id=p_expected_identity_id AND NOT EXISTS(SELECT 1 FROM owner_content_removal_private.receipts r WHERE r.content_type='job' AND r.content_id=j.id);
 IF NOT FOUND THEN RAISE EXCEPTION 'job_unavailable' USING ERRCODE='42501'; END IF;
 RETURN reply;
END;
$job_location_read$;

CREATE OR REPLACE FUNCTION public.get_my_jobs_v1(
 p_expected_user_id uuid,p_expected_identity_id uuid,
 p_result_limit integer DEFAULT 24,p_cursor jsonb DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path=pg_catalog,pg_temp SET timezone='UTC' SET lock_timeout='2s' AS $f$
DECLARE
 actor uuid;
 active_id uuid;
 identity_row public.identities%ROWTYPE;
 config listing_publication_private.hosted_preview_settings%ROWTYPE;
 cursor_value jsonb;items jsonb;more boolean;next_value jsonb;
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

 IF p_result_limit IS NULL OR p_result_limit NOT BETWEEN 1 AND 50 THEN
  RAISE EXCEPTION 'job_page_invalid' USING ERRCODE='22023';
 END IF;
 cursor_value:=jobs_private.cursor(p_cursor,'created_at');
 WITH candidates AS MATERIALIZED(SELECT j.* FROM public.jobs j WHERE j.identity_id=p_expected_identity_id AND NOT EXISTS(SELECT 1 FROM owner_content_removal_private.receipts r WHERE r.content_type='job' AND r.content_id=j.id)
 AND (cursor_value IS NULL OR (j.created_at,j.id)<((cursor_value->>'created_at')::timestamptz,(cursor_value->>'id')::uuid))
 ORDER BY j.created_at DESC,j.id DESC LIMIT p_result_limit+1), page AS MATERIALIZED(
 SELECT * FROM candidates ORDER BY created_at DESC,id DESC LIMIT p_result_limit)
 SELECT (SELECT count(*)>p_result_limit FROM candidates),
 coalesce((SELECT jsonb_agg(jobs_private.owner_fields(p,p_expected_user_id) ORDER BY p.created_at DESC,p.id DESC) FROM page p),'[]'::jsonb),
 (SELECT jsonb_build_object('created_at',created_at,'id',id) FROM page ORDER BY created_at,id LIMIT 1)
 INTO more,items,next_value;
 RETURN jsonb_build_object('schema_version',1,'actor_user_id',p_expected_user_id,'identity_id',p_expected_identity_id,
 'items',items,'result_limit',p_result_limit,'has_more',more,'next_cursor',CASE WHEN more THEN next_value ELSE NULL END,'read_at',read_time);
END $f$;
