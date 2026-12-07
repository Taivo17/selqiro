'use strict';
// Real browser client, bounded HTTP reader and capacity classifier. Only auth
// session lookup and fetch are synthetic; no production request is dispatched.
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
const root=path.resolve(__dirname,'..'),U='11111111-1111-4111-8111-111111111111',I='22222222-2222-4222-8222-222222222222';
const cleanupReportFixture=require('./fixtures/upload-cleanup-runtime-report.json');
function client(response,{userId=U,getSession}={}){
  const cache=new Map(),calls=[];
  const fetcher=async(url,init)=>{calls.push({url,init});return Response.json(response.body,{status:response.status});};
  const overrides={
    'src/shared/supabase/browserClient.ts':{supabaseBrowserClient:{auth:{getSession:getSession??(async()=>({data:{session:{user:{id:userId},access_token:'synthetic-session'}},error:null}))}}},
    'src/shared/config/v2Integration.ts':{v2IntegrationEnabled:()=>true},
  };
  function load(file){
    file=path.resolve(root,file);const relative=path.relative(root,file).split(path.sep).join('/');
    if(overrides[relative])return overrides[relative];if(cache.has(file))return cache.get(file).exports;
    const module={exports:{}};cache.set(file,module);
    const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file,compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText;
    vm.runInThisContext('(function(module,exports,require,window,fetch){'+code+'\n})',{filename:file})(module,module.exports,name=>{
      assert.ok(name.startsWith('.'));return load(path.resolve(path.dirname(file),name)+'.ts');
    },{location:{origin:'https://synthetic.invalid'}},fetcher);
    return module.exports;
  }
  return {api:load('src/entities/service/api/servicePublicationClient.ts'),calls};
}
test('cleanup runtime: the real client preserves a validated cleanup report on one failed prepare',async()=>{
  for(const action of ['prepare','prepare-with-location']){
    const f=client({status:409,body:{error:'capacity',code:'54000',message:'publication_retained_bytes_limit',cleanupReport:cleanupReportFixture}});
    await assert.rejects(f.api.servicePublicationRequest({userId:U,identityId:I},action,{requestKey:'unchanged'},new AbortController().signal),error=>{
      assert.equal(error.message,'retained_capacity');assert.deepEqual(error.cleanupReport,cleanupReportFixture);return true;
    });assert.equal(f.calls.length,1);
  }
});
test('cleanup runtime: malformed reports and reports on unrelated actions never reach the caller',async()=>{
  for(const [action,report]of [['prepare',{...cleanupReportFixture,token:'private-token'}],['owner-list',cleanupReportFixture],
    ['prepare',{...cleanupReportFixture,events:[...cleanupReportFixture.events,{scope:'source',stage:'claim',outcome:'private-text',elapsedMs:1}]}]]){
    const f=client({status:409,body:{error:'capacity',code:'54000',message:'publication_retained_bytes_limit',cleanupReport:report}});
    await assert.rejects(f.api.servicePublicationRequest({userId:U,identityId:I},action,{},new AbortController().signal),error=>{
      assert.equal(error.message,'retained_capacity');assert.equal(Object.hasOwn(error,'cleanupReport'),false);return true;
    });assert.equal(f.calls.length,1);
  }
});
test('cleanup runtime: an unknown prepare outcome can carry safe cleanup evidence without resending',async()=>{
  const f=client({status:503,body:{error:'outcome_unknown',cleanupReport:cleanupReportFixture,message:'private-detail'}});
  await assert.rejects(f.api.servicePublicationRequest({userId:U,identityId:I},'prepare',{},new AbortController().signal),error=>{
    assert.equal(error.message,'outcome_unknown');assert.deepEqual(error.cleanupReport,cleanupReportFixture);
    assert.ok(!JSON.stringify(error.cleanupReport).includes('private-detail'));return true;
  });assert.equal(f.calls.length,1);
});
test('known allocator refusals remain distinct from transient HTTP 429 without resending the command',async()=>{
  for(const [message,expected]of [['publication_open_attempt_limit','open_attempts'],['publication_daily_attempt_limit','daily_attempts'],['publication_retained_bytes_limit','retained_capacity']]){
    const f=client({status:429,body:{error:'capacity',code:'54000',message}});
    await assert.rejects(f.api.servicePublicationRequest({userId:U,identityId:I},'prepare',{requestKey:'unchanged'},new AbortController().signal),error=>error.message===expected);
    assert.equal(f.calls.length,1);assert.equal(f.calls[0].init.body,JSON.stringify({requestKey:'unchanged'}));
    assert.equal(f.calls[0].url,'https://synthetic.invalid/api/v2/service-publication/prepare');
  }
  const f=client({status:429,body:{error:'rate_limited'}});
  await assert.rejects(f.api.servicePublicationRequest({userId:U,identityId:I},'prepare',{},new AbortController().signal),/temporarily_limited/);
  assert.equal(f.calls.length,1);
});
test('unrecognized capacity responses remain unknown and do not expose provider text',async()=>{
  for(const body of [{error:'capacity',code:'54000',message:'private-provider-detail'},
    {error:'capacity',code:'XX000',message:'publication_retained_bytes_limit'},
    {error:'capacity',message:'publication_open_attempt_limit'}]){
    const f=client({status:503,body});await assert.rejects(f.api.servicePublicationRequest({userId:U,identityId:I},'prepare',{},new AbortController().signal),error=>error.message==='outcome_unknown');
    assert.equal(f.calls.length,1);
  }
});
test('a stale identity session still prevents the upload command before HTTP',async()=>{
  const f=client({status:200,body:{}},{userId:I});
  await assert.rejects(f.api.servicePublicationRequest({userId:U,identityId:I},'prepare',{},new AbortController().signal),/context_changed/);
  assert.equal(f.calls.length,0);
});
test('status preserves finite SQLSTATE metadata and never exports upstream error text',async()=>{
 for(const [sqlstate,code]of [['57014','query_canceled'],['55P03','lock_not_available']]){
  const statusReport={format:'selqiro-publication-status-failure-v1',code,upstreamHttpStatus:500,sqlstate};
  const f=client({status:503,body:{error:'outcome_unknown',message:'private SQL text',statusReport}});
  await assert.rejects(f.api.servicePublicationRequest({userId:U,identityId:I},'status',{},new AbortController().signal),error=>{
   assert.equal(error.message,'outcome_unknown');assert.equal(error.detail.stage,'status');assert.equal(error.detail.httpStatus,503);
   assert.deepEqual(error.detail.statusReport,statusReport);assert.ok(!JSON.stringify(error).includes('private SQL text'));return true;
  });assert.equal(f.calls.length,1);
 }
});
test('hung session lookup times out before HTTP; its late completion cannot dispatch a status request',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});let resolve;const auth=new Promise(r=>resolve=r),f=client({status:200,body:{}},{getSession:()=>auth});
 const work=f.api.servicePublicationRequest({userId:U,identityId:I},'status',{},new AbortController().signal);await Promise.resolve();t.mock.timers.tick(15000);
 await assert.rejects(work,error=>error.message==='outcome_unknown'&&error.detail.code==='auth_timeout');assert.equal(f.calls.length,0);
 resolve({data:{session:{user:{id:U},access_token:'synthetic'}},error:null});await Promise.resolve();await Promise.resolve();assert.equal(f.calls.length,0);
});
test('actor abort during session lookup prevents every later request',async()=>{
 let resolve;const auth=new Promise(r=>resolve=r),f=client({status:200,body:{}},{getSession:()=>auth}),controller=new AbortController();
 const work=f.api.servicePublicationRequest({userId:U,identityId:I},'status',{},controller.signal);await Promise.resolve();controller.abort();await assert.rejects(work,/context_changed/);
 resolve({data:{session:{user:{id:U},access_token:'synthetic'}},error:null});await Promise.resolve();assert.equal(f.calls.length,0);
});
