'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {loader,U,I,J,P,job:publicJob}=require('../helpers/jobs-public-loader.cjs');
const load=loader(),{createJobLocationService}=load('src/server/job-location/service.ts');
const {createJobLocationHandler}=load('src/server/job-location/handler.ts');
const {createOfferLocationProofs}=load('src/server/offer-location/proof.ts');
const actor={userId:U,identityId:I},stamp='2026-11-30T10:00:00Z',now=1800000000000;
const config={projectOrigin:'https://example.invalid',appOrigin:'https://app.invalid',publicKey:'synthetic-public',serviceKey:'synthetic-service'};
const point={country_code:'EE',country_name:'Eesti',place_name:'Paide',region_name:'Järvamaa',latitude:58.885,longitude:25.558,
 precision:'locality',source:'geoapify',source_id:'synthetic-paide',source_kind:'city'};
const proofs=createOfferLocationProofs(config.serviceKey,config.projectOrigin,config.appOrigin,()=>now);
const input=(selection=proofs.issue(point,actor,'job'))=>({actor,requestKey:P,operation:'save',input:{job_id:null,expected_revision:null,
 content:publicJob().content,policy_snapshot:[],location:{action:'select',selection}}});
const owner={schema_version:1,content_type:'job',actor_user_id:U,identity_id:I,job_id:J,edit_revision:'1',status:'draft',content:publicJob().content,
 created_at:stamp,updated_at:stamp,published_at:null,active_until:null,last_confirmed_at:null};
const mutation={schema_version:2,actor_user_id:U,identity_id:I,request_key:P,operation:'save',job:owner,changed:true,location:point};
const signal=()=>new AbortController().signal,response=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'content-type':'application/json'}});
function fixture(bound=false,clock=now) {
 const calls=[],fetcher=async(url,init)=>{calls.push({url,init,args:init.body?JSON.parse(init.body):null});
  if(url.endsWith('/auth/v1/user'))return response({id:U});
  if(url.endsWith('get_my_offer_location_binding_v1'))return response({found:bound,location:bound?point:null});
  if(url.endsWith('prepare_profile_location_v1'))return response({selection_id:J});
  if(url.endsWith('save_my_job_with_location_v2'))return response(mutation);
  throw Error('unexpected endpoint');};
 return {calls,service:createJobLocationService(config,{fetcher,now:()=>clock})};
}
test('server binds authenticated actor, verifies job proof and sends immutable intent separately from prepared ticket',async()=>{
 const f=fixture(),intent=input();assert.deepEqual(await f.service.save('user-token',intent,signal()),mutation);
 assert.equal(f.calls.length,4);const prepared=f.calls[2],written=f.calls[3];
 assert.equal(prepared.init.headers.authorization,'Bearer synthetic-service');assert.deepEqual(prepared.args.p_location,point);
 assert.equal(written.init.headers.authorization,'Bearer user-token');assert.deepEqual(written.args.p_request,intent.input);
 assert.deepEqual(written.args.p_location_command,{action:'select',selection_id:J});
 assert.equal(Object.hasOwn(written.args.p_request.location,'selection_id'),false);
});
test('expired applied request replays before expiry; new expired request and cross-purpose proof never reach job write',async()=>{
 const replay=fixture(true,now+1800000);await replay.service.save('token',input(),signal());
 assert.equal(replay.calls.length,3);assert.deepEqual(replay.calls[2].args.p_location_command,{action:'replay'});
 const expired=fixture(false,now+1800000);await assert.rejects(expired.service.save('token',input(),signal()),e=>e.kind==='selectionExpired');
 assert.equal(expired.calls.length,2);
 const wrong=fixture();await assert.rejects(wrong.service.save('token',input(proofs.issue(point,actor,'listing')),signal()),e=>e.kind==='invalid');
 assert.equal(wrong.calls.length,2);
});
test('server rejects wrong identity proof, extra content and altered selected coordinates before mutation',async()=>{
 for(const mutate of [v=>({...v,actor:{...actor,identityId:J}}),v=>({...v,input:{...v.input,content:{...v.input.content,lat:1}}}),
  v=>({...v,input:{...v.input,location:{...v.input.location,selection:{...v.input.location.selection,location:{...point,latitude:0}}}}})]) {
  const f=fixture();await assert.rejects(f.service.save('token',mutate(input()),signal()));
  assert.equal(f.calls.some(x=>x.url.endsWith('save_my_job_with_location_v2')),false);
 }
});
test('save handler rejects wrong origin, oversized body and missing credentials before domain work',async()=>{
 let calls=0;const handler=createJobLocationHandler(config,{environmentGuard:async()=>{},service:{save:async()=>{calls++;return mutation;}}});
 const request=(value,extra={})=>new Request('https://app.invalid/api/v2/job-location/save',{method:'POST',headers:{origin:config.appOrigin,host:'app.invalid',
  authorization:'Bearer token','content-type':'application/json',...extra},body:JSON.stringify(value)});
 assert.equal((await handler(request(input()))).status,200);
 assert.equal((await handler(request(input(),{origin:'https://elsewhere.invalid'}))).status,403);
 assert.equal((await handler(request(input(),{authorization:''}))).status,401);
 assert.equal((await handler(request({value:'a'.repeat(131073)}))).status,400);assert.equal(calls,1);
});
