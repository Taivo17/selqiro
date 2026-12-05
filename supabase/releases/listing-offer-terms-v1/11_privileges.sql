-- New public entry points are closed before granting their exact API role.
REVOKE ALL ON ALL TABLES IN SCHEMA listing_terms_private FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA listing_terms_private FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.prepare_my_listing_publication_with_terms_v1(uuid,uuid,uuid,jsonb,jsonb,jsonb,jsonb),
 public.get_my_listing_publication_journey_with_terms_v1(uuid,uuid,uuid),
 public.cancel_my_listing_publication_journey_with_terms_v1(uuid,uuid,uuid),
 public.save_my_listing_edit_with_terms_v1(text,uuid,uuid,jsonb,jsonb,jsonb,text,jsonb,text),
 public.search_public_marketplace_v2(text,text,text,text,text,text,integer,integer,uuid,text)
 FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.prepare_my_listing_publication_with_terms_v1(uuid,uuid,uuid,jsonb,jsonb,jsonb,jsonb),
 public.get_my_listing_publication_journey_with_terms_v1(uuid,uuid,uuid),
 public.cancel_my_listing_publication_journey_with_terms_v1(uuid,uuid,uuid),
 public.save_my_listing_edit_with_terms_v1(text,uuid,uuid,jsonb,jsonb,jsonb,text,jsonb,text)
 TO authenticated;
GRANT EXECUTE ON FUNCTION public.search_public_marketplace_v2(text,text,text,text,text,text,integer,integer,uuid,text)
 TO anon,authenticated;

-- Their retained definer helpers still execute internally. Stale browser writes
-- cannot omit terms or bypass the coupled money/terms command after cutover.
REVOKE EXECUTE ON FUNCTION public.prepare_my_listing_publication_v1(uuid,uuid,uuid,jsonb,jsonb),
 public.prepare_my_listing_publication_with_location_v1(uuid,uuid,uuid,jsonb,jsonb,jsonb),
 public.save_my_listing_edit_v1(text,uuid,uuid,jsonb,jsonb,jsonb,text),
 public.save_my_listing_basics_v1(text,uuid,jsonb,jsonb,jsonb,text),
 public.set_my_listing_price_core_v1(text,uuid,text,jsonb)
 FROM PUBLIC,anon,authenticated,service_role;

-- Current V2 uses only the new mixed search and upgraded profile/detail readers.
-- Table SELECT remains untouched: current store-category management uses it.
REVOKE EXECUTE ON FUNCTION public.search_public_marketplace_v1(text,text,text,text,text,text,integer,integer,uuid),
 public.search_public_listings_v1(text,text,text,text,text,text,integer,integer),
 public.search_public_listings_v2(text,text,text,text,text,text,integer,integer),
 public.get_public_profile_listings_v1(text,uuid,integer,integer),
 public.get_public_profile_marketplace_v1(text,uuid,integer,integer)
 FROM PUBLIC,anon,authenticated,service_role;

-- Current V2 table access is read-only (store-category ownership lookup). All
-- managed content/photo writes already use checked definer RPCs. Close the old
-- browser raw-DML route so it cannot create untyped listings or bypass commands.
-- Dedicated writers, service_role and existing SELECT privileges are preserved.
REVOKE INSERT,UPDATE,DELETE ON TABLE public.listings,public.listing_images
 FROM PUBLIC,anon,authenticated;
