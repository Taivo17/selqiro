'use strict';
// Real protocol, transport, service, HTTP deadlines. Network and environment
// readiness are explicit synthetic boundaries; native tests prove SQL authority.
const test=require('node:test'),assert=require('node:assert/strict');
const {loader}=require('../helpers/jobs-public-loader.cjs');const load=loader();
const protocol=load('src/entities/featured-management/model/protocol.ts');
const {createFeaturedManagementTransport}=load('src/server/featured-management/transport.ts');
const {createFeaturedManagementService}=load('src/server/featured-management/service.ts');
const {createFeaturedManagementHandler}=load('src/server/featured-management/handler.ts');
const U='11111111-1111-4111-8111-111111111111',I='22222222-2222-4222-8222-222222222222',O='33333333-3333-4333-8333-333333333333',E='44444444-4444-4444-8444-444444444444';
const actor={expectedUserId:U,expectedIdentityId:I},token='synthetic.featured.viewer';
const config={appOrigin:'https://featured-test.example',projectOrigin:'https://abcdefghijklmnopqrst.supabase.co',publicKey:'synthetic-public',serviceKey:'synthetic-service-secret'};
const startsAt='2026-12-18T12:00:00.000Z',endsAt='2026-12-18T13:00:00.000Z',readAt='2026-12-18T12:01:00Z';
const grant=(extra={})=>({...actor,action:'grant',operationId:O,kind:'listing',offerId:'1',startsAt,endsAt,...extra});
const revoke=(extra={})=>({...actor,action:'revoke',operationId:O,kind:'listing',offerId:'1',entitlementId:E,...extra});
const query=(extra={})=>({...actor,offers:[{kind:'listing',offerId:'1'}],...extra});
const item=(extra={})=>({kind:'listing',offerId:'1',eligible:true,canActivate:true,canRevoke:false,status:'none',entitlementId:null,startsAt:null,endsAt:null,otherEntitlementCount:0,...extra});
const status=(extra={})=>({schemaVersion:1,actorUserId:U,identityId:I,canManage:true,mode:'test',readAt,items:[item()],...extra});
const receipt=(extra={})=>({entitlementId:E,startsAt,endsAt,state:'active',...extra});
const outcome=(extra={})=>({schemaVersion:1,actorUserId:U,identityId:I,action:'grant',operationId:O,kind:'listing',offerId:'1',outcome:'applied',receipt:receipt(),readAt,...extra});
const response=(body,code=200,headers={})=>new Response(JSON.stringify(body),{status:code,headers:{'content-type':'application/json',...headers}});
const signal=()=>new AbortController().signal;
const request=(body=query(),extra={})=>new Request(config.appOrigin+'/api/v2/featured-management/status',{method:'POST',
 headers:{host:new URL(config.appOrigin).host,origin:config.appOrigin,authorization:'Bearer '+token,'content-type':'application/json',...extra.headers},body:JSON.stringify(body),...extra});
function fixture(output=status()){
 const calls=[],transport={async authenticate(t,u){calls.push(['auth',t,u]);return U;},async rpc(n,a){calls.push([n,a]);return output;}};
 return {calls,transport,service:createFeaturedManagementService(transport)};
}
const handler=options=>createFeaturedManagementHandler(config,{guard:async()=>{},...options});
test('one bounded status request authenticates then reads only the captured own actor and refs',async()=>{
 const x=fixture();assert.deepEqual(await x.service.execute(token,'status',query(),signal()),status());
 assert.deepEqual(x.calls,[['auth',token,U],['get_my_featured_management_v1',{p_actor_user_id:U,p_identity_id:I,p_offers:query().offers}]]);
 const denied=fixture(status({canManage:false,items:[]}));assert.equal((await denied.service.execute(token,'status',query(),signal())).canManage,false);
});
test('strict commands reject delegated admin, country, price, unknown keys and invalid references before auth',async()=>{
 for(const change of [{adminUserId:U},{countryCode:'EE'},{price:0},{expectedIdentityId:'wrong'},{offerId:'9223372036854775808'},
  {operationId:'00000000-0000-0000-0000-000000000000'},{startsAt:endsAt},{endsAt:'infinity'},{action:'purchase'}]){
  const x=fixture();await assert.rejects(x.service.execute(token,'grant',grant(change),signal()),e=>e.code==='invalid');assert.deepEqual(x.calls,[]);
 }
 const x=fixture();await assert.rejects(x.service.execute(token,'grant',revoke(),signal()),e=>e.code==='invalid');assert.deepEqual(x.calls,[]);
 for(const offers of [[{kind:'listing',offerId:'1'},{kind:'listing',offerId:'1'}],Array.from({length:61},(_,i)=>({kind:'listing',offerId:String(i+1)}))])
  assert.throws(()=>protocol.parseFeaturedStatusRequest(query({offers})),e=>e.code==='invalid');
});
test('grant preserves the explicit period and carries only validated authority arguments',async()=>{
 const x=fixture(outcome());await x.service.execute(token,'grant',grant(),signal());
 assert.deepEqual(x.calls[1],['manage_my_featured_test_v1',{p_actor_user_id:U,p_identity_id:I,p_command:{action:'grant',operationId:O,kind:'listing',offerId:'1',startsAt,endsAt}}]);
});
test('stop submits the captured entitlement and accepts truthful unchanged outcome',async()=>{
 for(const state of ['applied','unchanged','replayed']){
  const x=fixture(outcome({action:'revoke',outcome:state,receipt:receipt({state:'revoked'})}));
  const result=await x.service.execute(token,'revoke',revoke(),signal());assert.equal(result.outcome,state);
  assert.equal(x.calls[1][1].p_command.entitlementId,E);assert.ok(!('startsAt' in x.calls[1][1].p_command));
 }
});
test('uncertain mutation is not retried; operation action performs a separate read only',async()=>{
 const x=fixture();let calls=0;x.transport.rpc=async()=>{calls++;throw new Error('lost response');};
 await assert.rejects(x.service.execute(token,'grant',grant(),signal()));assert.equal(calls,1);
 const y=fixture(outcome({outcome:'observed'}));await y.service.execute(token,'operation',grant(),signal());
 assert.equal(y.calls[1][0],'get_my_featured_test_operation_v1');
 const z=fixture(outcome({outcome:'not_found',receipt:null}));assert.equal((await z.service.execute(token,'operation',grant(),signal())).outcome,'not_found');
 await assert.rejects(z.service.execute(token,'grant',grant(),signal()),e=>e.code==='outcome_unknown');
});
test('response actor, offer, operation, period and private field substitution are rejected',async()=>{
 for(const value of [outcome({actorUserId:E}),outcome({identityId:E}),outcome({offerId:'2'}),outcome({operationId:E}),
  outcome({secret:'private'}),outcome({receipt:receipt({endsAt:'2026-12-18T14:00:00Z'})}),outcome({receipt:receipt({state:'scheduled'})})])
  await assert.rejects(fixture(value).service.execute(token,'grant',grant(),signal()));
 for(const value of [status({items:[item({offerId:'2'})]}),status({canManage:false}),status({items:[item({canRevoke:true})]}),
  status({items:[item({status:'active'})]}),status({secret:'private'})])await assert.rejects(fixture(value).service.execute(token,'status',query(),signal()));
});
test('a malformed post-write actor envelope remains an unknown outcome and cannot clear the pending command',async()=>{
 for(const raw of [outcome({actorUserId:E}),outcome({identityId:E}),outcome({receipt:{...receipt(),privateValue:'unexpected'}})]){
  const x=fixture(raw),h=handler({service:x.service});
  const result=await h(request(grant()),'grant');
  assert.equal(result.status,503);assert.deepEqual(await result.json(),{error:'outcome_unknown'});
  assert.equal(x.calls.filter(call=>call[0]==='manage_my_featured_test_v1').length,1);
 }
});
test('active and scheduled status validation is tied to server read time and exact offer',()=>{
 for(const [start,state] of [[startsAt,'active'],['2026-12-18T12:30:00Z','scheduled']]){
  const value=status({items:[item({canActivate:false,canRevoke:true,status:state,entitlementId:E,startsAt:start,endsAt})]});
  assert.equal(protocol.parseFeaturedStatusResponse(value,query()).items[0].status,state);
 }
 assert.throws(()=>protocol.parseFeaturedStatusResponse(status({items:[item({canActivate:false,canRevoke:true,status:'active',entitlementId:E,startsAt,endsAt:readAt})]}),query()));
});
test('transport verifies real bearer user then uses service credential only for the allowlisted RPC',async()=>{
 const calls=[];const transport=createFeaturedManagementTransport(config,async(url,init)=>{
  calls.push({url,init});return url.endsWith('/auth/v1/user')?response({id:U}):response(outcome());
 });
 await createFeaturedManagementService(transport).execute(token,'grant',grant(),signal());assert.equal(calls.length,2);
 assert.equal(calls[0].init.headers.authorization,'Bearer '+token);assert.equal(calls[0].init.headers.apikey,config.publicKey);
 assert.equal(calls[1].init.headers.authorization,'Bearer '+config.serviceKey);assert.equal(calls[1].init.headers.apikey,config.serviceKey);
 assert.ok(!JSON.stringify(calls[1].init.body).includes(token));
 for(const {init} of calls){assert.equal(init.redirect,'error');assert.equal(init.cache,'no-store');assert.equal(init.credentials,'omit');}
});
test('actor mismatch, missing authentication and revoked bearer never reach privileged RPC',async()=>{
 for(const [body,code,expected] of [[{id:E},200,'context_changed'],[{},401,'unauthorized'],[{},503,'unavailable']]){
  let requests=0;const transport=createFeaturedManagementTransport(config,async()=>{requests++;return response(body,code);});
  await assert.rejects(createFeaturedManagementService(transport).execute(token,'grant',grant(),signal()),e=>e.code===expected);assert.equal(requests,1);
 }
});
test('RPC allowlist and token header validation reject requests before network',async()=>{
 let calls=0;const transport=createFeaturedManagementTransport(config,async()=>{calls++;return response({});});
 await assert.rejects(transport.rpc('grant_featured_test_entitlement_v1',{},signal()),e=>e.code==='configuration');
 await assert.rejects(transport.authenticate('bad\r\nheader',U,signal()),e=>e.code==='unauthorized');assert.equal(calls,0);
});
test('only exact SQL error message and state pairs become user-facing errors',async()=>{
 for(const [body,code,expected] of [
  [{message:'FEATURED_MANAGEMENT_CONTEXT_CHANGED',code:'42501'},403,'context_changed'],
  [{message:'FEATURED_MANAGEMENT_CONFLICT',code:'22023'},400,'conflict'],
  [{message:'job_account_unavailable',code:'42501'},403,'forbidden'],
  [{message:'FEATURED_MANAGEMENT_OFFER_UNAVAILABLE',code:'42501'},403,'offer_unavailable'],
  [{message:'FEATURED_MANAGEMENT_CONFLICT',code:'unrelated'},400,'outcome_unknown'],
  [{message:'private table content',code:'P0001'},500,'outcome_unknown'],
  [{message:'missing RPC',code:'PGRST202'},404,'unavailable'],
 ]){
  const transport=createFeaturedManagementTransport(config,async()=>response(body,code));
  await assert.rejects(transport.rpc('manage_my_featured_test_v1',{},signal()),e=>e.code===expected);
 }
});
test('oversized, invalid UTF-8 and redirected dependency responses are rejected',async()=>{
 const redirected=response({});Object.defineProperty(redirected,'redirected',{value:true});
 for(const result of [response({padding:'x'.repeat(protocol.FEATURED_MANAGEMENT_LIMITS.responseBytes)}),new Response(new Uint8Array([0xff])),redirected]){
  const transport=createFeaturedManagementTransport(config,async()=>result);
  await assert.rejects(transport.rpc('get_my_featured_management_v1',{},signal()),e=>e.code==='outcome_unknown');
 }
});
test('cancellation before auth or after response cannot confirm a grant',async()=>{
 const a=fixture(outcome()),abort=new AbortController();abort.abort();await assert.rejects(a.service.execute(token,'grant',grant(),abort.signal));assert.deepEqual(a.calls,[]);
 const b=fixture(outcome()),late=new AbortController();b.transport.rpc=async()=>{late.abort();return outcome();};
 await assert.rejects(b.service.execute(token,'grant',grant(),late.signal),e=>e.code==='outcome_unknown');
});
test('HTTP method, origin, host, bearer and action are enforced before any service',async()=>{
 let calls=0;const h=handler({service:{async execute(){calls++;return status();}},guard:async()=>{calls++;}});
 for(const [req,action,code] of [[new Request(config.appOrigin),'status',405],[request(), 'purchase',404],
  [request(query(),{headers:{host:'attacker.example',origin:config.appOrigin,authorization:'Bearer '+token}}),'status',403],
  [request(query(),{headers:{host:new URL(config.appOrigin).host,origin:'https://attacker.example',authorization:'Bearer '+token}}),'status',403],
  [request(query(),{headers:{host:new URL(config.appOrigin).host,origin:config.appOrigin}}),'status',401]])assert.equal((await h(req,action)).status,code);
 assert.equal(calls,0);
});
test('valid response is private no-store and never contains server credentials',async()=>{
 const h=handler({service:fixture().service}),result=await h(request(),'status');assert.equal(result.status,200);
 assert.equal(result.headers.get('cache-control'),'private, no-store');assert.equal(result.headers.get('referrer-policy'),'no-referrer');
 const text=await result.text();assert.ok(!text.includes(config.serviceKey));assert.deepEqual(JSON.parse(text),status());
});
test('streamed body size is bounded before environment or write work',async()=>{
 let calls=0;const h=handler({service:{async execute(){calls++;return status();}},guard:async()=>{calls++;}});
 assert.equal((await h(request({extra:'x'.repeat(protocol.FEATURED_MANAGEMENT_LIMITS.requestBytes+1)}),'grant')).status,400);assert.equal(calls,0);
});
test('proven SQL offer refusal is 422 while unknown write and provider outages stay 503',async()=>{
 for(const [error,expected] of [['offer_unavailable',422],['conflict',409],['outcome_unknown',503],['unavailable',503]]){
  const h=handler({service:{async execute(){throw new protocol.FeaturedManagementError(error);}}});
  const result=await h(request(grant()),'grant');assert.equal(result.status,expected);assert.deepEqual(await result.json(),{error});
 }
});
test('invalid real dates and non-UTC periods are refused without inventing a duration',()=>{
 for(const value of ['2026-02-30T12:00:00Z','2026-02-29T12:00:00Z','0000-01-01T00:00:00Z','2026-12-18T24:00:00Z','2026-12-18T12:00:00+02:00'])
  assert.throws(()=>protocol.parseFeaturedCommand(grant({startsAt:value})),e=>e.code==='invalid');
 assert.deepEqual(protocol.parseFeaturedCommand(grant()),grant());
});
test('stalled body and stalled dependency cannot leave a caller waiting or schedule a retry',async()=>{
 let calls=0;const h=handler({deadlineMs:15,service:{async execute(){calls++;return new Promise(()=>{});}}});
 const body=new ReadableStream({start(controller){controller.enqueue(new TextEncoder().encode('{'));}});
 const req=new Request(config.appOrigin,{method:'POST',body,duplex:'half',headers:{host:new URL(config.appOrigin).host,
  origin:config.appOrigin,authorization:'Bearer '+token,'content-type':'application/json'}});
 const first=await h(req,'grant');assert.equal(first.status,503);assert.equal(calls,0);
 const next=await h(request(grant()),'grant');assert.equal(next.status,503);assert.equal(calls,1);assert.deepEqual(await next.json(),{error:'outcome_unknown'});
});
