import crypto from 'node:crypto';
export const U=n=>`60000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
export const at=minutes=>new Date(Date.now()-minutes*60000).toISOString();
export async function account(db,user,identity,name){
 await db.query('INSERT INTO auth.users(id,created_at) VALUES($1,now())',[user]);
 await db.query('INSERT INTO public.profiles(id) VALUES($1)',[user]);
 await db.query('INSERT INTO account_lifecycle_private.account_states(account_user_id) VALUES($1)',[user]);
 await db.query("INSERT INTO public.identities(id,type,user_id,display_name) VALUES($1,'private',$2,$3)",[identity,user,name]);
 await db.query("INSERT INTO public.identity_profiles(identity_id,slug,display_name,created_by_user_id) VALUES($1,$2,$3,$4)",[identity,'news-'+identity,name,user]);
 await db.query('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[identity,user]);
}
export async function source(db,{id,identity,time=at(10),status='published',description='Public service text',images=0}){
 await db.query(`INSERT INTO public.services(id,identity_id,status,created_at,updated_at,published_at,title,description,category,price_type,price_amount,currency,country,city,location)
 VALUES($1,$2,$3,$4::timestamptz-interval '20 days',$4,$4,'Service '||$1::uuid::text,$5,'vehicle_machinery','hourly',25.50,'EUR','EE','Türi','Türi area')`,[id,identity,status,time,description]);
 for(let n=0;n<images;n++)await db.query(`INSERT INTO public.service_images(id,identity_id,service_id,sort_order,is_primary,created_at,original_url)
 VALUES($1,$2,$3,$4,$5,now(),$6)`,[crypto.randomUUID(),identity,id,n,n===0,'/api/v2/service-media/'+id+'/'+n]);
}
// Accepted writer's final receipt/head/command transition, constructed locally.
// This executes the actual canonical finality/card predicates; writer RPC and
// Storage state machine are retained dependencies, not simulated authority.
export async function finalize(db,{id,identity,owner,actor=owner,finish=true}){
 const attempt=crypto.randomUUID(),event=crypto.randomUUID();
 await db.query("INSERT INTO service_publication_private.commands(attempt_id,service_id,actor_user_id,identity_id,state) VALUES($1,$2,$3,$4,'prepared')",[attempt,id,actor,identity]);
 await db.query(`INSERT INTO service_publication_private.events(id,service_id,identity_id,actor_user_id,submission_key,decision,content_snapshot,content_hash)
 SELECT $1,$2,$3,$4,$5,'published',s,encode(sha256(convert_to(s::text,'UTF8')),'hex') FROM (SELECT service_publication_private.content_snapshot($2) s) q`,[event,id,identity,actor,attempt]);
 await db.query('INSERT INTO service_publication_private.heads(service_id,event_id) VALUES($1,$2) ON CONFLICT(service_id) DO UPDATE SET event_id=excluded.event_id',[id,event]);
 if(finish)await db.query("UPDATE service_publication_private.commands SET state='published',publication_event_id=$1 WHERE attempt_id=$2",[event,attempt]);
 return {attempt,event};
}
export async function publish(db,options,{transaction=true}={}){
 if(transaction)await db.query('BEGIN');
 try{await source(db,options);const receipt=await finalize(db,options);if(transaction)await db.query('COMMIT');return receipt;}
 catch(error){if(transaction)await db.query('ROLLBACK');throw error;}
}
