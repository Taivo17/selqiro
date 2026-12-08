'use strict';
// Actual horse composition and handler through actual multipart flow. Only
// actor/runtime/provider/native edges are synthetic; SQL authority is exercised
// separately by the disposable native horse suite.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript');
const {harness,command,TOKEN,ATOMIC_RPC,SOURCE_ATOMIC_RPC,id}=require('./helpers/multipart-web-finalization-fixture.cjs');
const APP='https://horse-optimization.invalid',API='https://abcdefghijklmnopqrst.supabase.co';
const optimized={webFinalization:'atomic-v1',sourceClaim:'atomic-v1',webPartReceipt:'acknowledged-v1'};
const count=(h,name)=>h.calls.filter(c=>c===name).length;
const pending={kind:'pending',attemptId:command.attemptId,slotId:command.slotId};
function compiled(relative,overrides,fetcher){
 const filename=path.resolve(__dirname,'..',relative),mod=new Module(filename,module);
 mod.filename=filename;mod.paths=Module._nodeModulePaths(path.dirname(filename));
 const fallback=mod.require.bind(mod);mod.require=name=>Object.hasOwn(overrides,name)?overrides[name]:fallback(name);
 mod.testFetch=fetcher;
 mod._compile((fetcher?'const fetch=module.testFetch;\n':'')+ts.transpileModule(fs.readFileSync(filename,'utf8'),{fileName:filename,
  compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,filename);
 return mod.exports;
}
function fixture(options={}){
 const h=harness(options),bindingCalls=[],choices=[];
 const config={appOrigin:APP,projectOrigin:API,publicKey:'synthetic-public',serviceKey:'synthetic-service'};
 const binding={schema_version:1,content_type:'horse_offer',actor_user_id:command.expectedUserId,
  identity_id:command.expectedIdentityId,attempt_id:command.attemptId,slot_id:command.slotId,client_file_id:command.requestKey,
  expected_bytes:h.sourceBytes.length,expected_sha256:h.binding.source_sha256};
 const runtime={publicationRuntimeConfig:()=>options.absent?null:config,isHostedPublicationRuntime:()=>options.hosted!==false,
  assertPublicationActor:async(_c,token,user)=>{assert.equal(token,TOKEN);assert.equal(user,command.expectedUserId);}};
 const fetcher=async(url,init)=>{
  assert.equal(String(url),API+'/rest/v1/rpc/get_my_horse_publication_image_binding_v1');
  assert.equal(init.headers.get('authorization'),'Bearer '+TOKEN);assert.equal(init.method,'POST');
  assert.equal(init.redirect,'error');assert.equal(init.cache,'no-store');
  const body=JSON.parse(init.body);bindingCalls.push(body);
  assert.deepEqual(body,{p_expected_user_id:command.expectedUserId,p_expected_identity_id:command.expectedIdentityId,
   p_attempt_id:command.attemptId,p_slot_id:command.slotId,p_client_file_id:command.requestKey});
  return Response.json(options.binding?options.binding(binding):binding);
 };
 const handler=compiled('src/server/horse-publication/createHorsePublicationHandler.ts',{
  'server-only':{},'../listing-publication/journey/integrationRuntime':runtime,
  './settleHorseCleanup':{createHorseCleanupPass:()=>async()=>{throw Error('unexpected cleanup');}},
  '../listing-publication/journey/completeAccountUpload':{createAccountUploadCompletion:()=>({settleCapacity:async()=>0,completePublished:async()=>0})},
 });
 const component=compiled('src/server/horse-publication/components.ts',{
  'server-only':{},'next/server':{after(){throw Error('unexpected post-response work');}},
  '../listing-publication/journey/integrationRuntime':runtime,
  '../listing-publication/journey/components':{createPublicationImageProcessor:(_c,mode)=>{choices.push(mode);return h.createFlow(mode);}},
  './createHorsePublicationHandler':handler,
 },fetcher);
 const handle=component.horsePublicationHandler();
 const invoke=async(action='image-verify')=>{
  const req=new Request(APP+'/api/v2/horse-publication/'+action,{method:'POST',headers:{host:new URL(APP).host,
   origin:APP,authorization:'Bearer '+TOKEN,'content-type':'application/json'},body:JSON.stringify(command)});
  const response=await handle(req,action);return {status:response.status,body:await response.json()};
 };
 return {...h,choices,bindingCalls,handle,invoke};
}
function noLegacy(h){
 for(const name of ['record_listing_multipart_verified_v2','claim_listing_web_image_v1','record_listing_web_ready_v1'])
  assert.equal(h.payloads.filter(p=>p.name===name).length,0,name);
}

test('hosted horse composition saves two RPCs and one WEB LIST per fresh photo with both complete-byte proofs retained',async()=>{
 const old=fixture({hosted:false}),h=fixture();
 const prior=await old.invoke(),result=await h.invoke();
 assert.deepEqual(result,prior);assert.deepEqual(result,{status:200,body:{kind:'ready',receipt:h.receipt}});
 assert.deepEqual(h.choices,[optimized]);assert.deepEqual(old.choices,[undefined]);
 assert.equal(old.payloads.length-h.payloads.length,2);
 assert.equal(h.bindingCalls.length,1);assert.equal(old.bindingCalls.length,1);
 for(const stage of ['storage:list:source','storage:complete:source','storage:read:source','sanitize',
  'storage:write:web','storage:complete:web','storage:read:web','rpc:'+ATOMIC_RPC,'rpc:'+SOURCE_ATOMIC_RPC])assert.equal(count(h,stage),1,stage);
 assert.equal(count(h,'storage:list:web'),0);assert.equal(count(old,'storage:list:web'),1);noLegacy(h);
});

test('horse absent runtime creates no image processor and local prepare retains its original source-only path',async()=>{
 const absent=fixture({absent:true});assert.equal(absent.handle,null);assert.deepEqual(absent.choices,[]);assert.deepEqual(absent.calls,[]);
 for(const hosted of [true,false]){
  const h=fixture({hosted,partMissing:true}),r=await h.invoke('image-prepare');assert.equal(r.status,200);assert.equal(r.body.kind,'part');
  assert.equal(count(h,'storage:sign:source'),1);
  assert.equal(h.bindingCalls.length,1);assert.equal(count(h,'sanitize'),0);assert.equal(count(h,'storage:write:web'),0);
  assert.equal(count(h,'rpc:'+SOURCE_ATOMIC_RPC),0);assert.equal(count(h,'rpc:'+ATOMIC_RPC),0);
 }
});

test('horse domain actor slot and client-file binding refuses before any shared media command',async()=>{
 for(const patch of [{content_type:'listing'},{actor_user_id:id(199)},{identity_id:id(199)},{attempt_id:id(199)},
  {slot_id:id(199)},{client_file_id:id(199)}]){
  const h=fixture({binding:b=>({...b,...patch})}),r=await h.invoke();
  assert.deepEqual(r,{status:503,body:{error:'outcome_unknown'}});assert.equal(h.bindingCalls.length,1);assert.deepEqual(h.calls,[]);
 }
});

test('horse SOURCE and WEB hash mismatch never receives confirmed readiness',async()=>{
 for(const kind of ['source','web']){
  const h=fixture({[kind+'Bytes']:bytes=>{bytes[bytes.length-1]^=1;return bytes;}}),r=await h.invoke();
  assert.equal(r.status,200);assert.notEqual(r.body.kind,'ready');assert.equal(count(h,'rpc:'+ATOMIC_RPC),0);noLegacy(h);
  if(kind==='source'){assert.equal(count(h,'rpc:'+SOURCE_ATOMIC_RPC),0);assert.equal(count(h,'sanitize'),0);}
  else{assert.equal(count(h,'sanitize'),1);assert.equal(count(h,'storage:read:web'),1);}
 }
});

test('horse missing atomic capabilities stop without falling back to legacy writes',async()=>{
 for(const target of ['sourceAtomic','atomic']){
  const h=fixture({[target]:()=>Response.json({code:'42883',message:'synthetic missing atomic capability'},{status:404})});
  const r=await h.invoke();assert.equal(r.status,200);assert.notEqual(r.body.kind,'ready');noLegacy(h);
  assert.equal(count(h,'rpc:'+SOURCE_ATOMIC_RPC),1);
  if(target==='sourceAtomic')assert.equal(count(h,'sanitize'),0);
 }
});

test('horse committed lost SOURCE claim cannot grant a second sanitizer or WEB write on replay',async()=>{
 const h=fixture({sourceAtomic:({state,commit})=>{const value=commit();if(state.sourceAtomicAttempts===1)throw Error('synthetic lost committed reply');return Response.json(value);}});
 assert.deepEqual(await h.invoke(),{status:200,body:pending});assert.deepEqual(await h.invoke(),{status:200,body:pending});
 assert.equal(h.bindingCalls.length,2);assert.equal(count(h,'sanitize'),0);assert.equal(count(h,'storage:write:web'),0);noLegacy(h);
});

test('horse uncommitted lost complete claim recovers using fresh WEB LIST without repeating sanitizer or PUT',async()=>{
 let claims=0;
 const h=fixture({completeClaim:({kind,commit})=>{if(kind==='web'&&++claims===1)throw Error('synthetic uncommitted lost complete claim');return Response.json(commit());}});
 assert.deepEqual(await h.invoke(),{status:200,body:pending});assert.equal(count(h,'storage:list:web'),0);
 assert.deepEqual(await h.invoke(),{status:200,body:{kind:'ready',receipt:h.receipt}});
 assert.equal(count(h,'storage:list:web'),1);assert.equal(count(h,'sanitize'),1);assert.equal(count(h,'storage:write:web'),1);
 assert.equal(count(h,'storage:read:source'),2);assert.equal(count(h,'storage:read:web'),1);noLegacy(h);
});

test('horse lost UploadPart acknowledgement remains attention-required and cannot assume success or write again',async()=>{
 const h=fixture({webPut:()=>{throw Error('synthetic lost provider acknowledgement');}});
 for(let i=0;i<2;i++)assert.deepEqual(await h.invoke(),{status:200,body:{...pending,kind:'needs_attention'}});
 assert.equal(count(h,'storage:write:web'),1);assert.equal(count(h,'storage:complete:web'),0);
 assert.equal(count(h,'storage:read:web'),0);assert.equal(count(h,'rpc:'+ATOMIC_RPC),0);noLegacy(h);
});

test('horse ready WEB commit with lost response recovers exact receipt without repeating physical writes',async()=>{
 const h=fixture({atomic:({state,sessions,receipt,commit})=>{commit();if(state.atomicAttempts===1)throw Error('synthetic committed response lost');return Response.json({session:sessions.web,receipt});}});
 assert.deepEqual(await h.invoke(),{status:200,body:pending});
 assert.deepEqual(await h.invoke(),{status:200,body:{kind:'ready',receipt:h.receipt}});
 assert.equal(count(h,'sanitize'),1);assert.equal(count(h,'storage:write:web'),1);assert.equal(count(h,'storage:complete:web'),1);noLegacy(h);
});
