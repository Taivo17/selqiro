import assert from 'node:assert/strict';
export const U='11111111-1111-4111-8111-111111111111',I='22222222-2222-4222-8222-222222222222';
export const U2='33333333-3333-4333-8333-333333333333',I2='44444444-4444-4444-8444-444444444444';
export const B='55555555-5555-4555-8555-555555555555',BI='66666666-6666-4666-8666-666666666666';
export const B2='77777777-7777-4777-8777-777777777777',BI2='88888888-8888-4888-8888-888888888888';
export const zero='00000000-0000-0000-0000-000000000000';
export const place=extra=>({country_code:'EE',country_name:'Estonia',place_name:'Valga',region_name:'Valgamaa',latitude:0,longitude:0,
 precision:'locality',source:'geoapify',source_id:'synthetic:valga',source_kind:'city',...extra});
export const point=extra=>({country_code:'EE',address_text:'Synthetic business street 12',formatted_address:'Synthetic business street 12, Valga, Estonia',
 latitude:0,longitude:0,source:'geoapify',source_id:'synthetic:business-building',source_kind:'building',...extra});
export const patch=s=>Object.fromEntries(['display_name','bio','website_url','country','city','address_text','location_visibility'].map(k=>[k,s.profile[k]]));
export const publicPoint=p=>Object.fromEntries(['country_code','address_text','formatted_address','latitude','longitude'].map(k=>[k,p[k]]));
export function support(db,record){
 let n=0;const q=(text,args=[])=>db.query(text,args);
 const result=async(text,args=[])=>(await q(text,args)).rows[0].result;
 const reject=async(fn,code,message)=>assert.rejects(fn,e=>{assert.equal(e.code,code);if(message)assert.equal(e.message,message);return true;});
 async function role(name,uid,fn){assert(['authenticated','anon','service_role'].includes(name));const sp='actor_'+(++n);
  await q('SAVEPOINT '+sp);
  try{await q('SET LOCAL ROLE '+name);await q("SELECT set_config('request.jwt.claim.sub',$1,true)",[uid??'']);
   const answer=await fn();await q('RESET ROLE');await q('RELEASE SAVEPOINT '+sp);return answer;
  }catch(error){await q('ROLLBACK TO SAVEPOINT '+sp);await q('RELEASE SAVEPOINT '+sp);throw error;}}
 const read=(user=U,id=BI)=>role('authenticated',user,()=>result('SELECT public.get_my_profile_editor_v3($1,$2) result',[user,id]));
 const prepare=(revision,loc=place(),p=point(),user=U,id=BI)=>role('service_role',null,()=>result('SELECT public.prepare_profile_address_point_v1($1,$2,$3,$4,$5) result',[user,id,revision,loc,p]));
 const save=(snapshot,p=patch(snapshot),location={action:'keep'},address={action:'keep'},user=U,id=BI)=>role('authenticated',user,
  ()=>result('SELECT public.save_my_profile_editor_v3($1,$2,$3,$4,$5,$6) result',[user,id,snapshot.profile.revision,p,location,address]));
 const publicRead=(id=BI,name='anon',user=null)=>role(name,user,()=>result('SELECT public.get_public_profile_location_v2($1) result',[id]));
 const coarse=loc=>role('service_role',null,()=>result('SELECT public.prepare_profile_location_v1($1,$2,$3) result',[U,BI,loc]));
 async function seed(){const before=await read(),selected=await prepare(before.profile.revision);return save(before,patch(before),{action:'keep'},{action:'select',selection_id:selected.selection_id});}
 async function scenario(id,fn){await q('BEGIN');try{await fn();await q('ROLLBACK');record(id);}catch(e){await q('ROLLBACK');throw e;}}
 return {q,result,reject,role,read,prepare,save,publicRead,coarse,seed,scenario};
}
