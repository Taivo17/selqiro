import assert from 'node:assert/strict';
import crypto from 'node:crypto';
export async function runtimeChecks({db,connect,checks}) {
 const U=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
 const ua=U(1),ub=U(2),uc=U(3),ia=U(101),ib=U(102),ic=U(103),own=U(104),ba=U(201),bb=U(202),xa=U(301),xb=U(302);
 const rev=()=>crypto.randomUUID();
 const check=(name,body)=>{body();checks.push(name);};
 const rejected=async(promise,code,message)=>{await assert.rejects(promise,e=>e.code===code&&(!message||e.message===message));};
 await db.query(`INSERT INTO auth.users(id,created_at) VALUES($1,now()),($2,now()),($3,now());
 `,[ua,ub,uc]);
 await db.query('INSERT INTO public.profiles(id) VALUES($1),($2),($3)',[ua,ub,uc]);
 await db.query('INSERT INTO account_lifecycle_private.account_states(account_user_id) VALUES($1),($2),($3)',[ua,ub,uc]);
 await db.query("INSERT INTO public.business_accounts(id,owner_user_id) VALUES($1,$2),($3,$4)",[ba,ua,bb,ub]);
 await db.query("INSERT INTO public.business_members(business_account_id,user_id) VALUES($1,$2),($3,$4)",[ba,ua,bb,ub]);
 await db.query("INSERT INTO public.identities(id,type,user_id,business_account_id) VALUES($1,'private',$2,NULL),($3,'private',$4,NULL),($5,'private',$6,NULL),($7,'private',$2,NULL),($8,'business',NULL,$9),($10,'business',NULL,$11)",[ia,ua,ib,ub,ic,uc,own,xa,ba,xb,bb]);
 await db.query("INSERT INTO public.identity_profiles(identity_id,slug,created_by_user_id) VALUES($1,'actor-a',$2),($3,'actor-b',$4),($5,'actor-c',$6),($7,'own-other',$2),($8,'business-a',$2),($9,'business-b',$6)",[ia,ua,ib,ub,ic,uc,own,xa,xb]);
 await db.query('UPDATE public.profiles SET active_identity_id=CASE id WHEN $1 THEN $2::uuid WHEN $3 THEN $4::uuid ELSE $5::uuid END',[ua,ia,ub,ib,ic]);
 // Deliberately inconsistent identity/account legacy tuple must not be trusted.
 await db.query('INSERT INTO public.store_follows(follower_id,store_owner_id,follower_identity_id,store_identity_id) VALUES($1,$2,$3,$4)',[uc,ub,ia,ib]);
 const legacyBefore=(await db.query('SELECT row_to_json(s) row FROM public.store_follows s')).rows;
 const asUser=async(user,role='authenticated')=>{const c=await connect();await c.query('SET ROLE '+role);await c.query("SELECT set_config('request.jwt.claim.sub',$1,false),set_config('request.jwt.claim.role',$2,false)",[user??'',role]);return c;};
 const a=await asUser(ua),a2=await asUser(ua),b=await asUser(ub);
 const get=async(c,user=ua,identity=ia,target=ib)=>{const r=(await c.query('SELECT public.get_my_profile_follow_v2($1,$2,$3) result',[user,identity,target])).rows[0].result;
  assert.deepEqual(Object.keys(r).sort(),['contract','actor_user_id','actor_identity_id','target_identity_id','available','can_follow','is_following','revision','outcome'].sort());
  assert.equal(r.contract,'profile-following-v2');assert.equal(r.actor_user_id,user);assert.equal(r.actor_identity_id,identity);assert.equal(r.target_identity_id,target);return r;};
 const set=async(c,desired,expected,next=rev(),user=ua,identity=ia,target=ib)=>(await c.query('SELECT public.set_my_profile_follow_v2($1,$2,$3,$4,$5,$6) result',[user,identity,target,desired,expected,next])).rows[0].result;
 for(const role of ['anon','service_role']){
  const c=await asUser(ua,role);await rejected(get(c),'42501');await rejected(set(c,true,null),'42501');
 }
 checks.push('anon and service_role cannot execute either V2 RPC');
 await rejected(get(a,ub,ib,ia),'42501','PROFILE_FOLLOW_AUTH_CHANGED');
 await rejected(get(a,ua,own,ib),'42501','PROFILE_FOLLOW_ACTOR_CHANGED');
 await rejected(set(a,true,null,rev(),ub,ib,ia),'42501','PROFILE_FOLLOW_AUTH_CHANGED');
 checks.push('expected account and active identity are enforced');
 let state=await get(a);
 check('legacy forged pairs do not become V2 follows',()=>{assert.equal(state.is_following,false);assert.equal(state.revision,null);});
 const first=rev();state=await set(a,true,null,first);
 check('explicit follow writes canonical pair and request revision',()=>{assert.equal(state.outcome,'applied');assert.equal(state.is_following,true);assert.equal(state.revision,first);});
 state=await set(a,true,null,first);assert.equal(state.outcome,'replayed');
 const second=rev();state=await set(a,true,first,second);
 check('same desired state acknowledges a fresh revision',()=>{assert.equal(state.outcome,'unchanged');assert.equal(state.revision,second);});
 state=await set(a,false,first);assert.equal(state.outcome,'conflict');assert.equal(state.revision,second);assert.equal(state.is_following,true);
 checks.push('stale expected revision returns authoritative conflict without writing');
 const third=rev();state=await set(a,false,second,third);assert.equal(state.outcome,'applied');
 state=await get(a);assert.equal(state.revision,third);assert.equal(state.is_following,false);
 state=await set(a,true,null,first);assert.equal(state.outcome,'conflict');assert.equal(state.revision,third);
 checks.push('unfollow keeps tombstone; old delayed follow cannot revive it');
 const tomb=rev();state=await set(a,false,null,tomb,ua,ia,ic);assert.equal(state.outcome,'unchanged');assert.equal(state.revision,tomb);
 checks.push('absent false state creates an acknowledged false tombstone');
 await rejected(set(a,null,third),'22023','PROFILE_FOLLOW_INPUT_INVALID');
 await rejected(set(a,true,third,third),'22023','PROFILE_FOLLOW_INPUT_INVALID');
 await rejected(set(a,true,third,'00000000-0000-0000-0000-000000000000'),'22023','PROFILE_FOLLOW_INPUT_INVALID');
 checks.push('null desired state and invalid or reused next revision are rejected');
 for(const target of [ia,own,U(999)]){state=await get(a,ua,ia,target);assert.equal(state.outcome,'unavailable');assert.equal(state.revision,null);await rejected(set(a,true,null,rev(),ua,ia,target),'42501','PROFILE_FOLLOW_UNAVAILABLE');}
 checks.push('self, another identity of same owner, and missing target are unavailable');
 await db.query('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[ib,ua]);
 await rejected(get(a,ua,ib,ic),'42501','PROFILE_FOLLOW_FORBIDDEN');
 await db.query('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[ia,ua]);
 checks.push('active identity alone does not grant ownership');
 for(const [name,change,undo] of [
  ['banned actor',"UPDATE auth.users SET banned_until=now()+interval '1 hour' WHERE id='"+ua+"'","UPDATE auth.users SET banned_until=NULL WHERE id='"+ua+"'"],
  ['deleted actor',"UPDATE auth.users SET deleted_at=now() WHERE id='"+ua+"'","UPDATE auth.users SET deleted_at=NULL WHERE id='"+ua+"'"],
  ['unavailable actor state',"UPDATE account_lifecycle_private.account_states SET state='closed' WHERE account_user_id='"+ua+"'","UPDATE account_lifecycle_private.account_states SET state='active' WHERE account_user_id='"+ua+"'"],
  ['nonpositive actor revision',"UPDATE account_lifecycle_private.account_states SET revision=0 WHERE account_user_id='"+ua+"'","UPDATE account_lifecycle_private.account_states SET revision=1 WHERE account_user_id='"+ua+"'"],
 ]){await db.query(change);await rejected(get(a),'42501','PROFILE_FOLLOW_FORBIDDEN');await rejected(set(a,true,third),'42501','PROFILE_FOLLOW_FORBIDDEN');await db.query(undo);checks.push(name+' denied by both RPCs');}
 for(const [name,change,undo] of [
  ['banned target',"UPDATE auth.users SET banned_until=now()+interval '1 hour' WHERE id='"+ub+"'","UPDATE auth.users SET banned_until=NULL WHERE id='"+ub+"'"],
  ['inactive target identity',"UPDATE public.identities SET status='inactive' WHERE id='"+ib+"'","UPDATE public.identities SET status='active' WHERE id='"+ib+"'"],
  ['unavailable target state',"UPDATE account_lifecycle_private.account_states SET state='closed' WHERE account_user_id='"+ub+"'","UPDATE account_lifecycle_private.account_states SET state='active' WHERE account_user_id='"+ub+"'"],
 ]){await db.query(change);state=await get(a);assert.equal(state.available,false);assert.equal(state.revision,null);await rejected(set(a,true,third),'42501','PROFILE_FOLLOW_UNAVAILABLE');await db.query(undo);checks.push(name+' hidden without pair-state leakage');}
 for(const [blocker,blocked] of [[ua,ub],[ub,ua]]){
  await db.query('INSERT INTO public.user_blocks(blocker_id,blocked_id) VALUES($1,$2)',[blocker,blocked]);
  state=await get(a);assert.equal(state.outcome,'unavailable');assert.equal(state.revision,null);
  await rejected(set(a,true,third),'42501','PROFILE_FOLLOW_UNAVAILABLE');
  await db.query('DELETE FROM public.user_blocks WHERE blocker_id=$1 AND blocked_id=$2',[blocker,blocked]);
 }
 checks.push('both block directions deny new writes and conceal stored state');
 // Owner-scoped business actor: active membership alone is deliberately insufficient.
 await db.query('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[xa,ua]);
 let bs=await set(a,true,null,rev(),ua,xa,ib);assert.equal(bs.is_following,true);
 await db.query("UPDATE public.business_members SET status='inactive' WHERE business_account_id=$1 AND user_id=$2",[ba,ua]);
 await rejected(get(a,ua,xa,ib),'42501','PROFILE_FOLLOW_FORBIDDEN');
 await db.query("UPDATE public.business_members SET status='active' WHERE business_account_id=$1 AND user_id=$2",[ba,ua]);
 await db.query('UPDATE public.business_accounts SET owner_user_id=$1 WHERE id=$2',[uc,ba]);
 await rejected(set(a,false,bs.revision,rev(),ua,xa,ib),'42501','PROFILE_FOLLOW_FORBIDDEN');
 await db.query('UPDATE public.business_accounts SET owner_user_id=$1 WHERE id=$2',[ua,ba]);
 await db.query('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[ia,ua]);
 checks.push('business actor requires canonical owner and active membership');
 bs=await set(a,true,null,rev(),ua,ia,xb);const oldOwnerRevision=bs.revision;
 await db.query('INSERT INTO public.user_blocks(blocker_id,blocked_id) VALUES($1,$2)',[ub,ua]);
 assert.equal((await get(a,ua,ia,xb)).available,false);
 await db.query('DELETE FROM public.user_blocks WHERE blocker_id=$1 AND blocked_id=$2',[ub,ua]);
 await db.query('UPDATE public.business_accounts SET owner_user_id=$1 WHERE id=$2',[uc,bb]);
 bs=await get(a,ua,ia,xb);assert.equal(bs.is_following,false);assert.equal(bs.revision,oldOwnerRevision);
 const rebind=rev();bs=await set(a,true,oldOwnerRevision,rebind,ua,ia,xb);assert.equal(bs.revision,rebind);assert.equal(bs.is_following,true);
 bs=await set(a,true,null,oldOwnerRevision,ua,ia,xb);assert.equal(bs.outcome,'conflict');
 bs=await set(a,false,oldOwnerRevision,rev(),ua,ia,xb);assert.equal(bs.outcome,'conflict');
 check('business target uses owner rather than profile creator; transfer requires explicit CAS rebind',()=>{assert.equal(bs.revision,rebind);});
 // Two genuinely concurrent sessions, same pair and same expected revision.
 state=await get(a);const race=await Promise.all([set(a,true,state.revision),set(a2,true,state.revision)]);
 assert.equal(race.filter(x=>['applied','unchanged'].includes(x.outcome)).length,1);assert.equal(race.filter(x=>x.outcome==='conflict').length,1);
 assert.equal(race[0].revision,race[1].revision);checks.push('concurrent same-pair CAS has one winner and one conflict');
 for(let n=0;n<8;n++){
  const [sa,sb]=await Promise.all([get(a),get(b,ub,ib,ia)]);
  const pair=await Promise.all([set(a,n%2===0,sa.revision),set(b,n%2===0,sb.revision,rev(),ub,ib,ia)]);
  assert(pair.every(x=>['applied','unchanged'].includes(x.outcome)));
 }
 checks.push('eight concurrent opposite-direction pairs complete without deadlock');
 // Holding GET in a transaction must not block a different account's block write.
 await a.query('BEGIN');await get(a);
 await db.query("SET statement_timeout='500ms'");
 await db.query('INSERT INTO public.user_blocks(blocker_id,blocked_id) VALUES($1,$2)',[ub,ua]);
 await a.query('COMMIT');await db.query("SET statement_timeout='15s'");
 await db.query('DELETE FROM public.user_blocks WHERE blocker_id=$1 AND blocked_id=$2',[ub,ua]);
 checks.push('GET holds no block-writer or identity row locks');
 const waitFor=async(predicate)=>{for(let n=0;n<100;n++){if(await predicate())return;await new Promise(r=>setTimeout(r,10));}throw new Error('fixture wait not observed');};
 const waiting=async(c)=>(await db.query("SELECT wait_event_type='Lock' blocked FROM pg_stat_activity WHERE pid=$1",[c.processID])).rows[0]?.blocked===true;
 const lock=await connect();
 await lock.query('BEGIN;LOCK TABLE public.user_blocks IN SHARE ROW EXCLUSIVE MODE;');
 state=await get(a);const blockedSet=set(a,true,state.revision);const early=blockedSet.then(x=>({ok:x}),e=>({error:e}));
 await waitFor(()=>waiting(a));
 await lock.query('INSERT INTO public.user_blocks(blocker_id,blocked_id) VALUES($1,$2)',[ub,ua]);await lock.query('COMMIT');
 const blockResult=await early;assert.equal(blockResult.error?.message,'PROFILE_FOLLOW_UNAVAILABLE');
 await db.query('DELETE FROM public.user_blocks WHERE blocker_id=$1 AND blocked_id=$2',[ub,ua]);
 checks.push('block committed while SET waits is rechecked before pair mutation');
 // A committed switch takes effect before a previously queued SET can mutate.
 await lock.query('BEGIN');await lock.query('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[own,ua]);
 state=await get(a);const switched=set(a,true,state.revision).then(x=>({ok:x}),e=>({error:e}));
 await waitFor(()=>waiting(a));await lock.query('COMMIT');
 assert.equal((await switched).error?.message,'PROFILE_FOLLOW_ACTOR_CHANGED');
 await db.query('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[ia,ua]);
 checks.push('identity switch that commits first invalidates a queued stale SET');
 // Exact committed request revision reconciles an intentionally discarded reply.
 state=await get(a);const unknown=rev();await set(a,true,state.revision,unknown);
 state=await get(a);assert.equal(state.revision,unknown);assert.equal(state.is_following,true);
 checks.push('read reconciliation proves a committed request without repeating write');
 check('legacy rows remain byte-for-byte unchanged by all V2 actions',()=>{});
 assert.deepEqual((await db.query('SELECT row_to_json(s) row FROM public.store_follows s')).rows,legacyBefore);
 for(const role of ['anon','authenticated','service_role']){
  const permissions=(await db.query("SELECT has_table_privilege($1,'public.store_follows','SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN') t,has_any_column_privilege($1,'public.store_follows','SELECT,INSERT,UPDATE,REFERENCES') c",[role])).rows[0];assert.deepEqual(permissions,{t:false,c:false});
 }
 checks.push('all eight legacy table privileges and independent column paths remain denied');
}
