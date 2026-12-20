import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {createNativeDatabase,setup,ids,U,fields,draft,invoke,save,get,location} from './fixture.mjs';
const rejected=(promise,message)=>assert.rejects(promise,error=>error.message===message);

test('native private drafts bind ownership, location and compare-and-swap revisions',async t=>{
 const db=await createNativeDatabase();let revision=null;let current;
 const persist=async value=>{const next=crypto.randomUUID();const result=await save(db,revision,next,value);
  assert.equal(result.outcome,'applied');revision=next;current=result.record;return result;};
 try{
  await setup(db,{install:true});
  await t.test('service role plus verified Auth role is required; private tables remain unavailable',async()=>{
   assert.deepEqual(await get(db),{record:null});
   for(const role of ['anon','authenticated']){
    await assert.rejects(get(db,{role,jwtRole:'service_role'}),error=>error.code==='42501');
    await db.query('BEGIN');await db.query('SET LOCAL ROLE '+role);
    await assert.rejects(db.query('SELECT * FROM advertising_drafts_private.drafts'),error=>error.code==='42501');await db.query('ROLLBACK');
   }
   await rejected(get(db,{jwtRole:'authenticated'}),'AD_DRAFT_SERVICE_REQUIRED');
   await rejected(get(db,{role:'postgres',jwtRole:'service_role'}),'AD_DRAFT_SERVICE_REQUIRED');
   await db.query('BEGIN');await db.query('SET LOCAL ROLE service_role');
   await assert.rejects(db.query('SELECT * FROM advertising_drafts_private.assets'),error=>error.code==='42501');await db.query('ROLLBACK');
  });
  await t.test('foreign identities, stale active profile, inactive account and business membership are rejected',async()=>{
   await rejected(get(db,{identity:ids.otherIdentity}),'PROFILE_EDITOR_ACTOR_CHANGED');
   await db.query('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[ids.otherIdentity,ids.user]);
   await rejected(get(db,{identity:ids.otherIdentity}),'PROFILE_EDITOR_FORBIDDEN');
   await db.query('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[ids.identity,ids.user]);
   for(const [change,restore] of [
    ["UPDATE auth.users SET banned_until=now()+interval '1 hour' WHERE id=$1","UPDATE auth.users SET banned_until=NULL WHERE id=$1"],
    ["UPDATE auth.users SET deleted_at=now() WHERE id=$1","UPDATE auth.users SET deleted_at=NULL WHERE id=$1"],
    ["UPDATE account_lifecycle_private.account_states SET state='scheduled' WHERE account_user_id=$1","UPDATE account_lifecycle_private.account_states SET state='active' WHERE account_user_id=$1"]]){
    await db.query(change,[ids.user]);await rejected(get(db),'PROFILE_EDITOR_FORBIDDEN');await db.query(restore,[ids.user]);
   }
   assert.deepEqual(await get(db,{user:ids.businessUser,identity:ids.businessIdentity}),{record:null});
   await db.query("UPDATE public.business_members SET status='inactive' WHERE user_id=$1",[ids.businessUser]);
   await rejected(get(db,{user:ids.businessUser,identity:ids.businessIdentity}),'PROFILE_EDITOR_FORBIDDEN');
   await db.query("UPDATE public.business_members SET status='active' WHERE user_id=$1",[ids.businessUser]);
   await db.query('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[ids.businessIdentity,ids.memberUser]);
   await rejected(get(db,{user:ids.memberUser,identity:ids.businessIdentity}),'PROFILE_EDITOR_FORBIDDEN');
  });
  await t.test('first save and reload retain exact fields and timestamp; same command replays without another operation',async()=>{
   const next=crypto.randomUUID(),value=draft();const first=await save(db,null,next,value);
   assert.equal(first.outcome,'applied');assert.equal(first.record.revision,next);
   assert.deepEqual(first.record.draft,{draftId:value.draftId,contentRevision:value.contentRevision,fields:value.fields,photo:null});
   assert(Number.isSafeInteger(first.record.savedAt));
   const again=await save(db,null,next,value);assert.equal(again.outcome,'replayed');assert.deepEqual(again.record,first.record);
   assert.deepEqual((await get(db)).record,first.record);
   assert.equal((await db.query('SELECT count(*)::int n FROM advertising_drafts_private.operations')).rows[0].n,1);
   await rejected(save(db,null,next,draft()),'AD_DRAFT_CONFLICT');revision=next;current=first.record;
  });
  await t.test('two concurrent browsers cannot overwrite each other; changed old operation stays a conflict',async()=>{
   const base=revision,ca=await db.connect(),cb=await db.connect();
   const commands=[{next:crypto.randomUUID(),value:draft({fields:fields({headline:'Browser A'})}),client:ca},
    {next:crypto.randomUUID(),value:draft({fields:fields({headline:'Browser B'})}),client:cb}];
   const results=await Promise.all(commands.map(c=>save(db,base,c.next,c.value,{client:c.client})));
   assert.deepEqual(results.map(r=>r.outcome).sort(),['applied','conflict']);
   const win=results.findIndex(r=>r.outcome==='applied');revision=commands[win].next;current=results[win].record;
   assert.deepEqual(results[1-win].record,current);assert.deepEqual((await get(db)).record,current);
   assert.equal((await save(db,base,commands[win].next,commands[win].value)).outcome,'replayed');
  });
  await t.test('valid local 10/25/50 km targets store the canonical city snapshot',async()=>{
   for(const radiusKm of ['10','25','50']){
    await persist(draft({fields:fields({scope:'local',centerId:ids.city,radiusKm})}));
    assert.deepEqual((await db.query('SELECT location FROM advertising_drafts_private.drafts WHERE user_id=$1',[ids.user])).rows[0].location,location());
   }
   await persist(draft({fields:fields({scope:'local',centerId:'',countryCode:''})}));
   assert.equal((await db.query('SELECT location FROM advertising_drafts_private.drafts WHERE user_id=$1',[ids.user])).rows[0].location,null);
  });
  await t.test('missing, regional, cross-country and arbitrary targets or more than 50 km fail without a revision change',async()=>{
   for(const patch of [{scope:'local',centerId:U(399)},{scope:'local',centerId:ids.county},
    {scope:'local',centerId:ids.foreignCity},{scope:'local',centerId:ids.city,countryCode:'FI'},
    {scope:'country',centerId:ids.city},{radiusKm:'51'},{radiusKm:'100'},{scope:'global'},{countryCode:'XX'}]){
    await rejected(save(db,revision,crypto.randomUUID(),draft({fields:fields(patch)})),'AD_DRAFT_INPUT_INVALID');
   }
   const forged=JSON.parse(fields({scope:'local',centerId:ids.city}));forged.fields.latitude='58';
   await rejected(save(db,revision,crypto.randomUUID(),draft({fields:JSON.stringify(forged)})),'AD_DRAFT_INPUT_INVALID');
   assert.equal((await get(db)).record.revision,revision);
  });
  await t.test('exact field structure and Unicode limits agree with the shared browser contract',async()=>{
   await persist(draft({fields:fields({headline:'🌳'.repeat(40)})}));
   for(const value of [draft({fields:fields({headline:'🌳'.repeat(41)})}),draft({extra:true}),
    draft({contentRevision:U(0).replace('-4000-','-0000-')}),draft({fields:'{}'}),
    draft({fields:JSON.stringify({version:1,fields:{}})})]){
    await rejected(save(db,revision,crypto.randomUUID(),value),'AD_DRAFT_INPUT_INVALID');
   }
   assert.equal((await get(db)).record.revision,revision);
  });
  await t.test('delete is a versioned tombstone; stale save and old command IDs cannot revive a deleted draft',async()=>{
   const before=revision,oldValue=draft(),oldCommand=crypto.randomUUID();await save(db,before,oldCommand,oldValue);revision=oldCommand;
   await persist(null);assert.equal(current.draft,null);assert.deepEqual((await get(db)).record,current);
   assert.equal((await save(db,before,oldCommand,oldValue)).outcome,'conflict');
   await rejected(save(db,revision,oldCommand,draft()),'AD_DRAFT_CONFLICT');
   assert.equal((await save(db,null,crypto.randomUUID(),draft())).outcome,'conflict');
   const next=draft({draftId:U(402)});await persist(next);assert.equal(current.draft.draftId,U(402));
  });
  await t.test('account availability lock fences a concurrent closure through commit',async()=>{
   const holder=await db.connect();await holder.query('BEGIN');await holder.query('SET LOCAL ROLE service_role');
   await holder.query("SELECT set_config('request.jwt.claim.role','service_role',true)");
   await holder.query('SELECT public.get_my_advertising_draft_v1($1,$2)',[ids.user,ids.identity]);
   const closer=await db.connect();await closer.query('BEGIN');await closer.query("SET LOCAL lock_timeout='100ms'");
   await assert.rejects(closer.query("UPDATE account_lifecycle_private.account_states SET state='scheduled' WHERE account_user_id=$1",[ids.user]),error=>error.code==='55P03');
   await closer.query('ROLLBACK');await holder.query('COMMIT');
   await db.query("UPDATE account_lifecycle_private.account_states SET state='scheduled' WHERE account_user_id=$1",[ids.user]);
   await rejected(save(db,revision,crypto.randomUUID(),draft()),'PROFILE_EDITOR_FORBIDDEN');
   await db.query("UPDATE account_lifecycle_private.account_states SET state='active' WHERE account_user_id=$1",[ids.user]);
  });
 }finally{await db.close();}
});
