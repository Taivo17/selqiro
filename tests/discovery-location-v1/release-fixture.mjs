import {setup,read,declaration,createDatabase} from './fixture.mjs';
export {createDatabase};
export async function releaseFixture(db){
 await setup(db,{install:false});
 await db.exec(`CREATE ROLE selqiro_listing_contact_writer_v1 NOLOGIN;
  CREATE SCHEMA extensions;
  DROP TABLE offer_location_private.horse_locations;
  ALTER TABLE offer_location_private.command_locations ADD CONSTRAINT command_locations_offer_kind_check CHECK(offer_kind IN ('listing','service','job'));
  ALTER TABLE offer_location_private.command_locations ADD CONSTRAINT command_locations_user_id_offer_kind_request_key_key UNIQUE(user_id,offer_kind,request_key);
  CREATE TABLE profile_location_private.selections(selection_id uuid PRIMARY KEY,user_id uuid,identity_id uuid,location jsonb,expires_at timestamptz);
  CREATE TABLE horse_publication_private.commands(attempt_id uuid PRIMARY KEY,state text,actor_user_id uuid,identity_id uuid,request_key uuid,horse_offer_id uuid,publication_event_id uuid,proposed_content jsonb);
  ALTER TABLE public.horse_offers ADD COLUMN market_country_code text DEFAULT 'EE',ADD COLUMN horse_location_country_code text DEFAULT 'EE',
   ADD COLUMN region text,ADD COLUMN horse_lat double precision,ADD COLUMN horse_lng double precision,ADD COLUMN current_publication_event_id uuid;
 `);
 for(const name of ['public.get_my_offer_location_binding_v1','offer_location_private.resolve_location','offer_location_private.bind_location'])
  await db.exec(declaration('supabase/releases/offer-location-v1/01_common.sql',name));
 await db.exec(`REVOKE ALL ON FUNCTION public.get_my_offer_location_binding_v1(uuid,uuid,text,uuid),
  offer_location_private.resolve_location(uuid,uuid,text,uuid,jsonb,jsonb),offer_location_private.bind_location(uuid,uuid,text,uuid,jsonb)
  FROM PUBLIC,anon,authenticated,service_role;
  GRANT EXECUTE ON FUNCTION public.get_my_offer_location_binding_v1(uuid,uuid,text,uuid) TO authenticated;`);
}
export const allModules=['00_core.sql','01_centers.sql','02_horse_location.sql','03_projection.sql','04_readers.sql','05_search.sql'];
export async function installModules(db){for(const name of allModules)await db.exec(read('supabase/releases/discovery-location-v1/'+name));}
