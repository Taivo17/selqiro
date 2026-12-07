'use strict';
// Real session + service browser transport + HTTP decoder; only auth, fetch,
// local cache and codec boundaries are synthetic. No network is available here.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
const assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const root=path.resolve(__dirname,'../..');
const {ServicePublicationSession}=require('../../src/entities/service/model/servicePublicationSession.ts');
const id=n=>`94000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const actor={userId:id(1),identityId:id(2)},origin='https://abcdefghijklmnopqrst.supabase.co';
const clone=value=>JSON.parse(JSON.stringify(value));
const hash=async bytes=>createHash('sha256').update(Buffer.from(await bytes.arrayBuffer())).digest('hex');
const deferred=()=>{let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});return{promise,resolve,reject};};
const tick=()=>new Promise(resolve=>setImmediate(resolve));
async function until(predicate){for(let i=0;i<1000&&!predicate();i++)await tick();assert.ok(predicate(),'expected stage reached');}

function clientBoundary(fetcher,getSession){
 const cache=new Map(),overrides={
  'src/shared/supabase/browserClient.ts':{supabaseBrowserClient:{auth:{getSession}}},
  'src/shared/config/v2Integration.ts':{v2IntegrationEnabled:()=>true},
  // Production resolves this canonical module once. Keep its error class
  // identity shared across this synthetic VM transport and the actual session.
  'src/entities/listing/model/privatePublicationUpload.ts':require('../../src/entities/listing/model/privatePublicationUpload.ts'),
 };
 function load(file){
  file=path.resolve(root,file);const relative=path.relative(root,file).split(path.sep).join('/');
  if(overrides[relative])return overrides[relative];if(cache.has(file))return cache.get(file).exports;
  const module={exports:{}};cache.set(file,module);
  const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file,compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText;
  vm.runInThisContext('(function(module,exports,require,window,fetch){'+code+'\n})',{filename:file})(module,module.exports,name=>{
   assert.ok(name.startsWith('.'),'unexpected dependency '+name);return load(path.resolve(path.dirname(file),name)+'.ts');
  },{location:{origin:'https://synthetic.invalid'}},fetcher);
  return module.exports;
 }
 return{service:load('src/entities/service/api/servicePublicationClient.ts'),parts:load('src/entities/listing/api/publicationJourneyClient.ts')};
}

function fixture(){
 let journal=null,result=null,sequence=100,allowed=true,encodes=0;
 const calls=[],cache=new Map(),uploaded=new Set(),hooks={};
 const originals=Array.from({length:10},(_,i)=>new Blob([('private-photo-'+i).repeat(40)],{type:'image/jpeg'}));
 const input={content:{serviceId:null,title:'private listing title',description:'private form text',category:'vehicle_machinery',subcategory:null,
  priceType:'contact',priceAmount:null,currency:'EUR',country:'Estonia',city:'Paide',location:null},expectedRevision:null,
  gallery:originals.map((file,i)=>({file,isPrimary:i===0})),policySnapshot:[{documentId:id(4),version:'1',contentHash:'a'.repeat(64),accepted:true}]};
 const receipt=state=>({schema_version:1,content_type:'service',actor_user_id:actor.userId,identity_id:actor.identityId,
  request_key:journal.requestKey,state,attempt_id:id(5),service_id:id(3),edit_revision:state==='published'?'2':'1',
  publication_event_id:state==='published'?id(6):null,slots:journal.command.gallery.map((image,ordinal)=>({
   slot_id:id(20+ordinal),client_file_id:image.clientFileId,ordinal,expected_bytes:image.byteLength,expected_sha256:image.sha256}))});
 const transport=async(url,init)=>{
  const action=init.method==='PUT'?'put':url.split('/').at(-1);calls.push({action,url,body:init.body});
  if(action==='put'){uploaded.add(new URL(url).pathname.split('/').at(-2));await hooks.put?.();return new Response(null,{status:200});}
  const body=JSON.parse(init.body);let value;
  if(action==='prepare'){assert.deepEqual(body,journal.command);result=receipt('prepared');value=clone(result);}
  else if(action==='status')value=result?clone(result):{schema_version:1,content_type:'service',actor_user_id:actor.userId,identity_id:actor.identityId,
   request_key:body.requestKey,state:'not_found',attempt_id:null,service_id:null,edit_revision:null,slots:[],publication_event_id:null};
  else if(action==='publish'){result=receipt('published');value=clone(result);}
  else if(action==='image-prepare'||action==='image-verify'){
   const slot=result.slots.find(item=>item.slot_id===body.slotId);assert.equal(body.requestKey,slot.client_file_id);
   if(uploaded.has(slot.slot_id))value={kind:'ready',receipt:{schema_version:1,attempt_id:id(5),slot_id:slot.slot_id,receipt_id:id(7),job_id:id(8),pipeline_version:'listing-web-v1'}};
   else{assert.equal(action,'image-prepare');value={kind:'part',attemptId:id(5),slotId:slot.slot_id,upload:{
    url:`${origin}/storage/v1/s3/listing-publication-private/v1/${id(5)}/${slot.slot_id}/source.upload?partNumber=1&uploadId=private-capability`,
    headers:{'content-type':'application/octet-stream'},expiresAt:Date.now()+60000,expectedBytes:slot.expected_bytes,sha256:slot.expected_sha256}};}
  }else throw Error('Unexpected request '+action);
  const override=await hooks[action]?.();if(override instanceof Response)return override;
  return Response.json(value,{headers:{'Server-Timing':'gate;dur=2.0, owner_rpc;dur=3.0, total;dur=5.0'}});
 };
 const clients=clientBoundary(transport,async()=>({data:{session:{user:{id:actor.userId},access_token:'private-token'}},error:null}));
 const deps={actor,serviceId:null,projectOrigin:origin,withLock:async work=>work(),uuid:()=>id(sequence++),canAct:()=>allowed,
  digest:hash,preparePhoto:async bytes=>{encodes++;return{bytes:new Blob(['web:'+encodes]),recipe:'webp-2048-q90-v1'};},
  readJournal:()=>journal&&clone(journal),writeJournal:value=>{journal=clone(value);},clearJournal:()=>{journal=null;},
  photoStore:{read:async key=>cache.get(key)||[],write:async(key,photos)=>cache.set(key,photos),clear:async key=>cache.delete(key)},
  putPart:clients.parts.putPublicationPart,
  request:(action,body,signal,timing)=>clients.service.servicePublicationRequest(actor,action,body,signal,timing),
 };
 return{input,originals,deps,calls,hooks,cache,session:new ServicePublicationSession(deps),clients,
  get journal(){return journal;},get encodes(){return encodes;},set allowed(value){allowed=value;}};
}
module.exports={fixture,clientBoundary,actor,id,until,tick,deferred};
