-- Full fresh catalog is bound before replacement. The authority digest ignores
-- only the two pinned code hashes of the one explicitly replaced function.
WITH raw AS (__CATALOG__), normalized AS (
 SELECT result, result || jsonb_build_object(
  'functions',(SELECT jsonb_agg(
   CASE WHEN replace(v->>'signature',' ','')='__TARGET_SIGNATURE__'
    THEN v-ARRAY['body_sha256','definition_sha256'] ELSE v END
   ORDER BY v->>'signature') FROM jsonb_array_elements(result->'functions') v)
 ) authority FROM raw
)
SELECT encode(sha256(convert_to(result::text,'UTF8')),'hex') target_fingerprint,
 encode(sha256(convert_to(authority::text,'UTF8')),'hex') authority_fingerprint FROM normalized;
