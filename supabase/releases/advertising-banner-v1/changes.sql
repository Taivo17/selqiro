-- Extend private creative validation only. Existing V2 drafts, tables, assets,
-- service RPCs, ownership checks and grants remain unchanged.
CREATE OR REPLACE FUNCTION advertising_drafts_private.valid_fields(p_text text) RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE v jsonb; f jsonb; k text; n integer; p jsonb; fit jsonb; layout text; coordinate text; number_value numeric;
BEGIN
 IF p_text IS NULL OR advertising_drafts_private.utf16_length(p_text)>16000 THEN RETURN false; END IF;
 BEGIN v:=p_text::jsonb; EXCEPTION WHEN OTHERS THEN RETURN false; END;
 IF jsonb_typeof(v) IS DISTINCT FROM 'object' OR NOT (v ?& ARRAY['version','fields']) THEN RETURN false; END IF;
 IF v->'version'='2'::jsonb THEN
  IF (SELECT count(*) FROM jsonb_object_keys(v))<>2 THEN RETURN false; END IF;
 ELSIF v->'version'='3'::jsonb THEN
  IF (SELECT count(*) FROM jsonb_object_keys(v))<>3 OR NOT (v ? 'presentation') THEN RETURN false; END IF;
  p:=v->'presentation';
  IF jsonb_typeof(p) IS DISTINCT FROM 'object' THEN RETURN false; END IF;
  IF (SELECT count(*) FROM jsonb_object_keys(p))<>3
   OR NOT (p ?& ARRAY['format','desktop','mobile']) OR jsonb_typeof(p->'format') IS DISTINCT FROM 'string'
   OR p->>'format' NOT IN ('card','banner') THEN RETURN false; END IF;
  FOREACH layout IN ARRAY ARRAY['desktop','mobile'] LOOP
   fit:=p->layout;
   IF jsonb_typeof(fit) IS DISTINCT FROM 'object' THEN RETURN false; END IF;
   IF (SELECT count(*) FROM jsonb_object_keys(fit))<>4
    OR NOT (fit ?& ARRAY['mode','focus_x','focus_y','zoom']) OR jsonb_typeof(fit->'mode') IS DISTINCT FROM 'string'
    OR fit->>'mode' NOT IN ('contain','cover') THEN RETURN false; END IF;
   FOREACH coordinate IN ARRAY ARRAY['focus_x','focus_y','zoom'] LOOP
    IF jsonb_typeof(fit->coordinate) IS DISTINCT FROM 'number' THEN RETURN false; END IF;
    number_value:=(fit->>coordinate)::numeric;
    IF number_value<>trunc(number_value) OR number_value<(CASE WHEN coordinate='zoom' THEN 1000 ELSE 0 END)
     OR number_value>(CASE WHEN coordinate='zoom' THEN 2000 ELSE 1000 END) THEN RETURN false; END IF;
   END LOOP;
  END LOOP;
 ELSE RETURN false;
 END IF;
 f:=v->'fields';
 IF jsonb_typeof(f) IS DISTINCT FROM 'object' THEN RETURN false; END IF;
 IF (SELECT count(*) FROM jsonb_object_keys(f))<>9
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
