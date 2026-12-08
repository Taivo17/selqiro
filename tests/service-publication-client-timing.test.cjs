'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
require.extensions['.ts']=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{
 fileName:filename,compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,esModuleInterop:true},
}).outputText,filename);
const {ServicePublicationTiming,timeServicePublicationTask}=require('../src/entities/service/model/servicePublicationTiming.ts');
const {parseServicePublicationTimingReport,parseServicePublicationServerTiming}=require('../src/entities/service/model/servicePublicationTimingReport.ts');
const {ServicePublicationSession}=require('../src/entities/service/model/servicePublicationSession.ts');
const {PrivateUploadError}=require('../src/entities/listing/model/privatePublicationUpload.ts');
const {isUncertainServicePublish,readServicePublicationAfterUnknown}=require('../src/entities/service/model/servicePublicationOutcomeRecovery.ts');
const {fixture,clientBoundary,actor,until,tick,deferred}=require('./helpers/service-publication-timing-fixture.cjs');
const metric=(report,stage,kind='client')=>report[kind].find(item=>item.stage===stage);
const clone=value=>JSON.parse(JSON.stringify(value));

test('one segment retains all ten measurements, counts/byte totals and excludes time before the click',async()=>{
 let clock=5000;const timing=new ServicePublicationTiming(()=>clock);
 assert.equal(timing.getSnapshot(),null);const finish=timing.begin('start');
 for(let i=1;i<=10;i++){
  await timing.measure('preparation',async()=>{clock+=i;});timing.prepared(1000,100);
  await timing.measure('upload',async()=>{clock+=2;});timing.upload(100);
  await timing.measure('image_verify',async()=>{clock+=3;});
  timing.observer().serverTiming('sanitize;dur=1.0, total;dur=2.0');
 }
 assert.equal(timing.getSnapshot(),null,'no live report');finish('published');const r=timing.getSnapshot();
 assert.equal(r.totalMs,105);assert.deepEqual(metric(r,'preparation'),{stage:'preparation',count:10,timedCount:10,totalMs:55,maxMs:10});
 assert.equal(metric(r,'upload').count,10);assert.equal(metric(r,'image_verify').count,10);
 assert.deepEqual(metric(r,'sanitize','server'),{stage:'sanitize',count:10,timedCount:10,totalMs:10,maxMs:1});
 assert.deepEqual(r.photos,{prepared:10,uploaded:10,inputBytes:10000,preparedBytes:1000,uploadedBytes:1000});
 assert.deepEqual(r.responses,{withServerTiming:10,withoutServerTiming:0});
 assert.ok(Object.isFrozen(r)&&Object.isFrozen(r.photos)&&Object.isFrozen(r.client)&&Object.isFrozen(r.client[0]));
 assert.deepEqual(parseServicePublicationTimingReport(clone(r)),r);
});

test('missing clocks are unavailable, partial spans are counted honestly, and optional observers preserve exact results/errors',async()=>{
 const timing=new ServicePublicationTiming(()=>{throw Error('clock unavailable');}),sentinel={},failure=Error('original');
 const finish=timing.begin('start');
 assert.equal(await timing.measure('upload',async()=>sentinel),sentinel);
 await assert.rejects(timing.measure('publish',async()=>{throw failure;}),error=>error===failure);finish('unknown');
 const report=timing.getSnapshot();assert.equal(report.totalMs,null);
 assert.deepEqual(metric(report,'upload'),{stage:'upload',count:1,timedCount:0,totalMs:null,maxMs:null});
 for(const observer of [{begin(){throw Error('observer');}},{begin(){return()=>{throw Error('observer');};}}]){
  let calls=0;assert.equal(await timeServicePublicationTask(observer,'upload',async()=>{calls++;return sentinel;}),sentinel);
  await assert.rejects(timeServicePublicationTask(observer,'upload',async()=>{calls++;throw failure;}),error=>error===failure);assert.equal(calls,2);
 }
 let clock=0;const partial=new ServicePublicationTiming(()=>clock),end=partial.begin('resume');
 await partial.measure('hash',async()=>{clock=4;});await partial.measure('hash',async()=>{clock=NaN;});end('unknown');
 assert.deepEqual(metric(partial.getSnapshot(),'hash'),{stage:'hash',count:2,timedCount:1,totalMs:4,maxMs:4});
 assert.equal(partial.getSnapshot().totalMs,null);
});

test('bounds are explicit and a pending span stops at abort; old callbacks cannot contaminate the next segment',async()=>{
 let clock=0;const timing=new ServicePublicationTiming(()=>clock),finish=timing.begin('start'),old=timing.observer(),end=old.begin('upload');
 timing.upload(8);clock=50;timing.finish('aborted');const aborted=timing.getSnapshot();
 assert.equal(aborted.outcome,'aborted');assert.equal(metric(aborted,'upload').totalMs,50);
 const next=timing.begin('resume');clock=55;end();old.serverTiming('total;dur=900.0');finish('published');
 await timing.measure('status',async()=>{clock=60;});next('published');
 const current=timing.getSnapshot();assert.equal(current.action,'resume');assert.equal(current.totalMs,10);
 assert.deepEqual(current.responses,{withServerTiming:0,withoutServerTiming:0});assert.equal(metric(current,'upload'),undefined);
 assert.equal(aborted.outcome,'aborted');timing.clear();assert.equal(timing.getSnapshot(),null);
 const limited=new ServicePublicationTiming(()=>clock),stop=limited.begin('start');
 await limited.measure('prepare',async()=>{clock+=700000;});stop('unknown');assert.equal(limited.getSnapshot().limited,true);
 assert.equal(limited.getSnapshot().totalMs,600000);assert.equal(metric(limited.getSnapshot(),'prepare').maxMs,600000);
});

test('strict report projection rejects content, coercion, accessors, sparse arrays and invalid metrics without executing them',async()=>{
 const timing=new ServicePublicationTiming(()=>5),finish=timing.begin('start');await timing.measure('upload',async()=>{});finish('published');
 const valid=clone(timing.getSnapshot());let reads=0;
 const coercion={secret:'private',toString(){reads++;return'start';},toJSON(){reads++;return'private';}};
 for(const value of [{...valid,action:coercion},{...valid,outcome:coercion},{...valid,token:'private'},
  {...valid,photos:{...valid.photos,filename:'private.jpg'}},{...valid,client:[{...valid.client[0],stage:'private'}]},
  {...valid,client:[{...valid.client[0],count:1025}]},{...valid,totalMs:Infinity},{...valid,totalMs:-1},
  {...valid,client:[{...valid.client[0],timedCount:2}]},{...valid,client:[{...valid.client[0],maxMs:1,totalMs:0}]},
  {...valid,server:[{stage:'total',count:1,timedCount:1,totalMs:1,maxMs:1}]},{...valid,client:Array(1)}])assert.equal(parseServicePublicationTimingReport(value),null);
 const accessor={...valid};Object.defineProperty(accessor,'action',{get(){reads++;return'start';},enumerable:true});
 assert.equal(parseServicePublicationTimingReport(accessor),null);
 const array=clone(valid.client);Object.defineProperty(array,'0',{get(){reads++;return valid.client[0];},enumerable:true});
 assert.equal(parseServicePublicationTimingReport({...valid,client:array}),null);assert.equal(reads,0);
 const symbols=clone(valid.client);symbols[Symbol('private')]='private';assert.equal(parseServicePublicationTimingReport({...valid,client:symbols}),null);
});

test('server timing accepts only the fixed bounded contract and preserves missing evidence as unavailable',()=>{
 assert.deepEqual(parseServicePublicationServerTiming('gate;dur=0.0, total;dur=5.0'),[{stage:'gate',milliseconds:0},{stage:'total',milliseconds:5}]);
 for(const value of [null,'','gate;dur=1.0','total;dur=1.0, total;dur=2.0','secret;dur=1.0, total;dur=1.0',
  'total;dur=1.0;desc="private"','total;dur=NaN','total;dur=600000.1','total;dur=-1.0','total;dur=1.0\n',
  'total;dur=1.00','total;dur=1.0,'+'x'.repeat(512)])assert.equal(parseServicePublicationServerTiming(value),null);
 const timing=new ServicePublicationTiming(()=>0),finish=timing.begin('start');
 timing.observer().serverTiming(null);timing.observer().serverTiming('total;dur=1.0;desc="private"');finish('unknown');
 assert.deepEqual(timing.getSnapshot().responses,{withServerTiming:0,withoutServerTiming:2});assert.deepEqual(timing.getSnapshot().server,[]);
});

test('real ten-photo service action includes draft/cache/hash/auth and all 10 PUT/verification stages, without writing diagnostics to the intent',async()=>{
 const f=fixture();f.session.subscribeTiming(()=>{throw Error('optional listener');});
 try{
  f.session.warmPhotos(f.originals);await until(()=>f.encodes===10);await tick();assert.equal(f.session.getTimingSnapshot(),null);assert.equal(f.calls.length,0);
  let flushes=0;await f.session.start(f.input,undefined,async()=>{flushes++;});
  assert.equal(f.session.getSnapshot().phase,'published');const r=f.session.getTimingSnapshot();
  assert.equal(r.action,'start');assert.equal(r.outcome,'published');assert.equal(f.encodes,10);assert.equal(flushes,1);
  assert.deepEqual(r.photoPreparation.atStart,{selected:10,ready:10,working:0,queued:0,failed:0,untracked:0});
  const preparation=r.photoPreparation.phases.find(item=>item.stage==='prepare');
  assert.equal(preparation.count,10);assert.equal(preparation.beforeStartCount,10);assert.equal(preparation.afterStartCount,0);
  assert.equal(preparation.activeAtStartCount,0);assert.equal(preparation.completedCount,10);assert.equal(preparation.afterStartMs,0);
  for(const stage of ['preparation','image_prepare','upload','image_verify'])assert.equal(metric(r,stage).count,10,stage);
  assert.equal(metric(r,'hash').count,20);assert.equal(metric(r,'auth').count,22);
  assert.equal(metric(r,'draft_store').count,1);assert.equal(metric(r,'photo_cache_write').count,1);
  assert.equal(metric(r,'publish').count,1);assert.deepEqual(r.responses,{withServerTiming:22,withoutServerTiming:0});
  assert.equal(metric(r,'total','server').count,22);assert.equal(r.photos.prepared,10);assert.equal(r.photos.uploaded,10);
  assert.equal(r.photos.inputBytes,f.originals.reduce((sum,file)=>sum+file.size,0));
  assert.equal(f.calls.filter(call=>call.action==='put').length,10);assert.equal(f.calls.filter(call=>call.action==='publish').length,1);
  assert.equal(f.calls.length,32);assert.ok(!JSON.stringify(r).match(/private|Paide|Estonia|94000000|https:|sha256|requestKey|fileName|access_token/));
  assert.ok(!JSON.stringify(f.journal).includes('timing'));assert.equal(r.photos.preparedBytes,f.journal.preparation.reduce((sum,file)=>sum+file.uploadBytes,0));
  await f.session.inspect({automatic:true});assert.equal(f.session.getTimingSnapshot(),r,'ancillary read preserves completed segment');
  await f.session.reset();assert.equal(f.session.getSnapshot().phase,'editing');assert.equal(f.session.getTimingSnapshot(),null);assert.equal(f.calls.length,32);
 }finally{f.session.invalidate();}
});

test('lost PUT and explicit resume produce separate partial reports, preserve the original key, and never resend the PUT',async()=>{
 const f=fixture();f.input.gallery=f.input.gallery.slice(0,1);f.hooks.put=async()=>{throw Error('lost reply');};
 try{
  await f.session.start(f.input);const first=f.session.getTimingSnapshot(),key=f.journal.requestKey;
  assert.equal(first.outcome,'unknown');assert.equal(first.photos.uploaded,1);assert.equal(metric(first,'upload').count,1);
  delete f.hooks.put;await f.session.resume();const next=f.session.getTimingSnapshot();
  assert.equal(next.action,'resume');assert.equal(next.outcome,'published');assert.equal(next.photos.uploaded,0);assert.equal(next.photos.prepared,0);
  assert.deepEqual(next.photoPreparation,{scope:'recovery',atStart:null,limited:false,phases:[]});
  assert.equal(metric(next,'upload'),undefined);assert.equal(metric(next,'image_verify').count,1);assert.equal(metric(next,'status').count,1);
  assert.equal(f.journal.requestKey,key);assert.equal(f.calls.filter(call=>call.action==='put').length,1);
  assert.equal(f.calls.filter(call=>call.action==='prepare').length,1);assert.equal(f.calls.filter(call=>call.action==='publish').length,1);
  assert.equal(first.action,'start');assert.equal(first.outcome,'unknown');
 }finally{f.session.invalidate();}
});

test('explicit unknown final response adds only the existing status read and confirmed receipt stays final',async()=>{
 const f=fixture();f.input.gallery=[];f.hooks.publish=async()=>Response.json({error:'outcome_unknown'},{status:503});
 try{
  await f.session.start(f.input);const r=f.session.getTimingSnapshot();assert.equal(r.outcome,'published');
  assert.deepEqual(f.calls.map(call=>call.action),['prepare','publish','status']);assert.equal(metric(r,'publish').count,1);assert.equal(metric(r,'status').count,1);
  assert.deepEqual(r.responses,{withServerTiming:2,withoutServerTiming:1});
  f.hooks.status=async()=>{throw Error('offline');};await f.session.inspect();assert.equal(f.session.getSnapshot().phase,'published');assert.equal(f.session.getTimingSnapshot(),r);
 }finally{f.session.invalidate();}
});

test('real network loss after publish uses exactly one bounded read, no second publish or photo PUT',async()=>{
 const f=fixture();f.input.gallery=f.input.gallery.slice(0,1);f.hooks.publish=async()=>{throw Error('network response lost');};
 try{
  await f.session.start(f.input);assert.equal(f.session.getSnapshot().phase,'published');assert.equal(f.session.getTimingSnapshot().outcome,'published');
  assert.deepEqual(f.calls.map(call=>call.action),['prepare','image-prepare','put','image-verify','publish','status']);
  assert.equal(f.calls.filter(call=>call.action==='publish').length,1);assert.equal(f.calls.filter(call=>call.action==='put').length,1);
  assert.equal(f.calls.filter(call=>call.action==='status').length,1);assert.equal(metric(f.session.getTimingSnapshot(),'status').count,1);
 }finally{f.session.invalidate();}
});

test('lost publish plus unavailable read preserves the same intent for explicit resume without any mutation replay',async()=>{
 const f=fixture();f.input.gallery=f.input.gallery.slice(0,1);f.hooks.publish=async()=>{throw Error('network response lost');};
 f.hooks.status=async()=>{throw Error('read unavailable');};
 try{
  await f.session.start(f.input);const original=clone(f.journal),report=f.session.getTimingSnapshot();
  assert.equal(report.outcome,'unknown');assert.equal(metric(report,'publish').count,1);assert.equal(metric(report,'status').count,1);
  assert.equal(f.calls.filter(call=>call.action==='status').length,1);delete f.hooks.status;
  await f.session.resume();assert.equal(f.session.getTimingSnapshot().action,'resume');assert.equal(f.session.getTimingSnapshot().outcome,'published');
  assert.equal(f.journal.requestKey,original.requestKey);assert.deepEqual(f.journal.command,original.command);
  assert.equal(f.calls.filter(call=>call.action==='prepare').length,1);assert.equal(f.calls.filter(call=>call.action==='publish').length,1);
  assert.equal(f.calls.filter(call=>call.action==='put').length,1);assert.equal(f.calls.filter(call=>call.action==='status').length,2);
  assert.equal(f.session.getTimingSnapshot().photos.uploaded,0);assert.equal(report.outcome,'unknown');
 }finally{f.session.invalidate();}
});

test('reconciliation recognizes only finite application/transport failures and retains original failure unless actor changed',async()=>{
 const original=new PrivateUploadError('outcome_unknown'),unavailable=Error('read unavailable'),context=Error('context_changed');let checks=0;
 assert.equal(isUncertainServicePublish(original),true);assert.equal(isUncertainServicePublish(new Error('outcome_unknown')),true);
 for(const value of [new PrivateUploadError('unauthorized'),new PrivateUploadError('configuration'),new Error('private_upload_outcome_unknown'),
  {code:'outcome_unknown',message:'private_upload_outcome_unknown'},null,'outcome_unknown'])assert.equal(isUncertainServicePublish(value),false);
 await assert.rejects(readServicePublicationAfterUnknown(original,async()=>{throw unavailable;},()=>{checks++;}),error=>error===original);
 await assert.rejects(readServicePublicationAfterUnknown(original,async()=>({state:'prepared'}),()=>{checks++;}),error=>error===original);
 await assert.rejects(readServicePublicationAfterUnknown(original,async()=>{throw context;},()=>{checks++;}),error=>error===context);
 await assert.rejects(readServicePublicationAfterUnknown(original,async()=>{throw unavailable;},()=>{checks++;throw context;}),error=>error===context);
 assert.equal(checks,4);
});

test('actor invalidation clears old getter/download evidence and late completion cannot reach a replacement controller',async()=>{
 const f=fixture(),gate=deferred();f.input.gallery=f.input.gallery.slice(0,1);f.hooks.put=()=>gate.promise;
 const work=f.session.start(f.input);await until(()=>f.calls.some(call=>call.action==='put'));
 const oldGetter=f.session.getTimingSnapshot;f.allowed=false;f.session.invalidate();assert.equal(oldGetter(),null);
 f.allowed=true;const next=new ServicePublicationSession(f.deps);assert.equal(next.getTimingSnapshot(),null);
 gate.resolve();await work;assert.equal(oldGetter(),null);assert.equal(next.getTimingSnapshot(),null);
 delete f.hooks.put;await next.resume();assert.equal(next.getTimingSnapshot().action,'resume');assert.equal(next.getTimingSnapshot().outcome,'published');
 assert.equal(f.calls.filter(call=>call.action==='put').length,1);next.invalidate();
});

test('real client observer exceptions preserve HTTP payload, error and one dispatch',async()=>{
 let calls=0;const clients=clientBoundary(async(_url,init)=>{calls++;assert.equal(JSON.parse(init.body).payload,'private');
  return Response.json({error:'capacity',code:'54000',message:'publication_open_attempt_limit'},{status:429,headers:{'Server-Timing':'total;dur=1.0'}});
 },async()=>({data:{session:{user:{id:actor.userId},access_token:'private'}},error:null}));
 await assert.rejects(clients.service.servicePublicationRequest(actor,'prepare',{payload:'private'},new AbortController().signal,
  {begin(){throw Error('observer');},serverTiming(){throw Error('observer');}}),/open_attempts/);assert.equal(calls,1);
});

test('HTTP timeout records one unavailable response and ignores a late header while the same segment continues',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});const gate=deferred();let calls=0;
 const clients=clientBoundary(async()=>{calls++;return gate.promise;},async()=>({data:{session:{user:{id:actor.userId},access_token:'private'}},error:null}));
 const timing=new ServicePublicationTiming(()=>0),finish=timing.begin('start');
 const work=clients.service.servicePublicationRequest(actor,'prepare',{},new AbortController().signal,timing.observer());
 await until(()=>calls===1);t.mock.timers.tick(120000);await assert.rejects(work,/outcome_unknown/);
 gate.resolve(Response.json({ok:true},{headers:{'Server-Timing':'total;dur=99.0'}}));await tick();finish('unknown');
 assert.deepEqual(timing.getSnapshot().responses,{withServerTiming:0,withoutServerTiming:1});assert.deepEqual(timing.getSnapshot().server,[]);
});
