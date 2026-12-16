import {fixture as servicesFixture,install as installServices,root,read,provenance} from '../profile-news-services-v1/fixture.mjs';
import {declaration} from '../profile-news-v1/fixture.mjs';
import {installAvatarFixture} from './avatar-fixture.mjs';
export {root,read,provenance};
export const modules=['01-state.sql','02-visibility.sql','03-readers.sql','04-backfill.sql','05-publisher.sql'];
export async function fixture(db){
 await servicesFixture(db);await installServices(db);
 await installAvatarFixture(db);
 await db.query(read('supabase/repairs/20261116_jobs_public/01_state.sql'));
 await db.query(`ALTER TABLE public.business_accounts ADD COLUMN name text;
  ALTER TABLE public.jobs DROP CONSTRAINT jobs_employment_type_check;
  ALTER TABLE public.jobs ADD CONSTRAINT jobs_employment_type_check CHECK(employment_type IN('permanent','fixed_term','contract','internship','other','task'));
  ALTER TABLE public.jobs DROP CONSTRAINT jobs_salary_period_check;
  ALTER TABLE public.jobs ADD CONSTRAINT jobs_salary_period_check CHECK(salary_period IN('hour','day','week','month','year','task'));
  ALTER TABLE public.jobs ADD CONSTRAINT jobs_task_content_check CHECK((employment_type IS DISTINCT FROM 'task' OR working_time IS NULL) AND (salary_period IS DISTINCT FROM 'task' OR employment_type='task'));
 `);
 for(const [file,name] of [
  ['supabase/repairs/20261116_jobs_public/03_content.sql','jobs_private.content'],
  ['supabase/repairs/20261116_jobs_public/03_content.sql','jobs_private.owner_fields'],
  ['supabase/repairs/20261121_personal_jobs/03_visibility.sql','jobs_private.is_public'],
  ['supabase/repairs/20261121_job_image_read/01_public_fields.sql','jobs_private.public_fields'],
  ['supabase/releases/account-job-read-fence-v1/visible-to-viewer.sql','jobs_private.visible_to_viewer'],
  ['supabase/releases/account-job-write-fence-v1/mutate.sql','jobs_private.mutate'],
  ['supabase/releases/owner-content-removal-v1/04-job.sql','owner_content_removal_private.guard_job'],
 ])await db.query(declaration(file,name));
 await db.query(`CREATE TRIGGER owner_job_removed BEFORE UPDATE OR DELETE ON public.jobs FOR EACH ROW EXECUTE FUNCTION owner_content_removal_private.guard_job();
  CREATE TRIGGER owner_job_request_removed BEFORE INSERT ON jobs_private.requests FOR EACH ROW EXECUTE FUNCTION owner_content_removal_private.guard_job();
  REVOKE ALL ON ALL FUNCTIONS IN SCHEMA jobs_private FROM PUBLIC,anon,authenticated,service_role;
 `);
}
export async function install(db){for(const name of modules)await db.query(read('supabase/releases/profile-news-jobs-v1/'+name));}
