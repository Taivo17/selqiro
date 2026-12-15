const test=require('node:test'),assert=require('node:assert/strict');
const {load,actor,groups,collection,check,group,announcement,jsonResponse,deferred,OTHER,P,S,parseNewsResponse}=require('./client-fixtures.cjs');
const {createNewsClient}=load('src/features/news/api/newsClient.ts');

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
  for(const fetcher of [async()=>new Promise(()=>{}),async()=>jsonResponse({padding:'x'.repeat(530000)})]){
    let calls=0;const client=createNewsClient({timeoutMs:8,fetcher:async(...args)=>{calls++;return fetcher(...args);}});
    await assert.rejects(()=>client.read(actor(),{mode:'groups'}));assert.equal(calls,1);
  }
  const abort=new AbortController();let calls=0,signal;
  const client=createNewsClient({fetcher:async(_url,init)=>{calls++;signal=init.signal;return new Promise(()=>{});}});
  const reading=client.read(actor({signal:abort.signal}),{mode:'groups'});abort.abort();await assert.rejects(reading,e=>e.code==='aborted');assert.equal(calls,1);assert.equal(signal.aborted,true);
});
test('invalid inputs never request the backend',async()=>{
  let calls=0;const client=createNewsClient({fetcher:async()=>{calls++;return jsonResponse(groups());}});
  for(const[who,query]of [[actor({accessToken:undefined}),{mode:'groups'}],[actor(),{mode:'publisher',publisherIdentityId:P,kind:'listings'}],
    [actor(),{mode:'groups',periodOffset:-1}],[actor(),{mode:'publisher',snapshot:S,publisherIdentityId:'bad',kind:'listings'}]])await assert.rejects(()=>client.read(who,query));
  assert.equal(calls,0);
});
