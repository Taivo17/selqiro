'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
require.extensions['.ts']=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{
 fileName:filename,compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,filename);
const {createServicePublicationRequestHandler}=require('../../src/server/service-publication/createServicePublicationHandler.ts');
const {createOfferLocationProofs}=require('../../src/server/offer-location/proof.ts');
const U='11111111-1111-4111-8111-111111111111',I='22222222-2222-4222-8222-222222222222';
const S='33333333-3333-4333-8333-333333333333',A='44444444-4444-4444-8444-444444444444';
const E='55555555-5555-4555-8555-555555555555',P='66666666-6666-4666-8666-666666666666';
const R='77777777-7777-4777-8777-777777777777',TICKET='88888888-8888-4888-8888-888888888888';
const APP='http://127.0.0.1:3100',API='https://abcdefghijklmnopqrst.supabase.co',RUN='99999999-9999-4999-8999-999999999999';
const actor={userId:U,identityId:I},config={appOrigin:APP,projectOrigin:API,publicKey:'public-key',serviceKey:'synthetic-key',runId:RUN};
const location={country_code:'EE',country_name:'Estonia',place_name:'Tartu',region_name:'Tartumaa',latitude:58.38,longitude:26.72,
 precision:'locality',source:'geoapify',source_id:'fixture:tartu',source_kind:'city'};
const proof=(offset=0,kind='service',bound=actor)=>createOfferLocationProofs(config.serviceKey,API,APP,()=>Date.now()+offset).issue(location,bound,kind);
const command=selection=>({expectedUserId:U,expectedIdentityId:I,requestKey:R,serviceId:null,expectedRevision:null,
 content:{serviceId:null,title:'Synthetic service',description:null,category:'transport_roadside',subcategory:null,priceAmount:null,
 priceType:'contact',currency:'EUR',country:'Estonia',city:'Tartu',location:null},gallery:[],
 policySnapshot:[{documentId:P,version:'1',contentHash:'a'.repeat(64),accepted:true}],location:{action:'select',selection}});
const receipt={schema_version:1,content_type:'service',actor_user_id:U,identity_id:I,request_key:R,state:'prepared',attempt_id:A,
 service_id:S,edit_revision:'1',publication_event_id:null,slots:[]};
function setup({existing=null,owner=null,writeFailure=null,ownerFailures=[]}={}){
 const calls=[],fetcher=async(url,init)=>{
  const name=url.split('/').at(-1),args=JSON.parse(init.body);calls.push({name,args,authorization:new Headers(init.headers).get('authorization')});
  if(name==='assert_selqiro_disposable_v2')return Response.json({scope:'disposable-v2',run_id:RUN});
  if(name==='get_my_offer_location_binding_v1')return Response.json({found:existing!==null,location:existing});
  if(name==='prepare_profile_location_v1')return Response.json({selection_id:TICKET});
  if(name==='prepare_my_service_publication_with_location_v1')return writeFailure?Response.json(writeFailure,{status:400}):Response.json(receipt);
  if(name==='get_my_service_publication_with_location_v1')return ownerFailures.length?Response.json(ownerFailures.shift(),{status:500}):Response.json(owner);
  throw Error('Unexpected remote '+name);
 };
 const handle=createServicePublicationRequestHandler(config,{prepare:async()=>assert.fail('No images'),verify:async()=>assert.fail('No images')},fetcher);
 const request=(action,body)=>handle(new Request(APP+'/api/v2/service-publication/'+action,{method:'POST',headers:{origin:APP,host:new URL(APP).host,
  authorization:'Bearer user-token','content-type':'application/json'},body:JSON.stringify(body)}),action);
 return{calls,request};
}
test('new service prepare verifies offer proof, prepares a server ticket and preserves exact legacy content',async()=>{
 const f=setup(),body=command(proof()),r=await f.request('prepare-with-location',body);assert.equal(r.status,200);assert.deepEqual(await r.json(),receipt);
 assert.deepEqual(f.calls.map(x=>x.name),['assert_selqiro_disposable_v2','get_my_offer_location_binding_v1','prepare_profile_location_v1','prepare_my_service_publication_with_location_v1']);
 assert.deepEqual(f.calls[2].args,{p_expected_user_id:U,p_expected_identity_id:I,p_location:location});
 assert.equal(f.calls[2].authorization,'Bearer synthetic-key');assert.equal(f.calls[3].authorization,'Bearer user-token');
 assert.deepEqual(f.calls[3].args,{p_expected_user_id:U,p_expected_identity_id:I,p_request_key:R,p_service_id:null,p_expected_revision:null,
  p_content:body.content,p_gallery:[],p_policy_snapshot:body.policySnapshot,p_location_command:{action:'select',selection_id:TICKET}});
});
test('an already bound request replays after proof expiry without a new selection or profile read',async()=>{
 const f=setup({existing:location}),r=await f.request('prepare-with-location',command(proof(-1900000)));
 assert.equal(r.status,200);assert.deepEqual(f.calls.at(-1).args.p_location_command,{action:'replay'});
 assert.equal(f.calls.length,3);assert.equal(f.calls.some(x=>x.name==='prepare_profile_location_v1'),false);
});
test('expiry before the first prepare is a clear refusal and dispatches no publication write',async()=>{
 const f=setup(),r=await f.request('prepare-with-location',command(proof(-1900000)));
 assert.equal(r.status,409);assert.deepEqual(await r.json(),{error:'location_expired'});assert.equal(f.calls.length,2);
});
test('a point from another purpose or actor and arbitrary client coordinates cannot reach the selection writer',async()=>{
 for(const suggestion of [proof(0,'listing'),proof(0,'service',{...actor,identityId:S}),{...proof(),location:{...location,latitude:59}}]){
  const f=setup(),r=await f.request('prepare-with-location',command(suggestion));assert.equal(r.status,409);
  assert.deepEqual(await r.json(),{error:'refused'});assert.equal(f.calls.length,2);
 }
});
test('new location fields cannot silently fall through the legacy prepare branch',async()=>{
 const f=setup(),r=await f.request('prepare',command(proof()));assert.equal(r.status,409);assert.equal(f.calls.length,0);
 const missing=command(proof());delete missing.location;assert.equal((await f.request('prepare-with-location',missing)).status,409);assert.equal(f.calls.length,0);
});
test('keep and clear use explicit new command branch without minting a proof or choosing a profile point',async()=>{
 for(const action of ['keep','clear']){
  const f=setup(),body=command(proof());body.location={action};const r=await f.request('prepare-with-location',body);
  assert.equal(r.status,200);assert.deepEqual(f.calls.at(-1).args.p_location_command,{action});assert.equal(f.calls.length,3);
 }
});
test('typed service owner read accepts only the bound legacy snapshot and matching coarse location',async()=>{
 const t='2026-11-30T12:00:00Z',snapshot={schema_version:1,content_type:'service',actor_user_id:U,identity_id:I,service_id:S,
  edit_revision:'2',status:'published',content:{...command(proof()).content,serviceId:S},images:[],
  policy_snapshot:[{document_id:P,version:'1',content_hash:'a'.repeat(64)}],created_at:t,updated_at:t,published_at:t,sort_order:0};
 const request={expectedUserId:U,expectedIdentityId:I,serviceId:S},wire={snapshot,location};
 const good=setup({owner:wire}),response=await good.request('owner-read-with-location',request);
 assert.equal(response.status,200);assert.deepEqual(await response.json(),wire);
 for(const owner of [snapshot,{snapshot,location:{...location,place_name:'Paide'}},{snapshot:{...snapshot,identity_id:E},location},
  {snapshot,location,unexpected:'not returned'},{snapshot:null,location}]){
  const bad=await setup({owner}).request('owner-read-with-location',request);assert.equal(bad.status,503);assert.deepEqual(await bad.json(),{error:'outcome_unknown'});
 }
});
test('ticket expiry at the SQL boundary is also a bounded expiry response without retry',async()=>{
 const f=setup({writeFailure:{code:'22023',message:'LOCATION_SELECTION_EXPIRED'}}),r=await f.request('prepare-with-location',command(proof()));
 assert.equal(r.status,409);assert.deepEqual(await r.json(),{error:'location_expired'});assert.equal(f.calls.filter(x=>x.name==='prepare_my_service_publication_with_location_v1').length,1);
});
test('a service owner read can recover after a short lock; two failures and actor refusals stop',async()=>{
 const body={expectedUserId:U,expectedIdentityId:I,serviceId:S};
 const lock={code:'55P03',message:'temporary lock'};
 const wire={snapshot:null,location:null};
 const recovered=setup({owner:wire,ownerFailures:[lock]}),response=await recovered.request('owner-read-with-location',body);
 assert.equal(response.status,200);assert.deepEqual(await response.json(),wire);
 const calls=recovered.calls.filter(x=>x.name==='get_my_service_publication_with_location_v1');assert.equal(calls.length,2);assert.deepEqual(calls[0],calls[1]);
 const failed=setup({ownerFailures:[lock,lock]}),failure=await failed.request('owner-read-with-location',body);assert.equal(failure.status,503);
 assert.equal(failed.calls.filter(x=>x.name==='get_my_service_publication_with_location_v1').length,2);
 const denied=setup({ownerFailures:[{code:'42501',message:'actor changed'}]}),denial=await denied.request('owner-read-with-location',body);assert.equal(denial.status,403);
 assert.equal(denied.calls.filter(x=>x.name==='get_my_service_publication_with_location_v1').length,1);
});
test('a locked service prepare is never automatically retried',async()=>{
 const f=setup({writeFailure:{code:'55P03',message:'temporary lock'}}),r=await f.request('prepare-with-location',command(proof()));
 assert.equal(r.status,503);assert.equal(f.calls.filter(x=>x.name==='prepare_my_service_publication_with_location_v1').length,1);
});
