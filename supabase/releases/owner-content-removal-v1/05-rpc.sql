CREATE FUNCTION owner_content_removal_private.files_remaining(p_type text,p_id uuid) RETURNS integer
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 WITH attempts AS (
  SELECT attempt_id FROM service_publication_private.commands WHERE p_type='service' AND service_id=p_id
  UNION ALL SELECT attempt_id FROM horse_publication_private.commands WHERE p_type='horse_offer' AND horse_offer_id=p_id
 ) SELECT (SELECT retained_files FROM owner_content_removal_private.receipts WHERE content_type=p_type AND content_id=p_id)
  + (SELECT count(*)::integer FROM listing_publication_private.objects o JOIN attempts a ON a.attempt_id=o.attempt_id
     WHERE NOT listing_publication_private.multipart_object_fully_deleted(o.id));
$fn$;
CREATE FUNCTION owner_content_removal_private.receipt_json(r owner_content_removal_private.receipts) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT jsonb_build_object('schema_version',1,'actor_user_id',r.actor_user_id,'identity_id',r.identity_id,
  'content_type',r.content_type,'content_id',r.content_id,'expected_revision',r.expected_revision::text,
  'request_key',r.request_key,'state','removed','files_remaining',owner_content_removal_private.files_remaining(r.content_type,r.content_id),
  'removed_at',to_char(r.removed_at AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'));
$fn$;
CREATE FUNCTION owner_content_removal_private.match_receipt(r owner_content_removal_private.receipts,
 p_identity uuid,p_type text,p_id uuid,p_revision bigint) RETURNS void
LANGUAGE plpgsql IMMUTABLE SET search_path=pg_catalog AS $fn$
BEGIN
 IF r.identity_id IS DISTINCT FROM p_identity OR r.content_type IS DISTINCT FROM p_type OR r.content_id IS DISTINCT FROM p_id
  OR r.expected_revision IS DISTINCT FROM p_revision THEN RAISE EXCEPTION 'OWNER_REMOVAL_REQUEST_REUSED' USING ERRCODE='40001'; END IF;
END;
$fn$;
CREATE FUNCTION public.remove_my_owner_content_v1(p_expected_user_id uuid,p_expected_identity_id uuid,
 p_content_type text,p_content_id uuid,p_expected_revision bigint,p_request_key uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' SET statement_timeout='15s' AS $fn$
DECLARE r owner_content_removal_private.receipts%ROWTYPE; kept integer;
BEGIN
 PERFORM owner_content_removal_private.valid_command(p_expected_user_id,p_expected_identity_id,p_content_type,p_content_id,p_expected_revision,p_request_key);
 PERFORM owner_content_removal_private.require_actor(p_expected_user_id,p_expected_identity_id);
 IF current_setting('transaction_isolation')<>'read committed' THEN RAISE EXCEPTION 'OWNER_REMOVAL_READ_COMMITTED_REQUIRED' USING ERRCODE='25001'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('owner-remove-request:'||p_expected_user_id::text||':'||p_request_key::text,0));
 SELECT * INTO r FROM owner_content_removal_private.receipts WHERE actor_user_id=p_expected_user_id AND request_key=p_request_key;
 IF FOUND THEN
  PERFORM owner_content_removal_private.match_receipt(r,p_expected_identity_id,p_content_type,p_content_id,p_expected_revision);
  RETURN owner_content_removal_private.receipt_json(r);
 END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('owner-remove-content:'||p_content_type||':'||p_content_id::text,0));
 IF owner_content_removal_private.is_removed(p_content_type,p_content_id) THEN RAISE EXCEPTION 'OWNER_CONTENT_REMOVED' USING ERRCODE='40001'; END IF;
 CASE p_content_type
  WHEN 'service' THEN kept:=owner_content_removal_private.remove_service(p_expected_user_id,p_expected_identity_id,p_content_id,p_expected_revision);
  WHEN 'horse_offer' THEN kept:=owner_content_removal_private.remove_horse(p_expected_user_id,p_expected_identity_id,p_content_id,p_expected_revision);
  WHEN 'job' THEN kept:=owner_content_removal_private.remove_job(p_expected_user_id,p_expected_identity_id,p_content_id,p_expected_revision);
 END CASE;
 IF kept IS NULL OR kept<0 THEN RAISE EXCEPTION 'OWNER_REMOVAL_MEDIA_UNCONFIRMED' USING ERRCODE='55000'; END IF;
 INSERT INTO owner_content_removal_private.receipts(actor_user_id,identity_id,content_type,content_id,expected_revision,request_key,retained_files)
 VALUES(p_expected_user_id,p_expected_identity_id,p_content_type,p_content_id,p_expected_revision,p_request_key,kept) RETURNING * INTO r;
 RETURN owner_content_removal_private.receipt_json(r);
END;
$fn$;
CREATE FUNCTION public.get_my_owner_content_removal_v1(p_expected_user_id uuid,p_expected_identity_id uuid,
 p_content_type text,p_content_id uuid,p_expected_revision bigint,p_request_key uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' SET statement_timeout='15s' AS $fn$
DECLARE r owner_content_removal_private.receipts%ROWTYPE; owned boolean;
BEGIN
 PERFORM owner_content_removal_private.valid_command(p_expected_user_id,p_expected_identity_id,p_content_type,p_content_id,p_expected_revision,p_request_key);
 PERFORM owner_content_removal_private.require_actor(p_expected_user_id,p_expected_identity_id);
 SELECT * INTO r FROM owner_content_removal_private.receipts WHERE actor_user_id=p_expected_user_id AND request_key=p_request_key;
 IF FOUND THEN
  PERFORM owner_content_removal_private.match_receipt(r,p_expected_identity_id,p_content_type,p_content_id,p_expected_revision);
  RETURN owner_content_removal_private.receipt_json(r);
 END IF;
 IF owner_content_removal_private.is_removed(p_content_type,p_content_id) THEN RAISE EXCEPTION 'OWNER_CONTENT_REMOVED' USING ERRCODE='40001'; END IF;
 CASE p_content_type
  WHEN 'service' THEN SELECT EXISTS(SELECT 1 FROM public.services WHERE id=p_content_id AND identity_id=p_expected_identity_id) INTO owned;
  WHEN 'horse_offer' THEN SELECT EXISTS(SELECT 1 FROM public.horse_offers WHERE id=p_content_id AND identity_id=p_expected_identity_id) INTO owned;
  WHEN 'job' THEN SELECT EXISTS(SELECT 1 FROM public.jobs WHERE id=p_content_id AND identity_id=p_expected_identity_id) INTO owned;
 END CASE;
 IF owned IS DISTINCT FROM true THEN RAISE EXCEPTION 'OWNER_REMOVAL_FORBIDDEN' USING ERRCODE='42501'; END IF;
 RETURN jsonb_build_object('schema_version',1,'actor_user_id',p_expected_user_id,'identity_id',p_expected_identity_id,
  'content_type',p_content_type,'content_id',p_content_id,'expected_revision',p_expected_revision::text,
  'request_key',p_request_key,'state','not_found','files_remaining',0,'removed_at',NULL);
END;
$fn$;
CREATE FUNCTION public.get_my_removed_content_cleanup_v1(p_expected_user_id uuid,p_expected_identity_id uuid,
 p_content_type text,p_content_id uuid,p_expected_revision bigint,p_request_key uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE r owner_content_removal_private.receipts%ROWTYPE; aid uuid; request uuid;
BEGIN
 PERFORM owner_content_removal_private.valid_command(p_expected_user_id,p_expected_identity_id,p_content_type,p_content_id,p_expected_revision,p_request_key);
 PERFORM owner_content_removal_private.require_actor(p_expected_user_id,p_expected_identity_id);
 SELECT * INTO r FROM owner_content_removal_private.receipts WHERE actor_user_id=p_expected_user_id AND request_key=p_request_key;
 IF NOT FOUND THEN RAISE EXCEPTION 'OWNER_REMOVAL_FORBIDDEN' USING ERRCODE='42501'; END IF;
 PERFORM owner_content_removal_private.match_receipt(r,p_expected_identity_id,p_content_type,p_content_id,p_expected_revision);
 IF p_content_type='service' THEN
  SELECT c.attempt_id,c.request_key INTO aid,request FROM service_publication_private.commands c
   JOIN listing_publication_private.attempts a ON a.id=c.attempt_id
   WHERE c.service_id=p_content_id AND c.actor_user_id=p_expected_user_id AND c.identity_id=p_expected_identity_id
    AND c.state='published' AND a.state='published' ORDER BY c.created_at DESC,c.attempt_id DESC LIMIT 1;
 ELSIF p_content_type='horse_offer' THEN
  SELECT c.attempt_id,c.request_key INTO aid,request FROM horse_publication_private.commands c
   JOIN listing_publication_private.attempts a ON a.id=c.attempt_id
   WHERE c.horse_offer_id=p_content_id AND c.actor_user_id=p_expected_user_id AND c.identity_id=p_expected_identity_id
    AND c.state='published' AND a.state='published' ORDER BY c.created_at DESC,c.attempt_id DESC LIMIT 1;
 END IF;
 IF aid IS NULL THEN RETURN NULL; END IF;
 RETURN jsonb_build_object('schema_version',1,'actor_user_id',p_expected_user_id,'identity_id',p_expected_identity_id,
  'content_type',p_content_type,'content_id',p_content_id,'request_key',p_request_key,'attempt_id',aid,'attempt_request_key',request);
END;
$fn$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA owner_content_removal_private FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION owner_content_removal_private.is_removed(text,uuid) TO selqiro_listing_final_writer_v1;
REVOKE ALL ON FUNCTION public.remove_my_owner_content_v1(uuid,uuid,text,uuid,bigint,uuid),
 public.get_my_owner_content_removal_v1(uuid,uuid,text,uuid,bigint,uuid),
 public.get_my_removed_content_cleanup_v1(uuid,uuid,text,uuid,bigint,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.remove_my_owner_content_v1(uuid,uuid,text,uuid,bigint,uuid),
 public.get_my_owner_content_removal_v1(uuid,uuid,text,uuid,bigint,uuid),
 public.get_my_removed_content_cleanup_v1(uuid,uuid,text,uuid,bigint,uuid) TO authenticated;
