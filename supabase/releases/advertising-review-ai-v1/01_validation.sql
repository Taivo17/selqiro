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
