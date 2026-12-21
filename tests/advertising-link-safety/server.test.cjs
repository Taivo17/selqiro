'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {loader,config:base,origin,jwt}=require('../helpers/jobs-public-loader.cjs'),f=require('../advertising-review/fixtures.cjs');
const load=loader(),{createAdLinkSafetyService}=load('src/server/advertising-link-safety/service.ts');
const {createAdLinkSafetyHandler}=load('src/server/advertising-link-safety/handler.ts');
const {createAdLinkSafetyTransport}=load('src/server/advertising-link-safety/transport.ts');
const {createAdLinkSafetyAutomatic}=load('src/server/advertising-link-safety/automatic.ts');
const {adLinkSafetyTarget}=load('src/server/advertising-link-safety/target.ts');
const {AdDraftError}=load('src/entities/advertising-draft/model/protocol.ts');
const {AdLinkSafetyProviderError}=load('src/server/advertising-link-safety/provider.ts');
const policy='web-risk-lookup-v1',requestId='88888888-8888-4888-8888-888888888888',stamp=1800000000010;
const config={...base,appOrigin:origin,serviceKey:jwt('service_role')};
const read=(extra={})=>({...f.actor,reviewId:f.R,expectedVersion:f.R,...extra});
const check=(extra={})=>({...read(),requestId,...extra});
const result=(extra={})=>({verdict:'no_known_threats',threatTypes:[],checkedAt:stamp+1,expiresAt:stamp+3600001,...extra});
const reverse=value=>Array.isArray(value)?value.map(reverse):value&&typeof value==='object'?Object.fromEntries(Object.entries(value).reverse().map(([k,v])=>[k,reverse(v)])):value;
function fixture(options={}){
  const events=[],state={job:null,revoked:false},review=f.review(options.review),record=f.record(options.record);
  if(options.url)record.draft.fields=f.fields({destinationUrl:options.url});
  const stored=()=>({reviewId:f.R,reviewVersion:review.version,draftRevision:review.draftRevision,check:state.job,scope:'submitted_url_only',publishable:false});
  const transport={authenticate:async(token,user)=>{events.push(['auth',token,user]);if(state.revoked)throw new AdDraftError('unauthorized');return options.wrongUser?f.I:f.U;},
    rpc:async(name,args)=>{
      events.push([name,args]);
      if(name==='claim_advertising_link_safety_v1'){
        if(options.claimFailure)throw Error('lost claim response');
        if(options.limited)return {outcome:'limited',job:null};
        if(options.badClaim)return {outcome:'claimed',job:{...state.job,id:f.V}};
        if(state.job)return {outcome:'existing',job:state.job};
        state.job={id:args.p_request_id,reviewId:f.R,draftRevision:f.N,policyVersion:policy,state:'running',createdAt:stamp,
          finishedAt:null,result:null,error:null,source:'lookup',retryAt:stamp+60000};
        if(options.approveAfterClaim){review.version=f.V;review.status='approved';}
        return {outcome:'claimed',job:state.job};
      }
      if(name==='finish_advertising_link_safety_v1'){
        const unknown=['timeout','provider_failed','interrupted'].includes(args.p_error);
        state.job={...state.job,state:options.staleFinish?'stale':args.p_error?(unknown?'unknown':'failed'):'completed',finishedAt:stamp+2,
          result:options.staleFinish?null:reverse(args.p_result),error:options.staleFinish?'stale':args.p_error,retryAt:args.p_error?stamp+60002:null};
        if(options.lostFinish)throw Error('lost finish response');
        return state.job;
      }
      if(name==='read_advertising_link_safety_v1'){
        if(args.p_expected_version!==review.version)throw new AdDraftError('conflict');
        if(options.staleFinish)throw new AdDraftError('conflict');
        return stored();
      }
      throw Error('unexpected RPC '+name);
    }};
  const reviews={adminDetail:async()=>{events.push(['detail']);if(options.savedReadError)throw options.savedReadError;return {review,record,identityId:f.I};},
    ownerRead:async()=>{events.push(['ownerRead']);if(options.savedReadError)throw options.savedReadError;return {review,currentRevision:f.N};}};
  const drafts={ownerRead:async()=>{events.push(['draftRead']);return {record};}};
  const provider={lookup:async url=>{events.push(['provider',url]);if(options.revokeDuringProvider)state.revoked=true;
    if(options.providerError)throw options.providerError;return result(options.result);}};
  return {events,state,review,record,service:createAdLinkSafetyService(config,{transport,reviews,drafts,provider,
    nextId:()=>requestId,now:()=>stamp+2,linkConfig:options.disabled?null:{apiKey:'synthetic-not-an-api-key-123456',timeoutMs:5000}})};
}
const names=x=>x.events.map(e=>e[0]);
test('only an authorized durable claim permits lookup of the exact saved URL; result and actor are rechecked',async()=>{
  const x=fixture();const r=await x.service.adminCheck('captured',check());
  assert.equal(r.check.state,'completed');assert.deepEqual(r.check.result,result());assert.equal(r.publishable,false);assert.equal(r.scope,'submitted_url_only');
  const claim=x.events.find(e=>e[0]==='claim_advertising_link_safety_v1')[1];
  assert.equal(claim.p_actor_mode,'admin');assert.equal(claim.p_expected_version,f.R);assert.equal(claim.p_request_id,requestId);assert.equal(claim.p_policy_version,policy);
  assert.ok(names(x).indexOf('claim_advertising_link_safety_v1')<names(x).indexOf('provider'));
  assert.ok(names(x).lastIndexOf('auth')>names(x).indexOf('provider'));
  assert.deepEqual(x.events.find(e=>e[0]==='provider'),['provider','https://example.com/pakkumine']);
  assert.ok(!names(x).some(n=>/decide|publish|energy|activate/i.test(n)));
});
test('owner check reads only the captured owner current draft; read and disabled paths never call the provider',async()=>{
  const x=fixture();await x.service.ownerRead('captured',read());assert.deepEqual(names(x),['auth','read_advertising_link_safety_v1']);
  await x.service.ownerCheck('captured',check());assert.ok(names(x).includes('draftRead'));assert.equal(names(x).includes('detail'),false);
  assert.equal(x.events.find(e=>e[0]==='claim_advertising_link_safety_v1')[1].p_actor_mode,'owner');
  const disabled=fixture({disabled:true});const r=await disabled.service.ownerCheck('captured',check());
  assert.equal(r.configured,false);assert.equal(r.check,null);assert.deepEqual(names(disabled),['auth','read_advertising_link_safety_v1']);
  assert.equal(await disabled.service.prepareAutomatic('captured',f.actor,f.review()),null);
});
test('browser cannot provide a URL, provider output or actor mode; forged actor fails before reservation',async()=>{
  for(const extra of [{url:'https://attacker.example/'},{result:result()},{actorMode:'admin'}]){
    const x=fixture();await assert.rejects(x.service.ownerCheck('captured',check(extra)),e=>e.code==='input');assert.equal(x.events.length,0);
  }
  const wrong=fixture({wrongUser:true});await assert.rejects(wrong.service.adminCheck('captured',check()),e=>e.code==='context_changed');assert.deepEqual(names(wrong),['auth']);
});
test('failed or limited reservation never sends the target; existing cached or completed work never repeats',async()=>{
  for(const options of [{limited:true},{claimFailure:true}]){
    const x=fixture(options);await assert.rejects(x.service.adminCheck('captured',check()),e=>['unavailable','outcome_unknown'].includes(e.code));
    assert.ok(!names(x).includes('provider'));assert.ok(!names(x).includes('detail'));
  }
  const x=fixture();await x.service.adminCheck('captured',check());await x.service.adminCheck('captured',check({requestId:f.V}));
  assert.equal(names(x).filter(n=>n==='provider').length,1);
});
test('changed saved draft or stale review is never sent to provider, while content approval preserves the bound check',async()=>{
  for(const options of [{record:{revision:f.V}},{review:{status:'stale'}},{review:{status:'needs_changes'}}]){
    const x=fixture(options);await x.service.adminCheck('captured',check());assert.ok(!names(x).includes('provider'));assert.equal(x.state.job.result,null);
  }
  const approved=fixture({approveAfterClaim:true});await assert.rejects(approved.service.adminCheck('captured',check()),e=>e.code==='conflict');
  assert.equal(approved.state.job.state,'completed');assert.equal(names(approved).filter(n=>n==='provider').length,1);
  assert.equal((await approved.service.adminRead('captured',read({expectedVersion:f.V}))).check.state,'completed');
});
test('obvious credential URLs are withheld instead of silently stripping credentials and checking a different URL',async()=>{
  for(const url of ['https://example.com/?access_token=secret','https://example.com/#access_token=secret','https://example.com/#/login?api_key=secret',
    'https://example.com/?PASSWORD=secret','https://example.com/?x-amz-signature=secret','https://127.0.0.1/','http://example.com/',' https://example.com/']){
    assert.equal(adLinkSafetyTarget(url),null);
  }
  assert.equal(adLinkSafetyTarget('https://example.com/pakkumine?id=32&utm_source=selqiro#info'),'https://example.com/pakkumine?id=32&utm_source=selqiro#info');
  const x=fixture({url:'https://example.com/?access_token=secret'});await x.service.ownerCheck('captured',check());
  assert.equal(x.state.job.state,'failed');assert.equal(x.state.job.error,'invalid_url');assert.ok(!names(x).includes('provider'));
});
test('provider receives the exact saved URI spelling used by database cache and admission keys',async()=>{
  for(const url of ['https://EXAMPLE.com','https://example.com:443/pakkumine','https://example.com/töö']){
    assert.equal(adLinkSafetyTarget(url),url);
    const x=fixture({url});await x.service.ownerCheck('captured',check());
    assert.deepEqual(x.events.find(e=>e[0]==='provider'),['provider',url]);
  }
});
test('timeout, malformed output and rate-limit failures are inconclusive and keep counted reservations',async()=>{
  for(const code of ['timeout','invalid_result','provider_failed']){
    const x=fixture({providerError:new AdLinkSafetyProviderError(code,true,900000)});const r=await x.service.adminCheck('captured',check());
    assert.equal(r.check.result,null);assert.equal(r.check.error,code);assert.equal(r.check.state,code==='invalid_result'?'failed':'unknown');
    assert.equal(x.events.find(e=>e[0]==='finish_advertising_link_safety_v1')[1].p_retry_after_ms,900000);
    await x.service.adminCheck('captured',check({requestId:f.V}));assert.equal(names(x).filter(n=>n==='provider').length,1);
  }
});
test('saved-context transport failures are interrupted before provider I/O and cannot trigger provider-error backoff',async()=>{
  for(const mode of ['owner','admin'])for(const savedReadError of [new AdDraftError('unavailable'),new AdDraftError('outcome_unknown'),Error('saved-context read failed')]){
    const x=fixture({savedReadError});const r=await x.service[mode+'Check']('captured',check());
    assert.equal(r.check.result,null);assert.equal(r.check.error,'interrupted');assert.equal(r.check.state,'unknown');
    assert.equal(names(x).includes('provider'),false);
    assert.equal(x.events.find(e=>e[0]==='finish_advertising_link_safety_v1')[1].p_error,'interrupted');
  }
});
test('provider data already expired or from an impossible future cannot become a completed result',async()=>{
  for(const bad of [{verdict:'threat_detected',threatTypes:['MALWARE'],checkedAt:stamp-20,expiresAt:stamp-1},
    {checkedAt:stamp+31000,expiresAt:stamp+3631000}, {verdict:'safe'}]){
    const x=fixture({result:bad});await x.service.adminCheck('captured',check());assert.equal(x.state.job.state,'failed');assert.equal(x.state.job.error,'invalid_result');
  }
});
test('revoked bearer, stale finish or lost acknowledgement cannot expose a result or repeat external work',async()=>{
  const revoked=fixture({revokeDuringProvider:true});await assert.rejects(revoked.service.ownerCheck('captured',check()),e=>e.code==='unauthorized');
  assert.equal(revoked.state.job.state,'running');assert.equal(names(revoked).includes('finish_advertising_link_safety_v1'),false);
  const stale=fixture({staleFinish:true});await assert.rejects(stale.service.adminCheck('captured',check()),e=>e.code==='conflict');assert.equal(stale.state.job.result,null);
  const lost=fixture({lostFinish:true});await assert.rejects(lost.service.adminCheck('captured',check()),e=>e.code==='outcome_unknown');
  assert.equal((await lost.service.adminRead('captured',read())).check.state,'completed');
  await lost.service.adminCheck('captured',check());assert.equal(names(lost).filter(n=>n==='provider').length,1);
});
test('automatic owner check is an awaited bounded task after a durable reservation',async()=>{
  const x=fixture(),task=await x.service.prepareAutomatic('captured',f.actor,f.review());assert.ok(task);assert.equal(names(x).includes('provider'),false);
  await task.run();assert.equal(x.state.job.state,'completed');assert.ok(names(x).includes('draftRead'));assert.equal(names(x).includes('detail'),false);
});
test('automatic lifecycle runs only on a fresh applied submission; unavailable helper never reverses submission',async()=>{
  const scheduled=[],calls=[],service={prepareAutomatic:async()=>{calls.push('prepare');return {run:async signal=>{calls.push('run');assert.equal(signal.aborted,false);}};}};
  const automatic=createAdLinkSafetyAutomatic(service,work=>scheduled.push(work)),signal=new AbortController().signal;
  for(const outcome of ['replayed','existing'])await automatic('captured',f.submit(),{outcome,review:f.review()},signal,Date.now());
  await automatic('captured',f.submit(),{outcome:'applied',review:f.review()},signal,Date.now()-20000);assert.equal(calls.length,0);
  await automatic('captured',f.submit(),{outcome:'applied',review:f.review()},signal,Date.now());assert.deepEqual(calls,['prepare']);
  await scheduled[0]();assert.deepEqual(calls,['prepare','run']);
  await createAdLinkSafetyAutomatic({prepareAutomatic:async()=>{throw new AdDraftError('unavailable');}},()=>{throw Error('not called');})
    ('captured',f.submit(),{outcome:'applied',review:f.review()},signal,Date.now());
});
function request(value,headers={}){return new Request(origin+'/api/v2/advertising-link-safety/owner-check',{method:'POST',headers:{origin,host:new URL(origin).host,
  authorization:'Bearer captured','content-type':'application/json',...headers},body:JSON.stringify(value)});}
test('HTTP actions are protected, bounded and fixed-mode; response never permits public caching',async()=>{
  const calls=[],service=Object.fromEntries(['ownerRead','adminRead','ownerCheck','adminCheck'].map(n=>[n,async(...args)=>{calls.push([n,...args]);return {configured:false};}]));
  const handler=createAdLinkSafetyHandler(config,{service,environmentGuard:async()=>{}});
  for(const headers of [{origin:'https://attacker.example'},{host:'attacker.example'},{authorization:'Bearer invalid token'}])assert.ok((await handler(request(check(),headers),'owner-check')).status>=400);
  assert.equal((await handler(request(check()),'publish')).status,404);assert.equal((await handler(request(check({actorMode:'admin'})),'owner-check')).status,400);
  assert.equal((await handler(request({text:'x'.repeat(4100)}),'owner-check')).status,400);assert.equal(calls.length,0);
  for(const [action,method] of [['owner-check','ownerCheck'],['admin-check','adminCheck'],['owner-read','ownerRead'],['admin-read','adminRead']]){
    const response=await handler(request(action.endsWith('check')?check():read()),action);assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'private, no-store');
    assert.equal(calls.at(-1)[0],method);assert.equal(calls.at(-1)[1],'captured');
  }
});
test('service transport confines privileged credentials to exact project RPCs and hides raw errors',async()=>{
  const calls=[],transport=createAdLinkSafetyTransport(config,async(url,init)=>{calls.push({url,init});return new Response('{}',{headers:{'content-type':'application/json'}});});
  await transport.rpc('read_advertising_link_safety_v1',{p_actor_user_id:f.U,p_identity_id:f.I,p_review_id:f.R,p_expected_version:f.R,p_actor_mode:'owner'});
  assert.ok(calls[0].url.startsWith(config.projectOrigin+'/rest/v1/rpc/'));assert.equal(calls[0].init.redirect,'error');assert.equal(calls[0].init.cache,'no-store');
  assert.equal(calls[0].init.headers.authorization,'Bearer '+config.serviceKey);
  await assert.rejects(transport.rpc('decide_advertising_review_v2',{}),e=>e.code==='unavailable');assert.equal(calls.length,1);
  const hidden=createAdLinkSafetyTransport(config,async()=>new Response(JSON.stringify({message:'private table content',code:'42501'}),{status:403}));
  await assert.rejects(hidden.rpc('read_advertising_link_safety_v1',{}),e=>e.code==='outcome_unknown'&&!e.message.includes('private'));
});
