-- Additive, service-only assistance. Existing review rows and RPCs are untouched.
CREATE SCHEMA advertising_review_ai_private AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA advertising_review_ai_private FROM PUBLIC,anon,authenticated,service_role;
CREATE TABLE advertising_review_ai_private.review_metadata (
 review_id uuid PRIMARY KEY REFERENCES advertising_review_private.reviews(id) ON DELETE CASCADE,
 communication_language text CHECK(communication_language IN ('et','en','fi','ru','de','fr','es','sv','lv','lt','pl','it')),
 reason_bundle jsonb,
 CHECK(reason_bundle IS NULL OR jsonb_typeof(reason_bundle)='object')
);
CREATE TABLE advertising_review_ai_private.command_bindings (
 request_id uuid PRIMARY KEY REFERENCES advertising_review_private.commands(request_id) ON DELETE CASCADE,
 command_sha256 text NOT NULL CHECK(command_sha256 ~ '^[0-9a-f]{64}$')
);
CREATE TABLE advertising_review_ai_private.jobs (
 id uuid PRIMARY KEY,
 actor_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 actor_identity_id uuid NOT NULL REFERENCES public.identities(id) ON DELETE CASCADE,
 actor_mode text NOT NULL CHECK(actor_mode IN ('owner','admin')),
 review_id uuid NOT NULL REFERENCES advertising_review_private.reviews(id) ON DELETE CASCADE,
 review_version uuid NOT NULL,
 draft_revision uuid NOT NULL,
 snapshot_sha256 text NOT NULL CHECK(snapshot_sha256 ~ '^[0-9a-f]{64}$'),
 kind text NOT NULL CHECK(kind IN ('analysis','composition')),
 policy_version text NOT NULL CHECK(char_length(policy_version) BETWEEN 1 AND 100),
 model text NOT NULL CHECK(char_length(model) BETWEEN 1 AND 100),
 input jsonb,
 command_sha256 text NOT NULL CHECK(command_sha256 ~ '^[0-9a-f]{64}$'),
 state text NOT NULL CHECK(state IN ('running','completed','failed','stale')),
 created_at bigint NOT NULL CHECK(created_at BETWEEN 0 AND 8640000000000000),
 finished_at bigint CHECK(finished_at BETWEEN created_at AND 8640000000000000),
 result jsonb,
 error text CHECK(error IN ('provider_unavailable','provider_failed','invalid_result','timeout','interrupted','stale')),
 usage jsonb,
 finish_sha256 text CHECK(finish_sha256 ~ '^[0-9a-f]{64}$'),
 CHECK((state='running' AND finished_at IS NULL AND result IS NULL AND error IS NULL AND finish_sha256 IS NULL)
  OR (state='completed' AND finished_at IS NOT NULL AND result IS NOT NULL AND error IS NULL AND finish_sha256 IS NOT NULL)
  OR (state='failed' AND finished_at IS NOT NULL AND result IS NULL AND error IS NOT NULL AND error<>'stale' AND finish_sha256 IS NOT NULL)
  OR (state='stale' AND finished_at IS NOT NULL AND result IS NULL AND error='stale' AND finish_sha256 IS NOT NULL))
);
CREATE INDEX advertising_review_ai_budget ON advertising_review_ai_private.jobs(created_at,actor_user_id);
CREATE INDEX advertising_review_ai_source ON advertising_review_ai_private.jobs(review_id,review_version,kind,created_at DESC,id DESC);
ALTER TABLE advertising_review_ai_private.review_metadata ENABLE ROW LEVEL SECURITY;
ALTER TABLE advertising_review_ai_private.command_bindings ENABLE ROW LEVEL SECURITY;
ALTER TABLE advertising_review_ai_private.jobs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA advertising_review_ai_private FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION advertising_review_ai_private.language(p text) RETURNS boolean
LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $fn$
 SELECT p IS NOT NULL AND p IN ('et','en','fi','ru','de','fr','es','sv','lv','lt','pl','it');
$fn$;
CREATE FUNCTION advertising_review_ai_private.text_ok(p text,p_min integer,p_max integer) RETURNS boolean
LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $fn$
 SELECT p IS NOT NULL AND advertising_drafts_private.utf16_length(p) BETWEEN p_min AND p_max
  AND p=btrim(p,chr(9)||chr(10)||chr(11)||chr(12)||chr(13)||chr(32)||chr(160)||chr(5760)||chr(8192)||chr(8193)||chr(8194)||chr(8195)||chr(8196)||chr(8197)||chr(8198)||chr(8199)||chr(8200)||chr(8201)||chr(8202)||chr(8232)||chr(8233)||chr(8239)||chr(8287)||chr(12288)||chr(65279))
  AND translate(p,chr(9)||chr(10)||chr(13),'') !~ '[[:cntrl:]]';
$fn$;
CREATE FUNCTION advertising_review_ai_private.keys(p jsonb,p_keys text[]) RETURNS boolean
LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $fn$
 SELECT CASE WHEN p IS NULL OR jsonb_typeof(p)<>'object' THEN false ELSE
  (SELECT coalesce(array_agg(k ORDER BY k),'{}'::text[]) FROM jsonb_object_keys(p) k)=
  (SELECT array_agg(k ORDER BY k) FROM unnest(p_keys) k) END;
$fn$;
CREATE FUNCTION advertising_review_ai_private.code(p text,p_other boolean DEFAULT false) RETURNS boolean
LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $fn$
 SELECT p IS NOT NULL AND (p IN ('unreadable_text','cropped_text','political','violence','fraud_or_illegal','weapons','gambling','adult','high_risk_investment','claim_needs_clarification') OR (p_other AND p='other'));
$fn$;
CREATE FUNCTION advertising_review_ai_private.bundle(p jsonb) RETURNS boolean
LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $fn$
 SELECT advertising_review_ai_private.keys(p,ARRAY['sourceText','sourceLanguage','translatedText','targetLanguage'])
  AND jsonb_typeof(p->'sourceText')='string' AND jsonb_typeof(p->'translatedText')='string'
  AND advertising_review_ai_private.text_ok(p->>'sourceText',10,1000)
  AND advertising_review_ai_private.text_ok(p->>'translatedText',10,1000)
  AND advertising_review_ai_private.language(p->>'sourceLanguage') AND advertising_review_ai_private.language(p->>'targetLanguage');
$fn$;
CREATE FUNCTION advertising_review_ai_private.input_ok(p_kind text,p jsonb) RETURNS boolean
LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $fn$
 SELECT CASE WHEN p_kind='analysis' THEN p IS NULL WHEN p_kind='composition' THEN
  advertising_review_ai_private.keys(p,ARRAY['reasonCode','sourceText','sourceLanguage','targetLanguage'])
  AND advertising_review_ai_private.code(p->>'reasonCode',true) AND p->>'sourceLanguage' IN ('et','en')
  AND jsonb_typeof(p->'sourceText')='string' AND advertising_review_ai_private.text_ok(p->>'sourceText',10,1000)
  AND advertising_review_ai_private.language(p->>'targetLanguage') ELSE false END;
$fn$;
CREATE FUNCTION advertising_review_ai_private.plain_text(p text,p_min integer,p_max integer) RETURNS boolean
LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $fn$
 SELECT p IS NOT NULL AND advertising_drafts_private.utf16_length(p) BETWEEN p_min AND p_max
  AND translate(p,chr(9)||chr(10)||chr(13),'') !~ '[[:cntrl:]]';
$fn$;
CREATE FUNCTION advertising_review_ai_private.result_ok(p_kind text,p_input jsonb,p jsonb) RETURNS boolean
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
   OR NOT advertising_review_ai_private.code(v->>'code') OR jsonb_typeof(v->'view')<>'string' OR v->>'view' NOT IN ('original','desktop','mobile','text')
   OR jsonb_typeof(v->'evidence')<>'string' OR jsonb_typeof(v->'explanationEt')<>'string' OR jsonb_typeof(v->'suggestionEt')<>'string'
   OR NOT advertising_review_ai_private.plain_text(v->>'evidence',1,400)
   OR NOT advertising_review_ai_private.plain_text(v->>'explanationEt',1,600)
   OR NOT advertising_review_ai_private.plain_text(v->>'suggestionEt',0,600) THEN RETURN false; END IF;
 END LOOP;
 RETURN true;
EXCEPTION WHEN OTHERS THEN RETURN false;
END;
$fn$;
CREATE FUNCTION advertising_review_ai_private.usage_ok(p jsonb) RETURNS boolean
LANGUAGE plpgsql IMMUTABLE SET search_path=pg_catalog AS $fn$
DECLARE k text; v numeric;
BEGIN
 IF NOT advertising_review_ai_private.keys(p,ARRAY['inputTokens','outputTokens','totalTokens','durationMs']) THEN RETURN false; END IF;
 FOREACH k IN ARRAY ARRAY['inputTokens','outputTokens','totalTokens','durationMs'] LOOP
  IF jsonb_typeof(p->k)<>'number' OR p->>k !~ '^[0-9]+$' THEN RETURN false; END IF;
  v:=(p->>k)::numeric; IF v>(CASE WHEN k='durationMs' THEN 60000 ELSE 1000000 END) THEN RETURN false; END IF;
 END LOOP;
 RETURN (p->>'totalTokens')::numeric=(p->>'inputTokens')::numeric+(p->>'outputTokens')::numeric;
EXCEPTION WHEN OTHERS THEN RETURN false;
END;
$fn$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA advertising_review_ai_private FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION advertising_review_ai_private.review_projection(p jsonb) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT CASE WHEN p IS NULL OR p='null'::jsonb THEN p ELSE p||jsonb_build_object(
  'communicationLanguage',(SELECT communication_language FROM advertising_review_ai_private.review_metadata WHERE review_id=(p->>'id')::uuid),
  'reasonBundle',(SELECT reason_bundle FROM advertising_review_ai_private.review_metadata WHERE review_id=(p->>'id')::uuid)) END;
$fn$;
CREATE FUNCTION advertising_review_ai_private.job_projection(j advertising_review_ai_private.jobs) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT CASE WHEN j.id IS NULL THEN NULL ELSE jsonb_build_object('id',j.id,'kind',j.kind,'reviewId',j.review_id,
  'reviewVersion',j.review_version,'state',CASE WHEN j.state='running' AND j.created_at<floor(extract(epoch FROM statement_timestamp())*1000)::bigint-90000 THEN 'failed' ELSE j.state END,
  'createdAt',j.created_at,'finishedAt',j.finished_at,'policyVersion',j.policy_version,'model',j.model,'result',j.result,
  'error',CASE WHEN j.state='running' AND j.created_at<floor(extract(epoch FROM statement_timestamp())*1000)::bigint-90000 THEN 'interrupted' ELSE j.error END) END;
$fn$;
CREATE FUNCTION advertising_review_ai_private.authorize(p_user uuid,p_identity uuid,p_mode text,p_review uuid)
RETURNS advertising_review_private.reviews LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE r advertising_review_private.reviews%ROWTYPE;
BEGIN
 IF p_mode='admin' THEN PERFORM advertising_review_private.require_admin(p_user,p_identity);
 ELSIF p_mode='owner' THEN PERFORM advertising_drafts_private.require_actor(p_user,p_identity);
 ELSE RAISE EXCEPTION 'AD_REVIEW_AI_INVALID' USING ERRCODE='22023'; END IF;
 r:=advertising_review_private.lock_review(p_review);
 IF p_mode='owner' AND (r.user_id<>p_user OR r.identity_id<>p_identity) THEN
  RAISE EXCEPTION 'AD_REVIEW_FORBIDDEN' USING ERRCODE='42501'; END IF;
 RETURN r;
END;
$fn$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA advertising_review_ai_private FROM PUBLIC,anon,authenticated,service_role;

-- New wrappers add metadata; the original six review RPCs retain exact bodies and JSON.
CREATE FUNCTION public.get_my_advertising_review_v2(p_actor_user_id uuid,p_identity_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' SET statement_timeout='10s' AS $fn$
DECLARE v jsonb;
BEGIN
 v:=public.get_my_advertising_review_v1(p_actor_user_id,p_identity_id);
 RETURN jsonb_set(v,'{review}',coalesce(advertising_review_ai_private.review_projection(v->'review'),'null'::jsonb));
END;
$fn$;
CREATE FUNCTION public.submit_my_advertising_review_v2(p_actor_user_id uuid,p_identity_id uuid,p_expected_revision uuid,p_draft_id uuid,p_content_revision uuid,p_request_id uuid,p_communication_language text)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' SET statement_timeout='10s' AS $fn$
DECLARE v jsonb; h text; prior text; language_value text; review_value uuid;
BEGIN
 PERFORM advertising_drafts_private.require_actor(p_actor_user_id,p_identity_id);
 IF p_communication_language IS NOT NULL AND NOT advertising_review_ai_private.language(p_communication_language) THEN
  RAISE EXCEPTION 'AD_REVIEW_AI_INVALID' USING ERRCODE='22023'; END IF;
 h:=encode(sha256(convert_to(jsonb_build_object('revision',p_expected_revision,'draftId',p_draft_id,'contentRevision',p_content_revision,
  'communicationLanguage',p_communication_language)::text,'UTF8')),'hex');
 PERFORM pg_advisory_xact_lock(hashtextextended('advertising-review-command:'||p_request_id::text,0));
 SELECT command_sha256 INTO prior FROM advertising_review_ai_private.command_bindings WHERE request_id=p_request_id;
 IF (prior IS NOT NULL AND prior<>h) OR (prior IS NULL AND EXISTS(SELECT 1 FROM advertising_review_private.commands WHERE request_id=p_request_id)) THEN
  RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='40001'; END IF;
 v:=public.submit_my_advertising_review_v1(p_actor_user_id,p_identity_id,p_expected_revision,p_draft_id,p_content_revision,p_request_id);
 review_value:=(v->'review'->>'id')::uuid;
 SELECT communication_language INTO language_value FROM advertising_review_ai_private.review_metadata WHERE review_id=review_value;
 IF FOUND AND language_value IS DISTINCT FROM p_communication_language THEN RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='40001'; END IF;
 -- A pre-v2 submission has no language. Only a null-language v2 retry can reuse it.
 IF NOT FOUND AND v->>'outcome'<>'applied' AND p_communication_language IS NOT NULL THEN
  RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='40001'; END IF;
 INSERT INTO advertising_review_ai_private.review_metadata(review_id,communication_language) VALUES(review_value,p_communication_language) ON CONFLICT DO NOTHING;
 INSERT INTO advertising_review_ai_private.command_bindings VALUES(p_request_id,h) ON CONFLICT DO NOTHING;
 RETURN jsonb_set(v,'{review}',advertising_review_ai_private.review_projection(v->'review'));
END;
$fn$;
CREATE FUNCTION public.get_advertising_review_queue_v2(p_actor_user_id uuid,p_identity_id uuid,p_after_submitted_at bigint,p_after_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' SET statement_timeout='10s' AS $fn$
DECLARE v jsonb; items jsonb;
BEGIN
 v:=public.get_advertising_review_queue_v1(p_actor_user_id,p_identity_id,p_after_submitted_at,p_after_id);
 SELECT coalesce(jsonb_agg(jsonb_set(item,'{review}',advertising_review_ai_private.review_projection(item->'review')) ORDER BY n),'[]'::jsonb)
  INTO items FROM jsonb_array_elements(v->'items') WITH ORDINALITY AS q(item,n);
 RETURN jsonb_set(v,'{items}',items);
END;
$fn$;
CREATE FUNCTION public.get_advertising_review_detail_v2(p_actor_user_id uuid,p_identity_id uuid,p_review_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' SET statement_timeout='10s' AS $fn$
DECLARE v jsonb;
BEGIN
 v:=public.get_advertising_review_detail_v1(p_actor_user_id,p_identity_id,p_review_id);
 RETURN jsonb_set(v,'{review}',advertising_review_ai_private.review_projection(v->'review'));
END;
$fn$;
CREATE FUNCTION public.decide_advertising_review_v2(p_actor_user_id uuid,p_identity_id uuid,p_review_id uuid,p_expected_version uuid,p_decision text,p_reason text,p_request_id uuid,p_reason_bundle jsonb)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' SET statement_timeout='10s' AS $fn$
DECLARE v jsonb; h text; prior text; r advertising_review_private.reviews%ROWTYPE; language_value text;
BEGIN
 PERFORM advertising_review_private.require_admin(p_actor_user_id,p_identity_id);
 IF (p_decision='approved' AND (p_reason IS NOT NULL OR p_reason_bundle IS NOT NULL))
  OR (p_reason_bundle IS NOT NULL AND (advertising_review_ai_private.bundle(p_reason_bundle) IS NOT TRUE OR p_decision<>'needs_changes'
   OR p_reason IS DISTINCT FROM p_reason_bundle->>'translatedText')) THEN RAISE EXCEPTION 'AD_REVIEW_AI_INVALID' USING ERRCODE='22023'; END IF;
 h:=encode(sha256(convert_to(jsonb_build_object('reviewId',p_review_id,'expectedVersion',p_expected_version,'decision',p_decision,'reason',p_reason,'reasonBundle',p_reason_bundle)::text,'UTF8')),'hex');
 PERFORM pg_advisory_xact_lock(hashtextextended('advertising-review-command:'||p_request_id::text,0));
 SELECT command_sha256 INTO prior FROM advertising_review_ai_private.command_bindings WHERE request_id=p_request_id;
 IF (prior IS NOT NULL AND prior<>h) OR (prior IS NULL AND EXISTS(SELECT 1 FROM advertising_review_private.commands WHERE request_id=p_request_id)) THEN
  RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='40001'; END IF;
 r:=advertising_review_private.lock_review(p_review_id);
 SELECT communication_language INTO language_value FROM advertising_review_ai_private.review_metadata WHERE review_id=p_review_id;
 IF p_reason_bundle IS NOT NULL AND language_value IS NOT NULL AND language_value<>p_reason_bundle->>'targetLanguage' THEN
  RAISE EXCEPTION 'AD_REVIEW_AI_INVALID' USING ERRCODE='22023'; END IF;
 v:=public.decide_advertising_review_v1(p_actor_user_id,p_identity_id,p_review_id,p_expected_version,p_decision,p_reason,p_request_id);
 IF v->>'outcome'='applied' THEN
  INSERT INTO advertising_review_ai_private.review_metadata(review_id,reason_bundle) VALUES(p_review_id,p_reason_bundle)
   ON CONFLICT(review_id) DO UPDATE SET reason_bundle=EXCLUDED.reason_bundle;
 END IF;
 INSERT INTO advertising_review_ai_private.command_bindings VALUES(p_request_id,h) ON CONFLICT DO NOTHING;
 RETURN jsonb_set(v,'{review}',advertising_review_ai_private.review_projection(v->'review'));
END;
$fn$;
REVOKE ALL ON FUNCTION public.get_my_advertising_review_v2(uuid,uuid),public.submit_my_advertising_review_v2(uuid,uuid,uuid,uuid,uuid,uuid,text),
 public.get_advertising_review_queue_v2(uuid,uuid,bigint,uuid),public.get_advertising_review_detail_v2(uuid,uuid,uuid),
 public.decide_advertising_review_v2(uuid,uuid,uuid,uuid,text,text,uuid,jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.get_my_advertising_review_v2(uuid,uuid),public.submit_my_advertising_review_v2(uuid,uuid,uuid,uuid,uuid,uuid,text),
 public.get_advertising_review_queue_v2(uuid,uuid,bigint,uuid),public.get_advertising_review_detail_v2(uuid,uuid,uuid),
 public.decide_advertising_review_v2(uuid,uuid,uuid,uuid,text,text,uuid,jsonb) TO service_role;

CREATE FUNCTION public.claim_advertising_review_ai_v1(p_actor_user_id uuid,p_identity_id uuid,p_actor_mode text,p_review_id uuid,p_expected_version uuid,p_request_id uuid,p_kind text,p_policy_version text,p_model text,p_input jsonb)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' SET statement_timeout='10s' AS $fn$
DECLARE r advertising_review_private.reviews%ROWTYPE; j advertising_review_ai_private.jobs%ROWTYPE; h text;
 now_value bigint:=floor(extract(epoch FROM statement_timestamp())*1000)::bigint; day_start bigint; language_value text;
BEGIN
 r:=advertising_review_ai_private.authorize(p_actor_user_id,p_identity_id,p_actor_mode,p_review_id);
 IF NOT advertising_drafts_private.valid_id(p_expected_version) OR NOT advertising_drafts_private.valid_id(p_request_id)
  OR advertising_review_ai_private.input_ok(p_kind,p_input) IS NOT TRUE OR p_kind IS NULL
  OR p_policy_version IS NULL OR p_policy_version !~ '^[A-Za-z0-9._-]{1,100}$'
  OR p_model IS NULL OR p_model !~ '^[A-Za-z0-9._-]{1,100}$'
  OR (p_actor_mode='owner' AND p_kind<>'analysis') THEN RAISE EXCEPTION 'AD_REVIEW_AI_INVALID' USING ERRCODE='22023'; END IF;
 IF r.version<>p_expected_version OR r.status<>'pending' OR NOT advertising_review_private.is_current(r) THEN
  RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='40001'; END IF;
 IF p_kind='composition' THEN
  SELECT communication_language INTO language_value FROM advertising_review_ai_private.review_metadata WHERE review_id=r.id;
  IF language_value IS NOT NULL AND language_value<>p_input->>'targetLanguage' THEN RAISE EXCEPTION 'AD_REVIEW_AI_INVALID' USING ERRCODE='22023'; END IF;
 END IF;
 h:=encode(sha256(convert_to(jsonb_build_object('actor',p_actor_user_id,'identity',p_identity_id,'mode',p_actor_mode,
  'review',p_review_id,'version',p_expected_version,'kind',p_kind,'policy',p_policy_version,'model',p_model,'input',p_input)::text,'UTF8')),'hex');
 PERFORM pg_advisory_xact_lock(hashtextextended('advertising-review-ai-request:'||p_request_id::text,0));
 SELECT * INTO j FROM advertising_review_ai_private.jobs WHERE id=p_request_id;
 IF FOUND THEN
  IF j.command_sha256<>h THEN RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='40001'; END IF;
  RETURN jsonb_build_object('outcome','existing','job',advertising_review_ai_private.job_projection(j));
 END IF;
 -- A durable running reservation never expires into a second provider call.
 -- An interrupted display is informational; an unknown outcome remains reserved.
 SELECT * INTO j FROM advertising_review_ai_private.jobs
  WHERE review_id=r.id AND review_version=r.version AND kind=p_kind
   AND ((p_kind='analysis' AND (state='running' OR (state='completed' AND policy_version=p_policy_version AND model=p_model)))
    OR (p_kind='composition' AND actor_user_id=p_actor_user_id AND state IN ('running','completed')
     AND policy_version=p_policy_version AND model=p_model AND input=p_input))
  ORDER BY created_at DESC,id DESC LIMIT 1;
 IF FOUND THEN RETURN jsonb_build_object('outcome','existing','job',advertising_review_ai_private.job_projection(j)); END IF;
 -- Global serialization closes the different-review admission race. Counters
 -- count reservations, including failures and uncertain writes, before I/O.
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-advertising-review-ai-budget-v1',0));
 day_start:=(now_value/86400000)*86400000;
 IF (SELECT count(*) FROM advertising_review_ai_private.jobs WHERE created_at>=day_start)>=100
  OR (SELECT count(*) FROM advertising_review_ai_private.jobs WHERE actor_user_id=p_actor_user_id AND created_at>=day_start)>=20
  OR (p_kind='analysis' AND (SELECT count(*) FROM advertising_review_ai_private.jobs WHERE review_id=r.id AND review_version=r.version AND kind='analysis' AND policy_version=p_policy_version)>=2)
  OR (p_kind='composition' AND (SELECT count(*) FROM advertising_review_ai_private.jobs WHERE review_id=r.id AND actor_user_id=p_actor_user_id AND kind='composition')>=10) THEN
  RETURN jsonb_build_object('outcome','limited','job',NULL);
 END IF;
 INSERT INTO advertising_review_ai_private.jobs(id,actor_user_id,actor_identity_id,actor_mode,review_id,review_version,draft_revision,snapshot_sha256,kind,policy_version,model,input,command_sha256,state,created_at)
 VALUES(p_request_id,p_actor_user_id,p_identity_id,p_actor_mode,r.id,r.version,r.draft_revision,r.snapshot_sha256,p_kind,p_policy_version,p_model,p_input,h,'running',now_value) RETURNING * INTO j;
 RETURN jsonb_build_object('outcome','claimed','job',advertising_review_ai_private.job_projection(j));
END;
$fn$;
REVOKE ALL ON FUNCTION public.claim_advertising_review_ai_v1(uuid,uuid,text,uuid,uuid,uuid,text,text,text,jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.claim_advertising_review_ai_v1(uuid,uuid,text,uuid,uuid,uuid,text,text,text,jsonb) TO service_role;

CREATE FUNCTION public.finish_advertising_review_ai_v1(p_actor_user_id uuid,p_identity_id uuid,p_actor_mode text,p_review_id uuid,p_expected_version uuid,p_job_id uuid,p_result jsonb,p_error text,p_usage jsonb)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' SET statement_timeout='10s' AS $fn$
DECLARE r advertising_review_private.reviews%ROWTYPE; j advertising_review_ai_private.jobs%ROWTYPE; h text; stale_value boolean;
 now_value bigint:=floor(extract(epoch FROM statement_timestamp())*1000)::bigint;
BEGIN
 r:=advertising_review_ai_private.authorize(p_actor_user_id,p_identity_id,p_actor_mode,p_review_id);
 IF NOT advertising_drafts_private.valid_id(p_expected_version) OR NOT advertising_drafts_private.valid_id(p_job_id)
  OR advertising_review_ai_private.usage_ok(p_usage) IS NOT TRUE THEN RAISE EXCEPTION 'AD_REVIEW_AI_INVALID' USING ERRCODE='22023'; END IF;
 SELECT * INTO j FROM advertising_review_ai_private.jobs WHERE id=p_job_id FOR UPDATE;
 IF NOT FOUND OR j.actor_user_id<>p_actor_user_id OR j.actor_identity_id<>p_identity_id OR j.actor_mode<>p_actor_mode
  OR j.review_id<>p_review_id OR j.review_version<>p_expected_version THEN RAISE EXCEPTION 'AD_REVIEW_FORBIDDEN' USING ERRCODE='42501'; END IF;
 IF (p_error IS NULL AND advertising_review_ai_private.result_ok(j.kind,j.input,p_result) IS NOT TRUE)
  OR (p_error IS NOT NULL AND (p_error NOT IN ('provider_unavailable','provider_failed','invalid_result','timeout','interrupted') OR p_result IS NOT NULL)) THEN
  RAISE EXCEPTION 'AD_REVIEW_AI_INVALID' USING ERRCODE='22023'; END IF;
 h:=encode(sha256(convert_to(jsonb_build_object('result',p_result,'error',p_error,'usage',p_usage)::text,'UTF8')),'hex');
 stale_value:=r.version<>j.review_version OR r.draft_revision<>j.draft_revision OR r.snapshot_sha256<>j.snapshot_sha256
  OR r.status<>'pending' OR NOT advertising_review_private.is_current(r);
 IF j.state<>'running' THEN
  IF j.finish_sha256<>h THEN RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='40001'; END IF;
  IF stale_value THEN RETURN advertising_review_ai_private.job_projection(j)||jsonb_build_object('state','stale','result',NULL,'error','stale'); END IF;
  RETURN advertising_review_ai_private.job_projection(j);
 END IF;
 UPDATE advertising_review_ai_private.jobs SET
  state=CASE WHEN stale_value THEN 'stale' WHEN p_error IS NULL THEN 'completed' ELSE 'failed' END,
  finished_at=greatest(now_value,created_at),result=CASE WHEN stale_value THEN NULL ELSE p_result END,
  error=CASE WHEN stale_value THEN 'stale' ELSE p_error END,usage=p_usage,finish_sha256=h WHERE id=j.id RETURNING * INTO j;
 RETURN advertising_review_ai_private.job_projection(j);
END;
$fn$;
CREATE FUNCTION public.read_advertising_review_ai_v1(p_actor_user_id uuid,p_identity_id uuid,p_review_id uuid,p_expected_version uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' SET statement_timeout='10s' AS $fn$
DECLARE r advertising_review_private.reviews%ROWTYPE; analysis_value advertising_review_ai_private.jobs%ROWTYPE; composition_value advertising_review_ai_private.jobs%ROWTYPE;
BEGIN
 r:=advertising_review_ai_private.authorize(p_actor_user_id,p_identity_id,'admin',p_review_id);
 IF NOT advertising_drafts_private.valid_id(p_expected_version) THEN RAISE EXCEPTION 'AD_REVIEW_AI_INVALID' USING ERRCODE='22023'; END IF;
 IF r.version<>p_expected_version OR NOT advertising_review_private.is_current(r) THEN RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='40001'; END IF;
 SELECT * INTO analysis_value FROM advertising_review_ai_private.jobs WHERE review_id=r.id AND review_version=r.version AND kind='analysis' AND snapshot_sha256=r.snapshot_sha256
  ORDER BY created_at DESC,id DESC LIMIT 1;
 SELECT * INTO composition_value FROM advertising_review_ai_private.jobs WHERE review_id=r.id AND review_version=r.version AND kind='composition' AND actor_user_id=p_actor_user_id AND snapshot_sha256=r.snapshot_sha256
  ORDER BY created_at DESC,id DESC LIMIT 1;
 RETURN jsonb_build_object('reviewId',r.id,'reviewVersion',r.version,'analysis',advertising_review_ai_private.job_projection(analysis_value),
  'composition',advertising_review_ai_private.job_projection(composition_value));
END;
$fn$;
REVOKE ALL ON FUNCTION public.finish_advertising_review_ai_v1(uuid,uuid,text,uuid,uuid,uuid,jsonb,text,jsonb),public.read_advertising_review_ai_v1(uuid,uuid,uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.finish_advertising_review_ai_v1(uuid,uuid,text,uuid,uuid,uuid,jsonb,text,jsonb),public.read_advertising_review_ai_v1(uuid,uuid,uuid,uuid) TO service_role;
