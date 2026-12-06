-- Category-aware condition extension; retained authority and old canonical values are unchanged.
CREATE OR REPLACE FUNCTION public.normalize_listing_creation_v1(p_input jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'pg_catalog', 'public', 'pg_temp'
AS $function$
DECLARE basics_value jsonb; price_value jsonb; location_value jsonb; attrs jsonb:='{}';
  e record; lang text;
BEGIN
 IF p_input IS NULL OR octet_length(p_input::text)>65536 THEN
  RAISE EXCEPTION 'listing_create_shape_invalid' USING ERRCODE='22023';
 END IF;
 PERFORM public.require_listing_create_keys_v1(p_input,
   ARRAY['basics','price','category_path','location','attributes','details','language']);
 basics_value:=public.normalize_listing_basics_v1(p_input->'basics');
 IF basics_value->>'description'='' OR (basics_value->>'condition' IS NULL
  AND p_input->'category_path' IS DISTINCT FROM '["real_estate","land"]'::jsonb) THEN
  RAISE EXCEPTION 'listing_create_basics_required' USING ERRCODE='22023';
 END IF;
 price_value:=public.normalize_listing_price_v1(p_input->'price');
 IF public.listing_create_category_path_valid_v1(p_input->'category_path') IS DISTINCT FROM true THEN
  RAISE EXCEPTION 'listing_create_category_invalid' USING ERRCODE='22023';
 END IF;
 -- Broad historical values stay canonical for open attempts. New property codes
 -- require the complete building path; land may newly omit condition.
 IF basics_value->>'condition' IN ('property_new','property_renovated','property_good','property_needs_refresh','property_needs_renovation','property_unfinished')
  AND NOT (jsonb_array_length(p_input->'category_path')=2
   AND p_input#>>'{category_path,0}'='real_estate'
   AND p_input#>>'{category_path,1}' IN ('apartments','houses','commercial_property','garages','vacation_property')) THEN
  RAISE EXCEPTION 'listing_basics_condition_invalid' USING ERRCODE='22023';
 END IF;
 location_value:=public.normalize_listing_create_location_v1(p_input->'location');
 PERFORM public.require_listing_create_keys_v1(p_input->'attributes',
  ARRAY['manufacturer','part_number','oem_number','vehicle_brand','vehicle_model','vehicle_year','engine']);
 FOR e IN SELECT key,value FROM jsonb_each(p_input->'attributes') LOOP
  IF jsonb_typeof(e.value) IS DISTINCT FROM 'string' OR char_length(e.value #>> '{}')>
      (CASE WHEN e.key='vehicle_year' THEN 20 ELSE 160 END) THEN
   RAISE EXCEPTION 'listing_create_attributes_invalid' USING ERRCODE='22023';
  END IF;
  attrs:=attrs||jsonb_build_object(e.key,btrim(e.value #>> '{}'));
 END LOOP;
 IF jsonb_typeof(p_input->'details') IS DISTINCT FROM 'object' THEN
  RAISE EXCEPTION 'listing_create_details_invalid' USING ERRCODE='22023';
 END IF;
 IF (SELECT count(*) FROM jsonb_object_keys(p_input->'details'))>64 THEN
  RAISE EXCEPTION 'listing_create_details_invalid' USING ERRCODE='22023';
 END IF;
 FOR e IN SELECT key,value FROM jsonb_each(p_input->'details') LOOP
  IF e.key !~ '^[A-Za-z][A-Za-z0-9_]{0,63}$' OR e.key IN
    ('constructor','prototype','detailCategory','manufacturer','partNumber','oemNumber',
     'vehicleBrand','vehicleModel','vehicleYear','engine')
     OR jsonb_typeof(e.value) IS DISTINCT FROM 'string' OR char_length(e.value #>> '{}')>1000 THEN
   RAISE EXCEPTION 'listing_create_details_invalid' USING ERRCODE='22023';
  END IF;
 END LOOP;
 IF jsonb_typeof(p_input->'language') IS DISTINCT FROM 'string' THEN
  RAISE EXCEPTION 'listing_create_language_invalid' USING ERRCODE='22023';
 END IF;
 lang:=lower(btrim(p_input->>'language'));
 IF char_length(p_input->>'language')>35 OR lang !~ '^[a-z]{2,3}(-[a-z0-9]{2,8}){0,3}$' THEN
  RAISE EXCEPTION 'listing_create_language_invalid' USING ERRCODE='22023';
 END IF;
 -- Versioned canonical form. Preserve detail text; no translation or unit conversion.
 RETURN jsonb_build_object('version',1,'basics',basics_value,'price',price_value,
  'category_path',p_input->'category_path','location',location_value,'attributes',attrs,
  'details',p_input->'details','language',lang);
END $function$;
