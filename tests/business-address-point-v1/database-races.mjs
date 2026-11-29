import assert from 'node:assert/strict';
import {U,U2,BI,BI2,patch,point,place} from './database-support.mjs';

export async function runRaces({db,record,Client,config}){
 const a=new Client({...config,application_name:'address_race_a'}),b=new Client({...config,application_name:'address_race_b'}),c=new Client({...config,application_name:'address_race_independent'});
 const begin=async(conn,user)=>{await conn.query('BEGIN');await conn.query('SET LOCAL ROLE authenticated');await conn.query("SELECT set_config('request.jwt.claim.sub',$1,true)",[user]);};
 const read=async(conn,user,id)=>(await conn.query('SELECT public.get_my_profile_editor_v3($1,$2) result',[user,id])).rows[0].result;
 const save=(conn,s,user,id,name)=>conn.query('SELECT public.save_my_profile_editor_v3($1,$2,$3,$4,$5,$6) result',
  [user,id,s.profile.revision,{...patch(s),display_name:name},{action:'keep'},{action:'keep'}]);
 const waitForBlock=async(waiter,blocker)=>{
  const until=Date.now()+1200;
  while(Date.now()<until){const p=(await db.query('SELECT pg_blocking_pids($1) ids',[waiter])).rows[0].ids;
   if(p.includes(blocker))return p;await new Promise(resolve=>setTimeout(resolve,15));}
  throw new Error('expected_actual_pg_blocking_pids_wait_not_observed');
 };
 try{
  await Promise.all([a.connect(),b.connect(),c.connect()]);
  const apid=(await a.query('SELECT pg_backend_pid() pid')).rows[0].pid,bpid=(await b.query('SELECT pg_backend_pid() pid')).rows[0].pid;
  await begin(a,U);const before=await read(a,U,BI);await save(a,before,U,BI,'First concurrent save');
  await begin(b,U);const blocked=save(b,before,U,BI,'Stale concurrent save').then(value=>({value}),error=>({error}));
  const blockers=await waitForBlock(bpid,apid);
  await begin(c,U2);const independent=await read(c,U2,BI2);await save(c,independent,U2,BI2,'Independent account');await c.query('COMMIT');
  record('independent_account_save_completes_before_first_account_commit',{actual_blockers:blockers});
  await a.query('COMMIT');const second=await blocked;assert.equal(second.error?.code,'40001');assert.equal(second.error?.message,'PROFILE_EDITOR_CONFLICT');await b.query('ROLLBACK');
  record('two_session_same_revision_save_waits_and_stale_writer_conflicts',{actual_blockers:blockers});

  await begin(a,U);const beforeClosure=await read(a,U,BI);
  await b.query('BEGIN');const closing=b.query("UPDATE account_lifecycle_private.account_states SET state='closed' WHERE account_user_id=$1",[U]).then(value=>({value}),error=>({error}));
  const closureBlockers=await waitForBlock(bpid,apid);
  await save(a,beforeClosure,U,BI,'Save already holding active-account lock');await a.query('COMMIT');
  const closed=await closing;assert.equal(closed.error,undefined);await b.query('COMMIT');
  await begin(a,U);await assert.rejects(()=>read(a,U,BI),e=>e.code==='42501'&&e.message==='PROFILE_EDITOR_FORBIDDEN');await a.query('ROLLBACK');
  await b.query('BEGIN');await b.query('SET LOCAL ROLE service_role');
  await assert.rejects(()=>b.query('SELECT public.prepare_profile_address_point_v1($1,$2,$3,$4,$5)',[U,BI,beforeClosure.profile.revision,place(),point()]),e=>e.code==='42501'&&e.message==='PROFILE_EDITOR_FORBIDDEN');
  await b.query('ROLLBACK');
  record('account_state_transition_waits_for_active_owner_operation_and_later_reads_preparation_fail',{actual_blockers:closureBlockers,synthetic_state_transition_only:true});
  await db.query("UPDATE account_lifecycle_private.account_states SET state='active' WHERE account_user_id=$1",[U]);
 }finally{
  for(const connection of [a,b,c]){await connection.query('ROLLBACK').catch(()=>{});await connection.end().catch(()=>{});}
 }
}
