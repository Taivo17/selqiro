'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {load,config,signal,suggest,save,snapshot,json,NEXT,deferred}=require('./server-fixture.cjs');
const {createProfileLocationHandler}=load('src/server/profile-location/handler.ts');
const {createLocationTransport}=load('src/server/profile-location/transport.ts');
const {LocationError}=load('src/server/profile-location/errors.ts');
function request(value,changes={}) {
  return new Request(config.appOrigin+'/api/v2/profile-location/save-v3',{method:'POST',headers:{
    origin:config.appOrigin,host:new URL(config.appOrigin).host,authorization:'Bearer captured-token','content-type':'application/json',...changes.headers},
    body:JSON.stringify(value),...Object.fromEntries(Object.entries(changes).filter(([key])=>key!=='headers'))});
}
function handler(options={}) {
  const calls=[];
  const service={suggest:async(...args)=>{calls.push(['old-suggest',...args]);return {suggestions:[]};},
    save:async(...args)=>{calls.push(['old-save',...args]);return {profile:{},location:null};}};
  const addressService={suggest:async(...args)=>{calls.push(['address-suggest',...args]);return {suggestions:[]};},
    save:async(...args)=>{calls.push(['save-v3',...args]);return snapshot({revision:NEXT});},...options.addressService};
  return {calls,run:createProfileLocationHandler(config,null,{service,addressService,environmentGuard:async()=>{},...options})};
}
test('new actions use the existing same-origin authentication boundary and captured user token',async()=>{
  const h=handler();
  for(const action of ['address-suggest','save-v3']){
    const body=action==='address-suggest'?suggest():save();
    const response=await h.run(request(body),action);
    assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'private, no-store');
    assert.equal(h.calls.at(-1)[0],action);assert.equal(h.calls.at(-1)[1],'captured-token');assert.deepEqual(h.calls.at(-1)[2],body);
  }
  const count=h.calls.length;
  assert.equal((await h.run(request(save(),{headers:{origin:'https://other.test'}}),'save-v3')).status,403);
  assert.equal((await h.run(request(save(),{headers:{host:'other.test'}}),'save-v3')).status,403);
  assert.equal((await h.run(request(save(),{headers:{authorization:'bad'}}),'save-v3')).status,401);
  assert.equal((await h.run(request(save()),'unapproved')).status,404);
  assert.equal(h.calls.length,count);
});
test('new action body bound is finite while the old action limit is unchanged',async()=>{
  const h=handler();
  assert.equal((await h.run(request({value:'x'.repeat(66000)}),'save-v3')).status,400);
  assert.equal((await h.run(request({value:'x'.repeat(33000)}),'save')).status,400);
  assert.equal(h.calls.length,0);
  assert.equal((await h.run(request({value:'x'.repeat(33000)}),'save-v3')).status,200);
  assert.equal(h.calls.length,1);
});
test('existing suggest/save handlers retain their exact dispatch',async()=>{
  const h=handler();
  await h.run(request({}), 'suggest');await h.run(request({}), 'save');
  assert.deepEqual(h.calls.map(row=>row[0]),['old-suggest','old-save']);
});
test('provider and database details remain redacted and known conflict keeps its status',async()=>{
  const h=handler({addressService:{save:async()=>{throw Error('secret provider URL and key');}}});
  const response=await h.run(request(save()),'save-v3');assert.equal(response.status,503);assert.deepEqual(await response.json(),{error:'unknown'});
  const c=handler({addressService:{save:async()=>{throw new LocationError('conflict');}}});
  const conflict=await c.run(request(save()),'save-v3');assert.equal(conflict.status,409);assert.deepEqual(await conflict.json(),{error:'conflict'});
});
test('deadline returns unknown and aborts the in-flight new service without a retry',async()=>{
  const pending=deferred();let calls=0,captured;
  const h=handler({deadlineMs:10,addressService:{save:async(_token,_body,signal)=>{calls++;captured=signal;return pending.promise;}}});
  const response=await h.run(request(save()),'save-v3');
  assert.equal(response.status,503);assert.deepEqual(await response.json(),{error:'unknown'});assert.equal(captured.aborted,true);assert.equal(calls,1);
  pending.resolve(snapshot({revision:NEXT}));
});
test('new RPC allowlist separates captured user writes from privileged capability preparation',async()=>{
  const calls=[];const transport=createLocationTransport(config,async(url,init)=>{calls.push({url,init});return json({ok:true});});
  await transport.rpc('get_my_profile_editor_v3',{},'captured',signal());
  await transport.rpc('prepare_profile_address_point_v1',{},null,signal());
  await transport.rpc('save_my_profile_editor_v3',{},'captured',signal());
  assert.equal(calls[0].init.headers.authorization,'Bearer captured');assert.equal(calls[0].init.headers.apikey,config.publicKey);
  assert.equal(calls[1].init.headers.authorization,'Bearer '+config.serviceKey);assert.equal(calls[1].init.headers.apikey,config.serviceKey);
  assert.equal(calls[2].init.headers.authorization,'Bearer captured');assert.equal(calls[2].init.headers.apikey,config.publicKey);
  await assert.rejects(transport.rpc('unapproved_profile_write',{},null,signal()),e=>e.code==='unknown');assert.equal(calls.length,3);
});
