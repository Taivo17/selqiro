// Run only this new suite: node --conditions=react-server --test tests/service-cleanup-runtime-budget.test.cjs
// Synthetic HTTP and a deterministic scheduler: no database, Storage or provider I/O.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename, compilerOptions: {target: ts.ScriptTarget.ES2017, module: ts.ModuleKind.CommonJS, esModuleInterop: true},
}).outputText, filename);
const {createAccountUploadCompletion, createAccountSourceCompletion} = require('../src/server/listing-publication/journey/completeAccountUpload.ts');
const {createCleanupOne} = require('../src/server/listing-publication/final/cleanupOne.ts');
const {parseUploadCleanupReport} = require('../src/entities/listing/model/uploadCleanupReport.ts');
const {createUnavailableUploadCleanupReport} = require('../src/server/listing-publication/journey/uploadCleanupDiagnostics.ts');
const sampleReport = require('./fixtures/upload-cleanup-runtime-report.json');
const API='https://abcdefghijklmnopqrst.supabase.co';
const USER='71000000-0000-0000-0000-000000000001', IDENTITY='72000000-0000-0000-0000-000000000002';
const ATTEMPT='73000000-0000-0000-0000-000000000003', SLOT='74000000-0000-0000-0000-000000000004';
const OBJECT='76000000-0000-0000-0000-000000000006', WORK='77000000-0000-0000-0000-000000000007';
const OTHER='78000000-0000-0000-0000-000000000008', BUCKET='listing-publication-private';
const SOURCE=`v1/${ATTEMPT}/${SLOT}/source.upload`, WEB=`v1/${ATTEMPT}/${SLOT}/web-v1.webp`;
const TOKEN='synthetic-user-token', CONFIG={projectOrigin:API, publicKey:'synthetic-public-key', serviceKey:'synthetic-service-key'};
const command=()=>({expectedUserId:USER,expectedIdentityId:IDENTITY});
const bound=()=>({p_expected_user_id:USER,p_expected_identity_id:IDENTITY});
const claim=(remaining=60,path=SOURCE)=>({schema_version:1,object_id:OBJECT,work_key:WORK,bucket_id:BUCKET,
  object_path:path,try_count:1,lease_until_epoch:Math.floor(Date.now()/1000)+remaining});
const json=(value,status=200)=>Response.json(value,{status});
const drain=async()=>{ for(let i=0;i<80;i++) await Promise.resolve(); };
const until=async predicate=>{ for(let i=0;i<400&&!predicate();i++) await Promise.resolve(); assert.ok(predicate(),'Expected asynchronous stage was reached'); };

async function clocked(run) {
  const real={setTimeout:global.setTimeout,clearTimeout:global.clearTimeout,now:Date.now,
    performance:Object.getOwnPropertyDescriptor(global,'performance')};
  const base=Date.parse('2026-12-04T18:30:00.900Z'); let now=0,id=0;
  const pending=new Map();
  global.setTimeout=(fn,delay,...args)=>{ const handle={id:++id}; pending.set(handle,{at:now+Number(delay),fn:()=>fn(...args)}); return handle; };
  global.clearTimeout=handle=>pending.delete(handle);
  Date.now=()=>base+now;
  Object.defineProperty(global,'performance',{configurable:true,value:{now:()=>now}});
  const clock={get now(){return now;},delay:ms=>new Promise(resolve=>setTimeout(resolve,ms)),
    async advance(ms) {
      const target=now+ms;
      while(true) {
        let next=null;
        for(const [handle,timer] of pending) if(timer.at<=target&&(!next||timer.at<next.timer.at)) next={handle,timer};
        if(!next) break;
        now=next.timer.at; pending.delete(next.handle); next.timer.fn(); await drain();
      }
      now=target; await drain();
    },pending};
  try { await run(clock); }
  finally { global.setTimeout=real.setTimeout;global.clearTimeout=real.clearTimeout;Date.now=real.now;
    Object.defineProperty(global,'performance',real.performance); }
}
function fixture(overrides={}, narrow=false) {
  const calls=[],faults=[],reports=[]; let sourceClaims=0,terminalClaims=0;
  const handlers={
    auth:()=>json({id:USER}),
    sourceClaim:()=>json(sourceClaims===1?claim():null), terminalClaim:()=>json(null),
    remove:call=>json([{name:call.body.prefixes[0]}]), readback:()=>new Response(null,{status:404}),
    sourceRecord:call=>json({object_id:call.body.p_object_id,work_key:call.body.p_work_key,
      state:call.body.p_result==='deleted'?'deleted':'retry_wait'}),
    terminalRecord:call=>json({object_id:call.body.p_object_id,work_key:call.body.p_work_key,
      state:call.body.p_result==='deleted'?'deleted':'retry_wait'}),...overrides,
  };
  const fetcher=async(url,init)=>{
    const parsed=new URL(url), path=parsed.pathname;
    const call={url,path,method:init.method,headers:new Headers(init.headers),body:init.body?JSON.parse(init.body):null,init}; calls.push(call);
    const freshRead=path.startsWith(`/storage/v1/object/authenticated/${BUCKET}/`)&&init.method==='GET';
    const fresh=freshRead&&[...parsed.searchParams.keys()].join(',')==='cacheNonce'
      && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(parsed.searchParams.get('cacheNonce'));
    const key=parsed.origin!==API||parsed.hash||(freshRead?!fresh:!!parsed.search)?null
      :path==='/auth/v1/user'&&init.method==='GET'?'auth'
      :path==='/rest/v1/rpc/claim_listing_account_source_cleanup_v1'&&init.method==='POST'?'sourceClaim'
      :path==='/rest/v1/rpc/claim_listing_account_terminal_cleanup_v1'&&init.method==='POST'?'terminalClaim'
      :path==='/rest/v1/rpc/record_listing_account_source_cleanup_v1'&&init.method==='POST'?'sourceRecord'
      :path==='/rest/v1/rpc/record_listing_account_terminal_cleanup_v1'&&init.method==='POST'?'terminalRecord'
      :path===`/storage/v1/object/${BUCKET}`&&init.method==='DELETE'?'remove'
      :freshRead&&(path.endsWith(SOURCE)||path.endsWith(WEB))?'readback':null;
    if(!key){faults.push(`${init.method} ${url}`);throw Error('Unexpected request');}
    if(key==='sourceClaim')sourceClaims++;if(key==='terminalClaim')terminalClaims++;
    try{return await handlers[key](call,{sourceClaims,terminalClaims});}
    catch(error){ if(error instanceof assert.AssertionError)faults.push(error.message);throw error; }
  };
  const complete=(narrow?createAccountSourceCompletion:createAccountUploadCompletion)(CONFIG,fetcher);
  return {calls,reports,fetcher,get sourceClaims(){return sourceClaims;},get terminalClaims(){return terminalClaims;},
    async run(input=command(),signal,observer) {
      try{return await complete(TOKEN,input,signal,report=>{reports.push(report);observer?.(report);});}
      finally{assert.deepEqual(faults,[]);}
    },report(){assert.equal(reports.length,1);const report=reports[0];assert.deepEqual(parseUploadCleanupReport(report),report);return report;},
  };
}
const operation=(f,suffix)=>f.calls.filter(call=>call.path.endsWith(suffix));
const removals=f=>f.calls.filter(call=>call.method==='DELETE');
const recordCalls=f=>f.calls.filter(call=>call.path.includes('/record_listing_'));

test('cleanup runtime: a seven-second claim keeps one immutable account and completes under the account lease budget',async()=>clocked(async clock=>{
  const input=command(), issued=claim();
  const f=fixture({auth:()=>{input.expectedUserId=OTHER;input.expectedIdentityId=OTHER;return json({id:USER});},
    sourceClaim:async(_call,state)=>{if(state.sourceClaims>1)return json(null);await clock.delay(7000);return json(issued);}});
  const result=f.run(input);await until(()=>f.sourceClaims===1);await clock.advance(7000);
  assert.equal(await result,1);assert.equal(f.terminalClaims,1);assert.equal(removals(f).length,1);
  for(const call of f.calls.filter(c=>c.path.includes('/rest/v1/rpc/'))) {
    assert.equal(call.body.p_expected_user_id,USER);assert.equal(call.body.p_expected_identity_id,IDENTITY);
    assert.equal(call.headers.get('authorization'),'Bearer '+CONFIG.serviceKey);
  }
  assert.equal(f.calls[0].headers.get('authorization'),'Bearer '+TOKEN);
  assert.deepEqual(recordCalls(f)[0].body,{...bound(),p_object_id:OBJECT,p_work_key:WORK,p_result:'deleted'});
  const report=f.report();assert.deepEqual(report.confirmed,{source:1,terminal:0,total:1});
  assert.equal(report.events.find(e=>e.stage==='claim'&&e.outcome==='accepted').leaseSeconds,53);
  assert.deepEqual(report.stop,{scope:'account',stage:'pass',outcome:'complete'});assert.equal(report.elapsedMs,7000);
  assert.equal(clock.pending.size,0);
}));

test('cleanup runtime: account leases reject 30 and 66 seconds while the generic worker still rejects 35 seconds',async()=>clocked(async()=>{
  for(const remaining of [30,66]){
    const f=fixture({sourceClaim:()=>json(claim(remaining))});assert.equal(await f.run(),0);
    assert.equal(removals(f).length,0);assert.equal(recordCalls(f).length,0);assert.equal(f.terminalClaims,0);
    assert.equal(f.report().stop.outcome,'lease_rejected');
  }
  let storage=0,records=0;
  const generic=createCleanupOne(CONFIG,async()=>{storage++;throw Error('No Storage expected');},{claim:async()=>claim(35),record:async()=>{records++;}});
  assert.deepEqual(await generic(),{kind:'reconcile'});assert.equal(storage,0);assert.equal(records,0);
  const f=fixture({sourceClaim:(_call,state)=>json(state.sourceClaims===1?claim(35):null)});
  assert.equal(await f.run(),1);assert.equal(f.report().confirmed.source,1);
}));

test('cleanup runtime: validated task scalars cannot change during exact deletion or the bound durable record',async()=>clocked(async()=>{
  const held=claim(), calls=[],recorded=[];
  const worker=createCleanupOne(CONFIG,async(url,init)=>{
    calls.push({url,init});
    if(init.method==='DELETE'){assert.deepEqual(JSON.parse(init.body),{prefixes:[SOURCE]});held.object_path=WEB;held.object_id=OTHER;held.work_key=OTHER;return json([{name:SOURCE}]);}
    assert.ok(url.includes(SOURCE+'?cacheNonce='));return new Response(null,{status:404});
  },{claim:async()=>held,record:async(objectId,workKey,outcome)=>{recorded.push({objectId,workKey,outcome});return {object_id:OBJECT,work_key:WORK,state:'deleted'};}});
  assert.deepEqual(await worker(),{kind:'deleted'});assert.equal(calls.length,2);
  assert.deepEqual(recorded,[{objectId:OBJECT,workKey:WORK,outcome:'deleted'}]);
}));

for(const physicalStage of ['delete','absence']) test(`cleanup runtime: the twenty-second ${physicalStage} deadline reserves a live recorder without claiming absence`,async()=>clocked(async clock=>{
  const f=fixture({auth:async()=>{await clock.delay(4000);return json({id:USER});},
    sourceClaim:async()=>{await clock.delay(9000);return json(claim());},
    ...(physicalStage==='delete'?{remove:()=>new Promise(()=>{})}:{readback:()=>new Promise(()=>{})}),
    sourceRecord:call=>{assert.equal(clock.now,20000);assert.equal(call.init.signal.aborted,false);assert.equal(call.body.p_result,'timeout');return json({object_id:OBJECT,work_key:WORK,state:'retry_wait'});}});
  const result=f.run();await until(()=>f.calls.length===1);await clock.advance(4000);await until(()=>f.sourceClaims===1);
  await clock.advance(9000);await until(()=>removals(f).length===1);await clock.advance(7000);
  assert.equal(await result,0);assert.equal(recordCalls(f).length,1);assert.equal(f.sourceClaims,1);assert.equal(f.terminalClaims,0);
  const report=f.report();assert.equal(report.elapsedMs,20000);assert.equal(report.stop.stage,physicalStage);assert.equal(report.stop.outcome,'work_deadline');
  assert.ok(report.events.some(e=>e.stage==='record'&&e.outcome==='recorded_retry_wait'));
  assert.ok(!report.events.some(e=>e.outcome==='absent'));assert.equal(clock.pending.size,0);
}));

test('cleanup runtime: the hard twenty-five-second pass aborts an uncertain reserved recorder without replay or optimistic count',async()=>clocked(async clock=>{
  const f=fixture({auth:async()=>{await clock.delay(4000);return json({id:USER});},
    sourceClaim:async()=>{await clock.delay(9000);return json(claim());},remove:()=>new Promise(()=>{}),sourceRecord:()=>new Promise(()=>{})});
  const result=f.run();await until(()=>f.calls.length===1);await clock.advance(4000);await until(()=>f.sourceClaims===1);
  await clock.advance(9000);await until(()=>removals(f).length===1);await clock.advance(7000);await until(()=>recordCalls(f).length===1);
  assert.equal(recordCalls(f)[0].init.signal.aborted,false);await clock.advance(5000);
  assert.equal(await result,0);assert.equal(recordCalls(f)[0].init.signal.aborted,true);
  assert.equal(f.sourceClaims,1);assert.equal(f.terminalClaims,0);assert.equal(removals(f).length,1);assert.equal(recordCalls(f).length,1);
  const report=f.report();assert.equal(report.elapsedMs,25000);assert.deepEqual(report.stop,{scope:'source',stage:'record',outcome:'pass_deadline'});
  assert.equal(report.confirmed.total,0);assert.equal(clock.pending.size,0);
}));

test('cleanup runtime: already-proved absence can record once after work stops and before the hard pass closes',async()=>clocked(async clock=>{
  const f=fixture({auth:async()=>{await clock.delay(4000);return json({id:USER});},
    sourceClaim:async()=>{await clock.delay(9000);return json(claim());},
    readback:async()=>{await clock.delay(6000);return new Response(null,{status:404});},
    sourceRecord:async call=>{assert.equal(clock.now,19000);await clock.delay(4000);assert.equal(call.init.signal.aborted,false);return json({object_id:OBJECT,work_key:WORK,state:'deleted'});}});
  const result=f.run();await until(()=>f.calls.length===1);await clock.advance(4000);await until(()=>f.sourceClaims===1);
  await clock.advance(9000);await until(()=>removals(f).length===1);await clock.advance(6000);await until(()=>recordCalls(f).length===1);
  await clock.advance(4000);assert.equal(await result,1);assert.equal(f.sourceClaims,1);assert.equal(f.terminalClaims,0);
  const report=f.report();assert.equal(report.confirmed.total,1);assert.equal(report.stop.outcome,'work_deadline');assert.equal(report.elapsedMs,23000);
}));

test('cleanup runtime: claim deadline, unknown transport and SQL refusal stop with different finite evidence and no fallback',async()=>clocked(async clock=>{
  const hung=fixture({sourceClaim:()=>new Promise(()=>{})});const result=hung.run();await until(()=>hung.sourceClaims===1);await clock.advance(10000);
  assert.equal(await result,0);assert.equal(hung.report().stop.outcome,'claim_deadline');assert.equal(hung.terminalClaims,0);
  const unknown=fixture({sourceClaim:()=>{throw Error('PRIVATE_LOST_CLAIM_'+USER);}});assert.equal(await unknown.run(),0);
  assert.equal(unknown.report().stop.outcome,'transport_unknown');assert.equal(unknown.sourceClaims,1);assert.equal(unknown.terminalClaims,0);
  const refused=fixture({sourceClaim:()=>json({code:'42501',message:'PRIVATE_SERVER_TEXT_'+TOKEN,details:SOURCE,hint:CONFIG.serviceKey},403)});
  assert.equal(await refused.run(),0);const report=refused.report();assert.equal(report.stop.outcome,'http_rejected');
  const evidence=report.events.at(-1);assert.equal(evidence.httpStatus,403);assert.equal(evidence.sqlstate,'42501');
  const serialized=JSON.stringify(report);for(const privateValue of [TOKEN,USER,IDENTITY,SOURCE,CONFIG.serviceKey,'PRIVATE_SERVER_TEXT'])assert.ok(!serialized.includes(privateValue));
  assert.equal(refused.calls.length,2);assert.equal(refused.terminalClaims,0);
}));

test('cleanup runtime: caller abort after the known claim cancels work and recording without a detached continuation',async()=>clocked(async()=>{
  const controller=new AbortController();
  const f=fixture({remove:()=>{controller.abort();return json([{name:SOURCE}]);}});
  assert.equal(await f.run(command(),controller.signal),0);assert.equal(removals(f).length,1);assert.equal(recordCalls(f).length,0);
  assert.equal(f.terminalClaims,0);assert.equal(f.report().stop.outcome,'caller_aborted');
}));

test('cleanup runtime: unknown delete, ambiguous absence and mismatched durable receipts cannot confirm deletion',async()=>clocked(async()=>{
  const fixtures=[
    fixture({remove:()=>{throw Error('unknown DELETE');}}),
    fixture({readback:()=>json({statusCode:'404',message:'Object not found'},400)}),
    fixture({sourceRecord:()=>json({object_id:OTHER,work_key:WORK,state:'deleted'})}),
  ];
  for(const [index,f] of fixtures.entries()){
    assert.equal(await f.run(),0);assert.equal(removals(f).length,1);assert.equal(recordCalls(f).length,1);
    assert.equal(f.sourceClaims,1);assert.equal(f.terminalClaims,0);assert.equal(f.report().confirmed.total,0);
    if(index<2)assert.notEqual(recordCalls(f)[0].body.p_result,'deleted');
    else assert.equal(f.report().stop.outcome,'invalid_response');
  }
}));

test('cleanup runtime: literal empty SOURCE alone permits terminal WEB cleanup, while the SOURCE-only API stays narrow',async()=>clocked(async()=>{
  const f=fixture({sourceClaim:()=>json(null),terminalClaim:(_call,state)=>json(state.terminalClaims===1?claim(60,WEB):null)});
  assert.equal(await f.run(),1);assert.equal(f.sourceClaims,1);assert.equal(f.terminalClaims,2);
  assert.deepEqual(removals(f)[0].body,{prefixes:[WEB]});assert.deepEqual(f.report().confirmed,{source:0,terminal:1,total:1});
  const narrow=fixture({sourceClaim:()=>json(null)},true);assert.equal(await narrow.run(),0);assert.equal(narrow.terminalClaims,0);
  const malformed=fixture({sourceClaim:()=>json({state:'no_work'})});assert.equal(await malformed.run(),0);assert.equal(malformed.terminalClaims,0);
  assert.equal(malformed.report().stop.outcome,'invalid_response');
}));

test('cleanup runtime: observer exceptions do not change confirmed work and the pass retains its twenty-object ceiling',async()=>clocked(async()=>{
  const f=fixture({sourceClaim:()=>json(claim())});assert.equal(await f.run(command(),undefined,()=>{throw Error('observer failed');}),20);
  assert.equal(f.sourceClaims,20);assert.equal(f.terminalClaims,0);assert.equal(removals(f).length,20);assert.equal(recordCalls(f).length,20);
  const report=f.report();assert.equal(report.confirmed.total,20);assert.equal(report.stop.outcome,'object_limit');assert.ok(report.events.length<=128);
}));

test('cleanup runtime: strict reports exclude private fields, accessors, invalid counters and uncontrolled error codes',()=>{
  const parsed=parseUploadCleanupReport(sampleReport);assert.ok(parsed);assert.ok(Object.isFrozen(parsed));assert.ok(Object.isFrozen(parsed.events));
  const clone=()=>structuredClone(sampleReport);
  for(const modify of [
    v=>v.token=TOKEN,v=>v.events[1].object_path=SOURCE,v=>v.events[1].sqlstate='SECRET',
    v=>v.events[1].outcome='PRIVATE_ERROR',v=>v.confirmed.total=1,v=>v.confirmed.source=21,
    v=>v.budgets.workMs=24000,v=>v.events=Array(129).fill(v.events[0]),v=>v.elapsedMs=Infinity,
    v=>v.finishedAtUtc='2026-12-04T18:29:00.000Z',v=>v.release='other-release',
  ]){const value=clone();modify(value);assert.equal(parseUploadCleanupReport(value),null);}
  let getters=0;const accessor=clone();Object.defineProperty(accessor,'events',{enumerable:true,get(){getters++;return [];}});
  assert.equal(parseUploadCleanupReport(accessor),null);assert.equal(getters,0);
  const unavailable=createUnavailableUploadCleanupReport();assert.ok(parseUploadCleanupReport(unavailable));
  assert.deepEqual(unavailable.stop,{scope:'account',stage:'pass',outcome:'executor_unavailable'});
  assert.deepEqual(unavailable.confirmed,{source:0,terminal:0,total:0});assert.deepEqual(unavailable.events,[]);
});
