'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const {loader,config:base,origin,jwt,deferred}=require('../helpers/jobs-public-loader.cjs'),f=require('./fixtures.cjs');
const load=loader(),{createAdReviewService}=load('src/server/advertising-review/service.ts');
const {createAdReviewHandler}=load('src/server/advertising-review/handler.ts');
const {createAdReviewTransport}=load('src/server/advertising-review/transport.ts');
const {AdDraftError,adDraftObjectPath}=load('src/entities/advertising-draft/model/protocol.ts');
const config={...base,appOrigin:origin,serviceKey:jwt('service_role')};
const web=Buffer.from('test'),hash=b=>createHash('sha256').update(b).digest('hex');
const photo=f.photo({sha256:hash(web),byteLength:web.length});
const binding=()=>({reviewId:f.R,version:f.R,identityId:f.I,photo,objectPath:adDraftObjectPath(f.I,f.P)});
const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'content-type':'application/json'}});
function fixture(options={}) {
  const events=[];
  const transport={
    authenticate:async(token,user)=>{events.push(['auth',token,user]);if(options.authError)throw options.authError;return f.U;},
    readDraft:async(args)=>{events.push(['draft',args]);return {record:options.record===undefined?f.record():options.record};},
    rpc:async(name,args)=>{
      events.push([name,args]);if(options.rpc)return options.rpc(name,args);
      if(name==='get_my_advertising_review_v2')return {review:f.review(),currentRevision:f.N};
      if(name==='submit_my_advertising_review_v2')return {outcome:'applied',review:f.review()};
      if(name==='get_advertising_review_queue_v2')return {items:[],nextCursor:null};
      if(name==='get_advertising_review_detail_v2')return {review:f.review(),record:f.record(),identityId:f.I};
      if(name==='decide_advertising_review_v2')return {outcome:'applied',review:f.review({version:f.V,status:'approved',reason:f.decision().reason,decidedAt:1800000000002})};
      if(name==='get_advertising_review_photo_v1')return binding();
      throw Error('unexpected RPC '+name);
    },
    readObject:async(bucket,path)=>{events.push(['object',bucket,path]);return options.read?options.read():{status:200,bytes:web};},
  };
  return {events,service:createAdReviewService(config,{transport})};
}
const names=x=>x.events.map(e=>e[0]);

test('submit authenticates then checks persisted completeness before one revision-bound mutation',async()=>{
  const x=fixture();assert.equal((await x.service.submit('captured',f.submit())).review.id,f.R);
  assert.deepEqual(names(x),['auth','draft','submit_my_advertising_review_v2']);
  assert.deepEqual(x.events[2][1],{p_actor_user_id:f.U,p_identity_id:f.I,p_expected_revision:f.N,p_draft_id:f.J,p_content_revision:f.P,p_request_id:f.R,p_communication_language:null});
});
test('forged owner, incomplete saved creative, changed revision and unsafe URL stop before mutation',async()=>{
  for(const record of [null,f.record({revision:f.V}),f.record({draft:{...f.record().draft,photo:null}}),
    f.record({draft:{...f.record().draft,fields:f.fields({destinationUrl:'https://127.0.0.1'})}})]) {
    const x=fixture({record});await assert.rejects(x.service.submit('captured',f.submit()),e=>['conflict','input'].includes(e.code));
    assert.ok(!names(x).includes('submit_my_advertising_review_v2'));
  }
  const x=fixture({authError:new AdDraftError('context_changed')});await assert.rejects(x.service.submit('captured',f.submit()),e=>e.code==='context_changed');
  assert.deepEqual(names(x),['auth']);
});
test('unknown or mismatched submission acknowledgements never trigger another write',async()=>{
  for(const rpc of [()=>{throw Error('response lost');},()=>({outcome:'applied',review:f.review({id:f.V})}),
    ()=>({outcome:'applied',review:f.review({draftRevision:f.V})})]) {
    const x=fixture({rpc});await assert.rejects(x.service.submit('captured',f.submit()),e=>e.code==='outcome_unknown');
    assert.equal(names(x).filter(n=>n==='submit_my_advertising_review_v2').length,1);
  }
});
test('administrator operations always use verified actor and database authority, never a browser role',async()=>{
  const x=fixture();await x.service.adminList('captured',{...f.actor,cursor:null});
  await x.service.adminDetail('captured',{...f.actor,reviewId:f.R});await x.service.adminDecide('captured',f.decision());
  assert.deepEqual(names(x),['auth','get_advertising_review_queue_v2','auth','get_advertising_review_detail_v2','auth','decide_advertising_review_v2']);
  assert.equal(x.events[5][1].p_actor_user_id,f.U);assert.equal(x.events[5][1].p_expected_version,f.R);
  const denied=fixture({rpc:()=>{throw new AdDraftError('refused');}});
  await assert.rejects(denied.service.adminDetail('captured',{...f.actor,reviewId:f.R}),e=>e.code==='refused');
  await assert.rejects(x.service.adminDecide('captured',{...f.decision(),isAdmin:true}),e=>e.code==='input');
});
test('admin decision acknowledges only its own operation, status and exact reason',async()=>{
  for(const changes of [{version:f.R},{status:'needs_changes'},{reason:'Different public explanation'}]) {
    const x=fixture({rpc:()=>({outcome:'applied',review:f.review({version:f.V,status:'approved',reason:f.decision().reason,decidedAt:1800000000002,...changes})})});
    await assert.rejects(x.service.adminDecide('captured',f.decision()),e=>e.code==='outcome_unknown');
    assert.equal(names(x).filter(n=>n==='decide_advertising_review_v2').length,1);
  }
});
test('reason-free approval is authenticated, forwarded as SQL null and acknowledged exactly',async()=>{
  const x=fixture({rpc:(name,args)=>{
    assert.equal(name,'decide_advertising_review_v2'); assert.equal(args.p_reason,null);
    return {outcome:'applied',review:f.review({version:f.V,status:'approved',reason:null,decidedAt:1800000000002})};
  }});
  const result=await x.service.adminDecide('captured',f.decision({reason:null}));
  assert.deepEqual(names(x),['auth','decide_advertising_review_v2']);
  assert.equal(result.review.reason,null); assert.equal(result.review.publishable,false);
  for(const reason of [null,'','too short']) {
    const invalid=fixture();
    await assert.rejects(invalid.service.adminDecide('captured',f.decision({decision:'needs_changes',reason})),e=>e.code==='input');
    assert.equal(invalid.events.length,0);
  }
  const denied=fixture({authError:new AdDraftError('context_changed')});
  await assert.rejects(denied.service.adminDecide('captured',f.decision({reason:null})),e=>e.code==='context_changed');
  assert.deepEqual(names(denied),['auth']);
});
test('a null approval reason cannot be replaced by a fabricated or legacy note in its acknowledgement',async()=>{
  const x=fixture();
  await assert.rejects(x.service.adminDecide('captured',f.decision({reason:null})),e=>e.code==='outcome_unknown');
  assert.equal(names(x).filter(n=>n==='decide_advertising_review_v2').length,1);
});
test('private review image is byte-checked and reauthorized after retrieval',async()=>{
  const x=fixture();assert.deepEqual(await x.service.adminPhoto('captured',{...f.actor,reviewId:f.R,expectedVersion:f.R,photoId:f.P}),web);
  assert.deepEqual(names(x),['auth','get_advertising_review_photo_v1','object','get_advertising_review_photo_v1']);
  assert.deepEqual(x.events[2].slice(1),['listing-publication-private',adDraftObjectPath(f.I,f.P)]);
  let count=0;const changed=fixture({rpc:()=>{if(++count===1)return binding();throw new AdDraftError('conflict');}});
  await assert.rejects(changed.service.adminPhoto('captured',{...f.actor,reviewId:f.R,expectedVersion:f.R,photoId:f.P}),e=>e.code==='conflict');
});
test('unbound Storage path, changed review version and corrupt media never leave the service',async()=>{
  for(const change of [{objectPath:'other/private'},{version:f.V},{photo:{...photo,id:f.J}}]) {
    const x=fixture({rpc:()=>({...binding(),...change})});
    await assert.rejects(x.service.adminPhoto('captured',{...f.actor,reviewId:f.R,expectedVersion:f.R,photoId:f.P}),e=>e.code==='outcome_unknown');
    assert.ok(!names(x).includes('object'));
  }
  const x=fixture({read:()=>({status:200,bytes:Buffer.from('oops')})});
  await assert.rejects(x.service.adminPhoto('captured',{...f.actor,reviewId:f.R,expectedVersion:f.R,photoId:f.P}),e=>e.code==='outcome_unknown');
});
test('transport confines all network access to verified project endpoints and redacts DB errors',async()=>{
  const calls=[],t=createAdReviewTransport(config,async(url,init)=>{calls.push({url,init});return json(url.endsWith('/auth/v1/user')?{id:f.U}:{review:null,currentRevision:null});});
  assert.equal(await t.authenticate('captured',f.U),f.U);await t.rpc('get_my_advertising_review_v2',{p_actor_user_id:f.U,p_identity_id:f.I});
  assert.equal(calls[0].init.headers.authorization,'Bearer captured');assert.equal(calls[1].init.headers.authorization,'Bearer '+config.serviceKey);
  assert.equal(calls[1].init.redirect,'error');assert.equal(calls[1].init.cache,'no-store');
  assert.ok(calls.every(c=>c.url.startsWith(config.projectOrigin+'/')));
  await assert.rejects(t.rpc('activate_advertisement',{}),e=>e.code==='unavailable');
  const hidden=createAdReviewTransport(config,async()=>json({code:'42501',message:'private table content'},403));
  await assert.rejects(hidden.rpc('get_advertising_review_queue_v2',{}),e=>e.code==='outcome_unknown'&&!e.message.includes('private'));
  const denied=createAdReviewTransport(config,async()=>json({code:'42501',message:'AD_REVIEW_FORBIDDEN'},403));
  await assert.rejects(denied.rpc('get_advertising_review_queue_v2',{}),e=>e.code==='refused');
});
function request(value,headers={}) {return new Request(origin+'/api/v2/advertising-review/submit',{method:'POST',headers:{origin,host:new URL(origin).host,
  authorization:'Bearer captured','content-type':'application/json',...headers},body:JSON.stringify(value)});}
function handler(options={}) {
  const calls=[];const service={ownerRead:async()=>({review:null,currentRevision:null}),submit:async(...a)=>{calls.push(a);return {outcome:'applied',review:f.review()};},
    adminList:async()=>({items:[],nextCursor:null}),adminDetail:async()=>({review:f.review(),record:f.record(),identityId:f.I}),
    adminDecide:async()=>({outcome:'applied',review:f.review()}),adminPhoto:async()=>web,...options.service};
  return {calls,run:createAdReviewHandler(config,{service,environmentGuard:async()=>{},...options})};
}
test('HTTP rejects cross-origin, wronghost, unknown action and injected authority before any write',async()=>{
  const h=handler();
  for(const headers of [{origin:'https://attacker.com'},{host:'attacker.com'},{authorization:'Bearer bad token'}])
    assert.ok((await h.run(request(f.submit(),headers),'submit')).status>=400);
  assert.equal((await h.run(request(f.submit()),'publish')).status,404);
  assert.equal((await h.run(request({...f.submit(),approved:true}),'submit')).status,400);
  assert.equal((await h.run(request({value:'x'.repeat(17000)}),'submit')).status,400);assert.equal(h.calls.length,0);
});
test('HTTP projections and media are private no-store; stalled writes stay unknown',async()=>{
  const h=handler();const response=await h.run(request(f.submit()),'submit');assert.equal(response.status,200);
  assert.equal(response.headers.get('cache-control'),'private, no-store');assert.equal(h.calls[0][0],'captured');
  const image=await h.run(request({...f.actor,reviewId:f.R,expectedVersion:f.R,photoId:f.P}),'admin-photo');
  assert.equal(image.headers.get('content-type'),'image/webp');assert.equal(image.headers.get('cross-origin-resource-policy'),'same-origin');
  const pending=deferred(),slow=handler({deadlineMs:10,service:{submit:()=>pending.promise}});
  const stalled=await slow.run(request(f.submit()),'submit');assert.equal(stalled.status,503);assert.deepEqual(await stalled.json(),{error:'outcome_unknown'});
  pending.resolve({outcome:'applied',review:f.review()});
});

test('saved private and indirect destinations stop before submission RPC',async()=>{
  for(const destinationUrl of ['https://shop.example.com/?auth=private',
    'https://shop.example.com/?next=https%3A%2F%2Fother.example.com','https://shop.example.com/%0A']){
    const record=f.record({draft:{...f.record().draft,fields:f.fields({destinationUrl})}});
    const x=fixture({record});
    await assert.rejects(x.service.submit('captured',f.submit()),error=>error.code==='input');
    assert.deepEqual(names(x),['auth','draft']);
  }
});

test('admin HTTP detail excludes only inactive text and leaves the stored draft, targeting and version intact',async()=>{
  for(const format of ['banner','card','legacy']){
    const saved=JSON.parse(f.fields({scope:'local',centerId:f.V,radiusKm:'25',description:'Private card copy'}));
    if(format==='legacy'){saved.version=2;delete saved.presentation;}
    else saved.presentation.format=format;
    const record=f.record();
    record.draft.fields=JSON.stringify(saved);
    const detail={review:f.review(),identityId:f.I,record},before=JSON.stringify(detail);
    const service={adminDetail:async()=>detail};
    const response=await handler({service}).run(request({...f.actor,reviewId:f.R}),'admin-detail');
    assert.equal(response.status,200);
    const raw=await response.text();
    assert.equal(raw.includes('Private card copy'),format!=='banner');
    const {parseAdReviewDetail}=load('src/entities/advertising-review/model/readers.ts');
    const projected=parseAdReviewDetail(JSON.parse(raw));
    assert.equal(JSON.stringify(detail),before);
    assert.deepEqual(projected.review,detail.review);
    const expected=structuredClone(saved);
    if(format==='banner')expected.fields.description='';
    assert.deepEqual(JSON.parse(projected.record.draft.fields),expected);
    assert.deepEqual(projected.record.draft.photo,record.draft.photo);
    assert.equal(projected.record.revision,record.revision);
  }
});
test('stale admin detail stays empty when no current creative is available',async()=>{
  const detail={review:f.review({status:'stale'}),identityId:f.I,record:null};
  const h=handler({service:{adminDetail:async()=>detail}});
  const response=await h.run(request({...f.actor,reviewId:f.R}),'admin-detail');
  assert.equal(response.status,200);assert.deepEqual(await response.json(),detail);
});
