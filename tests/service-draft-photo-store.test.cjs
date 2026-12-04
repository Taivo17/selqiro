'use strict';
// Actual cache implementation, with a transactional IndexedDB boundary fixture.
// Native browser smoke is separate in service-draft-photo-store.native.cjs.
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),ts=require('typescript');
require.extensions['.ts']=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{
  fileName:filename,compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText,filename);
const {createServiceDraftPhotoStore}=require('../src/entities/service/api/serviceDraftPhotoStore.ts');
const id=n=>'aaaaaaaa-aaaa-4aaa-8aaa-'+String(n).padStart(12,'0'),actor={userId:id(1),identityId:id(2)};
const hash='a'.repeat(64),photo=(n,bytes=new Blob(['prepared photo '+n]))=>({bytes,preparation:{version:1,clientFileId:id(100+n),recipe:'original-v1',
  originalBytes:bytes.size,originalSha256:hash,uploadBytes:bytes.size,uploadSha256:hash}});
// Transactional remote boundary for mandatory Node coverage. The optional
// Chromium case below separately verifies the platform's IndexedDB behavior.
function memoryFactory(){
  const records=new Map(),waiting=[];let running=false,exists=false;
  const fixture={records,quota:false,blocked:false,closed:0};
  const schedule=()=>{if(running||!waiting.length)return;running=true;waiting.shift()();};
  const db={objectStoreNames:{contains:()=>exists},createObjectStore(){exists=true;},close(){fixture.closed++;},transaction(){
    let active=false,finished=false,pending=0,local;const jobs=[];
    const tx={abort(){if(finished)return;finished=true;queueMicrotask(()=>tx.onabort?.());if(active){running=false;schedule();}},objectStore:()=>store};
    const complete=()=>setImmediate(()=>{
      if(finished||!active||pending)return;finished=true;
      records.clear();for(const [key,value]of local)records.set(key,value);
      tx.oncomplete?.();running=false;schedule();
    });
    const request=work=>{const r={};pending++;const job=()=>setImmediate(()=>{
      if(finished)return;
      try{r.result=work();r.onsuccess?.();}catch(error){r.error=error;r.onerror?.();tx.abort();}
      pending--;complete();
    });if(active)job();else jobs.push(job);return r;};
    const store={
      get:key=>request(()=>structuredClone(local.get(key))),
      getAll:(_query,count)=>request(()=>structuredClone([...local.values()].slice(0,count))),
      put:value=>request(()=>{if(fixture.quota)throw Error('QuotaExceededError');local.set(value.key,structuredClone(value));return value.key;}),
      delete:key=>request(()=>local.delete(key)),
    };
    waiting.push(()=>{if(finished){running=false;schedule();return;}active=true;local=new Map(records);for(const job of jobs)job();complete();});schedule();return tx;
  }};
  fixture.factory={open(){const r={};fixture.opening=r;if(fixture.blocked)return r;setImmediate(()=>{r.result=db;if(!exists)r.onupgradeneeded?.();r.onsuccess?.();});return r;}};
  return fixture;
}
test('store preserves exact Blob bytes across instances and isolates every actor, identity, target and request',async()=>{
  const f=memoryFactory(),options={factory:f.factory,canAct:()=>true};
  const store=createServiceDraftPhotoStore(actor,null,options),photos=Array.from({length:10},(_,n)=>photo(n));
  await store.write(id(3),photos);
  const restored=await createServiceDraftPhotoStore(actor,null,options).read(id(3));assert.equal(restored.length,10);
  assert.deepEqual(Buffer.from(await restored[7].bytes.arrayBuffer()),Buffer.from(await photos[7].bytes.arrayBuffer()));
  for(const [who,target,key]of [[{...actor,userId:id(4)},null,id(3)],[{...actor,identityId:id(4)},null,id(3)],[actor,id(4),id(3)],[actor,null,id(4)]])
    assert.deepEqual(await createServiceDraftPhotoStore(who,target,options).read(key),[]);
  const serialized=JSON.stringify([...f.records.values()]);assert.doesNotMatch(serialized,/token|https:|blob:|fileName|uploadId|authorization/);
  await store.write(id(4),[photo(12)]);await store.clear(id(3));assert.deepEqual(await store.read(id(3)),[]);assert.equal((await store.read(id(4))).length,1);
});
test('browser quota abort is visible and atomically preserves the previous cached request',async()=>{
  const f=memoryFactory(),store=createServiceDraftPhotoStore(actor,null,{factory:f.factory,canAct:()=>true});
  await store.write(id(3),[photo(1)]);f.quota=true;
  await assert.rejects(store.write(id(3),[photo(2)]),/draft_photos_unavailable/);
  assert.equal((await store.read(id(3)))[0].preparation.clientFileId,photo(1).preparation.clientFileId);
  assert.ok(f.closed>0);
});
test('partial reselection merges with all ten cached photos, while conflicting byte proofs cannot overwrite them',async()=>{
  const f=memoryFactory(),store=createServiceDraftPhotoStore(actor,null,{factory:f.factory,canAct:()=>true});
  const photos=Array.from({length:10},(_,n)=>photo(n));await store.write(id(3),photos);
  await store.write(id(3),[photos[7]]);assert.equal((await store.read(id(3))).length,10);
  const conflict={...photos[7],preparation:{...photos[7].preparation,originalSha256:'b'.repeat(64),uploadSha256:'b'.repeat(64)}};
  await assert.rejects(store.write(id(3),[conflict]),/draft_photos_unavailable/);
  const restored=await store.read(id(3));assert.equal(restored.length,10);assert.equal(restored[7].preparation.uploadSha256,hash);
});
test('global browser byte limit spans identities without evicting their drafts',async()=>{
  const f=memoryFactory(),options={factory:f.factory,canAct:()=>true};
  const a=createServiceDraftPhotoStore(actor,null,options),b=createServiceDraftPhotoStore({...actor,identityId:id(8)},null,options);
  const big=new Blob([new Uint8Array(25*1024*1024)]),photos=Array.from({length:4},(_,n)=>photo(n,big));
  await a.write(id(3),photos);await b.write(id(3),photos);
  await assert.rejects(a.write(id(4),[photo(9)]),/draft_photos_unavailable/);
  assert.equal((await a.read(id(3))).length,4);assert.equal((await b.read(id(3))).length,4);assert.equal(f.records.size,2);
});
test('bounded store refuses a ninth live draft and oversized photos without evicting any live request',async()=>{
  const f=memoryFactory(),store=createServiceDraftPhotoStore(actor,null,{factory:f.factory,canAct:()=>true});
  await Promise.all(Array.from({length:8},(_,n)=>store.write(id(20+n),[photo(n)])));
  await assert.rejects(store.write(id(30),[photo(30)]),/draft_photos_unavailable/);assert.equal(f.records.size,8);
  await assert.rejects(store.write(id(31),Array.from({length:11},(_,n)=>photo(n))));assert.equal(f.records.size,8);
  const big=new Blob([new Uint8Array(25*1024*1024)]);
  await assert.rejects(store.write(id(32),Array.from({length:5},(_,n)=>photo(n,big))),/draft_photos_unavailable/);assert.equal(f.records.size,8);
});
test('stale cache is not restored and the next write prunes only expired entries',async()=>{
  const f=memoryFactory();let now=1000000000;const options={factory:f.factory,canAct:()=>true,now:()=>now},store=createServiceDraftPhotoStore(actor,null,options);
  await store.write(id(3),[photo(0)]);now+=6*24*60*60*1000;await store.write(id(4),[photo(1)]);now+=24*60*60*1000+1;
  assert.deepEqual(await store.read(id(3)),[]);await store.write(id(5),[photo(2)]);assert.equal(f.records.size,2);
  assert.equal((await store.read(id(4))).length,1);assert.equal((await store.read(id(5))).length,1);
});
test('foreign record metadata, duplicate proofs and stale identity are rejected before exposing photo bytes',async()=>{
  const f=memoryFactory();let allowed=true;const options={factory:f.factory,canAct:()=>allowed},store=createServiceDraftPhotoStore(actor,null,options);
  await store.write(id(3),[photo(0)]);const record=[...f.records.values()][0];record.scope=record.scope.replace(actor.identityId,id(8));
  await assert.rejects(store.read(id(3)),/draft_photos_unavailable/);
  await assert.rejects(store.write(id(4),[photo(0),photo(0)]));
  allowed=false;await assert.rejects(store.read(id(3)));await assert.rejects(store.clear(id(3)));assert.equal(f.records.size,1);
});
test('nonresponsive IndexedDB has a bounded fallback and a late open is closed',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});const f=memoryFactory();f.blocked=true;
  const store=createServiceDraftPhotoStore(actor,null,{factory:f.factory,canAct:()=>true});
  const pending=store.read(id(3)),rejected=assert.rejects(pending,/draft_photos_unavailable/);
  t.mock.timers.tick(5000);await rejected;
  f.opening.result={close(){f.closed++;}};f.opening.onsuccess();assert.equal(f.closed,1);
});
