import crypto from 'node:crypto';
export {account} from '../profile-news-services-v1/helpers.mjs';
export const U=n=>`70000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
export const at=minutes=>new Date(Date.now()-minutes*60000).toISOString();
export async function source(db,{id,identity,owner,time=at(10),status='published',description='Public job text',workplace='on_site',employment='permanent',salary=null}){
 await db.query(`INSERT INTO public.jobs(id,identity_id,created_by_user_id,title,description,category,country_code,city,location_label,
  workplace_type,employment_type,working_time,salary_min,salary_max,salary_currency,salary_period,status,edit_revision,created_at,updated_at,published_at,active_until)
 VALUES($1,$2,$3,'Job '||$1::uuid::text,$4,'construction','EE','Türi','Türi area',$5,$6,
  CASE WHEN $6='task' THEN NULL ELSE 'full_time' END,$7,$7,CASE WHEN $7::numeric IS NULL THEN NULL ELSE 'EUR' END,
  CASE WHEN $7::numeric IS NULL THEN NULL WHEN $6='task' THEN 'task' ELSE 'month' END,$8,
  CASE WHEN $8='draft' THEN 1 ELSE 2 END,$9::timestamptz-interval '20 days',$9,
  CASE WHEN $8='draft' THEN NULL ELSE $9::timestamptz END,
  CASE WHEN $8='draft' THEN NULL ELSE greatest($9::timestamptz+interval '1 month',now()+interval '30 days') END)`,[id,identity,owner,description,workplace,employment,salary,status,time]);
}
// Accepted writer's completed publish request, made locally after the source
// update. The actual accepted mutate definition is dependency-pinned; authority,
// policy acceptance and its unrelated writers are retained subsystem boundaries.
export async function finalize(db,{id,identity,owner,actor=owner,key=crypto.randomUUID(),tamper=null}){
 const result=(await db.query(`SELECT jsonb_build_object('schema_version',1,'actor_user_id',$2::uuid,'identity_id',$3::uuid,
  'request_key',$4::uuid,'operation','publish','job',jobs_private.owner_fields(j,$2::uuid)||jsonb_build_object('status','published'),
  'changed',true) result FROM public.jobs j WHERE id=$1`,[id,actor,identity,key])).rows[0].result;
 const request={job_id:id,expected_revision:'1',policy_snapshot:[]};
 if(tamper)tamper({result,request});
 await db.query(`INSERT INTO jobs_private.requests(actor_user_id,request_key,identity_id,operation,request,request_hash,result)
 VALUES($1,$2,$3,'publish',$4::jsonb,sha256(convert_to(jsonb_build_object('identity',$3::uuid,'operation','publish','request',$4::jsonb)::text,'UTF8')),$5::jsonb)`,[actor,key,identity,JSON.stringify(request),JSON.stringify(result)]);
 return {key,actor,result,request};
}
export async function publish(db,options,{transaction=true}={}){
 if(transaction)await db.query('BEGIN');
 try{await source(db,options);const receipt=await finalize(db,options);if(transaction)await db.query('COMMIT');return receipt;}
 catch(error){if(transaction)await db.query('ROLLBACK');throw error;}
}
