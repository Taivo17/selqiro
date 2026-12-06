-- Exact retained authority missing from the older minimal cleanup fixture.
-- Test setup only: the repair does not issue any of these GRANT/REVOKE commands.
-- Hosted release generated close + 60_preview_authority.sql and contact grants:
REVOKE ALL ON FUNCTION public.listing_actor_uid_hosted_v1(),public.lock_listing_creation_actor_v1(uuid)
 FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.listing_actor_uid_hosted_v1()
 TO anon,authenticated,service_role,selqiro_listing_final_writer_v1,
 selqiro_listing_price_writer_v1,selqiro_listing_contact_writer_v1;
GRANT EXECUTE ON FUNCTION public.lock_listing_creation_actor_v1(uuid),
 listing_publication_private.require_actor(uuid,uuid),
 listing_publication_private.assert_hosted_preview_actor(uuid)
 TO selqiro_listing_contact_writer_v1;
-- Horse 05_authority.sql and service 08_authority.sql:
REVOKE ALL ON FUNCTION horse_publication_private.retired_web_deleted(uuid),
 service_publication_private.retired_web_deleted(uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION horse_publication_private.retired_web_deleted(uuid),
 service_publication_private.retired_web_deleted(uuid) TO selqiro_listing_final_writer_v1;
