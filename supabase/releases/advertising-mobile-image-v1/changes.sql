-- Nullable second asset role; existing one-image rows and immutable asset keys
-- are retained. The save RPC checks exact owner, identity, draft and readiness.
ALTER TABLE advertising_drafts_private.drafts ADD COLUMN mobile_photo_id uuid;
ALTER TABLE advertising_drafts_private.drafts ADD CONSTRAINT advertising_draft_mobile_photo_role
 CHECK(mobile_photo_id IS NULL OR (photo_id IS NOT NULL AND mobile_photo_id<>photo_id
  AND advertising_drafts_private.valid_id(mobile_photo_id)));
CREATE INDEX advertising_draft_mobile_photo_ref ON advertising_drafts_private.drafts(mobile_photo_id)
 WHERE mobile_photo_id IS NOT NULL;

-- Existing JSON shapes and operation hashes are retained when the optional role is absent.
CREATE OR REPLACE FUNCTION advertising_drafts_private.record_json(p_draft advertising_drafts_private.drafts) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT CASE WHEN p_draft.user_id IS NULL THEN NULL ELSE jsonb_build_object('revision',p_draft.revision,
  'savedAt',floor(extract(epoch FROM p_draft.updated_at)*1000)::bigint,
  'draft',CASE WHEN p_draft.draft_id IS NULL THEN NULL ELSE jsonb_build_object('draftId',p_draft.draft_id,
   'contentRevision',p_draft.content_revision,'fields',p_draft.fields,'photo',
    (SELECT advertising_drafts_private.photo_json(a) FROM advertising_drafts_private.assets a
     WHERE a.id=p_draft.photo_id AND a.user_id=p_draft.user_id AND a.identity_id=p_draft.identity_id
      AND a.draft_id=p_draft.draft_id AND a.status='ready'))
   || CASE WHEN p_draft.mobile_photo_id IS NULL THEN '{}'::jsonb ELSE jsonb_build_object('mobilePhoto',
    (SELECT advertising_drafts_private.photo_json(a) FROM advertising_drafts_private.assets a
     WHERE a.id=p_draft.mobile_photo_id AND a.user_id=p_draft.user_id AND a.identity_id=p_draft.identity_id
      AND a.draft_id=p_draft.draft_id AND a.status='ready' AND a.cleanup_claim_id IS NULL AND a.deleted_at IS NULL)) END
   END) END;
$fn$;

CREATE OR REPLACE FUNCTION public.get_my_advertising_draft_v1(p_actor_user_id uuid,p_identity_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE d advertising_drafts_private.drafts%ROWTYPE;
BEGIN
 PERFORM advertising_drafts_private.require_actor(p_actor_user_id,p_identity_id);
 SELECT * INTO d FROM advertising_drafts_private.drafts WHERE user_id=p_actor_user_id AND identity_id=p_identity_id;
 IF EXISTS(SELECT 1 FROM unnest(ARRAY[d.photo_id,d.mobile_photo_id]) chosen(id) WHERE chosen.id IS NOT NULL
  AND NOT EXISTS(SELECT 1 FROM advertising_drafts_private.assets a WHERE a.id=chosen.id
   AND a.user_id=d.user_id AND a.identity_id=d.identity_id AND a.draft_id=d.draft_id
   AND a.status='ready' AND a.cleanup_claim_id IS NULL AND a.deleted_at IS NULL)) THEN
  RAISE EXCEPTION 'AD_DRAFT_IMAGE_NOT_READY' USING ERRCODE='42501'; END IF;
 RETURN jsonb_build_object('record',advertising_drafts_private.record_json(d));
END;
$fn$;

CREATE OR REPLACE FUNCTION public.save_my_advertising_draft_v1(p_actor_user_id uuid,p_identity_id uuid,
 p_expected_revision uuid,p_next_revision uuid,p_draft jsonb)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE d advertising_drafts_private.drafts%ROWTYPE; old_photo uuid; old_mobile_photo uuid; chosen_draft uuid; chosen_revision uuid;
 chosen_photo uuid; chosen_mobile_photo uuid; chosen_fields text; chosen_location jsonb; f jsonb; chosen_center uuid;
 operation_hash text; prior_hash text; now_value timestamptz;
BEGIN
 PERFORM advertising_drafts_private.require_actor(p_actor_user_id,p_identity_id);
 IF NOT advertising_drafts_private.valid_id(p_next_revision)
  OR (p_expected_revision IS NOT NULL AND NOT advertising_drafts_private.valid_id(p_expected_revision))
  OR p_next_revision IS NOT DISTINCT FROM p_expected_revision THEN
  RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 IF p_draft IS NOT NULL AND jsonb_typeof(p_draft)<>'null' THEN
  IF jsonb_typeof(p_draft) IS DISTINCT FROM 'object' OR (SELECT count(*) FROM jsonb_object_keys(p_draft))<>(CASE WHEN p_draft ? 'mobilePhotoId' THEN 5 ELSE 4 END)
   OR NOT (p_draft ?& ARRAY['draftId','contentRevision','fields','photoId'])
   OR jsonb_typeof(p_draft->'draftId') IS DISTINCT FROM 'string'
   OR jsonb_typeof(p_draft->'contentRevision') IS DISTINCT FROM 'string'
   OR jsonb_typeof(p_draft->'fields') IS DISTINCT FROM 'string'
   OR jsonb_typeof(p_draft->'photoId') NOT IN ('string','null')
   OR (p_draft ? 'mobilePhotoId' AND jsonb_typeof(p_draft->'mobilePhotoId') NOT IN ('string','null')) THEN
   RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
  BEGIN
   chosen_draft:=(p_draft->>'draftId')::uuid; chosen_revision:=(p_draft->>'contentRevision')::uuid;
   chosen_photo:=(p_draft->>'photoId')::uuid; chosen_mobile_photo:=(p_draft->>'mobilePhotoId')::uuid;
  EXCEPTION WHEN OTHERS THEN RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END;
  chosen_fields:=p_draft->>'fields';
  IF NOT advertising_drafts_private.valid_id(chosen_draft) OR NOT advertising_drafts_private.valid_id(chosen_revision)
   OR (chosen_photo IS NOT NULL AND NOT advertising_drafts_private.valid_id(chosen_photo))
   OR (chosen_mobile_photo IS NOT NULL AND (NOT advertising_drafts_private.valid_id(chosen_mobile_photo)
    OR chosen_photo IS NULL OR chosen_mobile_photo=chosen_photo))
   OR NOT advertising_drafts_private.valid_fields(chosen_fields) THEN
   RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 END IF;
 operation_hash:=encode(sha256(convert_to(jsonb_build_object('expectedRevision',p_expected_revision,
  'nextRevision',p_next_revision,'draft',p_draft)::text,'UTF8')),'hex');
 SELECT * INTO d FROM advertising_drafts_private.drafts WHERE user_id=p_actor_user_id AND identity_id=p_identity_id FOR UPDATE;
 SELECT command_sha256 INTO prior_hash FROM advertising_drafts_private.operations
  WHERE user_id=p_actor_user_id AND identity_id=p_identity_id AND revision=p_next_revision;
 IF FOUND THEN
  IF prior_hash IS DISTINCT FROM operation_hash THEN RAISE EXCEPTION 'AD_DRAFT_CONFLICT' USING ERRCODE='40001'; END IF;
  RETURN jsonb_build_object('outcome',CASE WHEN d.revision=p_next_revision THEN 'replayed' ELSE 'conflict' END,
   'record',advertising_drafts_private.record_json(d));
 END IF;
 IF d.revision IS DISTINCT FROM p_expected_revision THEN
  RETURN jsonb_build_object('outcome','conflict','record',advertising_drafts_private.record_json(d)); END IF;
 IF (SELECT count(*) FROM advertising_drafts_private.operations
  WHERE user_id=p_actor_user_id AND created_at>clock_timestamp()-interval '24 hours')>=1000 THEN
  RAISE EXCEPTION 'AD_DRAFT_LIMIT' USING ERRCODE='54000'; END IF;
 IF chosen_fields IS NOT NULL THEN
  f:=chosen_fields::jsonb->'fields';
  IF f->>'scope'='local' AND f->>'centerId'<>'' THEN
   chosen_center:=(f->>'centerId')::uuid;
   -- The provider selection endpoint created this immutable coarse center.
   -- Browser coordinates/free text never enter the stored geographic snapshot.
   SELECT c.location INTO chosen_location FROM discovery_private.centers c
    WHERE c.id=chosen_center AND c.country_code=f->>'countryCode'
     AND c.location->>'country_code'=f->>'countryCode'
     AND c.location->>'source_kind'='city' AND c.location->>'precision'='locality';
   IF NOT FOUND THEN RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
  END IF;
 END IF;
 old_photo:=d.photo_id; old_mobile_photo:=d.mobile_photo_id;
 -- A cached legacy caller does not know the phone role. Omission retains it;
 -- current clients send an explicit UUID or null. A tombstone removes both.
 IF chosen_draft IS NOT NULL AND NOT (p_draft ? 'mobilePhotoId') THEN chosen_mobile_photo:=d.mobile_photo_id; END IF;
 IF chosen_mobile_photo IS NOT NULL AND (chosen_photo IS NULL OR chosen_mobile_photo=chosen_photo) THEN
  RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 -- Deterministic asset locks serialize attachment against cleanup. A cleanup
 -- claim first retires the asset, so a later save cannot bring it back.
 PERFORM 1 FROM advertising_drafts_private.assets a WHERE a.id IN (old_photo,old_mobile_photo,chosen_photo,chosen_mobile_photo) ORDER BY a.id FOR UPDATE;
 IF EXISTS(SELECT 1 FROM unnest(ARRAY[chosen_photo,chosen_mobile_photo]) chosen(id) WHERE chosen.id IS NOT NULL
  AND NOT EXISTS(SELECT 1 FROM advertising_drafts_private.assets a WHERE a.id=chosen.id
   AND a.user_id=p_actor_user_id AND a.identity_id=p_identity_id AND a.draft_id=chosen_draft
   AND a.status='ready' AND a.cleanup_claim_id IS NULL AND a.deleted_at IS NULL)) THEN
  RAISE EXCEPTION 'AD_DRAFT_IMAGE_NOT_READY' USING ERRCODE='42501'; END IF;
 now_value:=clock_timestamp();
 INSERT INTO advertising_drafts_private.drafts(user_id,identity_id,revision,draft_id,content_revision,fields,photo_id,mobile_photo_id,location,updated_at)
  VALUES(p_actor_user_id,p_identity_id,p_next_revision,chosen_draft,chosen_revision,chosen_fields,chosen_photo,chosen_mobile_photo,chosen_location,now_value)
  ON CONFLICT(user_id,identity_id) DO UPDATE SET revision=excluded.revision,draft_id=excluded.draft_id,
   content_revision=excluded.content_revision,fields=excluded.fields,photo_id=excluded.photo_id,mobile_photo_id=excluded.mobile_photo_id,
   location=excluded.location,updated_at=excluded.updated_at RETURNING * INTO d;
 UPDATE advertising_drafts_private.assets SET detached_at=now_value WHERE id IN (old_photo,old_mobile_photo)
  AND id IS DISTINCT FROM chosen_photo AND id IS DISTINCT FROM chosen_mobile_photo;
 UPDATE advertising_drafts_private.assets SET detached_at=NULL WHERE id IN (chosen_photo,chosen_mobile_photo);
 INSERT INTO advertising_drafts_private.operations(user_id,identity_id,revision,command_sha256,created_at)
  VALUES(p_actor_user_id,p_identity_id,p_next_revision,operation_hash,now_value);
 RETURN jsonb_build_object('outcome','applied','record',advertising_drafts_private.record_json(d));
END;
$fn$;

-- Both attached roles are protected from cleanup and count as attached for upload admission.
CREATE OR REPLACE FUNCTION public.begin_my_advertising_draft_photo_v1(p_actor_user_id uuid,p_identity_id uuid,
 p_draft_id uuid,p_photo_id uuid,p_expected_revision uuid,p_name text,p_last_modified bigint,
 p_source_sha256 text,p_source_bytes integer,p_source_mime text)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE a advertising_drafts_private.assets%ROWTYPE; current_revision uuid; now_value timestamptz;
BEGIN
 PERFORM advertising_drafts_private.require_actor(p_actor_user_id,p_identity_id);
 IF NOT advertising_drafts_private.valid_id(p_draft_id) OR NOT advertising_drafts_private.valid_id(p_photo_id)
  OR (p_expected_revision IS NOT NULL AND NOT advertising_drafts_private.valid_id(p_expected_revision))
  OR p_name IS NULL OR advertising_drafts_private.utf16_length(p_name)>255 OR p_name~'[[:cntrl:]]'
  OR p_last_modified IS NULL OR p_last_modified NOT BETWEEN 0 AND 8640000000000000
  OR p_source_sha256 IS NULL OR p_source_sha256!~'^[0-9a-f]{64}$' OR p_source_bytes IS NULL
  OR p_source_bytes NOT BETWEEN 1 AND 2097152 OR p_source_mime IS NULL OR p_source_mime NOT IN ('image/jpeg','image/png','image/webp') THEN
  RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 SELECT * INTO a FROM advertising_drafts_private.assets WHERE id=p_photo_id FOR UPDATE;
 IF FOUND THEN
  IF a.user_id IS DISTINCT FROM p_actor_user_id OR a.identity_id IS DISTINCT FROM p_identity_id
   OR a.draft_id IS DISTINCT FROM p_draft_id OR a.base_revision IS DISTINCT FROM p_expected_revision
   OR a.name IS DISTINCT FROM p_name OR a.last_modified IS DISTINCT FROM p_last_modified
   OR a.source_sha256 IS DISTINCT FROM p_source_sha256 OR a.source_bytes IS DISTINCT FROM p_source_bytes
   OR a.source_mime IS DISTINCT FROM p_source_mime OR a.status='retired' THEN
   RAISE EXCEPTION 'AD_DRAFT_FORBIDDEN' USING ERRCODE='42501'; END IF;
  RETURN advertising_drafts_private.asset_json(a);
 END IF;
 SELECT revision INTO current_revision FROM advertising_drafts_private.drafts
  WHERE user_id=p_actor_user_id AND identity_id=p_identity_id;
 IF current_revision IS DISTINCT FROM p_expected_revision THEN RAISE EXCEPTION 'AD_DRAFT_CONFLICT' USING ERRCODE='40001'; END IF;
 now_value:=clock_timestamp();
 IF (SELECT count(*) FROM advertising_drafts_private.assets WHERE user_id=p_actor_user_id AND created_at>now_value-interval '1 hour')>=30
  OR (SELECT count(*) FROM advertising_drafts_private.assets other WHERE other.user_id=p_actor_user_id AND other.status<>'retired'
   AND NOT EXISTS(SELECT 1 FROM advertising_drafts_private.drafts d WHERE d.user_id=other.user_id AND d.identity_id=other.identity_id AND other.id IN (d.photo_id,d.mobile_photo_id)))>=8 THEN
  RAISE EXCEPTION 'AD_DRAFT_LIMIT' USING ERRCODE='54000'; END IF;
 INSERT INTO advertising_drafts_private.assets(id,draft_id,user_id,identity_id,base_revision,object_path,name,last_modified,
  source_sha256,source_bytes,source_mime,status,created_at)
 VALUES(p_photo_id,p_draft_id,p_actor_user_id,p_identity_id,p_expected_revision,
  'advertising-drafts-v1/'||p_identity_id::text||'/'||p_photo_id::text||'.webp',p_name,p_last_modified,
  p_source_sha256,p_source_bytes,p_source_mime,'reserved',now_value) RETURNING * INTO a;
 RETURN advertising_drafts_private.asset_json(a);
END;
$fn$;

CREATE OR REPLACE FUNCTION public.get_my_advertising_draft_media_v1(p_actor_user_id uuid,p_identity_id uuid,p_revision uuid,p_photo_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE chosen advertising_drafts_private.assets%ROWTYPE;
BEGIN
 PERFORM advertising_drafts_private.require_actor(p_actor_user_id,p_identity_id);
 SELECT a.* INTO chosen FROM advertising_drafts_private.drafts d JOIN advertising_drafts_private.assets a
  ON a.id IN (d.photo_id,d.mobile_photo_id) AND a.draft_id=d.draft_id AND a.user_id=d.user_id AND a.identity_id=d.identity_id
 WHERE d.user_id=p_actor_user_id AND d.identity_id=p_identity_id AND d.revision=p_revision AND a.id=p_photo_id
  AND a.status='ready' AND a.cleanup_claim_id IS NULL AND a.deleted_at IS NULL;
 IF NOT FOUND THEN RAISE EXCEPTION 'AD_DRAFT_FORBIDDEN' USING ERRCODE='42501'; END IF;
 RETURN advertising_drafts_private.asset_json(chosen);
END;
$fn$;

CREATE OR REPLACE FUNCTION public.claim_advertising_draft_cleanup_v1(p_claim_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE now_value timestamptz; result_value jsonb;
BEGIN
 PERFORM advertising_drafts_private.require_service();
 IF NOT advertising_drafts_private.valid_id(p_claim_id) THEN RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 -- One bounded global pass, even when many owner operations finish together.
 IF NOT pg_try_advisory_xact_lock(818120203662001::bigint) THEN RETURN '[]'::jsonb; END IF;
 now_value:=clock_timestamp();
 IF EXISTS(SELECT 1 FROM advertising_drafts_private.cleanup_batches WHERE claim_id=p_claim_id) THEN
  SELECT coalesce(jsonb_agg(jsonb_build_object('photoId',a.id,'identityId',a.identity_id,'objectPath',a.object_path,'claimId',p_claim_id) ORDER BY a.id),'[]'::jsonb)
   INTO result_value FROM advertising_drafts_private.assets a WHERE cleanup_claim_id=p_claim_id AND deleted_at IS NULL;
  RETURN result_value;
 END IF;
 IF EXISTS(SELECT 1 FROM advertising_drafts_private.cleanup_batches WHERE created_at>now_value-interval '5 seconds') THEN RETURN '[]'::jsonb; END IF;
 DELETE FROM advertising_drafts_private.cleanup_batches WHERE created_at<now_value-interval '1 day';
 INSERT INTO advertising_drafts_private.cleanup_batches(claim_id,created_at) VALUES(p_claim_id,now_value);
 WITH candidates AS (
  SELECT a.id FROM advertising_drafts_private.assets a
  WHERE a.deleted_at IS NULL
   AND coalesce(a.detached_at,a.created_at)<=now_value-interval '24 hours'
   AND (a.write_deadline IS NULL OR a.write_deadline<=now_value-interval '5 minutes')
   AND (a.cleanup_claimed_at IS NULL OR a.cleanup_claimed_at<=now_value-interval '5 minutes')
   AND NOT EXISTS(SELECT 1 FROM advertising_drafts_private.drafts d WHERE a.id IN (d.photo_id,d.mobile_photo_id))
  ORDER BY coalesce(a.detached_at,a.created_at),a.id LIMIT 2 FOR UPDATE OF a SKIP LOCKED
 ), claimed AS (
  UPDATE advertising_drafts_private.assets a SET status='retired',cleanup_claim_id=p_claim_id,cleanup_claimed_at=now_value
   FROM candidates c WHERE a.id=c.id AND NOT EXISTS(SELECT 1 FROM advertising_drafts_private.drafts d WHERE a.id IN (d.photo_id,d.mobile_photo_id))
   RETURNING a.id,a.identity_id,a.object_path
 ) SELECT coalesce(jsonb_agg(jsonb_build_object('photoId',id,'identityId',identity_id,'objectPath',object_path,'claimId',p_claim_id) ORDER BY id),'[]'::jsonb)
  INTO result_value FROM claimed;
 RETURN result_value;
END;
$fn$;

CREATE OR REPLACE FUNCTION public.finish_advertising_draft_cleanup_v1(p_photo_id uuid,p_claim_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE a advertising_drafts_private.assets%ROWTYPE;
BEGIN
 PERFORM advertising_drafts_private.require_service();
 IF NOT advertising_drafts_private.valid_id(p_photo_id) OR NOT advertising_drafts_private.valid_id(p_claim_id) THEN
  RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 SELECT * INTO a FROM advertising_drafts_private.assets WHERE id=p_photo_id FOR UPDATE;
 IF NOT FOUND OR a.status<>'retired' OR a.cleanup_claim_id IS DISTINCT FROM p_claim_id
  OR EXISTS(SELECT 1 FROM advertising_drafts_private.drafts d WHERE a.id IN (d.photo_id,d.mobile_photo_id)) THEN
  RAISE EXCEPTION 'AD_DRAFT_FORBIDDEN' USING ERRCODE='42501'; END IF;
 IF a.deleted_at IS NULL THEN UPDATE advertising_drafts_private.assets SET deleted_at=clock_timestamp() WHERE id=p_photo_id; END IF;
 RETURN jsonb_build_object('photoId',p_photo_id,'claimId',p_claim_id,'status','deleted');
END;
$fn$;

-- Legacy one-image review digests are byte-for-byte unchanged. Optional phone
-- bytes join the same saved version; no new publication or decision permission.
CREATE OR REPLACE FUNCTION advertising_review_private.snapshot(p_draft advertising_drafts_private.drafts) RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT encode(sha256(convert_to((jsonb_build_object('revision',p_draft.revision,'draftId',p_draft.draft_id,
  'contentRevision',p_draft.content_revision,'fields',p_draft.fields,'location',p_draft.location,
  'photo',(SELECT advertising_drafts_private.photo_json(a) FROM advertising_drafts_private.assets a
   WHERE a.id=p_draft.photo_id AND a.user_id=p_draft.user_id AND a.identity_id=p_draft.identity_id
    AND a.draft_id=p_draft.draft_id AND a.status='ready' AND a.cleanup_claim_id IS NULL AND a.deleted_at IS NULL))
  || CASE WHEN p_draft.mobile_photo_id IS NULL THEN '{}'::jsonb ELSE jsonb_build_object('mobilePhoto',
   (SELECT advertising_drafts_private.photo_json(a) FROM advertising_drafts_private.assets a
    WHERE a.id=p_draft.mobile_photo_id AND a.user_id=p_draft.user_id AND a.identity_id=p_draft.identity_id
     AND a.draft_id=p_draft.draft_id AND a.status='ready' AND a.cleanup_claim_id IS NULL AND a.deleted_at IS NULL)) END)::text,'UTF8')),'hex');
$fn$;

CREATE OR REPLACE FUNCTION advertising_review_private.valid_complete(d advertising_drafts_private.drafts) RETURNS boolean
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
 RETURN NOT EXISTS(SELECT 1 FROM unnest(ARRAY[d.photo_id,d.mobile_photo_id]) chosen(id) WHERE chosen.id IS NOT NULL
  AND NOT EXISTS(SELECT 1 FROM advertising_drafts_private.assets a WHERE a.id=chosen.id AND a.user_id=d.user_id
   AND a.identity_id=d.identity_id AND a.draft_id=d.draft_id AND a.status='ready' AND a.cleanup_claim_id IS NULL AND a.deleted_at IS NULL));
END;
$fn$;

CREATE OR REPLACE FUNCTION public.get_advertising_review_photo_v1(p_actor_user_id uuid,p_identity_id uuid,p_review_id uuid,p_expected_version uuid,p_photo_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' SET statement_timeout='10s' AS $fn$
DECLARE r advertising_review_private.reviews%ROWTYPE; a advertising_drafts_private.assets%ROWTYPE;
BEGIN
 PERFORM advertising_review_private.require_admin(p_actor_user_id,p_identity_id);
 IF NOT advertising_drafts_private.valid_id(p_expected_version) OR NOT advertising_drafts_private.valid_id(p_photo_id) THEN
  RAISE EXCEPTION 'AD_REVIEW_INVALID' USING ERRCODE='22023'; END IF;
 r:=advertising_review_private.lock_review(p_review_id);
 IF r.version<>p_expected_version OR NOT advertising_review_private.is_current(r)
  OR NOT EXISTS(SELECT 1 FROM advertising_drafts_private.drafts d WHERE d.user_id=r.user_id
   AND d.identity_id=r.identity_id AND d.revision=r.draft_revision AND p_photo_id IN (d.photo_id,d.mobile_photo_id)) THEN
  RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='40001'; END IF;
 SELECT * INTO a FROM advertising_drafts_private.assets WHERE id=p_photo_id AND user_id=r.user_id AND identity_id=r.identity_id
  AND draft_id=r.draft_id AND status='ready' AND cleanup_claim_id IS NULL AND deleted_at IS NULL FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'AD_REVIEW_FORBIDDEN' USING ERRCODE='42501'; END IF;
 RETURN jsonb_build_object('reviewId',r.id,'version',r.version,'identityId',r.identity_id,'photo',advertising_drafts_private.photo_json(a),'objectPath',a.object_path);
END;
$fn$;

-- An optional original phone asset is distinct from its final phone crop.
CREATE OR REPLACE FUNCTION advertising_review_ai_private.result_ok(p_kind text,p_input jsonb,p jsonb) RETURNS boolean
LANGUAGE plpgsql IMMUTABLE SET search_path=pg_catalog AS $fn$
DECLARE v jsonb;
BEGIN
 IF p_kind='composition' THEN
  RETURN advertising_review_ai_private.keys(p,ARRAY['reasonCode','sourceText','sourceLanguage','translatedText','targetLanguage'])
   AND advertising_review_ai_private.bundle(p-'reasonCode') AND p->>'reasonCode'=p_input->>'reasonCode'
   AND p->>'sourceText'=p_input->>'sourceText' AND p->>'sourceLanguage'=p_input->>'sourceLanguage'
   AND p->>'targetLanguage'=p_input->>'targetLanguage';
 END IF;
 IF p_kind<>'analysis' OR NOT advertising_review_ai_private.keys(p,ARRAY['languageCodes','extractedText','translationEt','summaryEt','verdict','findings','uncertaintiesEt']) THEN RETURN false; END IF;
 IF jsonb_typeof(p->'languageCodes')<>'array' OR jsonb_array_length(p->'languageCodes') NOT BETWEEN 1 AND 5
  OR jsonb_typeof(p->'findings')<>'array' OR jsonb_array_length(p->'findings')>8
  OR jsonb_typeof(p->'uncertaintiesEt')<>'array' OR jsonb_array_length(p->'uncertaintiesEt')>8
  OR jsonb_typeof(p->'verdict')<>'string' OR p->>'verdict' NOT IN ('no_issues','attention','incomplete')
  OR jsonb_typeof(p->'extractedText')<>'string' OR jsonb_typeof(p->'translationEt')<>'string' OR jsonb_typeof(p->'summaryEt')<>'string'
  OR NOT advertising_review_ai_private.plain_text(p->>'extractedText',0,6000)
  OR NOT advertising_review_ai_private.plain_text(p->>'translationEt',0,6000)
  OR NOT advertising_review_ai_private.plain_text(p->>'summaryEt',1,1200)
  OR (p->>'verdict'='no_issues' AND jsonb_array_length(p->'findings')<>0)
  OR (p->>'verdict'='attention' AND jsonb_array_length(p->'findings')=0)
  OR (SELECT count(DISTINCT value) FROM jsonb_array_elements(p->'languageCodes'))<>jsonb_array_length(p->'languageCodes')
  OR (p->>'verdict'='incomplete' AND jsonb_array_length(p->'uncertaintiesEt')=0) THEN RETURN false; END IF;
 FOR v IN SELECT value FROM jsonb_array_elements(p->'languageCodes') LOOP
  IF jsonb_typeof(v)<>'string' OR v#>>'{}' !~ '^[a-z]{2,3}(-[A-Z]{2})?$' THEN RETURN false; END IF;
 END LOOP;
 FOR v IN SELECT value FROM jsonb_array_elements(p->'uncertaintiesEt') LOOP
  IF jsonb_typeof(v)<>'string' OR NOT advertising_review_ai_private.plain_text(v#>>'{}',1,300) THEN RETURN false; END IF;
 END LOOP;
 FOR v IN SELECT value FROM jsonb_array_elements(p->'findings') LOOP
  IF NOT advertising_review_ai_private.keys(v,ARRAY['code','view','evidence','explanationEt','suggestionEt'])
   OR NOT advertising_review_ai_private.code(v->>'code') OR jsonb_typeof(v->'view')<>'string' OR v->>'view' NOT IN ('original','mobile_original','desktop','mobile','text')
   OR jsonb_typeof(v->'evidence')<>'string' OR jsonb_typeof(v->'explanationEt')<>'string' OR jsonb_typeof(v->'suggestionEt')<>'string'
   OR NOT advertising_review_ai_private.plain_text(v->>'evidence',1,400)
   OR NOT advertising_review_ai_private.plain_text(v->>'explanationEt',1,600)
   OR NOT advertising_review_ai_private.plain_text(v->>'suggestionEt',0,600) THEN RETURN false; END IF;
 END LOOP;
 RETURN true;
EXCEPTION WHEN OTHERS THEN RETURN false;
END;
$fn$;
