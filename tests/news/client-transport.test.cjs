const test=require('node:test'),assert=require('node:assert/strict');
const {load,actor,groups,collection,check,group,announcement,service,serviceId,jsonResponse,deferred,OTHER,P,S,parseNewsResponse}=require('./client-fixtures.cjs');
const {createNewsClient}=load('src/features/news/api/newsClient.ts');
const {NEWS_LIMITS}=load('src/entities/news/model/protocol.ts');
const {mixedPageWithLongPublicMedia}=require('./mixed-size-fixture.cjs');

test('transport captures actor and query, uses same-origin bounded no-store read and normalises real public cards',async()=>{
  const calls=[],reply=deferred(),who=actor(),query={mode:'groups',periodOffset:0,cursor:null};
  const client=createNewsClient({fetcher:async(url,init)=>{calls.push({url,init});return reply.promise;}});
  const pending=client.read(who,query);who.accessToken='mutated';query.periodOffset=1;reply.resolve(jsonResponse(groups()));
  const page=await pending;assert.equal(page.groups[0].previews[0].contentType,'listing');assert.equal(page.groups[0].previews[0].displayPrice.priceLabel,'25 €');
  assert.equal(calls[0].url,'/api/v2/news');assert.equal(calls[0].init.headers.get('authorization'),'Bearer synthetic.captured.bearer');
  assert.equal(JSON.parse(calls[0].init.body).periodOffset,0);assert.equal(calls[0].init.cache,'no-store');assert.equal(calls[0].init.redirect,'error');assert.equal(calls[0].init.credentials,'omit');
});
test('actor, snapshot, publisher, kind and period are bound to each accepted response',async()=>{
  const cases=[[{mode:'groups',periodOffset:0},groups({actorIdentityId:OTHER})],
    [{mode:'groups',snapshot:S,periodOffset:0},groups({snapshot:OTHER})],
    [{mode:'groups',periodOffset:0},groups({periodOffset:1})],
    [{mode:'publisher',snapshot:S,periodOffset:0,publisherIdentityId:P,kind:'listings'},collection({publisher:{identityId:OTHER,slug:'other',displayName:'Other',avatarUrl:null}})]];
  for(const[query,wire]of cases){const client=createNewsClient({fetcher:async()=>jsonResponse(wire)});await assert.rejects(()=>client.read(actor(),query),e=>e.code==='response');}
});
test('service collection query uses the public service protocol and cannot accept a listings response',async()=>{
  const query={mode:'publisher',snapshot:S,periodOffset:0,publisherIdentityId:P,kind:'services',cursor:null},requests=[];
  const client=createNewsClient({fetcher:async(_url,init)=>{requests.push(JSON.parse(init.body));return jsonResponse(collection({kind:'services',items:[service(7)]}));}});
  const page=await client.read(actor(),query);assert.equal(requests[0].kind,'services');assert.equal(page.items[0].id,serviceId(7));assert.equal(page.items[0].priceAmount,'45');
  const wrong=createNewsClient({fetcher:async()=>jsonResponse(collection())});await assert.rejects(()=>wrong.read(actor(),query),e=>e.code==='response');
});
test('parser rejects private fields, mixed owner announcements and oversized groups/previews',()=>{
  for(const wire of [groups({privateUserId:OTHER}),groups({groups:[group({announcement:announcement({identityId:OTHER})})]}),
    groups({groups:[group({previews:[...group().previews,group().previews[0]]})]}),groups({groups:Array.from({length:11},()=>group())})])assert.throws(()=>parseNewsResponse(wire));
  assert.throws(()=>parseNewsResponse(groups({groups:[group({announcement:{...announcement(),revision:OTHER}})]})));
});
test('401/409 failures expose safe local error codes, never remote error text',async()=>{
  for(const[status,wire,expected]of [[401,{error:'private text'},'unauthorized'],[409,{error:'context_changed'},'context_changed'],[409,{error:'snapshot_expired'},'view_expired'],[409,{error:'snapshot_invalid'},'view_expired'],[503,{error:'secret'},'unavailable']]){
    const client=createNewsClient({fetcher:async()=>jsonResponse(wire,status)});await assert.rejects(()=>client.read(actor(),{mode:'groups'}),e=>e.code===expected&&!e.message.includes('secret'));
  }
});
test('timeouts, oversized replies and aborted actor issue one request with no hidden retry',async()=>{
  for(const fetcher of [async()=>new Promise(()=>{}),async()=>jsonResponse({padding:'x'.repeat(NEWS_LIMITS.responseBytes+1)})]){
    let calls=0;const client=createNewsClient({timeoutMs:8,fetcher:async(...args)=>{calls++;return fetcher(...args);}});
    await assert.rejects(()=>client.read(actor(),{mode:'groups'}));assert.equal(calls,1);
  }
  const abort=new AbortController();let calls=0,signal;
  const client=createNewsClient({fetcher:async(_url,init)=>{calls++;signal=init.signal;return new Promise(()=>{});}});
  const reading=client.read(actor({signal:abort.signal}),{mode:'groups'});abort.abort();await assert.rejects(reading,e=>e.code==='aborted');assert.equal(calls,1);assert.equal(signal.aborted,true);
});
test('client accepts the mixed public page above the former byte limit without losing services or notices',async()=>{
  const origin='https://abcdefghijklmnopqrst.supabase.co',previous=process.env.NEXT_PUBLIC_SUPABASE_URL;
  process.env.NEXT_PUBLIC_SUPABASE_URL=origin;
  try {
    const wire=mixedPageWithLongPublicMedia(origin),bytes=Buffer.byteLength(JSON.stringify(wire));
    assert.ok(bytes>512*1024&&bytes<NEWS_LIMITS.responseBytes);
    const client=createNewsClient({fetcher:async()=>jsonResponse(wire)}),page=await client.read(actor(),{mode:'groups'});
    assert.equal(page.groups.length,10);
    for(const group of page.groups){assert.equal(group.previews.length,4);assert.equal(group.services.length,4);assert.ok(group.announcement);}
    const oversized=createNewsClient({timeoutMs:5000,fetcher:async()=>jsonResponse({padding:'x'.repeat(NEWS_LIMITS.responseBytes+1)})});
    await assert.rejects(()=>oversized.read(actor(),{mode:'groups'}),error=>error.code==='unavailable',
      'oversized valid JSON must be stopped at the byte boundary, before schema parsing');
  } finally {if(previous===undefined)delete process.env.NEXT_PUBLIC_SUPABASE_URL;else process.env.NEXT_PUBLIC_SUPABASE_URL=previous;}
});
test('invalid inputs never request the backend',async()=>{
  let calls=0;const client=createNewsClient({fetcher:async()=>{calls++;return jsonResponse(groups());}});
  for(const[who,query]of [[actor({accessToken:undefined}),{mode:'groups'}],[actor(),{mode:'publisher',publisherIdentityId:P,kind:'listings'}],
    [actor(),{mode:'groups',periodOffset:-1}],[actor(),{mode:'publisher',snapshot:S,publisherIdentityId:'bad',kind:'listings'}]])await assert.rejects(()=>client.read(who,query));
  assert.equal(calls,0);
});
