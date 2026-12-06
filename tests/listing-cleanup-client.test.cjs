'use strict';
// Actual browser client, finite recovery model, HTTP reader and shared parsers.
// Auth and HTTP responses are synthetic; no production requests are made.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
const root=path.resolve(__dirname,'..'),USER='71000000-0000-4000-8000-000000000001',IDENTITY='71000000-0000-4000-8000-000000000002';
const reportFixture=require('./fixtures/upload-cleanup-runtime-report.json');
const summary=()=>({schema_version:1,pending:12,blocked:0,needs_attention:0,oldest_pending_seconds:600,reserved_bytes:256*1024*1024});

function client(response,{userId=USER}={}){
  const cache=new Map(),calls=[];
  const overrides={
    'src/shared/supabase/browserClient.ts':{supabaseBrowserClient:{auth:{getSession:async()=>
      ({data:{session:{user:{id:userId},access_token:'synthetic-session'}},error:null})}}},
    'src/shared/config/v2Integration.ts':{v2IntegrationEnabled:()=>true,localPublicationOrigin:()=>false},
  };
  const fetcher=async(url,init)=>{calls.push({url,init});return Response.json(response.body,{status:response.status});};
  function load(file){
    file=path.resolve(root,file);const relative=path.relative(root,file).split(path.sep).join('/');
    assert.ok(file.startsWith(root+path.sep));
    if(Object.hasOwn(overrides,relative))return overrides[relative];
    if(cache.has(file))return cache.get(file).exports;
    if(file.endsWith('.json'))return JSON.parse(fs.readFileSync(file,'utf8'));
    const module={exports:{}};cache.set(file,module);
    const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file,
      compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText;
    vm.runInThisContext('(function(module,exports,require,window,fetch){'+code+'\n})',{filename:file})
      (module,module.exports,name=>{
        assert.ok(name.startsWith('.'),'No runtime service dependency: '+name);
        let next=path.resolve(path.dirname(file),name);if(!fs.existsSync(next))next+='.ts';
        return load(next);
      },{location:{origin:'https://synthetic.invalid'}},fetcher);
    return module.exports;
  }
  const api=load('src/entities/listing/api/publicationJourneyClient.ts');
  return {calls,recovery:load('src/entities/listing/model/publicationRecovery.ts'),
    parsers:load('src/entities/listing/model/listingCleanupContinuation.ts'),
    request:(action='prepare-with-terms')=>api.publicationJourneyRequest({userId:USER,identityId:IDENTITY},action,
      {p_expected_user_id:USER,p_expected_identity_id:IDENTITY},new AbortController().signal)};
}

for(const action of ['prepare-with-terms','owner-images-add-prepare'])
  test(action+': exact capacity refusal retains bounded cleanup evidence through recovery',async()=>{
    const f=client({status:409,body:{error:'owner_contract',code:'54000',message:'publication_retained_bytes_limit',cleanupReport:reportFixture}});
    await assert.rejects(f.request(action),error=>{
      assert.equal(error.code,'54000');assert.equal(error.message,'publication_retained_bytes_limit');
      assert.deepEqual(f.recovery.publicationRecoveryDetail(error,'prepare'),{code:'capacity_bytes',stage:'prepare',cleanupReport:reportFixture});
      return true;
    });assert.equal(f.calls.length,1);
  });
for(const action of ['prepare-with-terms','owner-images-add-prepare','owner-cleanup-continue'])
  test(action+': an unknown HTTP result keeps safe evidence without resending the request',async()=>{
    const f=client({status:503,body:{error:'outcome_unknown',cleanupReport:reportFixture,message:'private upstream details'}});
    await assert.rejects(f.request(action),error=>{
      assert.equal(error.message,'outcome_unknown');
      const detail=f.recovery.publicationRecoveryDetail(error);assert.equal(detail.code,'service_unavailable');
      assert.equal(detail.httpStatus,503);assert.deepEqual(detail.cleanupReport,reportFixture);
      assert.ok(!JSON.stringify(detail).includes('private upstream details'));return true;
    });assert.equal(f.calls.length,1);
  });
test('malformed reports and reports on unrelated reads never enter recovery diagnostics',async()=>{
  for(const [action,report]of [
    ['prepare-with-terms',{...reportFixture,token:'private-token'}],
    ['prepare-with-terms',{...reportFixture,events:[...reportFixture.events,{scope:'source',stage:'claim',outcome:'private-text',elapsedMs:1}]}],
    ['owner-cleanup-status',reportFixture],['owner-edit-read',reportFixture],['status',reportFixture],
  ]){
    const f=client({status:503,body:{error:'outcome_unknown',cleanupReport:report}});
    await assert.rejects(f.request(action),error=>{
      assert.equal(error.message,'outcome_unknown');
      assert.equal(Object.hasOwn(f.recovery.publicationRecoveryDetail(error),'cleanupReport'),false);return true;
    });assert.equal(f.calls.length,1);
  }
});
test('authorization failure never transports cleanup diagnostics',async()=>{
  const f=client({status:403,body:{error:'context_changed',cleanupReport:reportFixture}});
  await assert.rejects(f.request('owner-cleanup-continue'),error=>{
    assert.equal(error.message,'context_changed');
    assert.deepEqual(f.recovery.publicationRecoveryDetail(error),{code:'context_refused',stage:'unknown',httpStatus:403});return true;
  });assert.equal(f.calls.length,1);
});
test('a different signed-in user cannot start a cleanup continuation',async()=>{
  const f=client({status:200,body:{}},{userId:IDENTITY});
  await assert.rejects(f.request('owner-cleanup-continue'),/context_changed/);assert.equal(f.calls.length,0);
});
test('successful continuation envelope reaches the strict shared parser unchanged',async()=>{
  const envelope={schema_version:1,summary:summary(),cleanup:reportFixture},f=client({status:200,body:envelope});
  const value=await f.request('owner-cleanup-continue');assert.deepEqual(value,envelope);
  assert.deepEqual(f.parsers.parseListingCleanupContinuation(value),envelope);
  assert.equal(f.calls.length,1);assert.equal(f.calls[0].init.method,'POST');
  assert.equal(f.calls[0].url,'https://synthetic.invalid/api/v2/publication/owner-cleanup-continue');
});
test('summary parsing copies the exact finite counters without interpreting retained bytes as quota',()=>{
  const f=client({status:200,body:{}}),input=summary(),parsed=f.parsers.parseListingCleanupSummary(input);
  assert.deepEqual(parsed,input);assert.equal(Object.isFrozen(parsed),true);
  input.pending=0;assert.equal(parsed.pending,12);assert.equal(parsed.reserved_bytes,256*1024*1024);
});
test('summary parsing rejects extra fields, getters, inherited data and non-finite counters',()=>{
  const f=client({status:200,body:{}});let getters=0;
  const getter={...summary()};Object.defineProperty(getter,'pending',{enumerable:true,get(){getters++;return 12;}});
  for(const value of [null,[],{...summary(),extra:'private'},Object.assign(Object.create(summary()),{}),getter,
    {...summary(),schema_version:2},{...summary(),pending:-1},{...summary(),reserved_bytes:Infinity},
    {...summary(),blocked:'0'},{...summary(),needs_attention:0.5},
    Object.assign({...summary()},{[Symbol('private')]:'secret'}),
  ])assert.equal(f.parsers.parseListingCleanupSummary(value),null);
  assert.equal(getters,0);
});
test('continuation parser refuses unbounded or untrusted evidence before automatic UI continuation',()=>{
  const f=client({status:200,body:{}}),base={schema_version:1,summary:summary(),cleanup:reportFixture};
  for(const value of [null,{...base,schema_version:2},{...base,summary:{...summary(),pending:-1}},
    {...base,cleanup:{...reportFixture,confirmed:{source:21,terminal:0,total:21}}},
    {...base,cleanup:{...reportFixture,object_path:'private/path'}},{...base,retry:true},
  ])assert.equal(f.parsers.parseListingCleanupContinuation(value),null);
});
test('recovery diagnostics never invoke a thrown cleanup report getter',()=>{
  const f=client({status:200,body:{}});let reads=0;
  const error={code:'54000',message:'publication_retained_bytes_limit'};
  Object.defineProperty(error,'cleanupReport',{get(){reads++;throw Error('private');}});
  assert.deepEqual(f.recovery.publicationRecoveryDetail(error,'prepare'),{code:'capacity_bytes',stage:'prepare'});
  assert.equal(reads,0);
});
