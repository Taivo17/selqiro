'use strict';
// Actual service session, strict model, file preparation and shared image transfer.
// Synthetic records/bytes replace only the remote storage/database boundaries.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const { createHash } = require('node:crypto');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename, compilerOptions: { target: ts.ScriptTarget.ES2017, module: ts.ModuleKind.CommonJS, esModuleInterop: true },
}).outputText, filename);
const { ServicePublicationSession: Session, servicePublicationReadbackMatches } = require('../src/entities/service/model/servicePublicationSession.ts');
const { bindServicePrepare, bindServicePublicationResult, bindServiceOwnerSnapshot, bindServiceOwnerPage,
  bindServiceActivityReceipt } = require('../src/entities/service/model/servicePublication.ts');
const U='11111111-1111-4111-8111-111111111111', I='22222222-2222-4222-8222-222222222222';
const S='33333333-3333-4333-8333-333333333333', A='44444444-4444-4444-8444-444444444444';
const E='55555555-5555-4555-8555-555555555555', P='66666666-6666-4666-8666-666666666666';
const Q='77777777-7777-4777-8777-777777777777', OLD='88888888-8888-4888-8888-888888888888';
const ORIGIN='https://abcdefghijklmnopqrst.supabase.co', T='2026-11-08T12:00:00.000Z';
const actor={userId:U,identityId:I}, plain=x=>JSON.parse(JSON.stringify(x));
const digest=async blob=>createHash('sha256').update(Buffer.from(await blob.arrayBuffer())).digest('hex');
const policy=[{documentId:P,version:'1',contentHash:'a'.repeat(64),accepted:true}];
function input(edit=false,mode='fixed') {
  return { content:{serviceId:edit?S:null,title:'Repair service',description:'A bounded synthetic service.',category:'vehicle_machinery',subcategory:null,
    priceType:mode,priceAmount:mode==='contact'?null:125.5,currency:'EUR',country:'Estonia',city:'Paide',location:null},
    expectedRevision:edit?'3':null,gallery:[],policySnapshot:plain(policy)};
}
function owner(command,revision,status='published',attempt=A) {
  const c={...plain(command.content),serviceId:S};c.priceAmount=c.priceAmount===null?null:c.priceAmount.toFixed(2);
  return {schema_version:1,content_type:'service',actor_user_id:U,identity_id:I,service_id:S,edit_revision:revision,status,content:c,
    images:command.gallery.map((image,n)=>({id:image.imageId||`aaaaaaaa-aaaa-4aaa-8aaa-${String(n+1).padStart(12,'0')}`,
      url:`/api/v2/service-owner-media/${attempt}/${n}`,is_primary:image.isPrimary,sort_order:n})),
    policy_snapshot:[{document_id:P,version:'1',content_hash:'a'.repeat(64)}],created_at:T,updated_at:T,published_at:status==='draft'?null:T,sort_order:0};
}
function deferred(){let resolve,reject;const promise=new Promise((r,j)=>{resolve=r;reject=j});return{promise,resolve,reject};}
async function until(predicate){for(let n=0;n<2000&&!predicate();n++)await new Promise(r=>setImmediate(r));assert.ok(predicate(),'expected stage reached');}
function fixture({edit=false,initialStatus='published'}={}) {
  let journal=null,command=null,result=null,stored=null,allowed=true,counter=0;
  const uploaded=new Set(),calls=[],hooks={};
  const store={get journal(){return journal},set journal(v){journal=v},get result(){return result},set result(v){result=v},
    get command(){return command},get stored(){return stored},set stored(v){stored=v},set allowed(v){allowed=v}};
  const receipt=state=>({schema_version:1,content_type:'service',actor_user_id:U,identity_id:I,request_key:command.requestKey,state,
    attempt_id:A,service_id:S,edit_revision:state==='published'?String(Number(command.expectedRevision??'1')+1):(command.expectedRevision??'1'),
    publication_event_id:state==='published'?E:null,slots:command.gallery.map((image,ordinal)=>({image,ordinal})).filter(v=>v.image.clientFileId).map(({image,ordinal})=>({
      slot_id:`bbbbbbbb-bbbb-4bbb-8bbb-${String(ordinal+1).padStart(12,'0')}`,client_file_id:image.clientFileId,ordinal,expected_bytes:image.byteLength,expected_sha256:image.sha256}))});
  const deps={actor,serviceId:edit?S:null,projectOrigin:ORIGIN,readJournal:()=>journal&&plain(journal),writeJournal:j=>{journal=plain(j);calls.push({action:'persist'})},
    clearJournal:()=>{journal=null},withLock:async work=>work(),canAct:()=>allowed,uuid:()=>`cccccccc-cccc-4ccc-8ccc-${String(++counter).padStart(12,'0')}`,digest,
    putPart:async(url,headers,bytes)=>{calls.push({action:'put',url,size:bytes.size});uploaded.add(new URL(url).pathname.split('/').at(-2));if(hooks.put)await hooks.put();},
    request:async(action,body,signal)=>{calls.push({action,body:plain(body)});if(signal.aborted)throw Error('context_changed');
      if(hooks[action]){const override=await hooks[action](body);if(override!==undefined)return override;}
      if(action==='prepare'){assert.ok(journal,'intent saved before remote write');assert.deepEqual(plain(body),journal.command);command=plain(body);result=receipt('prepared');return plain(result);}
      if(action==='status'){return result?plain(result):{schema_version:1,content_type:'service',actor_user_id:U,identity_id:I,request_key:body.requestKey,state:'not_found',attempt_id:null,service_id:null,edit_revision:null,slots:[],publication_event_id:null};}
      if(action==='cancel'){command??=journal.command;result=result?.state==='published'?result:receipt('cancelled');return plain(result);}
      if(action==='image-prepare'||action==='image-verify'){
        const slot=result.slots.find(s=>s.slot_id===body.slotId);assert.equal(body.requestKey,slot.client_file_id);
        if(uploaded.has(slot.slot_id))return {kind:'ready',receipt:{schema_version:1,attempt_id:A,slot_id:slot.slot_id,receipt_id:P,job_id:Q,pipeline_version:'listing-web-v1'}};
        if(action==='image-verify')return {kind:'needs_attention',reason:'pending'};
        return {kind:'part',attemptId:A,slotId:slot.slot_id,upload:{url:`${ORIGIN}/storage/v1/s3/listing-publication-private/v1/${A}/${slot.slot_id}/source.upload?partNumber=1&uploadId=synthetic`,headers:{'content-type':'application/octet-stream'},expiresAt:Date.now()+60000,expectedBytes:slot.expected_bytes,sha256:slot.expected_sha256}};
      }
      if(action==='publish'){result=receipt('published');stored=owner(command,result.edit_revision,initialStatus==='draft'?'published':initialStatus);if(hooks.afterPublish)await hooks.afterPublish();return plain(result);}
      if(action==='owner-read')return plain(stored);
      throw Error('Unexpected remote action '+action);
    }};
  return {session:new Session(deps),deps,store,calls,hooks,receipt,uploaded};
}
function photoCache(){
  const records=new Map(),cleared=[];
  return {records,cleared,
    read:async key=>records.get(key)||[],
    write:async(key,photos)=>{const merged=new Map((records.get(key)||[]).map(photo=>[photo.preparation.clientFileId,photo]));
      for(const photo of photos)merged.set(photo.preparation.clientFileId,{preparation:plain(photo.preparation),bytes:photo.bytes});records.set(key,[...merged.values()]);},
    clear:async key=>{cleared.push(key);records.delete(key);},
  };
}
test('cleanup runtime: a failed prepare keeps ten photos and a local report without persisting diagnostics in the intent',async()=>{
  const {serviceCleanupFailure}=require('../src/entities/service/model/serviceCleanupFailure.ts');
  const report=require('./fixtures/upload-cleanup-runtime-report.json'),f=fixture(),cache=photoCache(),v=input();
  f.deps.photoStore=cache;v.gallery=Array.from({length:10},(_,n)=>({file:new Blob([`retained runtime photo ${n}`]),isPrimary:n===4}));
  f.hooks.prepare=async()=>{throw serviceCleanupFailure('retained_capacity',{cleanupReport:report});};
  const session=new Session(f.deps);await session.start(v);
  assert.equal(session.getSnapshot().phase,'unknown');assert.equal(session.getSnapshot().message,'storageLimited');
  assert.deepEqual(session.getSnapshot().cleanupReport,report);assert.equal(session.getSnapshot().intent.gallery.length,10);
  assert.equal(cache.records.get(f.store.journal.requestKey).length,10);
  assert.equal(JSON.stringify(f.store.journal).includes('cleanupReport'),false);assert.equal(f.calls.filter(c=>c.action==='prepare').length,1);
  assert.equal(f.calls.some(c=>c.action==='put'||c.action==='publish'),false);
  await session.discard();assert.equal(session.getSnapshot().phase,'editing');assert.equal(session.getSnapshot().cleanupReport,null);
  assert.equal(f.store.journal,null);session.invalidate();
});
test('cleanup runtime: another failed operation and invalid photo selection cannot display a stale cleanup report',async()=>{
  const {serviceCleanupFailure}=require('../src/entities/service/model/serviceCleanupFailure.ts');
  const report=require('./fixtures/upload-cleanup-runtime-report.json'),f=fixture();
  f.hooks.prepare=async()=>{throw serviceCleanupFailure('retained_capacity',{cleanupReport:report});};
  await f.session.start(input());assert.deepEqual(f.session.getSnapshot().cleanupReport,report);
  await f.session.resume([new Blob([])]);assert.equal(f.session.getSnapshot().message,'checkImages');assert.equal(f.session.getSnapshot().cleanupReport,null);
  await f.session.resume();assert.deepEqual(f.session.getSnapshot().cleanupReport,report);
  f.hooks.status=async()=>{throw Error('context_changed');};await f.session.inspect();
  assert.equal(f.session.getSnapshot().message,'contextChanged');assert.equal(f.session.getSnapshot().cleanupReport,null);f.session.invalidate();
});
test('cleanup runtime: inherited or accessor reports cannot be read from service errors',()=>{
  const {readServiceCleanupReport}=require('../src/entities/service/model/serviceCleanupFailure.ts');
  const report=require('./fixtures/upload-cleanup-runtime-report.json');let reads=0;
  const accessor={get cleanupReport(){reads++;return report;}};
  assert.equal(readServiceCleanupReport(accessor),null);assert.equal(reads,0);
  assert.equal(readServiceCleanupReport(Object.create({cleanupReport:report})),null);
  assert.equal(readServiceCleanupReport({cleanupReport:{...report,objectPath:'private-path'}}),null);
});
test('ten prepared photos survive a lost sixth PUT reply and reload without reselecting or re-uploading its bytes',async()=>{
  const f=fixture(),cache=photoCache(),v=input();f.deps.photoStore=cache;
  v.gallery=Array.from({length:10},(_,n)=>({file:new Blob([`original ${n}: `+'source'.repeat(100)]),isPrimary:n===7}));
  let encoded=0;f.deps.preparePhoto=async()=>({recipe:'webp-2048-q90-v1',bytes:new Blob([`prepared ${++encoded}`])});
  const first=new Session(f.deps);f.hooks.put=async()=>{if(f.calls.filter(c=>c.action==='put').length===6)throw Error('outcome_unknown');};
  f.hooks.prepare=async()=>{assert.equal(cache.records.get(f.store.journal.requestKey).length,10,'all bytes durable before prepare');};
  await first.start(v);assert.equal(first.getSnapshot().phase,'unknown');assert.equal(f.store.journal.dispatched.length,6);
  const key=f.store.journal.requestKey,command=plain(f.store.journal.command);
  assert.equal(cache.records.get(key).length,10);assert.ok(cache.records.get(key).every(photo=>photo.bytes.size===photo.preparation.uploadBytes));
  first.invalidate();delete f.hooks.put;f.deps.preparePhoto=async()=>assert.fail('restored prepared bytes must not be re-encoded');
  const reopened=new Session(f.deps);await reopened.inspect();
  assert.equal(reopened.getSnapshot().phase,'resume');assert.equal(reopened.getSnapshot().restoredPhotos.length,10);
  assert.equal(f.calls.filter(c=>c.action==='publish').length,0,'restoration does not publish by itself');
  await reopened.resume();assert.equal(reopened.getSnapshot().phase,'published');
  assert.deepEqual(f.store.command,command);assert.equal(f.store.stored.images.length,10);assert.equal(f.store.stored.images[7].is_primary,true);
  assert.equal(f.calls.filter(c=>c.action==='prepare').length,1);assert.equal(f.calls.filter(c=>c.action==='put').length,10);
  assert.equal(f.calls.filter(c=>c.action==='publish').length,1);assert.equal(cache.records.has(key),false);
  assert.deepEqual(cache.cleared,[key]);assert.equal(encoded,10);
});
test('lost prepare reply retains all ten local photos and reconciles the exact immutable command after reload',async()=>{
  const f=fixture(),cache=photoCache(),v=input();f.deps.photoStore=cache;
  v.gallery=Array.from({length:10},(_,n)=>({file:new Blob([`photo ${n}`]),isPrimary:n===0}));
  f.hooks.prepare=async()=>{throw Error('outcome_unknown');};await new Session(f.deps).start(v);
  const command=plain(f.store.journal.command);delete f.hooks.prepare;
  const reopened=new Session(f.deps);await reopened.resume();assert.equal(reopened.getSnapshot().phase,'published');
  assert.deepEqual(f.store.command,command);assert.equal(f.calls.filter(c=>c.action==='put').length,10);
  assert.deepEqual(f.calls.filter(c=>['prepare','status'].includes(c.action)).map(c=>c.action),['prepare','status','prepare']);
});
test('a persisted uncertain PUT with no observed object is verify-only even when its local bytes survived reload',async()=>{
  const f=fixture(),cache=photoCache(),v=input();f.deps.photoStore=cache;v.gallery=[{file:new Blob(['photo']),isPrimary:true}];
  let puts=0;f.deps.putPart=async()=>{puts++;throw Error('outcome_unknown');};
  const first=new Session(f.deps);await first.start(v);assert.equal(f.store.journal.dispatched.length,1);first.invalidate();
  const again=new Session(f.deps);await again.resume();await again.resume();
  assert.equal(puts,1);assert.equal(f.calls.filter(c=>c.action==='image-prepare').length,1);
  assert.equal(f.calls.filter(c=>c.action==='image-verify').length,2);assert.equal(f.calls.some(c=>c.action==='publish'),false);
  assert.equal(cache.records.get(f.store.journal.requestKey).length,1);
});
test('missing undispatched bytes request no timed image grant and keep all ten intended photos for exact reselection',async()=>{
  const f=fixture(),v=input();v.gallery=Array.from({length:10},(_,n)=>({file:new Blob([`photo ${n}`]),isPrimary:n===0}));
  f.hooks.prepare=async()=>{throw Error('outcome_unknown');};await f.session.start(v);f.session.invalidate();delete f.hooks.prepare;
  const reopened=new Session(f.deps);await reopened.resume();assert.equal(reopened.getSnapshot().phase,'needs_files');
  assert.equal(reopened.getSnapshot().intent.gallery.length,10);assert.equal(f.calls.some(c=>c.action==='image-prepare'),false);
  await reopened.resume(v.gallery.map(photo=>photo.file));assert.equal(reopened.getSnapshot().phase,'published');
  assert.equal(f.calls.filter(c=>c.action==='put').length,10);
});
test('corrupted cached bytes cannot be uploaded under a journal hash; exact originals remain the recovery path',async()=>{
  const f=fixture(),cache=photoCache(),v=input();f.deps.photoStore=cache;v.gallery=[{file:new Blob(['original']),isPrimary:true}];
  f.hooks.prepare=async()=>{throw Error('outcome_unknown');};await new Session(f.deps).start(v);delete f.hooks.prepare;
  const record=cache.records.get(f.store.journal.requestKey);record[0].bytes=new Blob(['tampered']);
  const reopened=new Session(f.deps);await reopened.resume();assert.equal(reopened.getSnapshot().phase,'needs_files');
  assert.equal(reopened.getSnapshot().restoredPhotos.length,0);assert.equal(f.calls.some(c=>c.action==='image-prepare'),false);
  await reopened.resume([v.gallery[0].file]);assert.equal(reopened.getSnapshot().phase,'published');
});
test('photo persistence quota failure is visible but does not prevent publishing captured in-memory bytes',async()=>{
  const f=fixture(),v=input();v.gallery=[{file:new Blob(['photo']),isPrimary:true}];
  f.deps.photoStore={read:async()=>[],write:async()=>{throw Error('QuotaExceededError');},clear:async()=>{}};
  const session=new Session(f.deps);f.hooks.prepare=async()=>{assert.equal(session.getSnapshot().photoStorageUnavailable,true);};
  await session.start(v);assert.equal(session.getSnapshot().phase,'published');assert.equal(f.calls.filter(c=>c.action==='put').length,1);
});
test('a cache read failure followed by one reselected photo never replaces the other nine durable photos',async()=>{
  const f=fixture(),cache=photoCache(),v=input();f.deps.photoStore=cache;
  v.gallery=Array.from({length:10},(_,n)=>({file:new Blob([`photo ${n}`]),isPrimary:n===0}));
  f.hooks.prepare=async()=>{throw Error('outcome_unknown');};await new Session(f.deps).start(v);delete f.hooks.prepare;
  const read=cache.read;cache.read=async()=>{throw Error('temporary IndexedDB failure');};
  const partial=new Session(f.deps);await partial.resume([v.gallery[0].file]);assert.equal(partial.getSnapshot().phase,'needs_files');
  assert.equal(cache.records.get(f.store.journal.requestKey).length,10);cache.read=read;
  const again=new Session(f.deps);await again.resume();assert.equal(again.getSnapshot().phase,'published');
  assert.equal(f.calls.filter(c=>c.action==='put').length,10);assert.equal(f.calls.filter(c=>c.action==='publish').length,1);
});
test('verified cached photos also restore editable gallery after cancellation and a second reload',async()=>{
  const f=fixture(),cache=photoCache(),v=input();f.deps.photoStore=cache;
  v.gallery=Array.from({length:10},(_,n)=>({file:new Blob([`original ${n}`]),isPrimary:n===4}));
  f.hooks.prepare=async()=>{throw Error('outcome_unknown');};await new Session(f.deps).start(v);delete f.hooks.prepare;
  const reopened=new Session(f.deps);await reopened.inspect();await reopened.revise();
  assert.equal(reopened.getSnapshot().phase,'editing');assert.equal(reopened.getSnapshot().restoredPhotos.length,10);
  assert.equal(cache.cleared.length,0,'cancel to edit keeps recovery bytes');
  const again=new Session(f.deps);await again.inspect();assert.equal(again.getSnapshot().phase,'editing');
  assert.equal(again.getSnapshot().restoredPhotos.length,10);assert.equal(again.getSnapshot().intent.gallery[4].isPrimary,true);
});
test('identity change or a replacement journal during cache hashing cannot adopt old bytes or send any command',async()=>{
  for(const mode of ['identity','request']){
    const f=fixture(),cache=photoCache(),v=input();f.deps.photoStore=cache;v.gallery=[{file:new Blob(['photo']),isPrimary:true}];
    f.hooks.prepare=async()=>{throw Error('outcome_unknown');};await new Session(f.deps).start(v);delete f.hooks.prepare;
    const gate=deferred(),started=deferred();f.deps.digest=async bytes=>{started.resolve();await gate.promise;return digest(bytes);};
    const reopened=new Session(f.deps),pending=reopened.inspect();await started.promise;
    if(mode==='identity')f.store.allowed=false;else{f.store.journal.requestKey=Q;f.store.journal.command.requestKey=Q;}
    const count=f.calls.length;gate.resolve();await pending;
    assert.equal(f.calls.length,count);assert.equal(reopened.getSnapshot().restoredPhotos.length,0);assert.equal(cache.cleared.length,0);
  }
});
test('unknown cancellation and a newer journal never clear cached photos belonging to a different request',async()=>{
  const f=fixture(),cache=photoCache(),v=input();f.deps.photoStore=cache;v.gallery=[{file:new Blob(['photo']),isPrimary:true}];
  f.hooks.prepare=async()=>{throw Error('outcome_unknown');};const session=new Session(f.deps);await session.start(v);
  const oldKey=f.store.journal.requestKey;f.hooks.cancel=async()=>{throw Error('outcome_unknown');};
  await session.discard();assert.equal(cache.records.has(oldKey),true);assert.equal(cache.cleared.length,0);
  delete f.hooks.cancel;await session.cancel();f.store.journal.requestKey=Q;f.store.journal.command.requestKey=Q;
  f.store.result=null;await session.reset();assert.equal(cache.records.has(oldKey),true);assert.equal(cache.cleared.length,0);
  assert.equal(f.store.journal.requestKey,Q);
});
for(const mode of ['fixed','from','hourly','contact'])test(mode+': one Publish commits canonical service and two ordered verified photos',async()=>{
  const f=fixture(),value=input(false,mode);value.gallery=[{file:new Blob(['first image']),isPrimary:false},{file:new Blob(['second image']),isPrimary:true}];
  await f.session.start(value);const view=f.session.getSnapshot();assert.equal(view.phase,'published');assert.equal(view.result.service_id,S);assert.equal(view.confirmed,null);
  assert.equal(f.store.stored.content.priceType,mode);assert.equal(f.store.stored.images[1].is_primary,true);assert.equal(f.calls.some(c=>c.action==='owner-read'),false);
  assert.equal(f.calls.filter(c=>c.action==='prepare').length,1);assert.equal(f.calls.filter(c=>c.action==='publish').length,1);assert.equal(f.calls.filter(c=>c.action==='put').length,2);
  assert.equal(f.store.command.serviceId,null);assert.equal(Object.hasOwn(f.store.command,'confirmations'),false);assert.equal(f.store.command.policySnapshot.length,1);
  assert.ok(f.calls.findIndex(c=>c.action==='persist')<f.calls.findIndex(c=>c.action==='prepare'));
  assert.equal(JSON.stringify(f.store.journal).includes('uploadId='),false);assert.equal(JSON.stringify(f.store.journal).includes('base64'),false);
});
test('zero-photo service creates through the same publish path',async()=>{
  const f=fixture();await f.session.start(input());assert.equal(f.session.getSnapshot().phase,'published');assert.equal(f.calls.some(c=>c.action==='put'),false);
});
for(const status of ['draft','published','archived'])test(status+': service edit retains canonical UUID, exact revision and existing gallery membership',async()=>{
  const f=fixture({edit:true,initialStatus:status}),value=input(true);value.gallery=[{imageId:OLD,isPrimary:true}];
  await f.session.start(value);const view=f.session.getSnapshot();assert.equal(view.phase,'published');assert.equal(view.confirmed.service.id,S);
  assert.equal(view.confirmed.service.status,status==='draft'?'published':status);assert.equal(view.confirmed.images[0].id,OLD);
  assert.equal(view.confirmed.editRevision,'4');assert.equal(f.store.command.expectedRevision,'3');assert.equal(f.calls.some(c=>c.action==='put'),false);
});
test('verified direct edit handoff clears exact intent and next Save uses updated revision',async()=>{
  const f=fixture({edit:true});await f.session.start(input(true));const confirmed=f.session.getSnapshot().confirmed;
  await f.session.finishEdit(plain(confirmed));assert.ok(f.store.journal,'copied snapshot cannot acknowledge form adoption');
  await f.session.finishEdit(confirmed);assert.equal(f.session.getSnapshot().phase,'editing');assert.equal(f.store.journal,null);
  const second=input(true);second.content.title='Second saved title';second.expectedRevision=confirmed.editRevision;
  await f.session.start(second);assert.equal(f.session.getSnapshot().phase,'published');assert.equal(f.session.getSnapshot().confirmed.service.title,second.content.title);
  assert.equal(f.session.getSnapshot().confirmed.editRevision,'5');assert.equal(f.calls.filter(c=>c.action==='publish').length,2);
});
test('automatic handoff waits for lock finalizer and duplicate effects retire only once',async()=>{
  const f=fixture({edit:true}),gate=deferred(),pending=[];let cleared=0;
  const clear=f.deps.clearJournal;f.deps.clearJournal=()=>{cleared++;clear()};
  f.deps.withLock=async work=>{const r=await work();if(f.store.journal)await gate.promise;return r;};
  const session=new Session(f.deps);session.subscribe(()=>{const v=session.getSnapshot();if(v.phase==='published')pending.push(session.finishEdit(v.confirmed),session.finishEdit(v.confirmed));});
  const saving=session.start(input(true));await until(()=>pending.length===2);assert.equal(cleared,0);gate.resolve();await saving;await Promise.all(pending);
  assert.equal(cleared,1);assert.equal(session.getSnapshot().phase,'editing');
});
test('inspect during initial lock acquisition cannot unlock the form or create a duplicate request',async()=>{
  const f=fixture({edit:true}),gate=deferred();f.deps.withLock=async work=>{await gate.promise;return work()};const session=new Session(f.deps);
  const save=session.start(input(true)),inspect=session.inspect();assert.equal(session.getSnapshot().phase,'busy');assert.equal(f.store.journal,null);
  gate.resolve();await Promise.all([save,inspect]);assert.equal(f.calls.filter(c=>c.action==='prepare').length,1);
});
test('captured fields and file order cannot change while acquiring the cross-tab lock',async()=>{
  const f=fixture(),gate=deferred();f.deps.withLock=async work=>{await gate.promise;return work()};const s=new Session(f.deps),v=input();
  v.gallery=[{file:new Blob(['captured']),isPrimary:true}];const save=s.start(v);v.content.title='Changed after click';v.gallery=[];v.policySnapshot[0].version='2';
  gate.resolve();await save;assert.equal(s.getSnapshot().phase,'published');assert.equal(f.store.command.content.title,'Repair service');assert.equal(f.store.command.gallery.length,1);assert.equal(f.store.command.policySnapshot[0].version,'1');
});
test('lost prepare is checked by original request key before replaying the same immutable intent',async()=>{
  const f=fixture(),v=input();f.hooks.prepare=async()=>{throw Error('outcome_unknown')};await f.session.start(v);assert.equal(f.session.getSnapshot().phase,'unknown');
  const original=plain(f.store.journal.command);v.content.title='Unrelated new text';delete f.hooks.prepare;
  const recovered=new Session(f.deps);await recovered.resume();assert.equal(recovered.getSnapshot().phase,'published');
  const calls=f.calls.filter(c=>['prepare','status'].includes(c.action));assert.deepEqual(calls.map(c=>c.action),['prepare','status','prepare']);assert.deepEqual(calls[2].body,original);
});
test('uncertain PUT is verified once on reload without sending its bytes again',async()=>{
  const f=fixture(),v=input();v.gallery=[{file:new Blob(['single upload']),isPrimary:true}];f.hooks.put=async()=>{throw Error('outcome_unknown')};
  await f.session.start(v);assert.equal(f.session.getSnapshot().phase,'unknown');assert.equal(f.store.journal.dispatched.length,1);delete f.hooks.put;
  const recovered=new Session(f.deps);await recovered.resume();assert.equal(recovered.getSnapshot().phase,'published');assert.equal(f.calls.filter(c=>c.action==='put').length,1);
  assert.ok(f.calls.some(c=>c.action==='image-verify'));
});
test('publish response loss resolves committed readback without a second publish',async()=>{
  const f=fixture();f.hooks.afterPublish=async()=>{throw Error('outcome_unknown')};await f.session.start(input());assert.equal(f.session.getSnapshot().phase,'published');
  assert.equal(f.calls.filter(c=>c.action==='status').length,1);
  delete f.hooks.afterPublish;const recovered=new Session(f.deps);await recovered.inspect();assert.equal(recovered.getSnapshot().phase,'published');assert.equal(f.calls.filter(c=>c.action==='publish').length,1);
});
test('identity change after prepare prevents image and final publish; intent remains recoverable',async()=>{
  const f=fixture(),gate=deferred(),request=f.deps.request;f.deps.request=async(a,b,s)=>{const r=await request(a,b,s);if(a==='prepare')await gate.promise;return r};
  const session=new Session(f.deps),save=session.start(input());await until(()=>f.calls.some(c=>c.action==='prepare'));f.store.allowed=false;gate.resolve();await save;
  assert.equal(session.getSnapshot().phase,'unknown');assert.ok(f.store.journal);assert.equal(f.calls.some(c=>c.action==='publish'),false);
});
test('unknown cancellation cannot discard an operation; confirmed cancellation retires only its journal',async()=>{
  const f=fixture();f.hooks.prepare=async()=>{throw Error('outcome_unknown')};await f.session.start(input());f.hooks.cancel=async()=>{throw Error('outcome_unknown')};
  await f.session.cancel();await f.session.reset();assert.ok(f.store.journal);delete f.hooks.cancel;await f.session.cancel();await f.session.reset();assert.equal(f.store.journal,null);
});
test('policy/revision rejection retains exact revision and accepted policy for explicit recovery',async()=>{
  for(const error of ['policies_changed','revision_conflict']){const f=fixture({edit:true});f.hooks.prepare=async()=>{throw Error(error)};await f.session.start(input(true));
    assert.equal(f.session.getSnapshot().phase,'needs_attention');assert.equal(f.store.journal.command.expectedRevision,'3');assert.deepEqual(f.store.journal.command.policySnapshot,policy);}
});
test('newer request, modified content or foreign attempt cannot be cleared by completed handoff',async()=>{
  for(const mutate of [j=>{j.requestKey=Q;j.command.requestKey=Q},j=>{j.command.content.title='Other draft'},j=>{j.attemptId=Q}]){
    const f=fixture({edit:true});await f.session.start(input(true));const confirmed=f.session.getSnapshot().confirmed;mutate(f.store.journal);const next=plain(f.store.journal);
    await f.session.finishEdit(confirmed);assert.deepEqual(f.store.journal,next);assert.equal(f.session.getSnapshot().phase,'unknown');}
});
test('another tab retiring the same terminal journal preserves verified form handoff',async()=>{
  const f=fixture({edit:true});await f.session.start(input(true));const confirmed=f.session.getSnapshot().confirmed;f.store.journal=null;
  await f.session.inspect();assert.equal(f.session.getSnapshot().confirmed,confirmed);await f.session.finishEdit(confirmed);assert.equal(f.session.getSnapshot().phase,'editing');
});
test('mismatched owner content/gallery never become an editable snapshot even when commit is proved',async()=>{
  for(const mutate of [r=>{r.content.title='Wrong title'},r=>{r.content.priceAmount='75.00'},r=>{r.images[0].url=`/api/v2/service-owner-media/${Q}/0`}]){
    const f=fixture({edit:true}),v=input(true);v.gallery=[{file:new Blob(['photo']),isPrimary:true}];f.hooks.afterPublish=async()=>mutate(f.store.stored);
    await f.session.start(v);assert.equal(f.session.getSnapshot().phase,'published');assert.equal(f.session.getSnapshot().confirmed,null);assert.equal(f.session.getSnapshot().message,'publishedReadUnavailable');assert.ok(f.store.journal);}
});
test('a later verified owner revision is acknowledged without falsely claiming it matches this save',async()=>{
  const f=fixture({edit:true});f.hooks.afterPublish=async()=>{f.store.stored.edit_revision='5';f.store.stored.content.title='Later owner edit'};
  await f.session.start(input(true));assert.equal(f.session.getSnapshot().phase,'published');assert.equal(f.session.getSnapshot().message,'changedAfterSave');
  await f.session.finishEdit(f.session.getSnapshot().confirmed);assert.equal(f.session.getSnapshot().phase,'editing');
});
test('incomplete legacy drafts remain readable, but invalid new publication fields dispatch no command',async()=>{
  const v=input(true),command={...v,expectedUserId:U,expectedIdentityId:I,requestKey:Q,serviceId:S};const legacy=owner(command,'1','draft');
  legacy.content.category=null;legacy.content.priceType='fixed';legacy.content.priceAmount=null;legacy.policy_snapshot=[];
  const snapshot=bindServiceOwnerSnapshot(legacy,actor,S);assert.equal(snapshot.service.status,'draft');assert.equal(snapshot.service.category,null);
  for(const mutate of [v=>{v.content.category=''},v=>{v.content.category=null},v=>{v.content.priceAmount=null},v=>{v.content.priceAmount=1.234},v=>{v.content.priceType='contact'},v=>{v.content.image_url='https://untrusted.invalid/image'},v=>{v.policySnapshot=[]},v=>{v.policySnapshot[0].accepted=false},v=>{v.content.serviceId=Q}]){
    const f=fixture(),value=input();mutate(value);await f.session.start(value);assert.equal(f.calls.some(c=>c.action==='prepare'),false);assert.equal(f.store.journal,null);}
});
test('legacy published/paused null category and amount survive exact edit/readback and owner pagination',async()=>{
  for(const status of ['published','archived'])for(const priceType of ['fixed','from','hourly']){
    const f=fixture({edit:true,initialStatus:status}),value=input(true,priceType);
    value.content.category=null;value.content.subcategory=null;value.content.priceAmount=null;value.content.title='Changed legacy title';
    await f.session.start(value);const view=f.session.getSnapshot();assert.equal(view.phase,'published');
    assert.equal(f.store.command.content.category,null);assert.equal(f.store.command.content.priceAmount,null);
    assert.equal(view.confirmed.service.status,status);assert.equal(view.confirmed.service.priceType,priceType);
    assert.equal(view.confirmed.service.priceAmount,null);assert.equal(view.confirmed.service.category,null);
    const page={schema_version:1,actor_user_id:U,identity_id:I,items:[f.store.stored],total_count:'1',result_limit:50,result_offset:0,has_more:false,next_offset:null};
    assert.equal(bindServiceOwnerPage(page,actor,0,50).items[0].service.priceAmount,null);
    await f.session.finishEdit(view.confirmed);assert.equal(f.session.getSnapshot().phase,'editing');
    assert.equal(f.store.journal,null);
  }
});
test('strict receipt and owner list reject cross-kind, actor, gallery and pagination confusion',async()=>{
  const f=fixture();await f.session.start(input());const command=f.store.command,result=f.store.result;
  for(const mutate of [r=>{r.content_type='horse_offer'},r=>{r.identity_id=Q},r=>{r.service_id=Q;r.horse_offer_id=S},r=>{r.edit_revision='0'},r=>{r.private_token='hidden'}]){
    const r=plain(result);mutate(r);assert.throws(()=>bindServicePublicationResult(r,command,A));}
  const wire=f.store.stored,page={schema_version:1,actor_user_id:U,identity_id:I,items:[wire],total_count:'301',result_limit:1,result_offset:0,has_more:true,next_offset:1};
  assert.equal(bindServiceOwnerPage(page,actor,0,1).totalCount,'301');
  for(const bad of [{...page,next_offset:0},{...page,has_more:false,next_offset:null},{...page,actor_user_id:Q},{...page,items:[wire,wire]}])assert.throws(()=>bindServiceOwnerPage(bad,actor,0,1));
});
test('status receipt confirms exact published/archived transition and revision without expiry fields',()=>{
  const receipt={schema_version:1,content_type:'service',actor_user_id:U,identity_id:I,service_id:S,edit_revision:'4',status:'archived',changed:true};
  assert.equal(bindServiceActivityReceipt(receipt,actor,S,'3','published','archived').status,'archived');
  for(const bad of [{...receipt,edit_revision:'5'},{...receipt,changed:false},{...receipt,status:'published'},{...receipt,active_until:'2027-02-06'}])
    assert.throws(()=>bindServiceActivityReceipt(bad,actor,S,'3','published','archived'));
});

test('completed create is proved by the bound receipt and never depends on a separate owner read',async()=>{
 const f=fixture();f.hooks['owner-read']=()=>assert.fail('Create does not need an owner read');await f.session.start(input());
 assert.equal(f.session.getSnapshot().phase,'published');assert.equal(f.session.getSnapshot().confirmed,null);
 const key=f.store.journal.requestKey;let cleared=null;await f.session.reset(value=>{cleared=value});
 assert.equal(cleared,key);assert.equal(f.store.journal,null);assert.equal(f.session.getSnapshot().phase,'editing');
 assert.equal(f.calls.filter(c=>c.action==='publish').length,1);
});
test('a cached published create restores without a server read and stays saved when another tab retires it',async()=>{
 const f=fixture();await f.session.start(input());const recovered=new Session(f.deps);f.calls.length=0;await recovered.inspect();
 assert.deepEqual(f.calls.map(c=>c.action),[]);assert.equal(recovered.getSnapshot().phase,'published');
 f.store.journal=null;await recovered.inspect();assert.equal(recovered.getSnapshot().phase,'published');
 let reset=false;await recovered.reset(()=>{reset=true});assert.equal(reset,true);assert.equal(recovered.getSnapshot().phase,'editing');
 assert.deepEqual(f.calls.map(c=>c.action),[]);
});
test('new form reset reconciles a newer pending request without cancelling, clearing or submitting it',async()=>{
 const f=fixture();await f.session.start(input());const next=plain(f.store.journal);next.requestKey=Q;next.command.requestKey=Q;next.command.content.title='Newer unfinished service';delete next.terminal;
 f.store.journal=next;f.store.result={...f.store.result,request_key:Q,state:'prepared',publication_event_id:null};f.calls.length=0;
 let reset=false;await f.session.reset(()=>{reset=true});assert.equal(reset,false);assert.equal(f.session.getSnapshot().phase,'resume');
 assert.equal(f.session.getSnapshot().intent.requestKey,Q);assert.equal(f.session.getSnapshot().intent.content.title,'Newer unfinished service');
 assert.deepEqual(f.calls.map(c=>c.action),['status']);assert.deepEqual(f.store.journal,next);
});
for(const method of ['revise','discard','cancel','reselectLocation'])test(method+': a delayed action cannot cancel a different request placed in the journal',async()=>{
 const f=fixture();f.hooks.publish=()=>{throw Error('outcome_unknown')};await f.session.start(input());
 const gate=deferred();f.deps.withLock=async work=>{await gate.promise;return work()};f.calls.length=0;
 const work=f.session[method]();const next=plain(f.store.journal);next.requestKey=Q;next.command.requestKey=Q;next.command.content.title='Another tab draft';f.store.journal=next;
 gate.resolve();await work;assert.equal(f.calls.some(c=>c.action==='cancel'),false);assert.deepEqual(f.store.journal,next);
 assert.equal(f.session.getSnapshot().message,'contextChanged');
});
test('revision restores exact pending command only after a durable cancellation and survives remount',async()=>{
 const f=fixture();f.hooks.publish=()=>{throw Error('outcome_unknown')};await f.session.start(input());const original=plain(f.store.journal.command);
 await f.session.revise();assert.equal(f.session.getSnapshot().phase,'editing');assert.equal(f.session.getSnapshot().recoveryDraft,true);
 assert.deepEqual(f.session.getSnapshot().intent,original);assert.equal(f.store.journal.draftRecovery,true);assert.equal(f.store.result.state,'cancelled');
 const next=new Session(f.deps);await next.inspect();assert.equal(next.getSnapshot().phase,'editing');assert.equal(next.getSnapshot().recoveryDraft,true);
 delete f.hooks.publish;const changed=input();changed.content.title='Changed after safe cancellation';await next.start(changed);
 assert.equal(next.getSnapshot().phase,'published');assert.notEqual(f.store.journal.requestKey,original.requestKey);assert.equal(f.store.command.content.title,changed.content.title);
});
for(const method of ['revise','discard'])test(method+': an unknown cancellation retains data and a publication winning the race is never cleared',async()=>{
 const f=fixture();f.hooks.publish=()=>{throw Error('outcome_unknown')};await f.session.start(input());const before=plain(f.store.journal);
 f.hooks.cancel=()=>{throw Error('outcome_unknown')};let reset=false;await f.session[method](()=>{reset=true});assert.deepEqual(f.store.journal,method==='revise'?{...before,draftRecovery:true}:before);assert.equal(reset,false);
 f.hooks.cancel=()=>f.receipt('published');await f.session[method](()=>{reset=true});assert.equal(f.session.getSnapshot().phase,'published');
 assert.equal(reset,false);const {terminal,...retained}=f.store.journal;assert.equal(terminal.result.state,'published');assert.deepEqual(retained,method==='revise'?{...before,draftRecovery:true}:before);assert.equal(f.calls.some(c=>c.action==='owner-read'),false);
});
test('edit with failed owner read cannot retire its journal through the create reset path',async()=>{
 const f=fixture({edit:true});f.hooks['owner-read']=()=>{throw Error('outcome_unknown')};await f.session.start(input(true));
 assert.equal(f.session.getSnapshot().phase,'published');assert.equal(f.session.getSnapshot().confirmed,null);await f.session.reset();assert.ok(f.store.journal);
});

for(const field of ['request_key','attempt_id','identity_id','publication_event_id'])test('create does not accept a mismatched or incomplete published receipt: '+field,async()=>{
 const f=fixture();f.hooks.publish=()=>({...f.receipt('published'),[field]:field==='publication_event_id'?null:Q});await f.session.start(input());
 assert.equal(f.session.getSnapshot().phase,'unknown');assert.notEqual(f.session.getSnapshot().result?.state,'published');
 await f.session.reset();assert.ok(f.store.journal);assert.equal(f.calls.some(c=>c.action==='owner-read'),false);
});

test('lost cancellation reply after Continue editing restores the durable command on remount',async()=>{
 const f=fixture();f.hooks.publish=()=>{throw Error('outcome_unknown')};await f.session.start(input());const original=plain(f.store.journal.command);
 f.hooks.cancel=()=>{assert.equal(f.store.journal.draftRecovery,true,'recovery intent must be durable before sending cancel');f.store.result=f.receipt('cancelled');throw Error('outcome_unknown')};
 await f.session.revise();assert.equal(f.session.getSnapshot().phase,'unknown');assert.deepEqual(f.store.journal.command,original);
 delete f.hooks.cancel;const restored=new Session(f.deps);f.calls.length=0;await restored.inspect();
 assert.equal(restored.getSnapshot().phase,'editing');assert.equal(restored.getSnapshot().recoveryDraft,true);assert.deepEqual(restored.getSnapshot().intent,original);
 assert.deepEqual(f.calls.filter(c=>c.action!=='persist').map(c=>c.action),['status']);assert.equal(f.store.journal.terminal.result.state,'cancelled');assert.ok(f.store.journal);
});

test('terminal cache cannot be forged across actor, request, attempt or target and legacy journals still reconcile',async()=>{
 for(const field of ['actor_user_id','identity_id','request_key','attempt_id','service_id']){
  const f=fixture({edit:field==='service_id'});await f.session.start(input(field==='service_id'));f.store.journal.terminal.result[field]=Q;f.calls.length=0;const next=new Session(f.deps);await next.inspect();
  assert.notEqual(next.getSnapshot().phase,'published');assert.equal(f.calls.length,0);next.invalidate();f.session.invalidate();
 }
 const f=fixture();await f.session.start(input());delete f.store.journal.terminal;f.calls.length=0;const old=new Session(f.deps);await old.inspect();
 assert.equal(old.getSnapshot().phase,'published');assert.deepEqual(f.calls.filter(c=>c.action!=='persist').map(c=>c.action),['status']);old.invalidate();f.session.invalidate();
});
test('a confirmed terminal receipt stays published if local terminal-cache read or write fails',async()=>{
 for(const fault of ['read','write']){
  const f=fixture(),read=f.deps.readJournal,write=f.deps.writeJournal;let after=false;
  f.hooks.afterPublish=async()=>{after=true;};f.deps.readJournal=()=>{if(after&&fault==='read')throw Error('cache unavailable');return read();};
  f.deps.writeJournal=value=>{if(after&&fault==='write')throw Error('quota');write(value);};const s=new Session(f.deps);await s.start(input());
  assert.equal(s.getSnapshot().phase,'published');assert.equal(s.getSnapshot().result.state,'published');assert.equal(f.calls.filter(c=>c.action==='publish').length,1);s.invalidate();
 }
});
test('published cache restores offline without waiting for prepared-photo cache cleanup',async()=>{
 const f=fixture();await f.session.start(input());const gate=deferred();f.deps.photoStore={read:async()=>assert.fail('confirmed cache needs no upload bytes'),write:async()=>{},clear:async()=>gate.promise};
 f.deps.request=async()=>assert.fail('confirmed create needs no auth/status/owner request');const next=new Session(f.deps);await next.inspect();
 assert.equal(next.getSnapshot().phase,'published');next.invalidate();gate.resolve();f.session.invalidate();
});
test('the command captures its exact editable revision before awaiting a local flush and never sends it to HTTP',async()=>{
 const f=fixture(),gate=deferred(),binding={draftId:Q,contentRevision:OLD};const callback=Object.assign(()=>{}, {editorBinding:binding});
 const work=f.session.start(input(),callback,()=>gate.promise);callback.editorBinding={draftId:Q,contentRevision:E};await Promise.resolve();
 assert.equal(f.calls.length,0);gate.resolve();await work;assert.deepEqual(f.store.journal.editorBinding,binding);
 for(const c of f.calls.filter(c=>c.body)){assert.equal(Object.hasOwn(c.body,'editorBinding'),false);assert.equal(Object.hasOwn(c.body,'draftId'),false);}f.session.invalidate();
});
for(const initiallyMissing of [false,true])test('reset preserves a newer request appearing during local retirement; initially absent='+initiallyMissing,async()=>{
 const f=fixture();await f.session.start(input());const prior=plain(f.store.journal),gate=deferred();if(initiallyMissing)f.store.journal=null;
 const work=f.session.reset(async()=>gate.promise);await new Promise(r=>setImmediate(r));const newer={...prior,requestKey:Q,command:{...prior.command,requestKey:Q,content:{...prior.command.content,title:'Newer request'}}};delete newer.terminal;
 f.store.journal=newer;f.store.result={...f.store.result,request_key:Q,state:'prepared',publication_event_id:null};gate.resolve();await work;
 assert.equal(f.store.journal.requestKey,Q);assert.equal(f.session.getSnapshot().phase,'resume');assert.equal(f.session.getSnapshot().intent.requestKey,Q);
 assert.equal(f.calls.filter(c=>c.action==='publish').length,1);assert.equal(f.calls.filter(c=>c.action==='cancel').length,0);f.session.invalidate();
});
test('an uncertain publish performs one bounded read, suppresses automatic overlap and ignores a late reply',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});const f=fixture(),gate=deferred();f.hooks.publish=async()=>{throw Error('outcome_unknown');};f.hooks.status=()=>gate.promise;
 const work=f.session.start(input());await until(()=>f.calls.some(c=>c.action==='status'));t.mock.timers.tick(55000);await work;
 assert.equal(f.session.getSnapshot().phase,'unknown');assert.equal(f.session.getSnapshot().recovery.code,'status_timeout');assert.equal(f.session.canAutomaticallyInspect(),false);
 await f.session.inspect({automatic:true});t.mock.timers.tick(250);assert.equal(f.calls.filter(c=>c.action==='status').length,1);
 gate.resolve(f.receipt('published'));await new Promise(r=>setImmediate(r));assert.equal(f.session.getSnapshot().phase,'unknown');
 assert.equal(f.calls.filter(c=>c.action==='publish').length,1);assert.ok(f.store.journal);f.session.invalidate();
});
test('a definitively rejected publish does not trigger an automatic status read or mutation replay',async()=>{
 const f=fixture();f.hooks.publish=async()=>{throw Error('revision_conflict')};await f.session.start(input());
 assert.equal(f.session.getSnapshot().phase,'needs_attention');assert.equal(f.calls.filter(c=>c.action==='status').length,0);assert.equal(f.calls.filter(c=>c.action==='publish').length,1);f.session.invalidate();
});
