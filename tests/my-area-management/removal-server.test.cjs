'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {loader,deferred}=require('../helpers/jobs-public-loader.cjs');
const load=loader(),{createOwnerRemovalService}=load('src/server/owner-content-removal/service.ts');
const {createOwnerRemovalHandler}=load('src/server/owner-content-removal/handler.ts');
const U='11111111-1111-4111-8111-111111111111',I='22222222-2222-4222-8222-222222222222';
const C='33333333-3333-4333-8333-333333333333',R='44444444-4444-4444-8444-444444444444';
const config={projectOrigin:'https://abcdefghijklmnopqrst.supabase.co',appOrigin:'https://selqiro.test',publicKey:'public.fixture',serviceKey:'private.fixture'};
const token='fixture.token';
const command=(patch={})=>({expectedUserId:U,expectedIdentityId:I,contentType:'service',contentId:C,expectedRevision:'12',requestKey:R,...patch});
const receipt=(patch={})=>({schema_version:1,actor_user_id:U,identity_id:I,content_type:'service',content_id:C,expected_revision:'12',request_key:R,
 state:'removed',files_remaining:0,removed_at:'2026-12-13T12:00:00.000000Z',...patch});
const response=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'content-type':'application/json'}});
function fixture(options={}){
 const calls=[];
 const fetcher=async(url,init)=>{calls.push({url,init});
  if(url.endsWith('/auth/v1/user'))return response({id:options.authUser??U},options.authStatus??200);
  if(options.rpc)return options.rpc(url,init);
  return response(receipt());};
 return {calls,fetcher,service:createOwnerRemovalService(config,fetcher)};
}
const request=(value=command(),headers={},method='POST')=>new Request(config.appOrigin+'/api/v2/owner-content-removal/remove',
 {method,headers:{origin:config.appOrigin,host:new URL(config.appOrigin).host,authorization:'Bearer '+token,'content-type':'application/json',...headers},
  ...(method==='POST'?{body:JSON.stringify(value)}:{})});

test('one removal authenticates actor and binds the exact revision and request, without Storage in the foreground',async()=>{
 const f=fixture(),result=await f.service.execute(token,'remove',command());
 assert.equal(result.receipt.state,'removed');assert.equal(f.calls.length,2);
 assert.ok(f.calls[1].url.endsWith('/rpc/remove_my_owner_content_v1'));
 assert.equal(f.calls[1].init.headers.authorization,'Bearer '+token);
 assert.equal(f.calls[1].init.headers.apikey,config.publicKey);
 assert.deepEqual(JSON.parse(f.calls[1].init.body),{p_expected_user_id:U,p_expected_identity_id:I,p_content_type:'service',p_content_id:C,p_expected_revision:'12',p_request_key:R});
 assert.equal(f.calls.some(c=>c.url.includes('/storage/')),false);
});
test('malformed targets and mismatched authenticated actors cannot dispatch removal',async()=>{
 for(const patch of [{extra:true},{contentType:'listing'},{expectedRevision:'1.2'},{contentId:'bad'},{requestKey:U.toUpperCase()}]){
  // The numeric fixture UUID has no letters; use an explicit malformed UUID for its case check.
  if(patch.requestKey===U)patch.requestKey='AA111111-1111-4111-8111-111111111111';
  const f=fixture();await assert.rejects(f.service.execute(token,'remove',command(patch)),e=>e.code==='invalid');assert.equal(f.calls.length,0);
 }
 for(const options of [{authStatus:401},{authUser:I}]){
  const f=fixture(options);await assert.rejects(f.service.execute(token,'remove',command()),e=>e.code==='forbidden');assert.equal(f.calls.length,1);
 }
});
test('a lost removal acknowledgement is unknown and a later check uses only the read RPC',async()=>{
 let removed=false;const f=fixture({rpc:(url)=>{if(url.endsWith('/remove_my_owner_content_v1')){removed=true;throw Error('lost acknowledgement');}
  assert.ok(url.endsWith('/get_my_owner_content_removal_v1'));assert.equal(removed,true);return response(receipt());}});
 await assert.rejects(f.service.execute(token,'remove',command()),e=>e.code==='unknown');
 assert.equal((await f.service.execute(token,'read',command())).receipt.state,'removed');
 assert.equal(f.calls.filter(c=>c.url.endsWith('/remove_my_owner_content_v1')).length,1);
});
test('wrong actor, identity, target, request, revision or absent receipt never becomes successful removal',async()=>{
 for(const patch of [{actor_user_id:I},{identity_id:U},{content_id:U},{request_key:C},{expected_revision:'13'},
  {state:'not_found',removed_at:null},{files_remaining:-1},{removed_at:'yesterday'},{arbitrary:true}]){
  const f=fixture({rpc:()=>response(receipt(patch))});await assert.rejects(f.service.execute(token,'remove',command()),e=>e.code==='unknown');assert.equal(f.calls.length,2);
 }
});
test('known SQL refusal and conflict keep their meanings and never retry',async()=>{
 for(const [code,expected] of [['42501','forbidden'],['40001','conflict'],['22023','invalid'],['XX000','unknown']]){
  const f=fixture({rpc:()=>response({code,message:'private server detail'},400)});
  await assert.rejects(f.service.execute(token,'remove',command()),e=>e.code===expected);assert.equal(f.calls.length,2);
 }
});
test('a cancelled request cannot dispatch or adopt a late mutation acknowledgement',async()=>{
 const c=new AbortController();c.abort();const before=fixture();await assert.rejects(before.service.execute(token,'remove',command(),c.signal));assert.equal(before.calls.length,0);
 const pending=deferred(),started=deferred(),other=new AbortController();
 const f=fixture({rpc:()=>{started.resolve();return pending.promise;}});
 const operation=f.service.execute(token,'remove',command(),other.signal);await started.promise;other.abort();pending.resolve(response(receipt()));
 await assert.rejects(operation,e=>e.code==='unknown');assert.equal(f.calls.length,2);
});
test('HTTP origin, method, authentication and body bounds refuse before domain service dispatch',async()=>{
 let dispatched=0;const service={execute:async()=>{dispatched++;throw Error('unexpected');}};
 const h=createOwnerRemovalHandler(config,{service,guard:async()=>{}});
 for(const [req,action,status] of [[request(command(),{origin:'https://foreign.test'}),'remove',403],
  [request(command(),{host:'foreign.test'}),'remove',403],[request(command(),{authorization:''}),'remove',401],
  [request(command(),{},'GET'),'remove',405],[request(),'anything',404],
  [request({large:'a'.repeat(5000)}),'remove',400]])assert.equal((await h(req,action)).status,status);
 assert.equal(dispatched,0);
});
test('read-only recovery schedules no cleanup and confirmed removal scheduling failure preserves receipt',async()=>{
 const f=fixture();let scheduled=0;
 const h=createOwnerRemovalHandler(config,{service:f.service,guard:async()=>{},schedule:()=>{scheduled++;throw Error('schedule unavailable');}});
 const read=await h(request(),'read');assert.equal(read.status,200);assert.equal(scheduled,0);assert.equal(read.headers.get('cache-control'),'private, no-store');
 const pending=fixture({rpc:()=>response(receipt({files_remaining:2}))});
 const remover=createOwnerRemovalHandler(config,{service:pending.service,guard:async()=>{},schedule:()=>{scheduled++;throw Error('schedule unavailable');}});
 const result=await remover(request(),'remove');assert.equal(result.status,200);assert.equal((await result.json()).files_remaining,2);assert.equal(scheduled,1);
});
test('whole request deadline settles an ignored dependency and exposes no raw failure details',async()=>{
 const h=createOwnerRemovalHandler(config,{service:{execute:()=>new Promise(()=>{})},guard:async()=>{},deadlineMs:10});
 const result=await h(request(),'remove');assert.equal(result.status,503);assert.deepEqual(await result.json(),{error:'unknown'});
});
