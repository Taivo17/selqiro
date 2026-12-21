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
