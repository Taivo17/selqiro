'use strict';
// Actual account completion, scoped cleanup worker and HTTP reader. Only Auth,
// RPC and Storage responses are synthetic. No network or database is contacted.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),ts=require('typescript');
require.extensions['.ts']=(module,file)=>module._compile(ts.transpileModule(fs.readFileSync(file,'utf8'),{
  fileName:file,compilerOptions:{target:ts.ScriptTarget.ES2017,module:ts.ModuleKind.CommonJS,esModuleInterop:true},
}).outputText,file);
const {createAccountUploadCompletion}=require('../src/server/listing-publication/journey/completeAccountUpload.ts');
const {readWebObjectBytes}=require('../src/server/listing-publication/web/webObjectHttp.ts');
const API='https://abcdefghijklmnopqrst.supabase.co';
const id=n=>`71000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const USER=id(1),IDENTITY=id(2),BUCKET='listing-publication-private',TOKEN='synthetic-user-token';
const CONFIG={projectOrigin:API,publicKey:'synthetic-public',serviceKey:'synthetic-service'};
const scope={p_expected_user_id:USER,p_expected_identity_id:IDENTITY};
const three={statusCode:'404',error:'not_found',message:'Object not found'};
const four={...three,code:'NoSuchKey'};
const json=(value,status=200)=>Response.json(value,{status});
const raw=(text,headers={})=>new Response(text,{status:400,headers:{'content-type':'application/json',...headers}});
const known=value=>raw(JSON.stringify(value),{'content-type':'application/json; charset=utf-8',
  'content-length':String(Buffer.byteLength(JSON.stringify(value))),'content-encoding':'identity'});

async function exercise(options={}) {
  const calls=[],records=[],errors=[],claims={source:0,terminal:0};let task;
  const fetcher=async(url,init)=>{
    const parsed=new URL(url),name=parsed.pathname.split('/').pop(),headers=new Headers(init.headers);
    const body=init.body?JSON.parse(init.body):null;
    const call={path:parsed.pathname,search:parsed.search,method:init.method,body};calls.push(call);
    try {
      assert.equal(parsed.origin,API);assert.equal(parsed.hash,'');assert.equal(init.cache,'no-store');
      assert.equal(init.redirect,'error');assert.equal(init.credentials,'omit');
      const auth=parsed.pathname==='/auth/v1/user';
      assert.equal(headers.get('apikey'),auth?CONFIG.publicKey:CONFIG.serviceKey);
      assert.equal(headers.get('authorization'),'Bearer '+(auth?TOKEN:CONFIG.serviceKey));
      if(auth){assert.equal(init.method,'GET');assert.equal(parsed.search,'');return json({id:USER});}
      for(const stage of ['source','terminal']) {
        if(name===`claim_listing_account_${stage}_cleanup_v1`) {
          assert.equal(init.method,'POST');assert.equal(parsed.search,'');assert.deepEqual(body,scope);
          if(claims[stage]++>0)return json(null);
          task={schema_version:1,object_id:id(stage==='source'?3:4),work_key:id(stage==='source'?5:8),bucket_id:BUCKET,
            object_path:`v1/${id(6)}/${id(7)}/${stage==='source'?'source.upload':'web-v1.webp'}`,
            try_count:1,lease_until_epoch:Math.floor(Date.now()/1000)+60};
          return json(task);
        }
        if(name===`record_listing_account_${stage}_cleanup_v1`) {
          assert.equal(init.method,'POST');assert.equal(parsed.search,'');
          assert.deepEqual(body,{...scope,p_object_id:task.object_id,p_work_key:task.work_key,p_result:body.p_result});
          assert.ok(['deleted','network','timeout','storage','response'].includes(body.p_result));
          records.push({stage,result:body.p_result,objectId:body.p_object_id,workKey:body.p_work_key});
          return options.record?options.record(body,task):json({object_id:task.object_id,work_key:task.work_key,
            state:body.p_result==='deleted'?'deleted':'retry_wait'});
        }
      }
      if(init.method==='DELETE') {
        assert.equal(parsed.pathname,`/storage/v1/object/${BUCKET}`);assert.equal(parsed.search,'');
        assert.deepEqual(body,{prefixes:[task.object_path]});
        return options.remove?options.remove(task):json([{name:task.object_path}]);
      }
      assert.equal(init.method,'GET');assert.equal(body,null);
      assert.equal(parsed.pathname,`/storage/v1/object/authenticated/${BUCKET}/${task.object_path}`);
      assert.equal(calls.at(-2).method,'DELETE','a fresh exact read follows accepted deletion');
      assert.deepEqual([...parsed.searchParams.keys()],['cacheNonce']);
      assert.match(parsed.searchParams.get('cacheNonce'),/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
      assert.notEqual(parsed.searchParams.get('cacheNonce'),task.work_key);
      assert.equal(headers.get('accept-encoding'),'identity');assert.equal(headers.get('cache-control'),'no-store');
      return (options.read||(()=>known(three)))();
    }catch(error){errors.push(error.message);throw error;}
  };
  const completed=await createAccountUploadCompletion(CONFIG,fetcher)(TOKEN,{expectedUserId:USER,expectedIdentityId:IDENTITY});
  assert.deepEqual(errors,[],'No swallowed fixture assertions');return{completed,claims,records,calls};
}
function expectStopped(result,outcome='network') {
  assert.equal(result.completed,0);assert.deepEqual(result.claims,{source:1,terminal:0});
  assert.deepEqual(result.records.map(({stage,result})=>({stage,result})),[{stage:'source',result:outcome}]);
  assert.equal(result.calls.filter(call=>call.method==='DELETE').length,1,'no repeated delete or fallback');
}

for(const [name,value] of [['three',three],['four',four]])
test(`exact ${name}-key Storage 400 absence completes SOURCE then terminal WEB through durable receipts`,async()=>{
  const result=await exercise({read:()=>known(value)});
  assert.equal(result.completed,2);assert.deepEqual(result.claims,{source:2,terminal:2});
  assert.deepEqual(result.records.map(({stage,result})=>({stage,result})),[
    {stage:'source',result:'deleted'},{stage:'terminal',result:'deleted'},
  ]);
  assert.equal(result.calls.length,11);assert.equal(result.calls.filter(call=>call.method==='DELETE').length,2);
  const reads=result.calls.filter(call=>call.search);assert.equal(reads.length,2);assert.notEqual(reads[0].search,reads[1].search);
});

for(const [name,read] of [
  ['HTTP 401 with an absence-shaped body',()=>json(three,401)],
  ['HTTP 403 with an absence-shaped body',()=>json(four,403)],
  ['HTTP 500 with an absence-shaped body',()=>json(three,500)],
  ['HTTP 400 permission refusal',()=>json({statusCode:'403',code:'AccessDenied',error:'forbidden',message:'Not allowed'},400)],
  ['wrong statusCode string',()=>json({...three,statusCode:'403'},400)],
  ['numeric statusCode',()=>json({...three,statusCode:404},400)],
  ['unknown code',()=>json({...four,code:'OtherError'},400)],
  ['null code',()=>json({...four,code:null},400)],
  ['empty code',()=>json({...four,code:''},400)],
  ['wrong error',()=>json({...three,error:'not-found'},400)],
  ['different message',()=>json({...three,message:'Not found'},400)],
  ['missing error field',()=>json({statusCode:'404',message:'Object not found'},400)],
  ['extra three-key envelope field',()=>json({...three,extra:true},400)],
  ['extra four-key envelope field',()=>json({...four,extra:true},400)],
  ['array envelope',()=>json([three],400)],
  ['null envelope',()=>json(null,400)],
  ['malformed JSON',()=>raw('{')],
  ['empty body',()=>new Response(null,{status:400,headers:{'content-type':'application/json'}})],
  ['text content type',()=>raw(JSON.stringify(three),{'content-type':'text/plain'})],
  ['unrecognized JSON content type',()=>raw(JSON.stringify(three),{'content-type':'application/problem+json'})],
  ['missing content type',()=>{const r=raw(JSON.stringify(three));r.headers.delete('content-type');return r;}],
  ['encoded error body',()=>raw(JSON.stringify(three),{'content-encoding':'gzip'})],
  ['partial error body',()=>raw(JSON.stringify(three),{'content-range':'bytes 0-79/80'})],
  ['oversized declared body',()=>raw(JSON.stringify(three),{'content-length':'1025'})],
  ['mismatched declared body',()=>raw(JSON.stringify(three),{'content-length':'1'})],
  ['malformed declared length',()=>raw(JSON.stringify(three),{'content-length':'+80'})],
  ['zero declared length',()=>raw(JSON.stringify(three),{'content-length':'0'})],
  ['actual body beyond 1024 bytes',()=>raw(JSON.stringify(three).padEnd(1025,' '))],
  ['redirected response',()=>{const r=known(three);Object.defineProperty(r,'redirected',{value:true});return r;}],
]) test(`${name} never credits capacity or advances to terminal cleanup`,async()=>{
  const result=await exercise({read});expectStopped(result);
  assert.equal(result.calls.filter(call=>call.search).length,1);assert.equal(result.calls.length,5);
});

test('ordinary HTTP 404 retains the same bounded cleanup and receipt sequence',async()=>{
  const result=await exercise({read:()=>new Response(null,{status:404})});
  assert.equal(result.completed,2);assert.deepEqual(result.claims,{source:2,terminal:2});
  assert.ok(result.records.every(record=>record.result==='deleted'));
});
test('a remaining full object produces response uncertainty, never absence',async()=>{
  const result=await exercise({read:()=>new Response('object still present',{status:200})});expectStopped(result,'response');
});
test('an unaccepted exact DELETE cannot use a later absence-shaped reply as completion',async()=>{
  const result=await exercise({remove:task=>json([{name:task.object_path+'.wrong'}])});expectStopped(result,'storage');
  assert.equal(result.calls.filter(call=>call.search).length,0);assert.equal(result.calls.length,4);
});

for(const [name,record] of [
  ['authoritative SQL absence refusal',()=>json({code:'55000'},400)],
  ['lost SQL completion receipt',async()=>{throw Error('synthetic unavailable recorder');}],
  ['wrong object in completion receipt',(_body,task)=>json({object_id:id(90),work_key:task.work_key,state:'deleted'})],
  ['wrong lease in completion receipt',(_body,task)=>json({object_id:task.object_id,work_key:id(90),state:'deleted'})],
  ['retry_wait instead of a deleted receipt',(_body,task)=>json({object_id:task.object_id,work_key:task.work_key,state:'retry_wait'})],
]) test(`${name} stops after the provider absence without retry or capacity credit`,async()=>{
  const result=await exercise({record});expectStopped(result,'deleted');assert.equal(result.calls.length,5);
});

test('an exact 1024-byte known envelope is accepted without increasing the body limit',async()=>{
  const bytes=JSON.stringify(three).padEnd(1024,' ');
  const result=await readWebObjectBytes(async()=>raw(bytes,{'content-length':'1024'}),API+'/synthetic-object',{},1,null);
  assert.equal(result,null);
});
