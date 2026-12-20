CREATE FUNCTION advertising_review_private.require_admin(p_user uuid,p_identity uuid) RETURNS void
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE active_id uuid;
BEGIN
 PERFORM advertising_drafts_private.require_service();
 IF NOT advertising_drafts_private.valid_id(p_user) OR NOT advertising_drafts_private.valid_id(p_identity) THEN
  RAISE EXCEPTION 'AD_REVIEW_INVALID' USING ERRCODE='22023'; END IF;
 PERFORM profile_location_private.require_account(p_user);
 -- Shared locks retain account/profile/identity membership during a decision.
 -- Two administrators can review each other's ads without exclusive identity
 -- locks forming a cycle. Owner switches and revocations still wait or win first.
 SELECT active_identity_id INTO active_id FROM public.profiles WHERE id=p_user FOR SHARE;
 IF active_id IS DISTINCT FROM p_identity THEN RAISE EXCEPTION 'PROFILE_EDITOR_ACTOR_CHANGED' USING ERRCODE='42501'; END IF;
 PERFORM advertising_review_private.lock_subject(p_user,p_identity);
 PERFORM 1 FROM public.admin_users WHERE user_id=p_user AND is_active FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'AD_REVIEW_FORBIDDEN' USING ERRCODE='42501'; END IF;
END;
$fn$;
-- Same accepted owner semantics as draft editing, without requiring the owner
-- to keep this profile selected while an administrator reviews the submission.
CREATE FUNCTION advertising_review_private.owner_available(p_user uuid,p_identity uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT EXISTS(SELECT 1 FROM auth.users u JOIN account_lifecycle_private.account_states s ON s.account_user_id=u.id
  JOIN public.identities i ON i.id=p_identity
  WHERE u.id=p_user AND u.deleted_at IS NULL AND (u.banned_until IS NULL OR u.banned_until<=statement_timestamp())
   AND (u.created_at IS NULL OR isfinite(u.created_at)) AND s.state='active' AND s.revision>0 AND i.status='active'
   AND ((i.type='private' AND i.user_id=p_user AND i.business_account_id IS NULL)
    OR (i.type='business' AND EXISTS(SELECT 1 FROM public.business_accounts b JOIN public.business_members m ON m.business_account_id=b.id
     WHERE b.id=i.business_account_id AND b.owner_user_id=p_user AND b.status='active' AND m.user_id=p_user AND m.status='active'))));
$fn$;
CREATE FUNCTION advertising_review_private.lock_subject(p_user uuid,p_identity uuid) RETURNS void
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE i public.identities%ROWTYPE;
BEGIN
 PERFORM profile_location_private.require_account(p_user);
 SELECT * INTO i FROM public.identities WHERE id=p_identity FOR SHARE;
 IF i.type='business' THEN
  PERFORM 1 FROM public.business_accounts WHERE id=i.business_account_id FOR SHARE;
  PERFORM 1 FROM public.business_members WHERE business_account_id=i.business_account_id AND user_id=p_user FOR SHARE;
 END IF;
 IF NOT advertising_review_private.owner_available(p_user,p_identity) THEN
  RAISE EXCEPTION 'AD_REVIEW_FORBIDDEN' USING ERRCODE='42501'; END IF;
END;
$fn$;
CREATE FUNCTION advertising_review_private.snapshot(p_draft advertising_drafts_private.drafts) RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT encode(sha256(convert_to(jsonb_build_object('revision',p_draft.revision,'draftId',p_draft.draft_id,
  'contentRevision',p_draft.content_revision,'fields',p_draft.fields,'location',p_draft.location,
  'photo',(SELECT advertising_drafts_private.photo_json(a) FROM advertising_drafts_private.assets a
   WHERE a.id=p_draft.photo_id AND a.user_id=p_draft.user_id AND a.identity_id=p_draft.identity_id
    AND a.draft_id=p_draft.draft_id AND a.status='ready' AND a.cleanup_claim_id IS NULL AND a.deleted_at IS NULL))::text,'UTF8')),'hex');
$fn$;
CREATE FUNCTION advertising_review_private.is_current(r advertising_review_private.reviews) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT EXISTS(SELECT 1 FROM advertising_drafts_private.drafts d JOIN advertising_drafts_private.assets a ON a.id=d.photo_id
  WHERE d.user_id=r.user_id AND d.identity_id=r.identity_id AND d.revision=r.draft_revision AND d.draft_id=r.draft_id
   AND d.content_revision=r.content_revision AND d.photo_id=r.photo_id AND a.status='ready'
   AND a.cleanup_claim_id IS NULL AND a.deleted_at IS NULL AND advertising_review_private.snapshot(d)=r.snapshot_sha256);
$fn$;
CREATE FUNCTION advertising_review_private.projection(r advertising_review_private.reviews) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT CASE WHEN r.id IS NULL THEN NULL ELSE jsonb_build_object('id',r.id,'version',r.version,
  'draftRevision',r.draft_revision,'draftId',r.draft_id,'contentRevision',r.content_revision,
  'status',CASE WHEN advertising_review_private.is_current(r) THEN r.status ELSE 'stale' END,
  'submittedAt',r.submitted_at,'decidedAt',r.decided_at,'reason',r.reason,'linkCheck','not_configured','publishable',false) END;
$fn$;
CREATE FUNCTION advertising_review_private.valid_complete(d advertising_drafts_private.drafts) RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE v jsonb; f jsonb; format_value text; host text; raw_url text;
BEGIN
 IF d.draft_id IS NULL OR d.photo_id IS NULL OR NOT advertising_drafts_private.valid_fields(d.fields) THEN RETURN false; END IF;
 v:=d.fields::jsonb; f:=v->'fields'; format_value:=coalesce(v->'presentation'->>'format','card');
 IF btrim(f->>'advertiserName')='' OR btrim(f->>'headline')='' OR (format_value='card' AND btrim(f->>'description')='')
  OR f->>'countryCode'='' OR f->>'surface'='' OR (f->>'scope'='local' AND (f->>'centerId'='' OR d.location IS NULL)) THEN RETURN false; END IF;
 -- Additional conservative syntax check. The HTTP boundary validates the URL
 -- with the shared browser/server normalizer. Neither check fetches a website.
 raw_url:=btrim(f->>'destinationUrl');
 IF raw_url !~* '^https://' OR raw_url ~ '[[:space:][:cntrl:]\\]' THEN RETURN false; END IF;
 host:=lower(regexp_replace(regexp_replace(substring(raw_url FROM 9),'[/?#].*$',''),':443$',''));
 IF host='' OR char_length(host)>253 OR host !~ '^[^./:@?#[:space:][:cntrl:]]+(\.[^./:@?#[:space:][:cntrl:]]+)+$' OR host ~ '\.[0-9]+$'
  OR host ~ '(^|\.)(localhost|local|internal|lan|home|test|invalid|onion|arpa)$'
  OR host ~ '(^|\.)-|-(\.|$)|\.\.' OR host ~ '[@:]' THEN RETURN false; END IF;
 RETURN EXISTS(SELECT 1 FROM advertising_drafts_private.assets a WHERE a.id=d.photo_id AND a.user_id=d.user_id
  AND a.identity_id=d.identity_id AND a.draft_id=d.draft_id AND a.status='ready' AND a.cleanup_claim_id IS NULL AND a.deleted_at IS NULL);
END;
$fn$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA advertising_review_private FROM PUBLIC,anon,authenticated,service_role;
