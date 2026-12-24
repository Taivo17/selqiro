'use strict';
// This suite exercises the admission and chain logic, with no network adapters.
const test = require('node:test');
const assert = require('node:assert/strict');
const {getEventListeners} = require('node:events');
const {loader} = require('../helpers/jobs-public-loader.cjs');
const dir = 'src/server/advertising-destination/';
const {lease,id,first,next,clear,threat,MAX_TRACE_AGE_MS,AD_LINK_SAFETY_NO_MATCH_TTL_MS} = require('./lease-fixture.cjs');
const page = (assessment='manual_review_required') => ({kind:'page',assessment});
const move = (location,status=302) => ({kind:'redirect',status,location});
const pin = {address:'93.184.216.34',family:4};
function fixture(snapshot, replies, options={}) {
  const events=[];
  let consumed=false, reads=0, requests=0;
  const authority={
    async take(signal) {
      events.push('take');
      if (consumed) return null;
      consumed=true;
      return options.take?options.take(signal):snapshot;
    },
    async read(key,signal) {
      events.push('read');
      assert.equal(key,id(12));
      assert.ok(!signal.aborted);
      if (options.read) return options.read(++reads);
      return structuredClone(snapshot);
    },
  };
  const {inspectReservedDestination}=loader({
    [dir+'network.ts']:{resolvePublicAddress:async(host,signal)=>{
      events.push('dns:'+host);
      return options.dns?options.dns(signal):pin;
    }},
    [dir+'exchange.ts']:{exchangePinnedPage:async(target,address,signal)=>{
      events.push('get:'+target);
      assert.equal(address,pin);
      assert.ok(!signal.aborted);
      if (options.get) return options.get(signal);
      return replies[requests++];
    }},
  })(dir+'observe.ts');
  return {events,run:signal=>inspectReservedDestination(authority,signal)};
}
function expect(result, reason, redirectCount=0) {
  assert.deepEqual(result,{reason,redirectCount,canNavigate:false,publishable:false});
  assert.ok(Object.isFrozen(result));
  assert.ok(!JSON.stringify(result).includes('shop.example.com'));
}
const requests = f => f.events.filter(e=>/^(dns|get):/.test(e));

test('a simulated single-use issuer grants one observation to two competing workers',async()=>{
  const f=fixture(lease(),[page()]);
  const both=await Promise.all([f.run(),f.run()]);
  expect(both[0],'manual_review_required');
  expect(both[1],'reservation_required');
  assert.deepEqual(requests(f),['dns:shop.example.com','get:'+first]);
  expect(await f.run(),'reservation_required');
});

test('missing, malformed, expired or changed evidence cannot trigger even DNS',async()=>{
  for (const change of [l=>l.policy='old', l=>l.issuedAt=Date.now()+10000, l=>l.expiresAt=Date.now(),
    l=>l.expiresAt=l.issuedAt+MAX_TRACE_AGE_MS+1,l=>l.saved.reviewVersion=id(19),l=>l.lookup.draftRevision=id(8),
    l=>l.saved.destinationUrl=next,l=>l.checkedDestinationUrl=next,l=>l.lookup.publishable=true,
    l=>l.saved.destinationUrl=l.checkedDestinationUrl=first+'?token=private',
    l=>l.lookup.configured=false,l=>l.lookup.check.result=threat(l.lookup.check.createdAt),
    l=>l.lookup.check=null,l=>l.lookup.check.finishedAt=Date.now(),l=>l.extra='not accepted']) {
    const s=lease();change(s);
    const f=fixture(s,[]);
    expect(await f.run(),'reservation_required');
    assert.deepEqual(f.events,['take']);
  }
});

test('each step requires distinct timely evidence including the first hop and exact order',async()=>{
  for (const change of [l=>l.redirects[0].fromCheckId=id(20),l=>l.redirects[0].checkId=id(4),
    l=>l.redirects[0].result=threat(l.issuedAt-1),l=>l.redirects[0].policyVersion='old',
    l=>l.redirects[0].result=clear(l.issuedAt+1),
    l=>l.redirects[0].result=clear(Date.now()-AD_LINK_SAFETY_NO_MATCH_TTL_MS)]) {
    const s=lease([next]);change(s);
    const f=fixture(s,[]);
    expect(await f.run(),'reservation_required');
    assert.deepEqual(f.events,['take']);
  }
  for(const s of [lease(),lease([next+'?other'])]){
    const f=fixture(s,[move('/final')]);
    expect(await f.run(),'redirect_checks_required',1);
    assert.deepEqual(requests(f),['dns:shop.example.com','get:'+first]);
  }
});

test('redirect rules reject unsafe responses before a second DNS lookup',async()=>{
  for(const [reply,reason] of [[move('https://www.shop.example.com/'),'origin_changed'],
    [move('http://shop.example.com/'),'invalid_location'],[move('//shop.example.com/'),'invalid_location'],
    [move('/next?auth=sensitive'),'invalid_location'],[move('/offer#again'),'redirect_loop'],
    [move('/next',304),'unsupported_response'],[page(),'target_mismatch']]){
    const f=fixture(lease([next]),[reply]);
    expect(await f.run(),reason);
    assert.deepEqual(requests(f),['dns:shop.example.com','get:'+first]);
  }
});

test('recheck the lease around every address resolution and after every response',async()=>{
  const s=lease([next]);
  for(const stage of [1,2,3,4,5,6]){
    const f=fixture(s,[move('/final'),page()],{read:n=>n===stage?null:s});
    expect(await f.run(),'authority_changed',stage>3?1:0);
    assert.equal(requests(f).length,[0,1,2,2,3,4][stage-1]);
  }
  const f=fixture(lease(),[page()],{read:()=>({...lease(),reservationId:id(20)})});
  expect(await f.run(),'authority_changed');
  assert.deepEqual(requests(f),[]);
});

test('an allowed chain resolves afresh, stops on an inadmissible DNS answer and cannot carry credentials',async()=>{
  let lookups=0;
  const f=fixture(lease([next]),[move('/final')],{dns:()=>++lookups===1?pin:null});
  expect(await f.run(),'address_unavailable',1);
  assert.deepEqual(requests(f),['dns:shop.example.com','get:'+first,'dns:shop.example.com']);
  const full=fixture(lease([next]),[move('/final',308),page('html_redirect')]);
  expect(await full.run(),'html_redirect',1);
  assert.deepEqual(full.events,['take','read','dns:shop.example.com','read','get:'+first,'read',
    'read','dns:shop.example.com','read','get:'+next,'read']);
});

test('three valid hops complete with manual review only, a fourth cannot dispatch',async()=>{
  const urls=[next+'1',next+'2',next+'3'];
  for(const [last,reason] of [[page(),'manual_review_required'],[move('/other'),'too_many_redirects']]){
    const f=fixture(lease(urls),[...urls.map(url=>move(url)),last]);
    expect(await f.run(),reason,3);
    assert.equal(requests(f).length,8);
  }
});

test('a provider or authority failure never leaks a URL or retries the connection',async()=>{
  const f=fixture(lease(),[],{get:()=>{throw Error('private data '+first);}});
  expect(await f.run(),'observation_failed');
  assert.deepEqual(requests(f),['dns:shop.example.com','get:'+first]);
  expect(await fixture(lease(),[{kind:'rejected'}]).run(),'response_rejected');
});

test('cancellation detaches the caller, including a stalled issuer and a late DNS answer',async()=>{
  const ctl=new AbortController();
  ctl.abort();
  const early=fixture(lease(),[]);
  expect(await early.run(ctl.signal),'interrupted');
  assert.deepEqual(early.events,[]);
  for (const stage of ['take','dns']){
    const parent=new AbortController();
    let done;
    const pending=new Promise(resolve=>{done=resolve;});
    const f=fixture(lease(),[],{[stage]:()=>{parent.abort();return pending;}});
    expect(await f.run(parent.signal),'interrupted');
    assert.equal(getEventListeners(parent.signal,'abort').length,0);
    done(stage==='dns'?pin:lease());
    await new Promise(resolve=>setImmediate(resolve));
    assert.ok(!f.events.some(e=>e.startsWith('get:')));
  }
});
