-- Generated from src/entities/listing/model/listingRentalPolicy.json; do not hand-edit.
-- Source SHA256: fbb224e4c14b55263bca7518582b72c7019524f8403a83f6cdd68905d5b58e79
CREATE FUNCTION listing_terms_private.rental_allowed(p_path jsonb)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $fn$
 SELECT public.listing_create_category_path_valid_v1(p_path) IS TRUE
  AND EXISTS(SELECT 1 FROM jsonb_array_elements('[["vehicles"],["electronics"],["real_estate"],["clothing_fashion"],["tools_industrial"],["sports_outdoor"],["antiques_collectibles"],["building_materials"],["children_baby"],["pet_supplies"],["books_music_media"],["hobbies_toys_crafts"],["office_business"],["general"],["home_garden","furniture"],["home_garden","appliances"],["home_garden","garden_tools"],["home_garden","plants_seedlings"],["home_garden","farm_supplies"],["home_garden","greenhouses"],["home_garden","decor"],["home_garden","lighting"],["home_garden","kitchenware"],["home_garden","home_textiles"],["home_garden","household_supplies"],["home_garden","bathroom"],["home_garden","heating_equipment"],["home_garden","outdoor_furniture"],["home_garden","other_home_garden"]]'::jsonb) prefix(value)
   WHERE jsonb_array_length(p_path)>=jsonb_array_length(prefix.value)
    AND NOT EXISTS(SELECT 1 FROM jsonb_array_elements(prefix.value) WITH ORDINALITY entry(value,n)
     WHERE p_path->(entry.n::integer-1) IS DISTINCT FROM entry.value));
$fn$;
REVOKE ALL ON FUNCTION listing_terms_private.rental_allowed(jsonb) FROM PUBLIC,anon,authenticated,service_role;
