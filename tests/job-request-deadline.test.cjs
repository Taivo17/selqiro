'use strict';
// Actual job API, parsers, session and installed Supabase/PostgREST adapter.
// Synthetic HTTP and a controlled clock; no live auth, browser or SQL writes.
const test=require('node:test'),assert=require('node:assert/strict');
const {fixture,reply,page,actor,U,I,J,P,deferred}=require('./helpers/job-owner-read-loader.cjs');
const {job:publicJob}=require('./helpers/jobs-public-loader.cjs');
const tick=()=>new Promise(setImmediate);
const content=publicJob().content;
const policy={documentId:P,version:'v1',contentHash:'a'.repeat(64),accepted:true};
const T='2026-12-08T20:00:00Z',E='2027-01-08T20:00:00Z';
const publishIntent={actor,requestKey:P,operation:'publish',input:{job_id:J,expected_revision:'1',policy_snapshot:[policy]}};
const pending=()=>({version:1,actor,scope:'new',jobId:J,intent:publishIntent,publishNext:null});
const owner=(published=false,value=content)=>({schema_version:1,content_type:'job',actor_user_id:U,identity_id:I,job_id:J,
 edit_revision:published?'2':'1',status:published?'published':'draft',content:value,created_at:T,updated_at:T,
 published_at:published?T:null,active_until:published?E:null,last_confirmed_at:published?T:null});
const mutation=intent=>({schema_version:1,actor_user_id:U,identity_id:I,request_key:intent.requestKey,operation:intent.operation,
 changed:true,job:owner(intent.operation==='publish',intent.operation==='save'?intent.input.content:content)});
const receipt=(intent,found=true)=>({schema_version:1,actor_user_id:U,identity_id:I,request_key:intent.requestKey,found,
 operation:found?intent.operation:null,request:found?intent.input:null,result:found?mutation(intent):null});
function sessionFixture(steps,initial=null){
 const f=fixture(steps),{JobSession}=f.load('src/features/jobs/model/jobSession.ts');
 let saved=structuredClone(initial),allowed=true,serial=0;const abort=new AbortController();
 const session=new JobSession({actor,scope:'new',client:f.api.jobClient,canAct:()=>allowed,signal:()=>abort.signal,
  uuid:()=>`aaaaaaaa-aaaa-4aaa-8aaa-${String(++serial).padStart(12,'0')}`,
  store:{read:()=>saved,write:value=>{saved=structuredClone(value);},clear:()=>{saved=null;}}});
 return{...f,session,abort,get saved(){return saved;},invalidate(){allowed=false;session.suspend();abort.abort();}};
}

test('a nonsettling save ends locally, preserves both keys, and a receipt needs explicit Continue before publishing',async context=>{
 context.mock.timers.enable({apis:['setTimeout']});const held=deferred();let f;
 try{
  f=sessionFixture([()=>held.promise,()=>reply(receipt(f.saved.intent)),()=>reply(mutation(f.saved.intent))]);
  const saving=f.session.submit(content,[policy]);await tick();const original=structuredClone(f.saved);
  assert.equal(f.calls.length,1);assert.equal(f.calls[0].name,'save_my_job_v1');
  context.mock.timers.tick(20000);await saving;
  assert.equal(f.calls[0].signal.aborted,true);assert.equal(f.session.getSnapshot().phase,'uncertain');assert.deepEqual(f.saved,original);
  held.resolve(reply(mutation(original.intent)));await tick();context.mock.timers.tick(60000);await tick();
  assert.equal(f.calls.length,1);assert.equal(f.session.getSnapshot().phase,'uncertain');assert.deepEqual(f.saved,original);
  await f.session.check();assert.equal(f.calls.length,2);assert.equal(f.calls[1].name,'get_my_job_request_v1');
  assert.equal(f.session.getSnapshot().phase,'continue');assert.equal(f.saved.intent.requestKey,original.publishNext.requestKey);
  await f.session.retrySame();assert.equal(f.calls.length,3);assert.equal(f.calls[2].name,'publish_my_job_v1');
  assert.equal(f.calls[2].args.p_request_key,original.publishNext.requestKey);assert.equal(f.session.getSnapshot().phase,'published');
 }finally{held.resolve(reply(null));f?.session.retire();context.mock.timers.reset();}
});

for(const late of ['success','rejection'])test(`a nonsettling publish remains unknown after late ${late} and a matching receipt restores success`,async context=>{
 context.mock.timers.enable({apis:['setTimeout']});const held=deferred();let f;
 try{
  f=sessionFixture([()=>reply(mutation(f.saved.intent)),()=>held.promise,()=>reply(receipt(f.saved.intent))]);
  const saving=f.session.submit(content,[policy]);await tick();assert.equal(f.calls.length,2);const original=structuredClone(f.saved);
  assert.equal(original.intent.operation,'publish');context.mock.timers.tick(20000);await saving;
  assert.equal(f.session.getSnapshot().phase,'uncertain');assert.deepEqual(f.saved,original);
  if(late==='success')held.resolve(reply(mutation(original.intent)));else held.reject(new Error('late transport failure'));
  await tick();context.mock.timers.tick(60000);await tick();
  assert.equal(f.calls.length,2);assert.equal(f.session.getSnapshot().phase,'uncertain');assert.deepEqual(f.saved,original);
  await f.session.check();assert.equal(f.calls.length,3);assert.equal(f.calls[2].name,'get_my_job_request_v1');
  assert.equal(f.calls[2].args.p_request_key,original.intent.requestKey);assert.equal(f.session.getSnapshot().phase,'published');
  assert.equal(f.saved.confirmedPublication.request_key,original.intent.requestKey);
 }finally{held.resolve(reply(null));f?.session.retire();context.mock.timers.reset();}
});

for(const late of ['success','rejection'])test(`receipt timeout releases checking; late ${late} cannot replace a newer check or retry`,async context=>{
 context.mock.timers.enable({apis:['setTimeout']});const held=deferred();let f;
 try{
  f=sessionFixture([()=>held.promise,()=>reply(receipt(publishIntent,false)),()=>reply(mutation(publishIntent))],pending());
  const original=structuredClone(f.saved),checking=f.session.restore();await tick();
  context.mock.timers.tick(20000);await checking;assert.equal(f.calls[0].signal.aborted,true);
  assert.equal(f.session.getSnapshot().phase,'uncertain');assert.equal(f.session.getSnapshot().message,'unknownRead');assert.deepEqual(f.saved,original);
  await f.session.restore();await f.session.retrySame();context.mock.timers.tick(60000);await tick();assert.equal(f.calls.length,1);
  await f.session.check();assert.equal(f.session.getSnapshot().phase,'retryable');assert.equal(f.calls.length,2);
  if(late==='success')held.resolve(reply(receipt(publishIntent)));else held.reject(new Error('late receipt failure'));
  await tick();assert.equal(f.session.getSnapshot().phase,'retryable');assert.deepEqual(f.saved,original);
  assert.ok(f.calls.every(call=>call.name==='get_my_job_request_v1'));
  await f.session.retrySame();assert.equal(f.calls.length,3);assert.equal(f.calls[2].name,'publish_my_job_v1');
  assert.equal(f.calls[2].args.p_request_key,original.intent.requestKey);assert.deepEqual(f.calls[2].args.p_policy_snapshot,original.intent.input.policy_snapshot);
  assert.equal(f.session.getSnapshot().phase,'published');
 }finally{held.resolve(reply(null));f?.session.retire();context.mock.timers.reset();}
});

for(const action of ['write','receipt'])for(const invalidation of ['actor','dispose'])test(`${action}: ${invalidation} cancellation settles a noncooperating transport without clearing its action`,async()=>{
 const held=deferred();const f=sessionFixture([()=>held.promise],action==='receipt'?pending():null);
 const operation=action==='receipt'?f.session.check():f.session.submit(content,[policy]);await tick();const original=structuredClone(f.saved);
 if(invalidation==='actor')f.invalidate();else{f.session.retire();f.abort.abort();}
 await operation;assert.equal(f.calls[0].signal.aborted,true);assert.deepEqual(f.saved,original);
 assert.equal(f.session.getSnapshot().phase,invalidation==='actor'?'uncertain':'retired');
 held.resolve(reply(action==='receipt'?receipt(original.intent):mutation(original.intent)));await tick();
 assert.equal(f.calls.length,1);assert.deepEqual(f.saved,original);assert.equal(f.saved.confirmedPublication,undefined);f.session.retire();
});

test('already-aborted write, receipt, contact and public or owner reads dispatch no RPC',async()=>{
 const f=fixture([]),abort=new AbortController();abort.abort();
 for(const run of [
  ()=>f.api.writeJob(publishIntent,abort.signal),()=>f.api.readJobReceipt(publishIntent,abort.signal),
  ()=>f.api.contactJob({actor,requestKey:P,jobId:J},abort.signal),()=>f.api.getPublicJob(J,abort.signal),
  ()=>f.api.getOwnerJobs(actor,null,abort.signal),
 ])await assert.rejects(run(),error=>error.kind==='forbidden');
 assert.equal(f.calls.length,0);
});

for(const action of ['public read','contact'])test(`${action} also settles at its single-request deadline with no automatic retry`,async context=>{
 context.mock.timers.enable({apis:['setTimeout']});const held=deferred();
 try{
  const f=fixture([()=>held.promise]),signal=new AbortController().signal;
  const operation=action==='public read'?f.api.getPublicJob(J,signal):f.api.contactJob({actor,requestKey:P,jobId:J},signal);
  const checked=assert.rejects(operation,error=>error.kind==='unknown'&&!f.api.isRetryableOwnerJobReadError(error));
  await tick();context.mock.timers.tick(20000);await checked;assert.equal(f.calls[0].signal.aborted,true);
  held.reject(new Error('ignored late failure'));await tick();context.mock.timers.tick(60000);await tick();assert.equal(f.calls.length,1);
 }finally{held.resolve(reply(null));context.mock.timers.reset();}
});

test('owner recovery stops at an unresponsive RPC outer deadline and never starts a second request from that expiry',async context=>{
 context.mock.timers.enable({apis:['setTimeout']});const held=deferred();
 try{
  const f=fixture([()=>held.promise]),abort=new AbortController();let settled=false;
  const operation=f.recover(actor,null,abort.signal,{signal:abort.signal,isCurrent:()=>true});
  const checked=assert.rejects(operation,error=>error.kind==='unknown'&&error.readCode==='timeout'&&!f.api.isRetryableOwnerJobReadError(error)).then(()=>{settled=true;});
  await tick();context.mock.timers.tick(20000);await tick();assert.equal(f.calls[0].signal.aborted,true);assert.equal(settled,false);
  context.mock.timers.tick(20350);await checked;held.resolve(reply(page()));await tick();context.mock.timers.tick(60000);await tick();
  assert.equal(f.calls.length,1);
 }finally{held.resolve(reply(null));context.mock.timers.reset();}
});

test('owner cancellation settles immediately even when its HTTP transport ignores abort',async()=>{
 const held=deferred(),f=fixture([()=>held.promise]),abort=new AbortController();
 const operation=f.api.getOwnerJobs(actor,null,abort.signal),checked=assert.rejects(operation,
  error=>error.kind==='forbidden'&&error.readCode==='cancelled'&&!f.api.isRetryableOwnerJobReadError(error));
 await tick();abort.abort();await checked;assert.equal(f.calls[0].signal.aborted,true);
 held.resolve(reply(page()));await tick();assert.equal(f.calls.length,1);
});

test('definitive owner errors arriving after inner abort still keep priority before the outer deadline',async context=>{
 context.mock.timers.enable({apis:['setTimeout']});
 try{
  for(const entry of [{body:{code:'42501',message:'private SQL must not escape'},status:403,kind:'forbidden'},
   {body:{...page(),unexpected:'private data'},status:200,kind:'unknown'}]){
   const held=deferred(),f=fixture([()=>held.promise]),abort=new AbortController();
   const checked=assert.rejects(f.recover(actor,null,abort.signal,{signal:abort.signal,isCurrent:()=>true}),
    error=>error.kind===entry.kind&&!f.api.isRetryableOwnerJobReadError(error)&&!error.message.includes('private'));
   await tick();context.mock.timers.tick(20000);held.resolve(reply(entry.body,entry.status));await checked;
   context.mock.timers.tick(20350);await tick();assert.equal(f.calls.length,1);
  }
 }finally{context.mock.timers.reset();}
});
