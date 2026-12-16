'use strict';
// Actual server modules and stream/deadline code; synthetic network only.
const test=require('node:test'),assert=require('node:assert/strict');
const f=require('./server-fixture.cjs');
const {load,U,I,V,A,token,config,actor,command,page,collection,refresh,request,response}=f;
const {createNewsService}=load('src/server/profile-news/service.ts');
const {createNewsTransport}=load('src/server/profile-news/transport.ts');
const {createNewsHandler}=load('src/server/profile-news/handler.ts');
const {NewsReadError}=load('src/server/profile-news/errors.ts');
const {NEWS_LIMITS}=load('src/entities/news/model/protocol.ts');
const {mixedPageWithLongPublicMedia}=require('./mixed-size-fixture.cjs');
const signal=()=>new AbortController().signal;
function serviceFixture(output=page()) {
 const calls=[];
 const transport={async authenticate(t,u){calls.push(['auth',t,u]);},async rpc(n,a,t){calls.push([n,a,t]);return output;}};
 return {calls,transport,service:createNewsService(transport)};
}
function handler(options={}) {return createNewsHandler(config,{environmentGuard:async()=>{},...options});}

test('one authenticated RPC opens a view and binds expected user and active identity',async()=>{
 const x=serviceFixture(),raw=await x.service.read(token,command(),signal());
 assert.deepEqual(raw,page());
 assert.deepEqual(x.calls,[['auth',token,U],['start_my_profile_news_v3',{
   p_expected_user_id:U,p_expected_identity_id:I,p_period_offset:0,p_anchor_view_id:null},token]]);
});
test('older periods carry the validated original view instead of creating sliding time windows',async()=>{
 const x=serviceFixture(page({periodOffset:1}));
 await x.service.read(token,command({periodOffset:1,anchorSnapshot:V}),signal());
 assert.deepEqual(x.calls[1],['start_my_profile_news_v3',{
  p_expected_user_id:U,p_expected_identity_id:I,p_period_offset:1,p_anchor_view_id:V},token]);
 for(const bad of [{anchorSnapshot:'invalid'},{anchorSnapshot:V,snapshot:V},
  {anchorSnapshot:V,cursor:'Y3Vyc29y'}]) {
  const y=serviceFixture();await assert.rejects(y.service.read(token,command(bad),signal()));assert.deepEqual(y.calls,[]);
 }
});
test('existing view page, exact publisher collection and refresh use only their declared RPC',async()=>{
 for(const [input,output,name,args] of [
  [command({snapshot:V,cursor:'Y3Vyc29y'}),page(),'get_my_profile_news_v3',{p_view_id:V,p_cursor:'Y3Vyc29y'}],
  [{...actor,mode:'publisher',snapshot:V,publisherIdentityId:A,kind:'listings'},collection(),
    'get_my_profile_news_author_v3',{p_view_id:V,p_author_id:A,p_content_group:'listings',p_cursor:null}],
  [{...actor,mode:'refresh-check',snapshot:V},refresh(),'check_my_profile_news_v3',{p_view_id:V}],
 ]) {
  const x=serviceFixture(output);await x.service.read(token,input,signal());
  assert.deepEqual(x.calls[1],[name,{p_expected_user_id:U,p_expected_identity_id:I,...args},token]);
 }
});
test('unexpected body authority, arbitrary limits, malformed cursor and invalid period fail before auth',async()=>{
 for(const bad of [{expectedIdentityId:'wrong'},{followedIds:[A]},{limit:999},{periodOffset:-1},
  {periodOffset:5201},{cursor:'abc'},{cursor:'https://elsewhere/'},{mode:'publisher',snapshot:V,kind:'unknown',publisherIdentityId:A}]) {
  const x=serviceFixture();await assert.rejects(x.service.read(token,command(bad),signal()));assert.deepEqual(x.calls,[]);
 }
});
test('authentication failure never calls a personal RPC',async()=>{
 const x=serviceFixture();x.transport.authenticate=async()=>{throw new NewsReadError('unauthorized');};
 await assert.rejects(x.service.read(token,command(),signal()),e=>e.code==='unauthorized');assert.deepEqual(x.calls,[]);
});
test('late response after cancellation cannot become a News page',async()=>{
 const x=serviceFixture(),c=new AbortController();x.transport.rpc=async()=>{c.abort();return page();};
 await assert.rejects(x.service.read(token,command(),c.signal),e=>e.code==='aborted');
});
test('server rejects actor, requested snapshot, period, mode and publisher substitution',async()=>{
 const cases=[
  [command(),page({actorUserId:A})],[command(),page({actorIdentityId:A})],
  [command({snapshot:V}),page({snapshot:A})],[command({periodOffset:3}),page()],
  [command(),refresh()],
  [{...actor,mode:'publisher',snapshot:V,publisherIdentityId:A,kind:'listings'},collection({publisher:{...f.publisher,identityId:I}})],
 ];
 for(const [c,out] of cases)await assert.rejects(serviceFixture(out).service.read(token,c,signal()));
});
test('private or unknown response fields are rejected, not forwarded',async()=>{
 for(const out of [page({token:'private'}),page({following:[A]}),page({groups:[{secret:true}]})])
  await assert.rejects(serviceFixture(out).service.read(token,command(),signal()));
});
test('transport binds both auth and RPC to public API key and captured viewer token',async()=>{
 const calls=[];
 const t=createNewsTransport(config,async(url,init)=>{
  calls.push({url,init});return url.endsWith('/auth/v1/user')?response({id:U}):response(page());
 });
 await createNewsService(t).read(token,command(),signal());
 assert.equal(calls.length,2);
 for(const {url,init} of calls){assert.ok(url.startsWith(config.projectOrigin+'/'));
  assert.equal(init.headers.apikey,config.publicKey);assert.equal(init.headers.authorization,'Bearer '+token);
  assert.equal(init.redirect,'error');assert.equal(init.cache,'no-store');assert.equal(init.credentials,'omit');
  assert.ok(!JSON.stringify(init).includes(config.serviceKey));}
});
test('unknown RPC names and token header injection never reach network',async()=>{
 let calls=0;const t=createNewsTransport(config,async()=>{calls++;return response(page());});
 await assert.rejects(t.rpc('arbitrary_function',{},token,signal()));
 await assert.rejects(t.authenticate('token\r\nprivate',U,signal()));assert.equal(calls,0);
});
test('auth actor mismatch and provider outage remain distinct',async()=>{
 for(const [out,status,code] of [[{id:A},200,'context_changed'],[{},401,'unauthorized'],[{},503,'unavailable']]) {
  const t=createNewsTransport(config,async()=>response(out,status));
  await assert.rejects(t.authenticate(token,U,signal()),e=>e.code===code);
 }
});
test('only exact SQL error message and SQLSTATE pairs cross the HTTP boundary',async()=>{
 for(const [body,status,code] of [
  [{message:'news_context_changed',code:'40001'},409,'context_changed'],
  [{message:'news_snapshot_expired',code:'22023'},400,'snapshot_expired'],
  [{message:'news_author_unavailable',code:'42501'},403,'author_unavailable'],
  [{message:'news_snapshot_expired',code:'unrelated'},400,'unavailable'],
  [{message:'secret provider details',code:'P0001'},400,'unavailable'],
  [{message:'function not available',code:'PGRST202'},404,'release_unavailable'],
 ]) {
  const t=createNewsTransport(config,async()=>response(body,status));
  await assert.rejects(t.rpc('get_my_profile_news_v3',{},token,signal()),e=>e.code===code);
 }
});
test('oversized, invalid UTF-8 and redirect RPC responses are refused',async()=>{
 const outputs=[new Response('{}',{headers:{'content-length':String(NEWS_LIMITS.responseBytes+1)}}),
  response({padding:'x'.repeat(NEWS_LIMITS.responseBytes+1)}),new Response(new Uint8Array([0xff])),
  Object.assign(new Response('{}'),{})];
 Object.defineProperty(outputs[3],'redirected',{value:true});
 for(const out of outputs){const t=createNewsTransport(config,async()=>out);
  await assert.rejects(t.rpc('get_my_profile_news_v3',{},token,signal()));}
});
test('valid mixed multilingual News with legacy public photos fits the shared bounded response',async()=>{
 const previous=process.env.NEXT_PUBLIC_SUPABASE_URL;process.env.NEXT_PUBLIC_SUPABASE_URL=config.projectOrigin;
 try {
  const wire=mixedPageWithLongPublicMedia(config.projectOrigin),bytes=Buffer.byteLength(JSON.stringify(wire));
  assert.ok(bytes>512*1024&&bytes<NEWS_LIMITS.responseBytes);
  const t=createNewsTransport(config,async url=>url.endsWith('/auth/v1/user')?response({id:U}):response(wire));
  assert.deepEqual(await createNewsService(t).read(token,command(),signal()),wire);
 } finally {if(previous===undefined)delete process.env.NEXT_PUBLIC_SUPABASE_URL;else process.env.NEXT_PUBLIC_SUPABASE_URL=previous;}
});
test('POST same-origin plus exact bearer are required before environment or service work',async()=>{
 let calls=0;const h=handler({service:{async read(){calls++;return page();}},environmentGuard:async()=>{calls++;}});
 for(const [req,status] of [
  [new Request(config.appOrigin+'/api/v2/news'),405],
  [request(command(),{headers:{host:'news-test.example',origin:'https://attacker.example',authorization:'Bearer '+token}}),403],
  [request(command(),{headers:{host:'news-test.example',origin:config.appOrigin}}),401],
 ])assert.equal((await h(req)).status,status);
 assert.equal(calls,0);
});
test('well-formed read is private no-store with no provider data in response headers',async()=>{
 const h=handler({service:serviceFixture().service}),out=await h(request());
 assert.equal(out.status,200);assert.equal(out.headers.get('cache-control'),'private, no-store');
 assert.equal(out.headers.get('referrer-policy'),'no-referrer');assert.deepEqual(await out.json(),page());
});
test('input body has a true byte limit even without content-length',async()=>{
 let calls=0;const h=handler({service:{async read(){calls++;return page();}}});
 assert.equal((await h(request(command({extra:'x'.repeat(9000)})))).status,400);
 assert.equal(calls,0);
});
test('stalled request-body read is bounded and cannot start auth',async()=>{
 let calls=0;
 const body=new ReadableStream({start(controller){controller.enqueue(new TextEncoder().encode('{'));}});
 const req=new Request(config.appOrigin+'/api/v2/news',{method:'POST',body,duplex:'half',headers:{
  host:'news-test.example',origin:config.appOrigin,authorization:'Bearer '+token,'content-type':'application/json'}});
 const out=await handler({deadlineMs:15,service:{async read(){calls++;return page();}}})(req);
 assert.equal(out.status,503);assert.equal(calls,0);
});
test('noncooperative dependency is bounded; late fulfillment never replaces returned error',async()=>{
 const pending=f.deferred();const h=handler({deadlineMs:15,service:{read:()=>pending.promise}});
 const out=await h(request());assert.equal(out.status,503);pending.resolve(page());
 assert.deepEqual(await out.json(),{error:'unavailable'});
});
test('expired view and lost actor return refreshable errors without leaking exception messages',async()=>{
 for(const [code,status] of [['snapshot_expired',409],['context_changed',409],['author_unavailable',403]]){
  const h=handler({service:{async read(){throw new NewsReadError(code);}}}),out=await h(request());
  assert.equal(out.status,status);assert.deepEqual(await out.json(),{error:code});
 }
 const out=await handler({service:{async read(){throw new Error('SECRET');}}})(request());
 assert.equal(out.status,503);assert.deepEqual(await out.json(),{error:'unavailable'});
});


test('service-only publisher remains public wire through one authenticated v2 RPC',async()=>{
 const raw=page({groups:[f.serviceGroup()]});const x=serviceFixture(raw);
 assert.equal(await x.service.read(token,command(),signal()),raw);
 assert.equal(x.calls[1][0],'start_my_profile_news_v3');
 assert.equal(x.calls.length,2);
 assert.equal(raw.groups[0].services[0].content_type,'service');
 assert.ok(!Object.hasOwn(raw.groups[0].services[0],'identityId'),'service must not be normalized twice');
});
test('service collection uses exact publisher and services group, never general service search',async()=>{
 const raw=collection({kind:'services',items:[f.service()]});const x=serviceFixture(raw);
 assert.equal(await x.service.read(token,{...actor,mode:'publisher',snapshot:V,publisherIdentityId:A,kind:'services'},signal()),raw);
 assert.deepEqual(x.calls[1],['get_my_profile_news_author_v3',{
  p_expected_user_id:U,p_expected_identity_id:I,p_view_id:V,p_author_id:A,p_content_group:'services',p_cursor:null},token]);
 for(const row of [f.service({identity_id:I}),f.service({owner_token:'secret'}),f.service({content_type:'listing'})])
  await assert.rejects(serviceFixture(collection({kind:'services',items:[row]})).service.read(token,
   {...actor,mode:'publisher',snapshot:V,publisherIdentityId:A,kind:'services'},signal()));
});
