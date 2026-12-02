-- Additive owner editing for ordinary published listings. The basic/price CAS,
-- publication evidence, photos and profile location retain their existing contracts.
CREATE FUNCTION offer_location_private.lock_listing_details_v1(
 p_listing_id text,p_identity uuid,p_actor uuid,p_write boolean
) RETURNS public.listings LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path=pg_catalog SET lock_timeout='2s' AS $details_owner$
DECLARE v_row public.listings;
BEGIN
 IF auth.uid() IS NULL OR auth.uid() IS DISTINCT FROM p_actor THEN
  RAISE EXCEPTION 'listing_details_identity_required' USING ERRCODE='42501'; END IF;
 -- Preserve the account -> profile -> identity -> attempt -> publication -> row order.
 PERFORM profile_location_private.lock_owner(p_actor,p_identity);
 PERFORM 1 FROM listing_publication_private.attempts a
  JOIN listing_publication_private.publications p ON p.attempt_id=a.id
  WHERE p.listing_id::text=p_listing_id AND a.identity_id=p_identity
   AND a.state='published' AND p.state='published' FOR SHARE OF a,p;
 IF NOT FOUND THEN RAISE EXCEPTION 'listing_details_identity_required' USING ERRCODE='42501'; END IF;
 v_row:=public.lock_my_listing_basics_v1(p_listing_id,p_identity,p_write);
 RETURN v_row;
END;
$details_owner$;

CREATE FUNCTION offer_location_private.listing_details_snapshot_v1(p_row public.listings)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog AS $details_snapshot$
DECLARE v_path text[]; v_fields jsonb:='{}'; v_specs jsonb; v_spec jsonb; v_key text; v_value jsonb;
 v_attrs jsonb; v_binding uuid; v_location jsonb; v_baseline text;
BEGIN
 v_path:=ARRAY[p_row.category,p_row.subcategory];
 IF jsonb_typeof(p_row.details->'detailCategory')='string' AND p_row.details->>'detailCategory'<>'' THEN
  v_path:=v_path||ARRAY[p_row.details->>'detailCategory']; END IF;
 v_attrs:=jsonb_build_object('manufacturer',p_row.manufacturer,'part_number',p_row.part_number,
  'oem_number',p_row.oem_number,'vehicle_brand',p_row.vehicle_brand,'vehicle_model',p_row.vehicle_model,
  'vehicle_year',p_row.vehicle_year,'engine',p_row.engine);
 v_specs:=public.public_listing_detail_field_spec_v1(v_path);
 -- These two authored fields are intentionally excluded from the retained
 -- public projection. Their owner can still view/edit the same creation fields.
 IF v_path=ARRAY['vehicles','aviation','aircraft_parts']::text[] THEN
  v_specs:=v_specs||'[{"key":"certification_documents"}]'::jsonb;
 ELSIF v_path=ARRAY['electronics','gaming']::text[] THEN
  v_specs:=v_specs||'[{"key":"online_account_included"}]'::jsonb;
 END IF;
 FOR v_spec IN SELECT value FROM jsonb_array_elements(v_specs) LOOP
  v_key:=v_spec->>'key';
  IF v_key='condition' THEN CONTINUE; END IF;
  v_value:=CASE WHEN v_attrs ? v_key AND v_attrs->v_key<>'null'::jsonb THEN v_attrs->v_key ELSE p_row.details->v_key END;
  v_fields:=v_fields||jsonb_build_object(v_key,CASE WHEN jsonb_typeof(v_value) IN ('string','number','boolean')
   THEN v_value#>>'{}' ELSE '' END);
 END LOOP;
 SELECT c.binding_id,c.location INTO v_binding,v_location
  FROM offer_location_private.listing_locations l
  JOIN offer_location_private.command_locations c ON c.binding_id=l.binding_id
  WHERE l.listing_id=p_row.id AND c.identity_id=p_row.identity_id AND c.offer_kind='listing';
 -- Hash the full retained values, not the editable projection. Unknown JSON keys
 -- and legacy values participate in CAS and are never silently dropped on save.
 v_baseline:=encode(sha256(convert_to(jsonb_build_object('listing_id',p_row.id::text,'identity_id',p_row.identity_id,
  'category',p_row.category,'subcategory',p_row.subcategory,'details',p_row.details,'attributes',v_attrs,
  'country',p_row.country,'city',p_row.city,'latitude',p_row.listing_lat,'longitude',p_row.listing_lng,
  'binding_id',v_binding,'location',v_location)::text,'UTF8')),'hex');
 IF v_location IS NOT NULL AND (p_row.country IS DISTINCT FROM v_location->>'country_name'
  OR p_row.city IS DISTINCT FROM v_location->>'place_name') THEN v_location:=NULL; END IF;
 RETURN jsonb_build_object('schema_version',1,'listing_id',p_row.id::text,'identity_id',p_row.identity_id,
  'category_path',to_jsonb(v_path),'fields',v_fields,'baseline',v_baseline,
  'location',v_location,'country',p_row.country,'city',p_row.city);
END;
$details_snapshot$;

CREATE FUNCTION offer_location_private.apply_listing_detail_changes_v1(p_row public.listings,p_changes jsonb)
RETURNS public.listings LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog AS $details_patch$
DECLARE v_row public.listings:=p_row; v_fields jsonb; v_key text; v_value jsonb; v_text text; v_limit integer;
BEGIN
 IF jsonb_typeof(p_changes) IS DISTINCT FROM 'object' OR octet_length(p_changes::text)>65536
  OR (SELECT count(*) FROM jsonb_object_keys(p_changes))>64 THEN
  RAISE EXCEPTION 'listing_details_invalid' USING ERRCODE='22023'; END IF;
 v_fields:=offer_location_private.listing_details_snapshot_v1(p_row)->'fields';
 FOR v_key,v_value IN SELECT key,value FROM jsonb_each(p_changes) LOOP
  IF NOT v_fields ? v_key OR jsonb_typeof(v_value) IS DISTINCT FROM 'string' THEN
   RAISE EXCEPTION 'listing_details_invalid' USING ERRCODE='22023'; END IF;
  v_text:=v_value#>>'{}';
  v_limit:=CASE WHEN v_key='vehicle_year' THEN 20
   WHEN v_key IN ('manufacturer','part_number','oem_number','vehicle_brand','vehicle_model','engine') THEN 160 ELSE 1000 END;
  IF char_length(v_text)>v_limit THEN RAISE EXCEPTION 'listing_details_invalid' USING ERRCODE='22023'; END IF;
  -- Preserve the native type of unchanged 0/false and all other untouched values.
  IF v_text IS NOT DISTINCT FROM v_fields->>v_key THEN CONTINUE; END IF;
  CASE v_key
   WHEN 'manufacturer' THEN v_row.manufacturer:=nullif(v_text,'');
   WHEN 'part_number' THEN v_row.part_number:=nullif(v_text,'');
   WHEN 'oem_number' THEN v_row.oem_number:=nullif(v_text,'');
   WHEN 'vehicle_brand' THEN v_row.vehicle_brand:=nullif(v_text,'');
   WHEN 'vehicle_model' THEN v_row.vehicle_model:=nullif(v_text,'');
   WHEN 'vehicle_year' THEN v_row.vehicle_year:=nullif(v_text,'');
   WHEN 'engine' THEN v_row.engine:=nullif(v_text,'');
   ELSE
    IF v_row.details IS NOT NULL AND jsonb_typeof(v_row.details) IS DISTINCT FROM 'object' THEN
     RAISE EXCEPTION 'listing_details_invalid' USING ERRCODE='22023'; END IF;
    v_row.details:=CASE WHEN v_text='' THEN coalesce(v_row.details,'{}'::jsonb)-v_key
     ELSE jsonb_set(coalesce(v_row.details,'{}'::jsonb),ARRAY[v_key],to_jsonb(v_text),true) END;
  END CASE;
  IF v_key IN ('manufacturer','part_number','oem_number','vehicle_brand','vehicle_model','vehicle_year','engine')
   AND jsonb_typeof(v_row.details)='object' THEN
   -- One edited attribute replaces that same legacy JSON fallback as well.
   v_row.details:=v_row.details-v_key;
  END IF;
 END LOOP;
 RETURN v_row;
END;
$details_patch$;

CREATE FUNCTION public.get_my_listing_details_v1(p_listing_id text,p_expected_identity_id uuid,p_expected_actor_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $details_read$
DECLARE v_row public.listings;
BEGIN
 v_row:=offer_location_private.lock_listing_details_v1(p_listing_id,p_expected_identity_id,p_expected_actor_id,false);
 RETURN jsonb_build_object('schema_version',1,'actor_id',p_expected_actor_id,
  'snapshot',offer_location_private.listing_details_snapshot_v1(v_row));
END;
$details_read$;

CREATE FUNCTION public.save_my_listing_details_v1(p_listing_id text,p_expected_identity_id uuid,p_expected_actor_id uuid,
 p_request_key uuid,p_expected_baseline text,p_detail_changes jsonb,p_location_command jsonb)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $details_save$
DECLARE v_row public.listings; v_next public.listings; v_snapshot jsonb; v_location jsonb;
 v_binding uuid; v_changed boolean; v_location_changed boolean;
BEGIN
 v_row:=offer_location_private.lock_listing_details_v1(p_listing_id,p_expected_identity_id,p_expected_actor_id,true);
 IF p_request_key IS NULL OR p_expected_baseline IS NULL OR p_expected_baseline !~ '^[0-9a-f]{64}$'
  OR jsonb_typeof(p_location_command) IS DISTINCT FROM 'object'
  OR p_location_command->>'action' IS NULL OR p_location_command->>'action' NOT IN ('keep','clear','select') THEN
  RAISE EXCEPTION 'listing_details_invalid' USING ERRCODE='22023'; END IF;
 v_snapshot:=offer_location_private.listing_details_snapshot_v1(v_row);
 IF v_snapshot->>'baseline' IS DISTINCT FROM p_expected_baseline THEN
  RAISE EXCEPTION 'listing_details_conflict' USING ERRCODE='40001'; END IF;
 -- A fresh edit can never rebind an original publication or another edit request.
 IF EXISTS(SELECT 1 FROM offer_location_private.command_locations
  WHERE user_id=p_expected_actor_id AND offer_kind='listing' AND request_key=p_request_key) THEN
  RAISE EXCEPTION 'listing_details_conflict' USING ERRCODE='40001'; END IF;
 v_next:=offer_location_private.apply_listing_detail_changes_v1(v_row,p_detail_changes);
 v_location:=offer_location_private.resolve_location(p_expected_actor_id,p_expected_identity_id,
  'listing',p_request_key,p_location_command,nullif(v_snapshot->'location','null'::jsonb));
 IF p_location_command->>'action'<>'keep' THEN
  v_next.country:=v_location->>'country_name'; v_next.city:=v_location->>'place_name';
  v_next.listing_lat:=NULL; v_next.listing_lng:=NULL;
 END IF;
 v_location_changed:=v_location IS DISTINCT FROM nullif(v_snapshot->'location','null'::jsonb)
  OR ROW(v_row.country,v_row.city,v_row.listing_lat,v_row.listing_lng)
   IS DISTINCT FROM ROW(v_next.country,v_next.city,v_next.listing_lat,v_next.listing_lng);
 v_changed:=v_location_changed OR ROW(v_row.details,v_row.manufacturer,v_row.part_number,v_row.oem_number,
  v_row.vehicle_brand,v_row.vehicle_model,v_row.vehicle_year,v_row.engine)
  IS DISTINCT FROM ROW(v_next.details,v_next.manufacturer,v_next.part_number,v_next.oem_number,
   v_next.vehicle_brand,v_next.vehicle_model,v_next.vehicle_year,v_next.engine);
 IF v_changed THEN
  UPDATE public.listings SET details=v_next.details,manufacturer=v_next.manufacturer,part_number=v_next.part_number,
   oem_number=v_next.oem_number,vehicle_brand=v_next.vehicle_brand,vehicle_model=v_next.vehicle_model,
   vehicle_year=v_next.vehicle_year,engine=v_next.engine,country=v_next.country,city=v_next.city,
   listing_lat=v_next.listing_lat,listing_lng=v_next.listing_lng,
   search_text=public.listing_basics_search_text_v1(v_next),updated_by_user_id=p_expected_actor_id WHERE id=v_row.id
   RETURNING * INTO v_next;
  IF v_location_changed THEN
   v_binding:=offer_location_private.bind_location(p_expected_actor_id,p_expected_identity_id,'listing',p_request_key,v_location);
   -- The retained invalidation trigger ran with the text update above. Attach the
   -- newly confirmed point afterwards, atomically with the authored field changes.
   INSERT INTO offer_location_private.listing_locations(listing_id,binding_id) VALUES(v_row.id,v_binding)
    ON CONFLICT(listing_id) DO UPDATE SET binding_id=EXCLUDED.binding_id;
  END IF;
 END IF;
 PERFORM offer_location_private.consume_selection(p_expected_actor_id,p_expected_identity_id,p_location_command);
 RETURN jsonb_build_object('schema_version',1,'actor_id',p_expected_actor_id,'changed',v_changed,
  'snapshot',offer_location_private.listing_details_snapshot_v1(v_next));
END;
$details_save$;

ALTER FUNCTION offer_location_private.lock_listing_details_v1(text,uuid,uuid,boolean) OWNER TO postgres;
ALTER FUNCTION offer_location_private.listing_details_snapshot_v1(public.listings) OWNER TO postgres;
ALTER FUNCTION offer_location_private.apply_listing_detail_changes_v1(public.listings,jsonb) OWNER TO postgres;
ALTER FUNCTION public.get_my_listing_details_v1(text,uuid,uuid) OWNER TO postgres;
ALTER FUNCTION public.save_my_listing_details_v1(text,uuid,uuid,uuid,text,jsonb,jsonb) OWNER TO postgres;
REVOKE ALL ON FUNCTION offer_location_private.lock_listing_details_v1(text,uuid,uuid,boolean),
 offer_location_private.listing_details_snapshot_v1(public.listings),
 offer_location_private.apply_listing_detail_changes_v1(public.listings,jsonb),
 public.get_my_listing_details_v1(text,uuid,uuid),public.save_my_listing_details_v1(text,uuid,uuid,uuid,text,jsonb,jsonb)
 FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.get_my_listing_details_v1(text,uuid,uuid),
 public.save_my_listing_details_v1(text,uuid,uuid,uuid,text,jsonb,jsonb) TO authenticated;
