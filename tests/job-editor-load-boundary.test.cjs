'use strict';
// Actual API/parsers and installed Supabase HTTP adapter; only synthetic transport.
const test=require('node:test'),assert=require('node:assert/strict');
const {fixture,reply,lock,actor,U,I,P,deferred}=require('./helpers/job-owner-read-loader.cjs');
const {loader}=require('./helpers/jobs-public-loader.cjs');
const tick=()=>new Promise(setImmediate);
const loaded=loader({'src/shared/supabase/browserClient.ts':{supabaseBrowserClient:{}}});
const {JOB_CATEGORIES}=loaded('src/entities/job/model/types.ts');
const diagnostic=loaded('src/entities/job/model/jobReadFailure.ts');
const categories=()=>({schema_version:1,items:JOB_CATEGORIES.map(code=>({code,labels:{en:code,et:code}}))});
const policies=()=>({schema_version:1,actor_user_id:U,identity_id:I,documents:[
 {documentId:P,version:'1',contentHash:'a'.repeat(64),title:'Terms',body:'Synthetic terms',locale:'et-EE'}]});
const reads=[
 {name:'categories',run:(f,s)=>f.api.getJobCategories(s),wire:categories,rpc:'get_job_categories_v1'},
 {name:'policies',run:(f,s)=>f.api.getJobPolicies(actor,s),wire:policies,rpc:'get_my_job_policies_v1'},
];

test('category catalog recovers once from explicit transient transport failures',async context=>{
 context.mock.timers.enable({apis:['setTimeout']});
 try{
  for(const first of [lock(),reply({message:'Temporary upstream outage'},503),()=>{throw new TypeError('Failed to fetch');}]){
   const f=fixture([first,reply(categories())]),read=f.api.getJobCategories(new AbortController().signal);
   await tick();assert.equal(f.calls.length,1);context.mock.timers.tick(350);await tick();
   assert.equal((await read).length,14);assert.equal(f.calls.length,2);
   assert.ok(f.calls.every(c=>c.name==='get_job_categories_v1'));assert.deepEqual(f.calls[1].args,{});
  }
 }finally{context.mock.timers.reset();}
});
test('category catalog does not retry permission, malformed or unknown database errors',async()=>{
 for(const response of [reply({code:'42501',message:'private details'},503),reply({code:'XX000',message:'private SQL'},500),
  reply({...categories(),unexpected:'private data'}),reply({schema_version:1,items:[]}),reply({message:'unauthorized'},401)]){
  const f=fixture([response]);await assert.rejects(f.api.getJobCategories(new AbortController().signal));assert.equal(f.calls.length,1);
 }
});
test('category catalog stops after its second failure and external abort prevents its retry',async context=>{
 context.mock.timers.enable({apis:['setTimeout']});
 try{
  const f=fixture([lock(),lock()]),read=f.api.getJobCategories(new AbortController().signal),checked=assert.rejects(read);
  await tick();context.mock.timers.tick(350);await checked;context.mock.timers.tick(100000);await tick();assert.equal(f.calls.length,2);
  const abort=new AbortController(),g=fixture([lock()]),pending=g.api.getJobCategories(abort.signal),cancelled=assert.rejects(pending);
  await tick();abort.abort();await cancelled;context.mock.timers.tick(100000);await tick();assert.equal(g.calls.length,1);
 }finally{context.mock.timers.reset();}
});
for(const c of reads){
 test(`${c.name}: a transport that ignores abort cannot keep the editor waiting beyond its total budget`,async context=>{
  context.mock.timers.enable({apis:['setTimeout']});
  try{
   const held=deferred(),f=fixture([()=>held.promise]),read=c.run(f,new AbortController().signal);
   const checked=assert.rejects(read,error=>error.readCode==='timeout'&&!f.api.isRetryableOwnerJobReadError(error));
   await tick();context.mock.timers.tick(20000);await tick();assert.equal(f.calls.length,1);assert.equal(f.calls[0].signal.aborted,true);
   context.mock.timers.tick(20350);await checked;held.resolve(reply(c.wire()));await tick();context.mock.timers.tick(100000);await tick();
   assert.equal(f.calls.length,1,'Late success cannot dispatch a second request after the total deadline');
  }finally{context.mock.timers.reset();}
 });
 test(`${c.name}: actor/route abort settles even an unresponsive request and ignores its late answer`,async context=>{
  context.mock.timers.enable({apis:['setTimeout']});
  try{
   const held=deferred(),abort=new AbortController(),f=fixture([()=>held.promise]),read=c.run(f,abort.signal);
   const checked=assert.rejects(read,error=>error.readCode==='cancelled');await tick();abort.abort();await checked;
   held.resolve(reply(c.wire()));await tick();context.mock.timers.tick(100000);await tick();assert.equal(f.calls.length,1);
  }finally{context.mock.timers.reset();}
 });
 test(`${c.name}: authoritative replies after the inner abort remain definitive within the total budget`,async context=>{
  context.mock.timers.enable({apis:['setTimeout']});
  try{
   for(const response of [reply({code:'42501',message:'private'},503),reply({...c.wire(),unexpected:'private'})]){
    const held=deferred(),f=fixture([()=>held.promise]),read=c.run(f,new AbortController().signal),checked=assert.rejects(read,error=>!f.api.isRetryableOwnerJobReadError(error));
    await tick();context.mock.timers.tick(20000);held.resolve(response);await checked;context.mock.timers.tick(40350);await tick();assert.equal(f.calls.length,1);
   }
  }finally{context.mock.timers.reset();}
 });
}
test('read diagnostics preserve only safe stage, classification and HTTP status',async()=>{
 const secret='TOKEN email@example.test SQL SELECT hidden';
 for(const [response,expected] of [[lock(),{code:'lock_not_available',httpStatus:500}],
  [reply({code:'57014',message:secret},500),{code:'query_canceled',httpStatus:500}],
  [reply({code:'42501',message:secret,details:secret,hint:secret},403),{code:'forbidden',httpStatus:403}],
  [reply({...categories(),secret}),{code:'invalid_response',httpStatus:200}]]){
  const f=fixture([response]),d=f.load('src/entities/job/model/jobReadFailure.ts');
  // Direct owner read exposes the same classification without an automatic retry.
  let error;try{await f.api.getOwnerJobs(actor,null,new AbortController().signal);}catch(value){error=value;}
  const detail=d.jobLoadDiagnostic('categories',error);assert.deepEqual(detail,{stage:'categories',...expected});
  assert.ok(!JSON.stringify(detail).includes(secret));assert.ok(!error.message.includes(secret));
 }
 assert.deepEqual(diagnostic.jobLoadDiagnostic('actor',new Error(secret)),{stage:'actor',code:'unavailable'});
 for(const unsafe of [{stage:secret,code:'timeout'},{stage:'identity',code:secret},{stage:'owner',code:'timeout',message:secret},
  {stage:'owner',code:'timeout',httpStatus:0},{stage:'owner',code:'timeout',httpStatus:Infinity}])assert.equal(diagnostic.parseJobLoadDiagnostic(unsafe),null);
 let getters=0;assert.equal(diagnostic.parseJobLoadDiagnostic({get stage(){getters++;return 'identity';},code:'timeout'}),null);assert.equal(getters,0);
});
