'use strict';
// Real browser client, bounded HTTP reader and capacity classifier. Only auth
// session lookup and fetch are synthetic; no production request is dispatched.
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
const root=path.resolve(__dirname,'..'),U='11111111-1111-4111-8111-111111111111',I='22222222-2222-4222-8222-222222222222';
function client(response,{userId=U}={}){
  const cache=new Map(),calls=[];
  const fetcher=async(url,init)=>{calls.push({url,init});return Response.json(response.body,{status:response.status});};
  const overrides={
    'src/shared/supabase/browserClient.ts':{supabaseBrowserClient:{auth:{getSession:async()=>({data:{session:{user:{id:userId},access_token:'synthetic-session'}},error:null})}}},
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
