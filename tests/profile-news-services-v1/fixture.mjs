import {fixture as newsFixture,install as installV1,root,read,declaration,provenance} from '../profile-news-v1/fixture.mjs';
export {root,read,provenance};
export const modules=['01-state.sql','02-visibility.sql','03-readers.sql','04-backfill.sql'];
export async function fixture(db){
 await newsFixture(db);
 await db.query(`CREATE SCHEMA service_publication_private;CREATE SCHEMA listing_publication_private;
 CREATE TABLE public.services(id uuid PRIMARY KEY,identity_id uuid,status text,created_at timestamptz,updated_at timestamptz,published_at timestamptz,
  title text,description text,category text,subcategory text,price_type text,price_amount numeric(12,2),currency text,country text,city text,location text,image_url text,sort_order integer DEFAULT 0,edit_revision bigint DEFAULT 1);
 CREATE TABLE public.service_images(id uuid PRIMARY KEY,identity_id uuid,service_id uuid,sort_order integer,is_primary boolean,created_at timestamptz,original_url text,medium_url text,thumb_url text);
 CREATE TABLE service_publication_private.events(id uuid PRIMARY KEY,service_id uuid,identity_id uuid,actor_user_id uuid,submission_key uuid,decision text,content_snapshot jsonb,content_hash text,created_at timestamptz DEFAULT clock_timestamp());
 CREATE TABLE service_publication_private.heads(service_id uuid PRIMARY KEY,event_id uuid);
 CREATE TABLE service_publication_private.commands(attempt_id uuid PRIMARY KEY,service_id uuid,actor_user_id uuid,identity_id uuid,state text,publication_event_id uuid);
 CREATE TABLE service_publication_private.gallery(image_id uuid PRIMARY KEY,service_id uuid,slot_id uuid,attempt_id uuid,ready_id uuid,object_id uuid);
 CREATE TABLE listing_publication_private.web_images(slot_id uuid,attempt_id uuid,state text,ready_id uuid);
 CREATE TABLE listing_publication_private.cleanup(object_id uuid);
 -- Declaration witnesses only: the accepted writer definition is hash-pinned,
 -- not invoked by this incremental News suite.
 CREATE TABLE listing_publication_private.attempts(id uuid);
 CREATE TABLE listing_publication_private.slots(id uuid);
 CREATE TABLE listing_publication_private.objects(id uuid);
 CREATE TABLE owner_content_removal_private.receipts(content_type text,content_id uuid,PRIMARY KEY(content_type,content_id));`);
 for(const name of ['content','image_projection','content_snapshot','has_current_publication'])
  await db.query(declaration('supabase/repairs/20261108_service_publication/02_content.sql','service_publication_private.'+name));
 await db.query(declaration('supabase/repairs/20261108_service_publication/03_commands.sql','public.publish_my_service_v1'));
 await db.query(declaration('supabase/repairs/20261108_service_publication/01_state.sql','service_publication_private.protect_receipt'));
 await db.query(`CREATE TRIGGER service_command_immutable BEFORE UPDATE OR DELETE ON service_publication_private.commands
 FOR EACH ROW EXECUTE FUNCTION service_publication_private.protect_receipt();
 CREATE TRIGGER service_event_immutable BEFORE UPDATE OR DELETE ON service_publication_private.events
 FOR EACH ROW EXECUTE FUNCTION service_publication_private.protect_receipt();`);
 await db.query(read('supabase/repairs/20261111_service_activity/01_state.sql'));
 await db.query(declaration('supabase/repairs/20261108_service_publication/06_reads_status.sql','service_publication_private.public_fields'));
 await db.query(declaration('supabase/releases/account-service-read-fence-v1/visible-to-viewer.sql','service_publication_private.visible_to_viewer'));
 // The old News fixture stubs removal; this suite executes its accepted predicate.
 await db.query(declaration('supabase/releases/owner-content-removal-v1/01-state.sql','owner_content_removal_private.is_removed'));
 await db.query(`REVOKE ALL ON SCHEMA service_publication_private,listing_publication_private FROM PUBLIC,anon,authenticated,service_role;
 REVOKE ALL ON ALL TABLES IN SCHEMA service_publication_private,listing_publication_private FROM PUBLIC,anon,authenticated,service_role;
 REVOKE ALL ON public.services,public.service_images,owner_content_removal_private.receipts FROM PUBLIC,anon,authenticated,service_role;
 REVOKE ALL ON ALL FUNCTIONS IN SCHEMA service_publication_private FROM PUBLIC,anon,authenticated,service_role;`);
 await installV1(db);
}
export async function install(db){for(const name of modules)await db.query(read('supabase/releases/profile-news-services-v1/'+name));}
