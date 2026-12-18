// Isolated native PostgreSQL only. Retained discovery uses its documented
// publication/media witnesses; management authorization and mutations are real SQL.
import fs from 'node:fs';
import path from 'node:path';
import {prepareReleaseFixture} from '../featured-management-release/build-release.mjs';
import {root,ids,uid,listing,service,job} from '../discovery-location-v1/fixture.mjs';
export {ids,uid,listing,service,job};
export {createNativeDatabase} from '../featured-discovery-v1/native-runtime.mjs';
export const source=file=>fs.readFileSync(path.join(root,file),'utf8');
export const managementSource='supabase/releases/featured-management-v1/00_management.sql';
export const BUSINESS='c2222222-2222-4222-8222-222222222222';
export const HORSE='e1111111-1111-4111-8111-000000000001';
export async function setup(db,{installManagement=true,seed=true}={}){
 await prepareReleaseFixture(db);
 // Unlike the retained discovery witness, management tests execute canonical
 // Auth/account availability as well as the actual account row-lock fence.
 await db.exec('DROP FUNCTION account_lifecycle_private.account_is_available(uuid);');
 await db.exec(source('supabase/releases/account-public-profile-fence-v1/account-availability.sql'));
 if(installManagement)await db.exec(source(managementSource));
 if(!seed)return;
 for(const user of [ids.owner,ids.businessOwner,ids.otherOwner,ids.viewer]){
  await db.query('INSERT INTO auth.users(id,created_at) VALUES($1,statement_timestamp())',[user]);
  await db.query("INSERT INTO account_lifecycle_private.account_states VALUES($1,'active',1)",[user]);
 }
 await db.query('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[ids.private,ids.owner]);
 await db.query('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[ids.other,ids.otherOwner]);
 await db.query('INSERT INTO public.profiles(id,active_identity_id) VALUES($1,$2)',[ids.businessOwner,ids.business]);
 await db.query('INSERT INTO public.admin_users VALUES($1,true),($2,true),($3,false)',[ids.owner,ids.businessOwner,ids.otherOwner]);
 await db.query("INSERT INTO public.business_members VALUES($1,$2,'active'),($1,$3,'active')",[BUSINESS,ids.owner,ids.businessOwner]);
 await listing(db,1);await listing(db,2,{identity:ids.other,user:ids.otherOwner});await listing(db,3,{status:'paused'});
 await listing(db,4,{identity:ids.business,country:'Soome'});await listing(db,5,{identity:ids.avatar});
 await service(db,10);await job(db,20);await job(db,21,{workplace:'remote'});
 await db.query(`INSERT INTO public.horse_offers(id,identity_id,created_by_user_id,created_at,published_at,title,description,offer_type,
  details,city,fixture_public,fixture_price) VALUES($1,$2,$3,statement_timestamp(),statement_timestamp(),'Synthetic horse','Fixture only',
  'sale','{}','Türi',true,'{"kind":"fixed","amount":"100","currency":"EUR"}')`,[HORSE,ids.private,ids.owner]);
 await db.exec('REVOKE ALL ON ALL TABLES IN SCHEMA public,auth,account_lifecycle_private FROM PUBLIC,anon,authenticated,service_role;');
}
export async function invoke(db,name,args,{role='service_role',readOnly=false,client=db}={}){
 await client.query('BEGIN ISOLATION LEVEL READ COMMITTED'+(readOnly?' READ ONLY':''));
 try{
  await client.query('SET LOCAL ROLE '+role);
  await client.query("SELECT set_config('fixture.role',$1,true),set_config('fixture.actor','',true)",[role]);
  const value=(await client.query('SELECT public.'+name+'('+args.map((_,n)=>'$'+(n+1)).join(',')+') value',args.map(value=>value&&typeof value==='object'?JSON.stringify(value):value))).rows[0].value;
  await client.query('COMMIT');return value;
 }catch(error){await client.query('ROLLBACK');throw error;}
}
export const status=(db,offers=[],options={})=>invoke(db,'get_my_featured_management_v1',[options.user??ids.owner,options.identity??ids.private,offers],{readOnly:true,...options});
export const mutate=(db,command,options={})=>invoke(db,'manage_my_featured_test_v1',[options.user??ids.owner,options.identity??ids.private,command],options);
export const operation=(db,command,options={})=>invoke(db,'get_my_featured_test_operation_v1',[options.user??ids.owner,options.identity??ids.private,command],{readOnly:true,...options});
