'use strict';
// Real handlers and Storage transport with synthetic external responses only.
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename, compilerOptions: {target: ts.ScriptTarget.ES2017, module: ts.ModuleKind.CommonJS, esModuleInterop: true},
}).outputText, filename);
const {hostedPreviewConfig} = require('../src/server/listing-publication/journey/hostedPreviewConfig.ts');
const {createJourneyRequestHandler} = require('../src/server/listing-publication/journey/createJourneyHandler.ts');
const {createHorsePublicationRequestHandler} = require('../src/server/horse-publication/createHorsePublicationHandler.ts');
const {createServicePublicationRequestHandler} = require('../src/server/service-publication/createServicePublicationHandler.ts');
const REF = 'abcdefghijklmnopqrst', API = `https://${REF}.supabase.co`, APP = 'https://capacity-test.vercel.app';
const id = n => `71000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const USER=id(1), IDENTITY=id(2), REQUEST=id(3), ATTEMPT=id(4), SLOT=id(5), FILE=id(6), OFFER=id(7),
  EVENT=id(8), INSTANCE=id(9), OBJECT=id(10), WORK=id(11), CHILD=id(12), READY=id(13);
const TOKEN='synthetic-user-token', HASH='ab'.repeat(32), AT='2026-11-08T12:00:00.000000Z';
const SOURCE=`v1/${ATTEMPT}/${SLOT}/source.upload`, TERMINAL=`v1/${id(20)}/${id(21)}/web-v1.webp`, BUCKET='listing-publication-private';
const actor={expectedUserId:USER, expectedIdentityId:IDENTITY};
const json=(value,status=200)=>Response.json(value,{status});
const quota={code:'54000',message:'publication_retained_bytes_limit'};
function config() {
  const now=Date.parse('2026-11-08T12:00:00Z');
  const jwt=role=>[{alg:'HS256',typ:'JWT'},{ref:REF,role,exp:now/1000+3600},'synthetic-signature']
    .map(p=>Buffer.from(typeof p==='string'?p:JSON.stringify(p)).toString('base64url')).join('.');
  return hostedPreviewConfig({NODE_ENV:'production',VERCEL:'1',VERCEL_ENV:'preview',VERCEL_URL:new URL(APP).host,
    SELQIRO_V2_HOSTED_PREVIEW:'v1',NEXT_PUBLIC_SELQIRO_V2_HOSTED_PREVIEW:'v1',SELQIRO_V2_HOSTED_PROJECT_REF:REF,
    SELQIRO_V2_HOSTED_INSTANCE_ID:INSTANCE,SELQIRO_V2_HOSTED_REGION:'eu-central-1',NEXT_PUBLIC_SUPABASE_URL:API,
    NEXT_PUBLIC_SUPABASE_ANON_KEY:jwt('anon'),SUPABASE_SERVICE_ROLE_KEY:jwt('service_role'),
    SELQIRO_V2_S3_ACCESS_KEY_ID:'synthetic-access',SELQIRO_V2_S3_SECRET_ACCESS_KEY:'synthetic-secret'},now);
}
const ordinary=()=>({...actor,requestKey:REQUEST,listing:{basics:{title:'Fixture',description:'Fixture',condition:'used'},
  price:{kind:'fixed',amount:'12',currency:'EUR'},category_path:['vehicles','cars'],
  location:{country:'Eesti',city:'Paide',latitude:null,longitude:null},attributes:{},details:{},language:'et'},
  images:[{client_file_id:FILE,byte_length:123,sha256:HASH}],locationCommand:{action:'keep'},
  terms:{version:1,transaction_kind:'sale',rental_period:null}});
const horse=()=>({...actor,requestKey:REQUEST,offerId:null,expectedRevision:null,content:{offerType:'sale'},
  gallery:[{clientFileId:FILE,byteLength:123,sha256:HASH,isPrimary:true}],confirmations:{},policySnapshot:[{},{}]});
const service=()=>({...actor,requestKey:REQUEST,serviceId:null,expectedRevision:null,
  content:{serviceId:null,title:'Fixture service',description:'Fixture',category:'transport',subcategory:null,
    priceAmount:null,priceType:'contact',currency:'EUR',country:'Eesti',city:'Paide',location:null},
  gallery:[{clientFileId:FILE,byteLength:123,sha256:HASH,isPrimary:true}],
  policySnapshot:[{documentId:id(15),version:'v1',contentHash:HASH,accepted:true}]});
const serviceReceipt=(state,gallery=service().gallery)=>({schema_version:1,content_type:'service',state,actor_user_id:USER,identity_id:IDENTITY,
  request_key:REQUEST,attempt_id:ATTEMPT,service_id:id(14),edit_revision:'1',publication_event_id:state==='published'?EVENT:null,
  slots:gallery.map((image,ordinal)=>({slot_id:id(100+ordinal),client_file_id:image.clientFileId,ordinal,
    expected_bytes:image.byteLength,expected_sha256:image.sha256}))});
const addition=()=>({p_expected_user_id:USER,p_expected_identity_id:IDENTITY,p_listing_id:'201',p_attempt_id:ATTEMPT,
  p_request_key:REQUEST,p_expected_revision:'1',p_image:{client_file_id:FILE,byte_length:123,sha256:HASH}});
const horseReceipt=state=>({schema_version:1,content_type:'horse_offer',state,actor_user_id:USER,identity_id:IDENTITY,
  request_key:REQUEST,attempt_id:ATTEMPT,horse_offer_id:OFFER,edit_revision:'1',
  publication_event_id:state==='published'?EVENT:null,
  slots:[{slot_id:SLOT,client_file_id:FILE,ordinal:0,expected_bytes:123,expected_sha256:HASH}]});
const listingReceipt=()=>({schema_version:1,attempt_id:ATTEMPT,request_key:REQUEST,actor_user_id:USER,
  identity_id:IDENTITY,listing_id:'201',state:'published',published_at:AT,content_deleted:false,files_remaining:1});
const appended=()=>({schema_version:1,listing_id:'201',attempt_id:ATTEMPT,request_key:REQUEST,
  receipt:{schema_version:1,listing_id:'201',attempt_id:ATTEMPT,request_key:REQUEST,actor_user_id:USER,identity_id:IDENTITY,
    addition_attempt_id:CHILD,ready_id:READY,slot_id:SLOT,ordinal:1,attached_revision:'2',was_primary:false,
    media_attempt_id:CHILD,media_ordinal:0,url:`/api/v2/listing-media/${CHILD}/0`,attached_at:AT},
  snapshot:{attempt_id:CHILD,request_key:REQUEST,actor_user_id:USER,identity_id:IDENTITY,state:'published'}});
const domains={ordinary:{input:ordinary,action:'prepare-with-terms',rpc:'prepare_my_listing_publication_with_terms_v1'},
  addition:{input:addition,action:'owner-images-add-prepare',rpc:'prepare_my_managed_listing_image_addition_v1'},
  horse:{input:horse,action:'prepare',rpc:'prepare_my_horse_publication_v1'},
  service:{input:service,action:'prepare',rpc:'prepare_my_service_publication_v1'}};

function fixture(domain, options={}) {
  const c=config(), calls=[], jobs=[], unexpected=[]; let claims=0, terminalClaims=0, prepares=0, summaries=0, currentPath=SOURCE, removed=false;
  assert.ok(c);
  const success=()=>domain==='horse'?horseReceipt('prepared'):domain==='service'?serviceReceipt('prepared'):{schema_version:1,fixture:'prepared'};
  const fetcher=async(url,init)=>{
    const parsed=new URL(url), name=parsed.pathname.split('/').pop(), body=init.body?JSON.parse(init.body):null;
    const call={name,path:parsed.pathname,url,body,raw:init.body,method:init.method,headers:init.headers,signal:init.signal};
    calls.push(call); assert.equal(parsed.origin,API); assert.equal(init.redirect,'error'); assert.equal(init.cache,'no-store');
    if(parsed.pathname==='/auth/v1/user')return json({id:USER});
    if(name==='get_selqiro_hosted_preview_readiness_v1')return json({schema_version:1,scope:'hosted-preview-v1',
      storage_contract:'supabase-s3-session-v1',cleanup_mode:'held',project_ref:REF,release_id:'listing-publication-hosted-preview-v1',
      instance_id:INSTANCE,enabled:true,actor_user_id:USER,actor_allowed:true});
    if(name==='get_my_offer_location_binding_v1')return json({found:false,location:null});
    if(name==='get_my_listing_cleanup_summary_v1'){
      assert.equal(init.headers.get('authorization'),'Bearer '+TOKEN);
      assert.deepEqual(body,{p_expected_user_id:USER,p_expected_identity_id:IDENTITY});
      summaries++;
      return options.summary?options.summary(summaries,call):json({schema_version:1,pending:12,blocked:0,
        needs_attention:0,oldest_pending_seconds:600,reserved_bytes:256*1024*1024});
    }
    if(name===domains[domain].rpc){
      prepares++;
      if(options.prepare)return options.prepare(prepares,call,success);
      return prepares===1?json(quota,500):json(success());
    }
    if(name==='claim_listing_account_source_cleanup_v1'){
      assert.equal(init.headers.get('authorization'),'Bearer '+c.serviceKey);
      assert.deepEqual(body,{p_expected_user_id:USER,p_expected_identity_id:IDENTITY});
      if(options.claim)return options.claim(call);
      return json(claims++===0?{schema_version:1,object_id:OBJECT,work_key:WORK,bucket_id:BUCKET,object_path:SOURCE,
        try_count:1,lease_until_epoch:Math.floor(Date.now()/1000)+60}:null);
    }
    if(name==='claim_listing_account_terminal_cleanup_v1'){
      assert.equal(init.headers.get('authorization'),'Bearer '+c.serviceKey);
      assert.deepEqual(body,{p_expected_user_id:USER,p_expected_identity_id:IDENTITY});
      if(!options.terminalWork || terminalClaims++>0)return json(null);
      currentPath=TERMINAL;
      return json({schema_version:1,object_id:id(22),work_key:id(23),bucket_id:BUCKET,object_path:TERMINAL,
        try_count:1,lease_until_epoch:Math.floor(Date.now()/1000)+60});
    }
    if(name==='record_listing_account_terminal_cleanup_v1'){
      assert.deepEqual(body,{p_expected_user_id:USER,p_expected_identity_id:IDENTITY,p_object_id:id(22),p_work_key:id(23),p_result:'deleted'});
      return options.terminalRecord?options.terminalRecord(call):json({object_id:id(22),work_key:id(23),state:'deleted'});
    }
    if(init.method==='DELETE'){
      assert.equal(parsed.pathname,`/storage/v1/object/${BUCKET}`); assert.deepEqual(body,{prefixes:[currentPath]});
      return json([{name:currentPath}]);
    }
    if(parsed.pathname===`/storage/v1/object/authenticated/${BUCKET}/${currentPath}`){
      assert.deepEqual([...parsed.searchParams.keys()],['cacheNonce']);
      return options.readback?options.readback(call):json({},404);
    }
    if(name==='record_listing_account_source_cleanup_v1'){
      assert.deepEqual(body,{p_expected_user_id:USER,p_expected_identity_id:IDENTITY,
        p_object_id:OBJECT,p_work_key:WORK,p_result:'deleted'});
      return options.record?options.record(call):json({object_id:OBJECT,work_key:WORK,state:'deleted'});
    }
    if(name==='claim_horse_publication_cleanup_v1'||name==='claim_service_publication_cleanup_v1')return json(null);
    if(name==='publish_my_service_v1')return json(options.badReceipt?{...serviceReceipt('published'),identity_id:FILE}:serviceReceipt('published'));
    if(name==='delete_my_published_listing_v1'){
      removed=true;return json({...listingReceipt(),state:'deleting',content_deleted:true,
        identity_id:options.badReceipt?FILE:IDENTITY});
    }
    if(name==='publish_my_horse_offer_v1')return json(options.badReceipt?{...horseReceipt('published'),identity_id:FILE}:horseReceipt('published'));
    if(name==='append_my_managed_listing_image_v1')return json(options.badReceipt?{}:appended());
    if(name==='get_my_listing_publication_confirmation_v1')return json({confirmation:{schema_version:1,
      attempt_id:ATTEMPT,request_key:REQUEST,actor_user_id:USER,identity_id:IDENTITY,
      price:{kind:'fixed',amount:'12',currency:'EUR'},image_count:1,confirmation_sha256:HASH}});
    if(name==='publish_my_listing_v1')return json({...listingReceipt(),actor_user_id:options.badReceipt?FILE:USER,replayed:false});
    if(name==='get_my_managed_listing_v2')return json({receipt:removed?{...listingReceipt(),state:'deleting',content_deleted:true}:listingReceipt(),activity:{},images:[]});
    unexpected.push(name); throw Error('unexpected external operation '+name);
  };
  const images={prepare:async()=>{throw Error('image IO forbidden');},verify:async()=>{throw Error('image IO forbidden');},
    settle:async()=>({kind:'pending',attemptId:ATTEMPT,filesRemaining:null})};
  const handle=domain==='horse'?createHorsePublicationRequestHandler(c,images,fetcher,job=>jobs.push(job))
    :domain==='service'?createServicePublicationRequestHandler(c,images,fetcher,job=>jobs.push(job))
    :createJourneyRequestHandler(c,images,fetcher,job=>jobs.push(job));
  return {calls,jobs,async invoke(input=domains[domain].input(),action=domains[domain].action,signal){
    const result=await handle(new Request(APP+'/api/v2/test/'+action,{method:'POST',signal,
      headers:{origin:APP,host:new URL(APP).host,authorization:'Bearer '+TOKEN,'content-type':'application/json'},body:JSON.stringify(input)}),action);
    assert.deepEqual(unexpected,[]); return {status:result.status,value:await result.json()};
  }};
}
const prepareCalls=(f,domain)=>f.calls.filter(c=>c.name===domains[domain].rpc);
const cleanupCalls=f=>f.calls.filter(c=>c.name==='claim_listing_account_source_cleanup_v1');
test('cleanup runtime: a delayed but usable lease lets the exact ten-photo service prepare continue once',async()=>{
  const command=service();command.gallery=Array.from({length:10},(_,n)=>({clientFileId:id(200+n),byteLength:123+n,sha256:HASH,isPrimary:n===4}));
  let claims=0;
  const f=fixture('service',{claim:()=>json(claims++===0?{schema_version:1,object_id:OBJECT,work_key:WORK,bucket_id:BUCKET,
    object_path:SOURCE,try_count:1,lease_until_epoch:Math.floor(Date.now()/1000)+40}:null),
    prepare:n=>n===1?json(quota,500):json(serviceReceipt('prepared',command.gallery))});
  const result=await f.invoke(command);assert.equal(result.status,200);assert.equal(result.value.slots.length,10);
  assert.equal(Object.hasOwn(result.value,'cleanupReport'),false,'a support observation must not change a publication receipt');
  const prepares=prepareCalls(f,'service');assert.equal(prepares.length,2);assert.equal(prepares[0].raw,prepares[1].raw);
  assert.deepEqual(prepares[0].body.p_gallery,command.gallery);assert.equal(f.calls.filter(c=>c.method==='DELETE').length,1);
  assert.equal(f.calls.filter(c=>c.name==='record_listing_account_source_cleanup_v1').length,1);
});
test('cleanup runtime: a refused claim reaches the service error report without keys identities or provider text',async()=>{
  const secret='private-provider-diagnostic';
  const f=fixture('service',{claim:()=>json({code:'42501',message:secret,details:secret},403)});
  const result=await f.invoke();assert.equal(result.status,409);assert.equal(result.value.error,'capacity');
  const report=result.value.cleanupReport;assert.ok(report);assert.deepEqual(report.confirmed,{source:0,terminal:0,total:0});
  assert.deepEqual(report.stop,{scope:'source',stage:'claim',outcome:'http_rejected'});
  const event=report.events.find(e=>e.scope==='source'&&e.stage==='claim');assert.equal(event.httpStatus,403);assert.equal(event.sqlstate,'42501');
  const text=JSON.stringify(report);for(const privateValue of [secret,USER,IDENTITY,ATTEMPT,SLOT,OBJECT,WORK,SOURCE,API,TOKEN])assert.ok(!text.includes(privateValue));
  assert.equal(prepareCalls(f,'service').length,1);assert.equal(cleanupCalls(f).length,1);assert.equal(f.calls.some(c=>c.method==='DELETE'),false);
});
test('cleanup runtime: a lost cleanup receipt remains uncredited and reports the actual record stage',async()=>{
  const f=fixture('service',{record:()=>{throw Error('private-record-transport-error');}}),result=await f.invoke();
  assert.equal(result.status,409);assert.equal(result.value.cleanupReport.confirmed.total,0);
  assert.equal(result.value.cleanupReport.stop.scope,'source');assert.equal(result.value.cleanupReport.stop.stage,'record');
  assert.equal(result.value.cleanupReport.stop.outcome,'transport_unknown');
  assert.equal(prepareCalls(f,'service').length,1);assert.equal(f.calls.filter(c=>c.method==='DELETE').length,1);
  assert.equal(f.calls.filter(c=>c.name==='record_listing_account_source_cleanup_v1').length,1);
  assert.equal(f.calls.filter(c=>c.name==='claim_listing_account_terminal_cleanup_v1').length,0);
});
test('cleanup runtime: remaining quota after confirmed progress keeps a report and stops after the bound retry',async()=>{
  const f=fixture('service',{prepare:()=>json(quota,500)}),result=await f.invoke();assert.equal(result.status,409);
  assert.equal(result.value.cleanupReport.confirmed.source,1);assert.equal(result.value.cleanupReport.confirmed.total,1);
  assert.equal(prepareCalls(f,'service').length,2);assert.equal(cleanupCalls(f).length,2);
});
test('cleanup runtime: a lost second prepare retains its cleanup evidence without a third write',async()=>{
  const f=fixture('service',{prepare:n=>{if(n===1)return json(quota,500);throw Error('private-prepare-transport-error');}});
  const result=await f.invoke();assert.equal(result.status,503);assert.equal(result.value.error,'outcome_unknown');
  assert.equal(result.value.cleanupReport.confirmed.total,1);assert.equal(prepareCalls(f,'service').length,2);
  assert.ok(!JSON.stringify(result.value).includes('private-prepare-transport-error'));
});
for(const domain of Object.keys(domains)){
  test(domain+': exact known refusal and confirmed SOURCE completion permit exactly one identical prepare',async()=>{
    const f=fixture(domain); const result=await f.invoke(); assert.equal(result.status,200);
    const calls=prepareCalls(f,domain); assert.equal(calls.length,2); assert.equal(calls[0].raw,calls[1].raw);
    assert.equal(cleanupCalls(f).length,2); assert.equal(f.calls.filter(c=>c.method==='DELETE').length,1);
  });
  for(const [name,change] of [
    ['no eligible upload work',{claim:()=>json(null)}],
    ['record response is lost',{record:()=>{throw Error('record reply lost');}}],
    ['changed active identity refuses the claim',{claim:()=>json({code:'42501'},403)}],
  ])test(domain+': '+name+' cannot retry prepare or claim completion',async()=>{
    const f=fixture(domain,change); const result=await f.invoke(); assert.equal(result.status,409);
    assert.equal(result.value.message,quota.message); assert.equal(prepareCalls(f,domain).length,1);
  });
  for(const [name,prepare] of [
    ['unknown SQL response',()=>json({code:'XX000',message:'private-detail'},500)],
    ['lost prepare response',()=>{throw Error('prepare response lost');}],
    ['daily limit',()=>json({code:'54000',message:'publication_daily_attempt_limit'},500)],
    ['open attempt limit',()=>json({code:'54000',message:'publication_open_attempt_limit'},500)],
  ])test(domain+': '+name+' never starts cleanup or repeats a write',async()=>{
    const f=fixture(domain,{prepare}); const result=await f.invoke(); assert.notEqual(result.status,200);
    assert.equal(prepareCalls(f,domain).length,1); assert.equal(cleanupCalls(f).length,0);
    assert.ok(!JSON.stringify(result).includes('private-detail'));
  });
  test(domain+': repeated quota refusal stops after the second prepare',async()=>{
    const f=fixture(domain,{prepare:()=>json(quota,500)}); const result=await f.invoke();
    assert.equal(result.status,409); assert.equal(prepareCalls(f,domain).length,2);
    assert.equal(cleanupCalls(f).length,2);
  });
  test(domain+': unknown second prepare stays unknown without a third attempt',async()=>{
    const f=fixture(domain,{prepare:n=>n===1?json(quota,500):Promise.reject(Error('second reply lost'))});
    assert.equal((await f.invoke()).status,503); assert.equal(prepareCalls(f,domain).length,2);
  });
}

function publishInput(domain){
  if(domain==='horse'||domain==='service')return {...actor,attemptId:ATTEMPT,requestKey:REQUEST};
  if(domain==='ordinary')return {...actor,attemptId:ATTEMPT,requestKey:REQUEST,expectedPrice:{kind:'fixed',amount:'12',currency:'EUR'}};
  const input=addition(); delete input.p_image;
  return {...input,p_addition_attempt_id:CHILD,p_ready_id:READY};
}
for(const domain of Object.keys(domains)){
  test(domain+': bound publication ACK schedules bounded account cleanup after response independently of client abort',async()=>{
    const f=fixture(domain),controller=new AbortController();
    assert.equal((await f.invoke(publishInput(domain),domain==='addition'?'owner-images-add-append':'publish',controller.signal)).status,200);
    assert.equal(f.jobs.length,1); assert.equal(cleanupCalls(f).length,0);
    controller.abort(); await f.jobs[0]();
    assert.equal(cleanupCalls(f).length,2); assert.equal(f.calls.filter(c=>c.method==='DELETE').length,1);
  });
  test(domain+': invalid publication receipt never schedules background deletion',async()=>{
    const f=fixture(domain,{badReceipt:true});
    await f.invoke(publishInput(domain),domain==='addition'?'owner-images-add-append':'publish');
    assert.equal(f.jobs.length,0); assert.equal(cleanupCalls(f).length,0);
  });
}

for(const domain of Object.keys(domains)){
  test(domain+': confirmed terminal completion permits the same single prepare retry after SOURCE is empty',async()=>{
    const f=fixture(domain,{claim:()=>json(null),terminalWork:true});
    assert.equal((await f.invoke()).status,200);
    const calls=prepareCalls(f,domain);assert.equal(calls.length,2);assert.equal(calls[0].raw,calls[1].raw);
    assert.equal(f.calls.filter(c=>c.name==='record_listing_account_terminal_cleanup_v1').length,1);
    assert.equal(f.calls.filter(c=>c.method==='DELETE').length,1);
  });
  test(domain+': terminal DELETE without a confirmed record cannot retry prepare',async()=>{
    const f=fixture(domain,{claim:()=>json(null),terminalWork:true,
      terminalRecord:()=>json({object_id:id(999),work_key:id(23),state:'deleted'})});
    assert.equal((await f.invoke()).status,409);assert.equal(prepareCalls(f,domain).length,1);
  });
}

test('service ten-photo prepare keeps all files and its request key through known-capacity recovery',async()=>{
  const input=service();
  input.gallery=Array.from({length:10},(_,i)=>({clientFileId:id(200+i),byteLength:123+i,sha256:HASH,isPrimary:i===0}));
  const f=fixture('service',{claim:()=>json(null),terminalWork:true,
    prepare:n=>n===1?json(quota,500):json(serviceReceipt('prepared',input.gallery))});
  const response=await f.invoke(input);assert.equal(response.status,200);assert.equal(response.value.slots.length,10);
  const calls=prepareCalls(f,'service');assert.equal(calls.length,2);assert.equal(calls[0].raw,calls[1].raw);
  assert.deepEqual(calls[1].body.p_gallery,input.gallery);assert.equal(calls[1].body.p_request_key,REQUEST);
});

test('confirmed ordinary removal schedules terminal cleanup after the response despite client abort',async()=>{
  const f=fixture('ordinary',{claim:()=>json(null),terminalWork:true}),controller=new AbortController();
  const result=await f.invoke({...actor,listingId:'201'},'remove',controller.signal);
  assert.equal(result.status,200);assert.equal(result.value.content_deleted,true);assert.equal(f.jobs.length,1);
  assert.equal(cleanupCalls(f).length,0);controller.abort();await f.jobs[0]();
  assert.equal(f.calls.filter(c=>c.name==='record_listing_account_terminal_cleanup_v1').length,1);
});

test('invalid ordinary removal receipt cannot schedule account cleanup',async()=>{
  const f=fixture('ordinary',{badReceipt:true,terminalWork:true});
  assert.notEqual((await f.invoke({...actor,listingId:'201'},'remove')).status,200);
  assert.equal(f.jobs.length,0);assert.equal(f.calls.filter(c=>c.method==='DELETE').length,0);
});

for(const domain of ['ordinary','addition']){
  test(domain+': bounded cleanup refusal remains visible without provider text or identifiers',async()=>{
    const secret='private-provider-diagnostic';
    const f=fixture(domain,{claim:()=>json({code:'42501',message:secret,details:secret},403)});
    const result=await f.invoke();assert.equal(result.status,409);assert.equal(result.value.message,quota.message);
    const report=result.value.cleanupReport;assert.ok(report);assert.equal(report.confirmed.total,0);
    assert.deepEqual(report.stop,{scope:'source',stage:'claim',outcome:'http_rejected'});
    assert.equal(report.events.find(event=>event.stage==='claim').sqlstate,'42501');
    const text=JSON.stringify(report);for(const privateValue of [secret,USER,IDENTITY,ATTEMPT,SLOT,OBJECT,WORK,SOURCE,API,TOKEN])
      assert.ok(!text.includes(privateValue));
    assert.equal(prepareCalls(f,domain).length,1);assert.equal(f.calls.some(call=>call.method==='DELETE'),false);
  });
  test(domain+': a lost prepare reply keeps confirmed cleanup evidence without another write',async()=>{
    const f=fixture(domain,{prepare:n=>{if(n===1)return json(quota,500);throw Error('private-prepare-transport-error');}});
    const result=await f.invoke();assert.equal(result.status,503);assert.equal(result.value.error,'outcome_unknown');
    assert.equal(result.value.cleanupReport.confirmed.total,1);assert.equal(prepareCalls(f,domain).length,2);
    assert.ok(!JSON.stringify(result.value).includes('private-prepare-transport-error'));
  });
  test(domain+': successful prepare receipt stays unchanged after cleanup progress',async()=>{
    const f=fixture(domain),result=await f.invoke();assert.equal(result.status,200);
    assert.equal(Object.hasOwn(result.value,'cleanupReport'),false);assert.equal(prepareCalls(f,domain).length,2);
  });
}

const cleanupActor=()=>({p_expected_user_id:USER,p_expected_identity_id:IDENTITY});
const summary=(pending=12)=>({schema_version:1,pending,blocked:0,needs_attention:0,
  oldest_pending_seconds:pending?600:0,reserved_bytes:pending?256*1024*1024:40*1024*1024});
const summaryCalls=f=>f.calls.filter(call=>call.name==='get_my_listing_cleanup_summary_v1');
test('ordinary cleanup status remains read-only with pending work',async()=>{
  const f=fixture('ordinary'),result=await f.invoke(cleanupActor(),'owner-cleanup-status');
  assert.equal(result.status,200);assert.equal(result.value.pending,12);assert.equal(summaryCalls(f).length,1);
  assert.equal(cleanupCalls(f).length,0);assert.equal(f.calls.some(call=>call.method==='DELETE'),false);assert.equal(f.jobs.length,0);
});
test('ordinary cleanup continuation runs one bound pass and returns a fresh authenticated summary',async()=>{
  const f=fixture('ordinary',{terminalWork:true,summary:n=>json(summary(n===1?12:10))});
  const result=await f.invoke(cleanupActor(),'owner-cleanup-continue');assert.equal(result.status,200);
  assert.deepEqual(Object.keys(result.value).sort(),['cleanup','schema_version','summary']);
  assert.equal(result.value.schema_version,1);assert.deepEqual(result.value.summary,summary(10));
  assert.deepEqual(result.value.cleanup.confirmed,{source:1,terminal:1,total:2});
  assert.equal(summaryCalls(f).length,2);assert.equal(f.jobs.length,0);
  const records=f.calls.filter(call=>call.name.startsWith('record_listing_account_'));
  assert.equal(records.length,2);assert.ok(f.calls.indexOf(records[1])<f.calls.indexOf(summaryCalls(f)[1]));
  assert.equal(prepareCalls(f,'ordinary').length,0,'maintenance never prepares another listing');
});
for(const [label,payload]of [
  ['extra object path',{...cleanupActor(),object_path:SOURCE}],
  ['missing identity',{p_expected_user_id:USER}],
  ['invalid identity',{...cleanupActor(),p_expected_identity_id:'not-an-identity'}],
])test('ordinary cleanup continuation refuses '+label+' before any claim',async()=>{
  const f=fixture('ordinary'),result=await f.invoke(payload,'owner-cleanup-continue');
  assert.equal(result.status,409);assert.equal(cleanupCalls(f).length,0);assert.equal(summaryCalls(f).length,0);
});
for(const [label,reply,expectedStatus]of [
  ['unauthorized identity',()=>json({code:'42501',message:'private-refusal'},403),403],
  ['unknown preflight',()=>{throw Error('private-preflight');},503],
  ['malformed summary',()=>json({...summary(),private_token:'secret'}),503],
])test('ordinary cleanup continuation stops on '+label+' before touching Storage',async()=>{
  const f=fixture('ordinary',{summary:reply}),result=await f.invoke(cleanupActor(),'owner-cleanup-continue');
  assert.equal(result.status,expectedStatus);assert.equal(cleanupCalls(f).length,0);
  assert.equal(f.calls.some(call=>call.method==='DELETE'),false);assert.equal(Object.hasOwn(result.value,'cleanupReport'),false);
  assert.ok(!JSON.stringify(result).includes('private-'));
});
test('ordinary cleanup continuation returns zero progress when the claim is refused',async()=>{
  const f=fixture('ordinary',{claim:()=>json({code:'42501',message:'private-refusal'},403)});
  const result=await f.invoke(cleanupActor(),'owner-cleanup-continue');assert.equal(result.status,200);
  assert.equal(result.value.cleanup.confirmed.total,0);assert.equal(result.value.cleanup.stop.outcome,'http_rejected');
  assert.equal(cleanupCalls(f).length,1);assert.equal(summaryCalls(f).length,2);
  assert.equal(f.calls.some(call=>call.method==='DELETE'),false);
});
test('ordinary cleanup continuation never credits or retries a lost record',async()=>{
  const f=fixture('ordinary',{record:()=>{throw Error('private-record');}});
  const result=await f.invoke(cleanupActor(),'owner-cleanup-continue');assert.equal(result.status,200);
  assert.equal(result.value.cleanup.confirmed.total,0);
  assert.deepEqual(result.value.cleanup.stop,{scope:'source',stage:'record',outcome:'transport_unknown'});
  assert.equal(f.calls.filter(call=>call.method==='DELETE').length,1);
  assert.equal(f.calls.filter(call=>call.name==='record_listing_account_source_cleanup_v1').length,1);
  assert.equal(f.calls.filter(call=>call.name==='claim_listing_account_terminal_cleanup_v1').length,0);
  assert.equal(summaryCalls(f).length,2);
});
test('ordinary cleanup continuation preserves confirmed progress if the final summary is lost',async()=>{
  const f=fixture('ordinary',{summary:n=>{if(n===1)return json(summary());throw Error('private-final-summary');}});
  const result=await f.invoke(cleanupActor(),'owner-cleanup-continue');assert.equal(result.status,503);
  assert.equal(result.value.error,'outcome_unknown');assert.equal(result.value.cleanupReport.confirmed.total,1);
  assert.equal(summaryCalls(f).length,2);assert.equal(f.calls.filter(call=>call.method==='DELETE').length,1);
  assert.ok(!JSON.stringify(result.value).includes('private-final-summary'));
});
test('ordinary cleanup continuation drops diagnostics if identity access is revoked before the final summary',async()=>{
  const f=fixture('ordinary',{summary:n=>n===1?json(summary()):json({code:'42501'},403)});
  const result=await f.invoke(cleanupActor(),'owner-cleanup-continue');assert.equal(result.status,403);
  assert.equal(Object.hasOwn(result.value,'cleanupReport'),false);assert.equal(summaryCalls(f).length,2);
  assert.equal(f.calls.filter(call=>call.method==='DELETE').length,1);
});
for(const [label,denied]of [
  ['unknown JSON403',()=>json({error:'private-unknown-denial'},403)],
  ['malformed JSON403',()=>new Response('{private-invalid-json',{status:403,headers:{'content-type':'application/json'}})],
  ['oversized body403',()=>new Response('private-large-denial',{status:403,headers:{'content-length':'1000000'}})],
  ['empty body401',()=>new Response(null,{status:401})],
])for(const when of ['preflight','after cleanup'])
  test('ordinary cleanup continuation treats '+label+' '+when+' as authorization failure without report',async()=>{
    const f=fixture('ordinary',{summary:n=>when==='preflight'||n>1?denied():json(summary())});
    const result=await f.invoke(cleanupActor(),'owner-cleanup-continue');
    assert.deepEqual(result,{status:403,value:{error:'unauthorized'}});
    assert.equal(summaryCalls(f).length,when==='preflight'?1:2);
    assert.equal(f.calls.filter(call=>call.method==='DELETE').length,when==='preflight'?0:1);
    assert.equal(Object.hasOwn(result.value,'cleanupReport'),false);
  });
