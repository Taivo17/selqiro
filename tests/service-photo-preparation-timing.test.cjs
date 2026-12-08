'use strict';
// Deterministic local observations only. No account data, requests or wall clocks.
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
for(const extension of ['.ts','.tsx'])require.extensions[extension]=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{
  fileName:filename,compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true},
}).outputText,filename);
const {PhotoPreparationTrace,timePhotoPreparationTask}=require('../src/shared/media/photoPreparationTiming.ts');
const {ServicePublicationTiming}=require('../src/entities/service/model/servicePublicationTiming.ts');
const {ServicePhotoPreparationObservation}=require('../src/entities/service/model/servicePhotoPreparationObservation.ts');
const {parseServicePublicationTimingReport}=require('../src/entities/service/model/servicePublicationTimingReport.ts');
const {PublicationPhotoPreparationQueue}=require('../src/entities/listing/model/publicationPhotoPreparationQueue.ts');
const readiness=(changes={})=>({selected:1,ready:1,working:0,queued:0,failed:0,untracked:0,...changes});
const metric=(report,stage)=>report.photoPreparation.phases.find(item=>item.stage===stage);
const clone=value=>JSON.parse(JSON.stringify(value));

test('completed selection work is counted once before Publish and remains outside submit-to-confirmation duration',()=>{
  let clock=10;const timing=new ServicePublicationTiming(()=>clock),trace=timing.createPhotoPreparationTrace();
  const preparation=trace.begin('prepare'),header=trace.begin('header');clock=15;header();
  const decode=trace.begin('decode_bitmap');clock=35;decode();const encode=trace.begin('encode');clock=50;encode();preparation();
  clock=100;const finish=timing.begin('start');timing.capturePhotoPreparation({atStart:readiness(),traces:[trace],limited:false});
  clock=130;finish('published');const r=timing.getSnapshot();
  assert.equal(r.format,'selqiro-service-publication-timing-v2');assert.equal(r.totalMs,30);
  assert.deepEqual(r.photoPreparation.atStart,readiness());
  assert.deepEqual(metric(r,'prepare'),{stage:'prepare',count:1,beforeStartCount:1,afterStartCount:0,activeAtStartCount:0,
    completedCount:1,timedCount:1,beforeStartMs:40,afterStartMs:0});
  assert.equal(metric(r,'decode_bitmap').beforeStartMs,20);assert.equal(metric(r,'encode').beforeStartMs,15);
  assert.equal(metric(r,'decode_fallback'),undefined);assert.deepEqual(parseServicePublicationTimingReport(clone(r)),r);
  assert.ok(Object.isFrozen(r.photoPreparation)&&Object.isFrozen(r.photoPreparation.atStart)&&Object.isFrozen(r.photoPreparation.phases[0]));
  assert.ok(!JSON.stringify(r).match(/started|ended|filename|url|blob|identity|requestKey|sha256|timestamp/i));
});

test('a crossing codec is one invocation with split time; queued work starts after the captured boundary',()=>{
  let clock=0;const timing=new ServicePublicationTiming(()=>clock),first=timing.createPhotoPreparationTrace(),second=timing.createPhotoPreparationTrace();
  const firstPreparation=first.begin('prepare');clock=10;const firstDecode=first.begin('decode_bitmap');
  clock=20;const finish=timing.begin('start');
  const include=timing.capturePhotoPreparation({atStart:readiness({selected:2,ready:0,working:1,queued:1}),traces:[first,second],limited:false});
  include(first);include(second);clock=45;firstDecode();const encode=first.begin('encode');clock=65;encode();clock=70;firstPreparation();
  const secondPreparation=second.begin('prepare');clock=80;secondPreparation();clock=100;finish('published');const r=timing.getSnapshot();
  assert.equal(r.totalMs,80);
  assert.deepEqual(metric(r,'prepare'),{stage:'prepare',count:2,beforeStartCount:1,afterStartCount:1,activeAtStartCount:1,
    completedCount:2,timedCount:2,beforeStartMs:20,afterStartMs:60});
  assert.deepEqual(metric(r,'decode_bitmap'),{stage:'decode_bitmap',count:1,beforeStartCount:1,afterStartCount:0,activeAtStartCount:1,
    completedCount:1,timedCount:1,beforeStartMs:10,afterStartMs:25});
  assert.equal(metric(r,'encode').beforeStartCount,0);assert.equal(metric(r,'encode').afterStartCount,1);
});

test('unfinished observations freeze at the report end and stale codec callbacks cannot mutate either action',()=>{
  let clock=0;const timing=new ServicePublicationTiming(()=>clock),trace=timing.createPhotoPreparationTrace(),settle=trace.begin('prepare');
  clock=10;const finish=timing.begin('start'),include=timing.capturePhotoPreparation({atStart:readiness({ready:0,working:1}),traces:[trace],limited:false});
  clock=25;finish('aborted');const old=timing.getSnapshot(),saved=JSON.stringify(old);
  assert.equal(metric(old,'prepare').completedCount,0);assert.equal(metric(old,'prepare').afterStartMs,15);
  clock=30;const resume=timing.begin('resume');clock=80;settle();include(timing.createPhotoPreparationTrace());finish('published');
  clock=90;resume('published');assert.equal(JSON.stringify(old),saved);
  assert.deepEqual(timing.getSnapshot().photoPreparation,{scope:'recovery',atStart:null,limited:false,phases:[]});
  timing.invalidate();assert.equal(timing.getSnapshot(),null);
});

test('recovery traces include only new invocations and preserve absent prior readiness',()=>{
  let clock=100;const timing=new ServicePublicationTiming(()=>clock),finish=timing.begin('resume');
  const trace=timing.createRecoveryPreparationTrace(),end=trace.begin('prepare');clock=110;end();clock=115;finish('unknown');const r=timing.getSnapshot();
  assert.equal(r.totalMs,15);assert.equal(r.photoPreparation.atStart,null);
  assert.deepEqual(metric(r,'prepare'),{stage:'prepare',count:1,beforeStartCount:0,afterStartCount:1,activeAtStartCount:0,
    completedCount:1,timedCount:1,beforeStartMs:0,afterStartMs:10});
});

test('missing or regressing clocks retain counts without inventing zero durations',()=>{
  let clock=NaN;const timing=new ServicePublicationTiming(()=>clock),trace=timing.createPhotoPreparationTrace(),end=trace.begin('prepare');
  const finish=timing.begin('start');timing.capturePhotoPreparation({atStart:readiness({ready:0,working:1}),traces:[trace],limited:false});
  clock=5;end();clock=10;finish('refused');const r=timing.getSnapshot();
  assert.equal(r.totalMs,null);assert.equal(metric(r,'prepare').count,1);assert.equal(metric(r,'prepare').timedCount,0);
  assert.equal(metric(r,'prepare').beforeStartMs,null);assert.equal(metric(r,'prepare').afterStartMs,null);
  clock=50;const backwards=new PhotoPreparationTrace(()=>clock),done=backwards.begin('header');clock=40;done();
  clock=60;const observation=new ServicePhotoPreparationObservation('selection',clock);observation.capture(readiness(),[backwards]);
  assert.equal(observation.freeze(70).phases[0].timedCount,0);
});

test('trace, trace-set and duration limits are bounded and disclosed without preventing work',async()=>{
  let clock=0;const timing=new ServicePublicationTiming(()=>clock),finish=timing.begin('resume');let work=0;
  for(let i=0;i<33;i++){
    const trace=timing.createRecoveryPreparationTrace();
    for(let n=0;n<33;n++)await timePhotoPreparationTask(trace,'header',async()=>{work++;clock+=1000;});
  }
  finish('published');const r=timing.getSnapshot();assert.equal(work,1089);
  assert.equal(r.photoPreparation.limited,true);assert.equal(metric(r,'header').count,1024);
  assert.equal(metric(r,'header').afterStartMs,600000);assert.equal(r.totalMs,600000);assert.equal(r.limited,true);
  assert.deepEqual(parseServicePublicationTimingReport(clone(r)),r);
});

test('the v2 projection remains strict and the exact v1 schema remains readable',()=>{
  let clock=0;const timing=new ServicePublicationTiming(()=>clock),finish=timing.begin('resume'),trace=timing.createRecoveryPreparationTrace(),end=trace.begin('prepare');
  clock=1;end();finish('published');const valid=clone(timing.getSnapshot()),phase=valid.photoPreparation.phases[0];
  const {photoPreparation,...base}=valid,legacy={...base,format:'selqiro-service-publication-timing-v1'};
  assert.ok(parseServicePublicationTimingReport(legacy));assert.equal(parseServicePublicationTimingReport({...legacy,photoPreparation}),null);
  assert.equal(parseServicePublicationTimingReport(base),null);let reads=0;
  const changes=[p=>p.filename='secret.jpg',p=>p.stage='untrusted',p=>p.count=1025,p=>p.afterStartCount=2,p=>p.timedCount=2,
    p=>p.completedCount=2,p=>p.activeAtStartCount=1,p=>p.beforeStartMs=1,p=>p.afterStartMs=Infinity];
  for(const change of changes){const p={...phase};change(p);assert.equal(parseServicePublicationTimingReport({...valid,photoPreparation:{...photoPreparation,phases:[p]}}),null);}
  const access={...phase};Object.defineProperty(access,'count',{get(){reads++;return 1;},enumerable:true});
  assert.equal(parseServicePublicationTimingReport({...valid,photoPreparation:{...photoPreparation,phases:[access]}}),null);
  assert.equal(parseServicePublicationTimingReport({...valid,photoPreparation:{...photoPreparation,phases:Array(1)}}),null);
  assert.equal(parseServicePublicationTimingReport({...valid,photoPreparation:{...photoPreparation,atStart:readiness()}}),null);
  assert.equal(parseServicePublicationTimingReport({...valid,action:'start',photoPreparation:{...photoPreparation,scope:'selection',atStart:readiness({selected:2})}}),null);
  assert.equal(reads,0);
});

test('ordinary queues allocate no trace and optional observer failures never change bytes, errors or call count',async()=>{
  let calls=0;const original=new Blob(['original']),sentinel={},failure=Error('codec result');
  const queue=new PublicationPhotoPreparationQueue({digest:async()=> 'a'.repeat(64),preparePhoto:async(bytes,_signal,observer)=>{
    assert.equal(observer,undefined);calls++;return{bytes,recipe:'original-v1'};}});
  const [snapshot]=queue.capture([original]);const context={signal:new AbortController().signal,checkContext(){}};
  await queue.prepare(snapshot,'93000000-0000-4000-8000-000000000001',context);assert.equal(calls,1);assert.deepEqual(queue.inspect([original]).traces,[]);queue.clear();
  for(const observer of [{begin(){throw Error('observation');}},{begin(){return()=>{throw Error('observation');};}}]){
    assert.equal(await timePhotoPreparationTask(observer,'encode',async()=>{calls++;return sentinel;}),sentinel);
    await assert.rejects(timePhotoPreparationTask(observer,'encode',async()=>{calls++;throw failure;}),error=>error===failure);
  }
  assert.equal(calls,5);
});

test('an optional trace failure is disclosed while preparation still succeeds exactly once',async()=>{
  let calls=0;const timing=new ServicePublicationTiming(()=>0),queue=new PublicationPhotoPreparationQueue({digest:async()=> 'a'.repeat(64),
    preparePhoto:async bytes=>{calls++;return{bytes,recipe:'original-v1'};}},{createTrace(){throw Error('optional');}});
  const original=new Blob(['same']),finish=timing.begin('start'),observe=timing.capturePhotoPreparation(queue.inspect([original]));
  const [snapshot]=queue.capture([original],observe);await queue.prepare(snapshot,'93000000-0000-4000-8000-000000000001',{signal:new AbortController().signal,checkContext(){}});
  finish('published');assert.equal(calls,1);assert.equal(timing.getSnapshot().photoPreparation.limited,true);queue.clear();
});

test('the optional report renders compact readiness and separate phase evidence in both languages and keeps v1 available',()=>{
  const runtime=require('./publication-followup-v1/client-render-runtime.cjs'),{React,renderToStaticMarkup}=runtime;
  const path=require('node:path'),vm=require('node:vm'),root=path.resolve(__dirname,'..'),cache=new Map();let language='en';
  function load(file){
    file=path.resolve(root,file);assert.ok(file.startsWith(root+path.sep));
    if(file===path.join(root,'src/shared/i18n/V2LanguageProvider.tsx'))return{useV2Translation:catalog=>({language,t:(key,params={})=>
      Object.entries(params).reduce((text,[name,value])=>text.replaceAll('{'+name+'}',String(value)),catalog[language][key])})};
    if(cache.has(file))return cache.get(file).exports;
    const module={exports:{}};cache.set(file,module);
    const compiled=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file,compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}});
    const local=name=>{
      if(name==='react')return React;if(name==='react/jsx-runtime')return runtime.jsxRuntime;
      assert.ok(name.startsWith('.'));const base=path.resolve(path.dirname(file),name);
      return load(fs.existsSync(base+'.ts')?base+'.ts':base+'.tsx');
    };
    vm.runInThisContext('(function(module,exports,require){'+compiled.outputText+'\n})',{filename:file})(module,module.exports,local);
    return module.exports;
  }
    const Details=load('src/features/service-editor/components/ServicePublicationTimingDetails.tsx').default;
    let clock=0;const timing=new ServicePublicationTiming(()=>clock),trace=timing.createPhotoPreparationTrace(),end=trace.begin('prepare');clock=10;
    const finish=timing.begin('start');timing.capturePhotoPreparation({atStart:readiness({ready:0,working:1}),traces:[trace],limited:false});clock=20;finish('aborted');
    for(language of ['en','et']){
      const html=renderToStaticMarkup(React.createElement(Details,{report:timing.getSnapshot(),canDownload:()=>true}));
      assert.match(html,language==='en'?/In progress: 1/:/Töös: 1/);
      assert.match(html,language==='en'?/Unfinished when this report ended: 1/:/Raporti lõppedes pooleli: 1/);
      assert.match(html,language==='en'?/outside elapsed time/:/väljaspool kogukestust/);
      const section=html.match(/<section[\s\S]*?<\/section>/)[0];assert.ok(!section.includes('<table'));assert.ok(!section.includes('overflow-x'));
      const data=html.match(/href="data:application\/json;charset=utf-8,([^"]+)"/)[1];assert.deepEqual(JSON.parse(decodeURIComponent(data)),timing.getSnapshot());
      assert.equal(renderToStaticMarkup(React.createElement(Details,{report:{...timing.getSnapshot(),content:'private'}})),'');
    }
    end();const {photoPreparation,...old}=timing.getSnapshot();old.format='selqiro-service-publication-timing-v1';
    assert.match(renderToStaticMarkup(React.createElement(Details,{report:old})),/data-service-timing-details/);
});
