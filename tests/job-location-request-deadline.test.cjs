'use strict';
// Actual location API, parsers and JobSession. Controlled HTTP, storage and clock;
// no production writes, browser layout or database assumptions.
const test=require('node:test'),assert=require('node:assert/strict');
const {loader,U,I,J,P,job:publicJob,deferred}=require('./helpers/jobs-public-loader.cjs');
const tick=()=>new Promise(setImmediate),actor={userId:U,identityId:I},content=publicJob().content;
const T='2026-12-08T20:00:00Z',E='2027-01-08T20:00:00Z';
const point={country_code:'EE',country_name:'Eesti',place_name:'Paide',region_name:'Järvamaa',latitude:58.885,longitude:25.558,
 precision:'locality',source:'geoapify',source_id:'synthetic-paide',source_kind:'city'};
const location={action:'select',selection:{location:point,proof:'synthetic.proof',expires_at:2000000000}};
const policy={documentId:P,version:'v1',contentHash:'a'.repeat(64),accepted:true};
const binding={draftId:'11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa',contentRevision:'22222222-aaaa-4aaa-8aaa-aaaaaaaaaaaa'};
const owner=(published=false)=>({schema_version:1,content_type:'job',actor_user_id:U,identity_id:I,job_id:J,
 edit_revision:published?'2':'1',status:published?'published':'draft',content,created_at:T,updated_at:T,
 published_at:published?T:null,active_until:published?E:null,last_confirmed_at:null});
const mutation=intent=>({schema_version:intent.operation==='save'?2:1,actor_user_id:U,identity_id:I,
 request_key:intent.requestKey,operation:intent.operation,changed:true,job:owner(intent.operation==='publish'),
 ...(intent.operation==='save'?{location:point}:{})});
const response=(value,status=200,headers={})=>new Response(JSON.stringify(value),{status,headers:{'content-type':'application/json',...headers}});
function fixture(){
 const load=loader({'src/shared/supabase/browserClient.ts':{supabaseBrowserClient:{}}});
 const api=load('src/entities/job/api/jobLocationClient.ts');
 const {JobSession}=load('src/features/jobs/model/jobSession.ts');
 const {parseJobMutation}=load('src/entities/job/model/jobParsers.ts');
 const {parseJobLocationReceipt}=load('src/entities/job/model/jobLocation.ts');
 const {parseJobIntent}=load('src/entities/job/model/jobIntent.ts');
 const calls=[],abort=new AbortController();let saved=null,n=0,receiptFound=false;
 const client={async write(intent,signal,token){calls.push({kind:'write',intent});assert.deepEqual(saved.intent,intent);
   return intent.operation==='save'?api.writeJobWithLocation(intent,signal,token):parseJobMutation(mutation(intent),intent);},
  async receipt(intent){calls.push({kind:'receipt',intent});return parseJobLocationReceipt({schema_version:1,actor_user_id:U,identity_id:I,
   request_key:intent.requestKey,found:receiptFound,operation:receiptFound?'save':null,request:receiptFound?intent.input:null,
   result:receiptFound?mutation(intent):null},intent);},
  async owner(){throw Error('Confirmed create must not require owner refresh');}};
 const session=new JobSession({actor,scope:'new',store:{read:()=>saved,write:value=>{saved=structuredClone(value);},clear:()=>{saved=null;}},
  client,canAct:()=>true,signal:()=>abort.signal,token:()=> 'synthetic-token',uuid:()=>`${String(++n).padStart(8,'0')}-aaaa-4aaa-8aaa-aaaaaaaaaaaa`});
 const intent=()=>parseJobIntent({actor,requestKey:P,operation:'save',input:{job_id:null,expected_revision:null,
  content,policy_snapshot:[],location}},actor);
 return{load,api,session,calls,abort,intent,get saved(){return saved;},setReceiptFound:()=>{receiptFound=true;},
  submit:()=>session.submit(content,[policy],location,binding)};
}
function readerResponse(held,cancelResult=()=>new Promise(()=>{})){
 const state={reads:0,cancels:0};
 const reader={read:()=>{state.reads++;return held.promise;},cancel:()=>{state.cancels++;return cancelResult();}};
 return{state,response:{body:{getReader:()=>reader},headers:new Headers(),redirected:false,ok:true}};
}

test('location save completes once and the separately persisted publication keeps its own key',async context=>{
 const f=fixture(),http=[];context.mock.method(global,'fetch',async(url,init)=>{
  http.push({url,init});return response(mutation(JSON.parse(init.body)));});
 await f.submit();assert.equal(http.length,1);assert.equal(http[0].url,'/api/v2/job-location/save');
 assert.deepEqual(JSON.parse(http[0].init.body),f.calls[0].intent);
 assert.equal(http[0].init.cache,'no-store');assert.equal(http[0].init.redirect,'error');
 assert.deepEqual(f.calls.map(x=>x.intent.operation),['save','publish']);
 assert.notEqual(f.calls[0].intent.requestKey,f.calls[1].intent.requestKey);
 assert.equal(f.session.getSnapshot().phase,'published');assert.equal(f.saved.confirmedPublication.job.job_id,J);
 assert.deepEqual(f.saved.editorBinding,binding);f.session.retire();
});

test('unresponsive location fetch ends at its deadline with the original request retained and no automatic write',async context=>{
 context.mock.timers.enable({apis:['setTimeout']});
 const f=fixture(),held=deferred(),http=[];let settled=false,readers=0,cancels=0;
 context.mock.method(global,'fetch',async(url,init)=>{http.push({url,init});return held.promise;});
 const sending=f.submit().finally(()=>{settled=true;});
 try{
  await tick();const saved=JSON.stringify(f.saved),publishKey=f.saved.publishNext.requestKey;
  context.mock.timers.tick(29999);await tick();assert.equal(settled,false);
  context.mock.timers.tick(1);await tick();assert.equal(settled,true);await sending;
  assert.equal(f.session.getSnapshot().phase,'uncertain');assert.equal(http[0].init.signal.aborted,true);
  assert.equal(JSON.stringify(f.saved),saved);assert.equal(f.calls.length,1);
  await f.submit();assert.equal(f.calls.length,1);
  f.setReceiptFound();await f.session.check();assert.equal(f.session.getSnapshot().phase,'continue');
  assert.equal(f.saved.intent.requestKey,publishKey);assert.deepEqual(f.calls.map(x=>x.kind),['write','receipt']);
  await f.session.retrySame();assert.equal(f.session.getSnapshot().phase,'published');
  const confirmed=JSON.stringify(f.saved);
  held.resolve({body:{getReader(){readers++;throw Error('late response must not be read');},cancel(){cancels++;return Promise.resolve();}}});
  await tick();context.mock.timers.tick(100000);await tick();
  assert.equal(readers,0);assert.equal(cancels,1);assert.equal(http.length,1);
  assert.equal(JSON.stringify(f.saved),confirmed);assert.equal(f.calls.filter(x=>x.kind==='write').length,2);
 }finally{held.resolve(response(mutation(f.calls[0].intent)));await tick();f.session.retire();context.mock.timers.reset();}
});

test('a stalled response reader and never-settling cancellation cannot hold the job form past its deadline',async context=>{
 context.mock.timers.enable({apis:['setTimeout']});
 const f=fixture(),held=deferred(),body=readerResponse(held),http=[];let settled=false;
 context.mock.method(global,'fetch',async(url,init)=>{http.push({url,init});return body.response;});
 const sending=f.submit().finally(()=>{settled=true;});
 try{
  await tick();const saved=JSON.stringify(f.saved);assert.equal(body.state.reads,1);
  context.mock.timers.tick(30000);await tick();assert.equal(settled,true);await sending;
  assert.equal(f.session.getSnapshot().phase,'uncertain');assert.equal(JSON.stringify(f.saved),saved);
  assert.equal(http[0].init.signal.aborted,true);assert.ok(body.state.cancels>=1);
  held.resolve({done:false,value:new TextEncoder().encode(JSON.stringify(mutation(f.calls[0].intent)))});
  await tick();assert.equal(body.state.reads,1,'Late chunk cannot restart reading or parsing');
  assert.equal(JSON.stringify(f.saved),saved);assert.equal(f.calls.length,1);
 }finally{held.resolve({done:true});await tick();f.session.retire();context.mock.timers.reset();}
});

for(const stage of ['fetch','reader'])test(`caller cancellation during location ${stage} settles as unknown without clearing the request`,async context=>{
 context.mock.timers.enable({apis:['setTimeout']});
 const f=fixture(),held=deferred(),body=readerResponse(held,()=>{throw Error('non-cooperating cancellation');}),http=[];let settled=false;
 context.mock.method(global,'fetch',async(url,init)=>{http.push({url,init});return stage==='fetch'?held.promise:body.response;});
 const sending=f.submit().finally(()=>{settled=true;});
 try{
  await tick();const saved=JSON.stringify(f.saved);f.abort.abort();await tick();assert.equal(settled,true);await sending;
  assert.equal(f.session.getSnapshot().phase,'uncertain');assert.equal(JSON.stringify(f.saved),saved);
  assert.equal(http[0].init.signal.aborted,true);assert.equal(f.calls.length,1);
  if(stage==='fetch')held.resolve(response(mutation(f.calls[0].intent)));else held.resolve({done:true});
  await tick();context.mock.timers.tick(100000);await tick();
  assert.equal(f.session.getSnapshot().phase,'uncertain');assert.equal(JSON.stringify(f.saved),saved);assert.equal(http.length,1);
  if(stage==='reader')assert.ok(body.state.cancels>=1);
 }finally{if(stage==='fetch')held.resolve(response(mutation(f.calls[0].intent)));else held.resolve({done:true});
  await tick();f.session.retire();context.mock.timers.reset();}
});

test('missing credentials and already-cancelled location commands stop before dispatch',async context=>{
 const f=fixture();let calls=0;context.mock.method(global,'fetch',async()=>{calls++;throw Error('must not dispatch');});
 for(const token of [null,'','invalid token'])await assert.rejects(f.api.writeJobWithLocation(f.intent(),new AbortController().signal,token),e=>e.kind==='forbidden');
 const abort=new AbortController();abort.abort();await assert.rejects(f.api.writeJobWithLocation(f.intent(),abort.signal,'token'),e=>e.kind==='forbidden');
 assert.equal(calls,0);f.session.retire();
});

test('a cancellation before the scheduled dispatch sends no location command',async context=>{
 const f=fixture();let calls=0;context.mock.method(global,'fetch',async()=>{calls++;throw Error('must not dispatch');});
 const abort=new AbortController(),pending=f.api.writeJobWithLocation(f.intent(),abort.signal,'token');
 const checked=assert.rejects(pending,e=>e.kind==='unknown');abort.abort();await checked;assert.equal(calls,0);f.session.retire();
});

test('location response validation retains limits, UTF-8, actor, request and location binding',async context=>{
 const f=fixture(),intent=f.intent(),valid=mutation(intent);let next;const calls=[];
 context.mock.method(global,'fetch',async(url,init)=>{calls.push({url,init});return next;});
 const invalid=[
  response({...valid,identity_id:J}),response({...valid,request_key:J}),response({...valid,extra:'private'}),
  response({...valid,location:{...point,place_name:'Tartu'}}),response({...valid,schema_version:1}),
  response(valid,200,{'content-length':'262145'}),response(valid,200,{'content-length':'invalid'}),
  new Response(new Uint8Array(262145)),new Response(new Uint8Array([0xc3,0x28])),
  {body:null,redirected:false}, {body:new ReadableStream(),redirected:true},
  response({error:'forbidden',message:'private SQL'},403),response({error:'unrecognized'},500),
 ];
 for(next of invalid)await assert.rejects(f.api.writeJobWithLocation(intent,new AbortController().signal,'token'),e=>e.kind==='unknown');
 assert.equal(calls.length,invalid.length);assert.ok(calls.every(x=>JSON.stringify(JSON.parse(x.init.body))===JSON.stringify(intent)));
 f.session.retire();
});

test('known selection expiry remains a known refusal before the deadline and retains reselection recovery',async context=>{
 const f=fixture();let http=0;context.mock.method(global,'fetch',async()=>{http++;return response({error:'selectionExpired'},400);});
 await f.submit();assert.equal(f.session.getSnapshot().phase,'editing');assert.equal(f.session.getSnapshot().message,'selectionExpired');
 assert.equal(f.saved.reselectionRequired,true);assert.deepEqual(f.saved.intent.input.location,location);
 await f.submit();assert.equal(http,1);assert.equal(f.calls.length,1);f.session.retire();
});
