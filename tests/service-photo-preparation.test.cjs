'use strict';
// Real service session, shared queue, byte proofs and image-transfer journal.
// Browser codecs and remote responses are controlled; no application data is used.
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),ts=require('typescript'),{createHash}=require('node:crypto');
require.extensions['.ts']=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{
  fileName:filename,compilerOptions:{target:ts.ScriptTarget.ES2017,module:ts.ModuleKind.CommonJS,esModuleInterop:true},
}).outputText,filename);
const {ServicePublicationSession}=require('../src/entities/service/model/servicePublicationSession.ts');
const id=n=>`92000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const actor={userId:id(1),identityId:id(2)},origin='https://abcdefghijklmnopqrst.supabase.co';
const hash=async bytes=>createHash('sha256').update(Buffer.from(await bytes.arrayBuffer())).digest('hex');
const clone=value=>JSON.parse(JSON.stringify(value));
const source=text=>new Blob([text.repeat(30)],{type:'image/jpeg'});
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const deferred=()=>{let resolve;const promise=new Promise(yes=>{resolve=yes});return{promise,resolve};};
async function until(predicate){for(let i=0;i<1000&&!predicate();i++)await tick();assert.ok(predicate(),'expected stage reached');}
function fixture({edit=false,preparePhoto,withLock=async work=>work()}={}){
  let journal=null,result=null,sequence=100,allowed=true;
  const calls=[],uploads=[],cache=new Map(),uploaded=new Set(),hooks={};
  const input={content:{serviceId:edit?id(3):null,title:'Local service preparation',description:'Original fields and bytes remain bound.',
    category:'vehicle_machinery',subcategory:null,priceType:'contact',priceAmount:null,currency:'EUR',country:'Estonia',city:'Paide',location:null},
    expectedRevision:edit?'3':null,gallery:[],policySnapshot:[{documentId:id(4),version:'1',contentHash:'a'.repeat(64),accepted:true}]};
  const receipt=(command,state)=>({schema_version:1,content_type:'service',actor_user_id:actor.userId,identity_id:actor.identityId,
    request_key:command.requestKey,state,attempt_id:id(5),service_id:id(3),edit_revision:state==='published'?'4':edit?'3':'1',
    publication_event_id:state==='published'?id(6):null,slots:command.gallery.flatMap((image,ordinal)=>'imageId'in image?[]:[{
      slot_id:id(20+ordinal),client_file_id:image.clientFileId,ordinal,expected_bytes:image.byteLength,expected_sha256:image.sha256}])});
  const deps={actor,serviceId:edit?id(3):null,projectOrigin:origin,preparePhoto,withLock,uuid:()=>id(sequence++),canAct:()=>allowed,
    digest:async bytes=>{calls.push({action:'digest'});return hash(bytes);},
    readJournal:()=>journal&&clone(journal),writeJournal:value=>{journal=clone(value);calls.push({action:'journal'});},clearJournal:()=>{journal=null;},
    photoStore:{read:async key=>cache.get(key)||[],write:async(key,photos)=>cache.set(key,photos),clear:async key=>cache.delete(key)},
    putPart:async(url,_headers,bytes)=>{calls.push({action:'put'});uploads.push(bytes);uploaded.add(new URL(url).pathname.split('/').at(-2));await hooks.put?.();},
    request:async(action,body,signal)=>{
      assert.equal(signal.aborted,false);calls.push({action,body:clone(body)});
      if(hooks[action]){const value=await hooks[action](body);if(value!==undefined)return value;}
      if(action==='prepare'){assert.deepEqual(body,journal.command);result=receipt(body,'prepared');return clone(result);}
      if(action==='status')return clone(result);
      if(action==='publish'){result=receipt(journal.command,'published');return clone(result);}
      if(action==='image-prepare'||action==='image-verify'){
        const slot=result.slots.find(item=>item.slot_id===body.slotId);assert.equal(body.requestKey,slot.client_file_id);
        if(uploaded.has(slot.slot_id))return{kind:'ready',receipt:{schema_version:1,attempt_id:id(5),slot_id:slot.slot_id,
          receipt_id:id(7),job_id:id(8),pipeline_version:'listing-web-v1'}};
        assert.equal(action,'image-prepare');return{kind:'part',attemptId:id(5),slotId:slot.slot_id,upload:{
          url:`${origin}/storage/v1/s3/listing-publication-private/v1/${id(5)}/${slot.slot_id}/source.upload?partNumber=1&uploadId=fixture`,
          headers:{'content-type':'application/octet-stream'},expiresAt:Date.now()+60000,expectedBytes:slot.expected_bytes,sha256:slot.expected_sha256}};
      }
      throw Error('Unexpected request '+action);
    }};
  return{input,deps,calls,uploads,cache,hooks,session:new ServicePublicationSession(deps),receipt,
    get journal(){return journal;},set journal(value){journal=value;},set result(value){result=value;},
    set allowed(value){allowed=value;}};
}

test('ten service photos prepare locally in a single lane, then publish the same bytes with one encode per photo',async()=>{
  const gates=Array.from({length:10},deferred),originals=Array.from({length:10},(_,i)=>source('photo-'+i));
  let encodes=0,active=0,peak=0;
  const f=fixture({preparePhoto:async bytes=>{
    const index=encodes++;active++;peak=Math.max(peak,active);await gates[index].promise;active--;
    return{bytes:new Blob(['web:'+String((await bytes.text()).match(/photo-\d+/)[0])]),recipe:'webp-2048-q90-v1'};
  }});
  try{
    f.session.warmPhotos(originals);await until(()=>encodes===1);
    for(let i=0;i<10;i++){assert.equal(encodes,i+1);assert.deepEqual(f.calls,[]);gates[i].resolve();await until(()=>i===9?active===0:encodes===i+2);}
    assert.equal(peak,1);assert.equal(f.journal,null);assert.equal(f.cache.size,0);
    f.input.gallery=originals.map((file,i)=>({file,isPrimary:i===7}));await f.session.start(f.input);
    assert.equal(f.session.getSnapshot().phase,'published');assert.equal(encodes,10);assert.equal(f.uploads.length,10);
    for(let i=0;i<10;i++){
      const proof=f.journal.preparation[i];assert.equal(proof.originalSha256,await hash(originals[i]));
      assert.equal(proof.uploadSha256,await hash(f.uploads[i]));assert.equal(await f.uploads[i].text(),'web:photo-'+i);
      assert.equal(f.journal.command.gallery[i].isPrimary,i===7);
      assert.equal(await originals[i].text(),('photo-'+i).repeat(30));
    }
    assert.equal(f.calls.filter(call=>call.action==='publish').length,1);
  }finally{gates.forEach(gate=>gate.resolve());f.session.invalidate();}
});

test('reordering and retained owner images preserve gallery order; same-sized replacement is prepared separately',async()=>{
  let encodes=0;const originals=[source('aaa'),source('bbb'),source('ccc')],replacement=source('ddd');
  const f=fixture({edit:true,preparePhoto:async bytes=>{encodes++;return{bytes,recipe:'original-v1'};}});
  try{
    f.session.warmPhotos(originals);await until(()=>encodes===3);
    f.session.warmPhotos([originals[2],replacement,originals[0]]);await until(()=>encodes===4);
    f.input.gallery=[{imageId:id(9),isPrimary:false},{file:originals[2],isPrimary:true},
      {file:replacement,isPrimary:false},{file:originals[0],isPrimary:false}];
    f.hooks.prepare=async()=>{throw Error('outcome_unknown');};await f.session.start(f.input);
    assert.equal(encodes,4);assert.deepEqual(f.journal.command.gallery[0],{imageId:id(9),isPrimary:false});
    assert.deepEqual(f.journal.preparation.map(proof=>proof.originalSha256),await Promise.all([originals[2],replacement,originals[0]].map(hash)));
    assert.deepEqual(f.journal.command.gallery.map(image=>image.isPrimary),[false,true,false,false]);
    assert.equal(f.calls.filter(call=>call.action==='prepare').length,1);assert.equal(f.uploads.length,0);
    assert.equal(f.session.getTimingSnapshot().photoPreparation.atStart.selected,3,'retained server images have no local readiness slot');
    assert.equal(f.session.getTimingSnapshot().photoPreparation.phases.find(item=>item.stage==='prepare').count,3,'removed file work is not attributed to this selection');
  }finally{f.session.invalidate();}
});

test('click captures fields and warmed originals before a slow local flush; busy form changes cannot replace them',async()=>{
  const flush=deferred(),original=source('original'),replacement=source('changed!');let encodes=0;
  const f=fixture({preparePhoto:async bytes=>{encodes++;return{bytes,recipe:'original-v1'};}});
  try{
    f.session.warmPhotos([original]);await until(()=>encodes===1);
    f.input.gallery=[{file:original,isPrimary:true}];const saving=f.session.start(f.input,undefined,()=>flush.promise);
    f.input.content.title='Changed after click';f.input.gallery=[{file:replacement,isPrimary:true}];
    f.session.warmPhotos([replacement]);await tick();assert.equal(f.journal,null);assert.equal(encodes,1);
    flush.resolve();await saving;assert.equal(f.session.getSnapshot().phase,'published');
    assert.equal(f.journal.command.content.title,'Local service preparation');assert.equal(await f.uploads[0].text(),await original.text());
    assert.equal(encodes,1);
  }finally{flush.resolve();f.session.invalidate();}
});

test('removed photos and actor invalidation cancel queued preparation without dispatching anything',async()=>{
  const gate=deferred(),originals=[source('a'),source('b')];let encodes=0,signal;
  const f=fixture({preparePhoto:async(bytes,current)=>{encodes++;signal=current;await gate.promise;return{bytes,recipe:'original-v1'};}});
  f.session.warmPhotos(originals);await until(()=>encodes===1);
  f.session.warmPhotos([]);assert.equal(signal.aborted,true);
  f.allowed=false;f.session.invalidate();gate.resolve();await tick();f.session.warmPhotos(originals);await f.session.start(f.input);
  assert.equal(encodes,1);assert.deepEqual(f.calls,[]);assert.equal(f.journal,null);
});

test('optional preparation failure does not retry in the background and an explicit save can retry locally',async()=>{
  let encodes=0;const original=source('a');
  const f=fixture({preparePhoto:async bytes=>{if(++encodes===1)throw Error('codec_temporarily_unavailable');return{bytes,recipe:'original-v1'};}});
  try{
    f.session.warmPhotos([original]);await until(()=>encodes===1);await tick();await tick();
    assert.equal(encodes,1);assert.equal(f.journal,null);assert.deepEqual(f.calls,[]);
    f.input.gallery=[{file:original,isPrimary:true}];await f.session.start(f.input);
    assert.equal(f.session.getSnapshot().phase,'published');assert.equal(encodes,2);assert.equal(f.uploads.length,1);
    const report=f.session.getTimingSnapshot(),phase=report.photoPreparation.phases.find(item=>item.stage==='prepare');
    assert.deepEqual(report.photoPreparation.atStart,{selected:1,ready:0,working:0,queued:0,failed:1,untracked:0});
    assert.equal(phase.count,2);assert.equal(phase.beforeStartCount,1);assert.equal(phase.afterStartCount,1);assert.equal(phase.completedCount,2);
  }finally{f.session.invalidate();}
});

test('warm preparation never substitutes mismatched bytes or a recipe for the exact publication proof',async()=>{
  const f=fixture({preparePhoto:async()=>({bytes:new Blob(['other']),recipe:'original-v1'})});
  try{
    const original=source('a');f.session.warmPhotos([original]);await tick();f.input.gallery=[{file:original,isPrimary:true}];
    await f.session.start(f.input);assert.equal(f.journal,null);assert.equal(f.uploads.length,0);
    assert.equal(f.calls.some(call=>call.body),false);assert.equal(f.session.getSnapshot().phase,'editing');
  }finally{f.session.invalidate();}
});

test('resume drains a removed codec before its exact-recipe recovery and keeps a lost PUT verify-only',async()=>{
  const original=source('recovery'),prepared=new Blob(['prepared']),f=fixture({preparePhoto:async()=>({bytes:prepared,recipe:'webp-2048-q90-v1'})});
  f.input.gallery=[{file:original,isPrimary:true}];f.hooks.put=async()=>{throw Error('outcome_unknown');};
  await f.session.start(f.input);assert.equal(f.session.getSnapshot().phase,'unknown');f.session.invalidate();delete f.hooks.put;
  const gate=deferred();let encodes=0;f.deps.preparePhoto=async bytes=>{encodes++;await gate.promise;return{bytes,recipe:'original-v1'};};
  const reopened=new ServicePublicationSession(f.deps);
  try{
    reopened.warmPhotos([source('unrelated')]);await until(()=>encodes===1);
    const before=f.calls.length,work=reopened.resume();await tick();assert.equal(f.calls.length,before,'recovery waits for the codec to settle');
    gate.resolve();await work;assert.equal(reopened.getSnapshot().phase,'published');assert.equal(encodes,1);
    assert.equal(f.uploads.length,1);assert.equal(f.calls.filter(call=>call.action==='image-prepare').length,1);
    assert.equal(f.calls.filter(call=>call.action==='image-verify').length,1);
    assert.deepEqual(reopened.getTimingSnapshot().photoPreparation,{scope:'recovery',atStart:null,limited:false,phases:[]},'old warm job is not attributed to recovery');
  }finally{gate.resolve();reopened.invalidate();}
});

test('Publish captures ready, working, queued and not-yet-queued photos before draft flushing can let them finish',async()=>{
  const codec=deferred(),flush=deferred(),files=['ready','working','queued','new'].map(source);let calls=0;
  const f=fixture({edit:true,preparePhoto:async bytes=>{if(++calls===2)await codec.promise;return{bytes,recipe:'original-v1'};}});
  try{
    f.session.warmPhotos(files.slice(0,3));await until(()=>calls===2);
    f.input.gallery=[{imageId:id(9),isPrimary:false},...files.map((file,i)=>({file,isPrimary:i===0}))];
    const saving=f.session.start(f.input,undefined,()=>flush.promise);
    codec.resolve();await until(()=>calls===4);await tick();assert.equal(f.journal,null);
    flush.resolve();await saving;assert.equal(f.session.getSnapshot().phase,'published');assert.equal(calls,4);
    const evidence=f.session.getTimingSnapshot().photoPreparation,phase=evidence.phases.find(item=>item.stage==='prepare');
    assert.deepEqual(evidence.atStart,{selected:4,ready:1,working:1,queued:1,failed:0,untracked:1});
    assert.equal(phase.count,4);assert.equal(phase.beforeStartCount,2);assert.equal(phase.afterStartCount,2);
    assert.equal(phase.activeAtStartCount,1);assert.equal(phase.completedCount,4);assert.equal(f.uploads.length,4);
  }finally{codec.resolve();flush.resolve();f.session.invalidate();}
});

test('explicit recovery counts only its exact-recipe reconstruction and retains the original byte proof and request key',async()=>{
  const original=source('rebuild'),prepared=new Blob(['same-prepared-bytes']);let calls=0;
  const f=fixture({preparePhoto:async(_bytes,_signal,observer)=>{calls++;const end=observer?.begin('header');end?.();return{bytes:prepared,recipe:'webp-2048-q90-v1'};}});
  f.input.gallery=[{file:original,isPrimary:true}];f.hooks['image-prepare']=async()=>{throw Error('outcome_unknown');};
  await f.session.start(f.input);assert.equal(f.session.getSnapshot().phase,'unknown');const key=f.journal.requestKey,proof=clone(f.journal.preparation);
  f.session.invalidate();f.cache.clear();delete f.hooks['image-prepare'];const reopened=new ServicePublicationSession(f.deps);
  try{
    await reopened.resume([original]);assert.equal(reopened.getSnapshot().phase,'published');assert.equal(calls,2);
    const evidence=reopened.getTimingSnapshot().photoPreparation;
    assert.equal(evidence.scope,'recovery');assert.equal(evidence.atStart,null);
    for(const phase of evidence.phases){assert.equal(phase.count,1);assert.equal(phase.beforeStartCount,0);assert.equal(phase.afterStartCount,1);assert.equal(phase.beforeStartMs,0);}
    assert.deepEqual(evidence.phases.map(item=>item.stage),['prepare','header']);
    assert.equal(f.journal.requestKey,key);assert.deepEqual(f.journal.preparation,proof);assert.equal(f.uploads.length,1);
    assert.equal(await hash(f.uploads[0]),proof[0].uploadSha256);assert.ok(!JSON.stringify(f.journal).includes('photoPreparation'));
  }finally{reopened.invalidate();}
});

test('ten-photo limits reject oversized or empty selection before local preparation or any write',async()=>{
  let encodes=0;const f=fixture({preparePhoto:async bytes=>{encodes++;return{bytes,recipe:'original-v1'};}});
  try{
    for(const files of [Array(11).fill(source('x')),[new Blob([])],[new Blob([new Uint8Array(25*1024*1024+1)])],
      Array(5).fill(new Blob([new Uint8Array(21*1024*1024)]))]){
      f.session.warmPhotos(files);f.input.gallery=files.map((file,i)=>({file,isPrimary:i===0}));await f.session.start(f.input);
      assert.equal(encodes,0);assert.equal(f.journal,null);assert.deepEqual(f.calls,[]);
    }
  }finally{f.session.invalidate();}
});
