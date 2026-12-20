CREATE FUNCTION advertising_drafts_private.valid_id(p_id uuid) RETURNS boolean
LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $fn$
 SELECT p_id IS NOT NULL AND p_id::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$';
$fn$;
CREATE FUNCTION advertising_drafts_private.require_service() RETURNS void
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 IF auth.role() IS DISTINCT FROM 'service_role' OR current_setting('role',true) IS DISTINCT FROM 'service_role' THEN
  RAISE EXCEPTION 'AD_DRAFT_SERVICE_REQUIRED' USING ERRCODE='42501'; END IF;
END;
$fn$;
CREATE FUNCTION advertising_drafts_private.require_actor(p_user uuid,p_identity uuid) RETURNS void
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
BEGIN
 PERFORM advertising_drafts_private.require_service();
 IF NOT advertising_drafts_private.valid_id(p_user) OR NOT advertising_drafts_private.valid_id(p_identity) THEN
  RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 -- App verifies Auth.getUser before service RPC. This trusted SQL function
 -- still rejects inactive accounts, another owner and a changed active profile.
 PERFORM profile_location_private.lock_owner(p_user,p_identity);
END;
$fn$;
CREATE FUNCTION advertising_drafts_private.utf16_length(p_text text) RETURNS integer
LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $fn$
 SELECT char_length(p_text)+char_length(regexp_replace(p_text,U&'[^\+010000-\+10FFFF]','','g'));
$fn$;
CREATE FUNCTION advertising_drafts_private.valid_fields(p_text text) RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE v jsonb; f jsonb; k text; n integer;
BEGIN
 IF p_text IS NULL OR advertising_drafts_private.utf16_length(p_text)>16000 THEN RETURN false; END IF;
 BEGIN v:=p_text::jsonb; EXCEPTION WHEN OTHERS THEN RETURN false; END;
 IF jsonb_typeof(v) IS DISTINCT FROM 'object' OR (SELECT count(*) FROM jsonb_object_keys(v))<>2
  OR v->'version' IS DISTINCT FROM '2'::jsonb OR NOT (v ? 'fields') THEN RETURN false; END IF;
 f:=v->'fields';
 IF jsonb_typeof(f) IS DISTINCT FROM 'object' OR (SELECT count(*) FROM jsonb_object_keys(f))<>9
  OR EXISTS(SELECT 1 FROM jsonb_object_keys(f) key WHERE key NOT IN
   ('advertiserName','headline','description','destinationUrl','countryCode','surface','scope','centerId','radiusKm')) THEN RETURN false; END IF;
 FOR k IN SELECT jsonb_object_keys(f) LOOP
  IF jsonb_typeof(f->k) IS DISTINCT FROM 'string' THEN RETURN false; END IF;
  n:=CASE k WHEN 'advertiserName' THEN 80 WHEN 'headline' THEN 80 WHEN 'description' THEN 180 WHEN 'destinationUrl' THEN 2048 ELSE NULL END;
  IF n IS NOT NULL AND advertising_drafts_private.utf16_length(f->>k)>n THEN RETURN false; END IF;
 END LOOP;
 IF f->>'countryCode'<>'' AND NOT EXISTS(SELECT 1 FROM discovery_private.countries WHERE code=f->>'countryCode') THEN RETURN false; END IF;
 IF f->>'surface' NOT IN ('','products','services','jobs') OR f->>'scope' NOT IN ('country','local')
  OR f->>'radiusKm' NOT IN ('10','25','50') OR (f->>'scope'='country' AND f->>'centerId'<>'')
  OR (f->>'centerId'<>'' AND (f->>'countryCode'='' OR f->>'centerId'!~'^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$')) THEN RETURN false; END IF;
 RETURN true;
END;
$fn$;
CREATE FUNCTION advertising_drafts_private.photo_json(p_asset advertising_drafts_private.assets) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT jsonb_build_object('id',p_asset.id,'name',p_asset.name,'type','image/webp','lastModified',p_asset.last_modified,
  'byteLength',p_asset.bytes,'width',p_asset.width,'height',p_asset.height,'sha256',p_asset.sha256);
$fn$;
CREATE FUNCTION advertising_drafts_private.record_json(p_draft advertising_drafts_private.drafts) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT CASE WHEN p_draft.user_id IS NULL THEN NULL ELSE jsonb_build_object('revision',p_draft.revision,
  'savedAt',floor(extract(epoch FROM p_draft.updated_at)*1000)::bigint,
  'draft',CASE WHEN p_draft.draft_id IS NULL THEN NULL ELSE jsonb_build_object('draftId',p_draft.draft_id,
   'contentRevision',p_draft.content_revision,'fields',p_draft.fields,'photo',
    (SELECT advertising_drafts_private.photo_json(a) FROM advertising_drafts_private.assets a
     WHERE a.id=p_draft.photo_id AND a.user_id=p_draft.user_id AND a.identity_id=p_draft.identity_id
      AND a.draft_id=p_draft.draft_id AND a.status='ready')) END) END;
$fn$;
CREATE FUNCTION advertising_drafts_private.asset_json(p_asset advertising_drafts_private.assets) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT jsonb_build_object('draftId',p_asset.draft_id,'userId',p_asset.user_id,'identityId',p_asset.identity_id,
  'photoId',p_asset.id,'objectPath',p_asset.object_path,'name',p_asset.name,'lastModified',p_asset.last_modified,
  'sourceSha256',p_asset.source_sha256,'sourceBytes',p_asset.source_bytes,'sourceMime',p_asset.source_mime,
  'status',p_asset.status,'sha256',p_asset.sha256,'bytes',p_asset.bytes,'width',p_asset.width,'height',p_asset.height);
$fn$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA advertising_drafts_private FROM PUBLIC,anon,authenticated,service_role;
