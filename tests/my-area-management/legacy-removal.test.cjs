'use strict';
// Real source and bounded mocked HTTP only. Database deletion uses native fixtures.
const test=require('node:test'),assert=require('node:assert/strict');
const {loader,deferred}=require('../helpers/jobs-public-loader.cjs');
const load=loader(),contract=load('src/entities/legacy-listing-removal/model/contract.ts');
const {createLegacyListingRemovalService}=load('src/server/legacy-listing-removal/service.ts');
const {createLegacyListingRemovalHandler}=load('src/server/legacy-listing-removal/handler.ts');
const U='11111111-1111-4111-8111-111111111111',I='22222222-2222-4222-8222-222222222222',K='33333333-3333-4333-8333-333333333333';
const L='9007199254740993',H='a'.repeat(64),token='fixture.token';
const scope={expectedUserId:U,expectedIdentityId:I,listingId:L},command={...scope,expectedRevision:H,requestKey:K};
const config={projectOrigin:'https://abcdefghijklmnopqrst.supabase.co',appOrigin:'https://selqiro.test',publicKey:'public.fixture',serviceKey:'private.fixture'};
const snapshot=(patch={})=>({schema_version:1,actor_user_id:U,identity_id:I,listing_id:L,title:'Canonical current title',revision_hash:H,...patch});
const receipt=(patch={})=>({schema_version:1,actor_user_id:U,identity_id:I,listing_id:L,expected_revision:H,request_key:K,
 state:'removed',files_remaining:1,removed_at:'2026-12-13T12:00:00.123456Z',...patch});
const response=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'content-type':'application/json'}});
function fixture(options={}) {
 const calls=[],fetcher=async(url,init)=>{calls.push({url,init});
  if(url.endsWith('/auth/v1/user'))return response({id:options.authUser??U},options.authStatus??200);
  if(options.rpc)return options.rpc(url,init);
  return response(url.endsWith('/prepare_my_legacy_listing_removal_v1')?snapshot():receipt());};
 return {calls,service:createLegacyListingRemovalService(config,fetcher)};
}
const request=(value=command,headers={},method='POST')=>new Request(config.appOrigin+'/api/v2/owner-legacy-listing-removal/remove',
 {method,headers:{origin:config.appOrigin,host:new URL(config.appOrigin).host,authorization:'Bearer '+token,'content-type':'application/json',...headers},
  ...(method==='POST'?{body:JSON.stringify(value)}:{})});

test('legacy contract preserves bigint text, canonical title, hash and immutable command',()=>{
 const c=contract.copyLegacyListingRemovalCommand(command);assert.equal(c.listingId,L);assert(Object.isFrozen(c));
 const s=contract.parseLegacyListingRemovalSnapshot(snapshot(),scope);assert.equal(s.title,'Canonical current title');assert.equal(s.revisionHash,H);
 const r=contract.parseLegacyListingRemovalReceipt(receipt(),command);assert.equal(r.filesRemaining,1);assert.equal(r.state,'removed');assert(Object.isFrozen(r));
});
test('legacy scope rejects arbitrary keys, numeric coercion and UUID or overflowing listing identifiers',()=>{
 for(const patch of [{extra:true},{listingId:9007199254740993},{listingId:K},{listingId:'01'},{listingId:'9223372036854775808'},
  {expectedUserId:'bad'},{expectedRevision:'1'},{expectedRevision:'A'.repeat(64)},{requestKey:'bad'}])
  assert.throws(()=>contract.copyLegacyListingRemovalCommand({...command,...patch}),e=>e.code==='invalid');
 assert.throws(()=>contract.copyLegacyListingRemovalScope(command),e=>e.code==='invalid');
});
test('legacy snapshot and receipt reject mismatched lineage and invalid finality',()=>{
 for(const patch of [{actor_user_id:I},{identity_id:U},{listing_id:'1'},{revision_hash:'b'},{title:4},{extra:true}])
  assert.throws(()=>contract.parseLegacyListingRemovalSnapshot(snapshot(patch),scope),e=>e.code==='unknown');
 for(const patch of [{actor_user_id:I},{identity_id:U},{listing_id:'1'},{expected_revision:'b'.repeat(64)},{request_key:U},
  {files_remaining:-1},{files_remaining:'0'},{state:'sold'},{removed_at:'2026-02-31T12:00:00Z'},{extra:true}])
  assert.throws(()=>contract.parseLegacyListingRemovalReceipt(receipt(patch),command),e=>e.code==='unknown');
 assert.equal(contract.parseLegacyListingRemovalReceipt(receipt({state:'not_found',files_remaining:0,removed_at:null}),command).state,'not_found');
});
test('prepare authenticates and reads only the pinned legacy snapshot RPC',async()=>{
 const f=fixture(),r=await f.service.execute(token,'prepare',scope);assert.equal(r.result.title,'Canonical current title');
 assert.equal(f.calls.length,2);assert(f.calls[1].url.endsWith('/prepare_my_legacy_listing_removal_v1'));
 assert.deepEqual(JSON.parse(f.calls[1].init.body),{p_expected_user_id:U,p_expected_identity_id:I,p_listing_id:L});
 assert.equal(f.calls.some(c=>c.url.includes('/storage/')),false);
});
test('remove sends one exact snapshot CAS command with the user bearer and no guessed Storage paths',async()=>{
 const f=fixture(),r=await f.service.execute(token,'remove',command);assert.equal(r.result.state,'removed');assert.equal(f.calls.length,2);
 assert(f.calls[1].url.endsWith('/remove_my_legacy_listing_v1'));assert.equal(f.calls[1].init.headers.authorization,'Bearer '+token);
 assert.equal(f.calls[1].init.headers.apikey,config.publicKey);
 assert.deepEqual(JSON.parse(f.calls[1].init.body),{p_expected_user_id:U,p_expected_identity_id:I,p_listing_id:L,p_expected_revision:H,p_request_key:K});
});
test('invalid input or a different authenticated actor cannot dispatch a legacy deletion',async()=>{
 for(const [input,action] of [[{...command,arbitrary:true},'remove'],[command,'prepare'],[{...command,listingId:K},'remove']]) {
  const f=fixture();await assert.rejects(f.service.execute(token,action,input),e=>e.code==='invalid');assert.equal(f.calls.length,0);
 }
 for(const options of [{authUser:I},{authStatus:401}]) {
  const f=fixture(options);await assert.rejects(f.service.execute(token,'remove',command),e=>e.code==='forbidden');assert.equal(f.calls.length,1);
 }
});
test('lost legacy write acknowledgement is unknown; explicit recovery uses only the exact receipt read',async()=>{
 const f=fixture({rpc:url=>{if(url.endsWith('/remove_my_legacy_listing_v1'))throw Error('lost acknowledgement');
  assert(url.endsWith('/get_my_legacy_listing_removal_v1'));return response(receipt());}});
 await assert.rejects(f.service.execute(token,'remove',command),e=>e.code==='unknown');
 assert.equal((await f.service.execute(token,'read',command)).result.state,'removed');
 assert.equal(f.calls.filter(c=>c.url.endsWith('/remove_my_legacy_listing_v1')).length,1);
});
test('a not_found receipt cannot be accepted as a successful legacy mutation',async()=>{
 const f=fixture({rpc:()=>response(receipt({state:'not_found',files_remaining:0,removed_at:null}))});
 await assert.rejects(f.service.execute(token,'remove',command),e=>e.code==='unknown');
 assert.equal((await f.service.execute(token,'read',command)).result.state,'not_found');
});
test('legacy SQL conflict and refusal remain bounded without leaked server text or retries',async()=>{
 for(const [code,expected] of [['40001','conflict'],['42501','forbidden'],['22023','invalid'],['XX000','unknown']]) {
  const f=fixture({rpc:()=>response({code,message:'private server detail'},400)});
  await assert.rejects(f.service.execute(token,'remove',command),e=>e.code===expected&&!e.message.includes('private server detail'));assert.equal(f.calls.length,2);
 }
});
test('legacy request cancellation prevents dispatch after a late authentication response',async()=>{
 const delayed=deferred(),started=deferred(),c=new AbortController(),calls=[];
 const service=createLegacyListingRemovalService(config,async(url)=>{calls.push(url);started.resolve();return delayed.promise;});
 const operation=service.execute(token,'remove',command,c.signal);await started.promise;c.abort();delayed.resolve(response({id:U}));
 await assert.rejects(operation,e=>e.code==='unknown');assert.equal(calls.length,1);
});
test('legacy HTTP handler enforces origin, host, action, method and body bounds before dispatch',async()=>{
 let calls=0;const h=createLegacyListingRemovalHandler(config,{service:{execute:async()=>{calls++;throw Error('unexpected');}},guard:async()=>{}});
 for(const [req,action,status] of [[request(command,{origin:'https://other.invalid'}),'remove',403],
  [request(command,{host:'other.invalid'}),'remove',403],[request(command,{authorization:''}),'remove',401],
  [request(command,{},'GET'),'remove',405],[request(),'invalid',404],[request({x:'x'.repeat(5000)}),'remove',400]])
  assert.equal((await h(req,action)).status,status);
 assert.equal(calls,0);
});
test('legacy HTTP success returns exact raw receipt; ignored work remains subject to a whole-request deadline',async()=>{
 const f=fixture(),h=createLegacyListingRemovalHandler(config,{service:f.service,guard:async()=>{}}),result=await h(request(),'remove');
 assert.equal(result.status,200);assert.deepEqual(await result.json(),receipt());assert.equal(result.headers.get('cache-control'),'private, no-store');
 const stalled=createLegacyListingRemovalHandler(config,{service:{execute:()=>new Promise(()=>{})},guard:async()=>{},deadlineMs:10});
 const unknown=await stalled(request(),'remove');assert.equal(unknown.status,503);assert.deepEqual(await unknown.json(),{error:'unknown'});
});
test('legacy browser adapters use their distinct route and preserve separate prepare and receipt commands',async()=>{
 const calls=[],browser=loader({'src/entities/owner-content-removal/api/request.ts':{ownerRemovalRequest:async(route,action,actor,body)=>{
  calls.push({route,action,actor,body});return action==='prepare'?snapshot():receipt();}}})('src/entities/legacy-listing-removal/api/client.ts');
 await browser.prepareLegacyListingRemoval(scope);await browser.removeLegacyListing(command);await browser.readLegacyListingRemoval(command);
 assert.deepEqual(calls.map(c=>c.route),Array(3).fill('owner-legacy-listing-removal'));assert.deepEqual(calls.map(c=>c.action),['prepare','remove','read']);
 assert.deepEqual(calls[0].body,scope);assert.deepEqual(calls[1].body,command);assert.deepEqual(calls[2].body,command);
});
