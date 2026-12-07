'use strict';
// Actual shared store and service controller; transactional IndexedDB is a platform fixture.
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),ts=require('typescript'),{createHash}=require('node:crypto');
require.extensions['.ts']=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{fileName:filename,
 compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText,filename);
const {createEditableDraftStore,EDITABLE_DRAFT_LIMITS}=require('../src/shared/drafts/editableDraftStore.ts');
const {ServiceEditableDraft,newServiceEditableValue,captureServiceEditableDraft,restoreServiceEditableDraft}=require('../src/features/service-editor/model/serviceEditableDraft.ts');
const {selectOfferLocation}=require('../src/entities/location/model/offerLocation.ts');
const transactionalIndexedDB=require('./helpers/transactional-indexeddb.cjs');
const id=n=>'aaaaaaaa-aaaa-4aaa-8aaa-'+String(n).padStart(12,'0'),actor={userId:id(1),identityId:id(2)};
const defer=()=>{let resolve;const promise=new Promise(r=>resolve=r);return{promise,resolve};};
const hash=async b=>createHash('sha256').update(Buffer.from(await b.arrayBuffer())).digest('hex');
function fixture(){const db=transactionalIndexedDB(),markers=new Map();let number=200;
 const uuid=()=>id(++number),storage={getItem:k=>markers.get(k)??null,setItem:(k,v)=>markers.set(k,v),removeItem:k=>markers.delete(k)};
 const store=(who=actor,namespace='service-create',canAct=()=>true)=>createEditableDraftStore(who,{factory:db.factory,namespace,canAct,uuid});
 return{db,markers,storage,store,open:(who=actor,overrides={})=>new ServiceEditableDraft(who,{canAct:()=>true,uuid,storage,store:check=>store(who,'service-create',check),...overrides})};}
const changed=(draft,title)=>{const v=draft.getSnapshot().value;draft.change({...v,form:{...v.form,title}});};
function originals(){return Array.from({length:10},(_,n)=>({key:id(10+n),file:new File([new Uint8Array([0,255,n]),'original '+n],`p-${n}.jpg`,{type:'image/jpeg',lastModified:1700000000000+n}),isPrimary:n===7}));}
test('service originals, raw fields, gallery order and expired location proof restore before any publication',async()=>{
 const f=fixture(),a=f.open();await a.restore();const value=a.getSnapshot().value,photos=originals();
 const selection={location:{country_code:'EE',country_name:'Eesti',place_name:'Paide',region_name:'Järvamaa',latitude:58.88,longitude:25.55,
 precision:'locality',source:'geoapify',source_id:'fixture',source_kind:'city'},proof:'original.proof',expires_at:1700000000};
 a.change({...value,form:{...value.form,title:'Teenuse mustand',description:'Raw text',currency:'',priceAmount:'25,50',category:'vehicle_machinery'},photos,
 location:selectOfferLocation(value.location,selection),locationManualChange:true},true);await a.flush();const binding=a.getSnapshot().binding;
 assert.equal(a.getSnapshot().state,'saved');a.close();const b=f.open();await b.restore();
 assert.equal(b.getSnapshot().restored,true);assert.deepEqual(b.getSnapshot().binding,binding);assert.equal(b.getSnapshot().value.form.currency,'');
 assert.equal(b.getSnapshot().value.form.priceAmount,'25,50');assert.deepEqual(b.getSnapshot().value.location.selection,selection);
 for(let n=0;n<10;n++){const file=b.getSnapshot().value.photos[n].file;assert.ok(file instanceof File);assert.equal(file.name,photos[n].file.name);
 assert.equal(file.lastModified,photos[n].file.lastModified);assert.equal(await hash(file),await hash(photos[n].file));}
 assert.equal(b.getSnapshot().value.photos[7].isPrimary,true);assert.equal(f.db.records.size,1);b.close();
});
test('ordinary default keys and closed service/job namespaces isolate content while sharing one database',async()=>{
 const f=fixture(),data=n=>({draftId:id(50+n),contentRevision:id(60+n),fields:JSON.stringify({name:n}),photos:[]});
 const legacy=createEditableDraftStore(actor,{factory:f.db.factory,canAct:()=>true,uuid:()=>id(70)});
 await legacy.compareAndWrite(null,data(1));await f.store(actor,'service-create').compareAndWrite(null,data(2));await f.store(actor,'job-create').compareAndWrite(null,data(3));
 assert.deepEqual([...f.db.records.keys()].sort(),['job-create','ordinary','service-create'].map(n=>n+'/'+actor.userId+'/'+actor.identityId));
 assert.equal((await legacy.read()).draft.fields,data(1).fields);assert.equal((await f.store(actor,'service-create').read()).draft.fields,data(2).fields);
 for(const namespace of ['../service-create','Service-create','service-create/extra',''])assert.throws(()=>f.store(actor,namespace));
});
test('global eight-record capacity includes all three namespaces and does not evict other drafts',async()=>{
 const f=fixture(),data={draftId:id(50),contentRevision:id(51),fields:'{}',photos:[]};
 for(let n=0;n<8;n++)await f.store({...actor,identityId:id(100+n)},['ordinary','service-create','job-create'][n%3]).compareAndWrite(null,data);
 await assert.rejects(f.store(actor).compareAndWrite(null,data),/editable_draft_unavailable/);assert.equal(f.db.records.size,EDITABLE_DRAFT_LIMITS.records);
});
test('the 200 MiB quota is global across namespaces, not multiplied for each form',async()=>{
 const f=fixture(),bytes=new Blob([new Uint8Array(25*1024*1024)]),data={draftId:id(50),contentRevision:id(51),fields:'{}',
 photos:[0,1,2].map(n=>({id:id(70+n),name:'p.jpg',type:'image/jpeg',lastModified:0,bytes}))};
 await f.store(actor,'ordinary').compareAndWrite(null,data);await f.store(actor,'service-create').compareAndWrite(null,data);
 await assert.rejects(f.store(actor,'job-create').compareAndWrite(null,data),/editable_draft_unavailable/);assert.equal(f.db.records.size,2);
});
test('user and identity isolate drafts; detached debounce and late open cannot publish stale local content',async()=>{
 const f=fixture(),a=f.open(),b=f.open({...actor,identityId:id(3)}),c=f.open({...actor,userId:id(4)});
 await Promise.all([a.restore(),b.restore(),c.restore()]);changed(a,'A');changed(b,'B');changed(c,'discard detached');c.close();
 await Promise.all([a.flush(),b.flush(),c.flush()]);a.close();b.close();const d=f.open({...actor,userId:id(4)});await d.restore();assert.equal(d.getSnapshot().value.form.title,'');d.close();
 const gate=defer(),late=f.open(actor,{store:check=>{const s=f.store(actor,'service-create',check);return{...s,read:async()=>{await gate.promise;return s.read();}};}});
 const work=late.restore();late.close();gate.resolve();await work;assert.equal(f.db.records.size,2);
});
test('CAS loses safely to a newer tab and exact published binding cannot clear that newer revision',async()=>{
 const f=fixture(),a=f.open();await a.restore();changed(a,'Base');await a.flush();const b=f.open();await b.restore();const old=b.getSnapshot().binding;
 changed(a,'Newer other tab');await a.flush();changed(b,'My conflicting change');await b.flush();assert.equal(b.getSnapshot().state,'conflict');
 assert.equal(await b.retire(old),false);assert.equal(b.getSnapshot().value.form.title,'My conflicting change');
 const c=f.open();await c.restore();assert.equal(c.getSnapshot().value.form.title,'Newer other tab');a.close();b.close();c.close();
});
test('confirmed exact retirement creates a tombstone that rejects a delayed old-tab save',async()=>{
 const f=fixture(),a=f.open();await a.restore();changed(a,'Published');await a.flush();const b=f.open();await b.restore();
 const exact=a.getSnapshot().binding;assert.equal(await a.retire(exact),true);changed(b,'Late old tab');await b.flush();assert.equal(b.getSnapshot().state,'conflict');
 const c=f.open();await c.restore();assert.equal(c.getSnapshot().value.form.title,'');assert.equal([...f.db.records.values()][0].draft,null);a.close();b.close();c.close();
});
test('fallback retirement is exact per revision and survives quota failure without reviving old photos',async()=>{
 const f=fixture(),a=f.open();await a.restore();changed(a,'Published');a.change({...a.getSnapshot().value,photos:originals()},true);await a.flush();
 f.db.quota=true;assert.equal(await a.retire(a.getSnapshot().binding),true);assert.equal(a.getSnapshot().value.photos.length,0);assert.equal(f.markers.size,1);a.close();
 f.db.quota=false;const b=f.open();await b.restore();assert.equal(b.getSnapshot().value.photos.length,0);assert.equal(b.getSnapshot().value.form.title,'');assert.equal(f.markers.size,0);b.close();
});
test('a silently dropped retirement marker does not clear in-memory content when CAS also fails',async()=>{
 const f=fixture(),a=f.open(actor,{storage:{getItem:()=>null,setItem(){}}});await a.restore();changed(a,'Keep me');await a.flush();f.db.quota=true;
 await assert.rejects(a.retire(a.getSnapshot().binding),/editable_draft_unavailable/);assert.equal(a.getSnapshot().value.form.title,'Keep me');a.close();
});
test('a new edit made during awaited retirement stays in memory and becomes the durable newer draft',async()=>{
 const f=fixture(),gate=defer();let pause=false,entered=false;const a=f.open(actor,{store:check=>{const s=f.store(actor,'service-create',check);return{...s,compareAndWrite:async(revision,data)=>{if(pause&&data===null){entered=true;await gate.promise;}return s.compareAndWrite(revision,data);}};}});
 await a.restore();changed(a,'Published');await a.flush();pause=true;const reset=a.retire(a.getSnapshot().binding);
 for(let n=0;n<10&&!entered;n++)await new Promise(r=>setImmediate(r));assert.equal(entered,true);changed(a,'New text during reset');gate.resolve();await reset;
 assert.equal(a.getSnapshot().value.form.title,'New text during reset');const b=f.open();await b.restore();assert.equal(b.getSnapshot().value.form.title,'New text during reset');a.close();b.close();
});
test('unavailable browser storage leaves a usable memory draft and does not claim saved',async()=>{
 const f=fixture(),a=f.open(actor,{store:()=>({read:async()=>{throw Error('offline')},compareAndWrite:async()=>{throw Error('offline')}})});
 await a.restore();assert.equal(a.getSnapshot().state,'unavailable');changed(a,'Still editable');a.change({...a.getSnapshot().value,photos:originals()},true);await a.flush();
 assert.equal(a.getSnapshot().value.photos.length,10);assert.equal(a.getSnapshot().value.form.title,'Still editable');assert.equal(a.getSnapshot().state,'unavailable');a.close();
});
test('late restore cannot replace text typed after storage failed',async()=>{
 const f=fixture(),saved=f.open();await saved.restore();changed(saved,'Saved elsewhere');await saved.flush();saved.close();
 let fail=true;const a=f.open(actor,{store:check=>{const s=f.store(actor,'service-create',check);return{...s,read:async()=>{if(fail)throw Error('offline');return s.read();}};}});
 await a.restore();changed(a,'Typed after failure');fail=false;await a.retry();assert.equal(a.getSnapshot().state,'conflict');assert.equal(a.getSnapshot().value.form.title,'Typed after failure');a.close();
});
test('strict service payload validation rejects malformed gallery and does not extend saved location proof',()=>{
 const value=newServiceEditableValue(),binding={draftId:id(80),contentRevision:id(81)},captured=captureServiceEditableDraft({...value,photos:originals()},binding);
 const fields=JSON.parse(captured.fields);fields.gallery[0].isPrimary=true;assert.throws(()=>restoreServiceEditableDraft({...captured,fields:JSON.stringify(fields)}));
 fields.gallery[0].isPrimary=false;fields.gallery[0].key=id(999);assert.throws(()=>restoreServiceEditableDraft({...captured,fields:JSON.stringify(fields)}));
 assert.throws(()=>captureServiceEditableDraft({...value,photos:[...originals(),originals()[0]]},binding));
});
