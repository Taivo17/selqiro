'use strict';
// Real editor + publication hook + session + strict model. Only React scheduling,
// actor/read boundaries and remote operations are synthetic; no live data is used.
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
const {createHash,webcrypto}=require('node:crypto');
const transactionalIndexedDB=require('./helpers/transactional-indexeddb.cjs');
const root=path.resolve(__dirname,'..'),plain=value=>JSON.parse(JSON.stringify(value));
const U='11111111-1111-4111-8111-111111111111',I='22222222-2222-4222-8222-222222222222';
const S='33333333-3333-4333-8333-333333333333',E='44444444-4444-4444-8444-444444444444',P='55555555-5555-4555-8555-555555555555';
const actor={userId:U,identityId:I},time='2026-11-08T12:00:00.000Z';
const policies=[{documentId:P,version:'1',contentHash:'a'.repeat(64),accepted:true}];
const profileLocation={country_code:'EE',country_name:'Estonia',place_name:'Paide',region_name:'Jarvamaa',latitude:58.89,longitude:25.56,
 precision:'locality',source:'geoapify',source_id:'fixture:paide',source_kind:'city'};
const profileSelection={location:profileLocation,proof:'synthetic.profile.proof',expires_at:2000000000};
function owner(status='archived'){return {schema_version:1,content_type:'service',actor_user_id:U,identity_id:I,service_id:S,edit_revision:'12',status,
 content:{serviceId:S,title:'Repair service',description:'Saved description',category:'vehicle_machinery',subcategory:null,priceType:'contact',priceAmount:null,currency:'EUR',country:'Estonia',city:'Paide',location:null},
 images:[],policy_snapshot:[{document_id:P,version:'1',content_hash:'a'.repeat(64)}],created_at:time,updated_at:time,published_at:status==='draft'?null:time,sort_order:0};}
const walk=node=>Array.isArray(node)?node.flatMap(walk):node&&typeof node==='object'?[node,...walk(node.props?.children)]:[];
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function harness({completed=false,staleInitialRead=false,failedRead=false,create=false,status='archived',language='et',legacy=false,cancelFails=false,profileDefault=null,publishWait=null,failPublish=false,draftDb=transactionalIndexedDB(),sharedStorage=null}={}){
 const cells=[],events=new Map(),storage=sharedStorage??new Map(),requests=[],adopted=[],frames=[],routes=[],confirmations=[],photoRecords=new Map(),uploaded=new Set(),preparedPhotos=[];
 let confirmAllowed=true;
 let cursor=0,pendingEffects=[],needsRender=true,tree=null,serial=0,lockHeld=false,permitted=true,row=owner(status);
 if(legacy)row.content={...row.content,category:null,subcategory:null,priceType:'hourly',priceAmount:null};
 const results=new Map(),uuid=()=>`aaaaaaaa-aaaa-4aaa-8aaa-${String(++serial).padStart(12,'0')}`;
 const key=`selqiro:v2:service-publication:1:${U}:${I}:${create?'create':S}`;
 const localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
 const react={
  useState(initial){const i=cursor++;if(!cells[i])cells[i]={value:typeof initial==='function'?initial():initial};const cell=cells[i];return[cell.value,next=>{const value=typeof next==='function'?next(cell.value):next;if(!Object.is(value,cell.value)){cell.value=value;needsRender=true;}}];},
  useRef(initial){const i=cursor++;if(!cells[i])cells[i]={current:initial};return cells[i];},
  useEffect(effect,deps){const i=cursor++,old=cells[i];if(!old||!deps||deps.some((v,n)=>!Object.is(v,old.deps?.[n])))pendingEffects.push(()=>{old?.cleanup?.();const cell={deps};cells[i]=cell;cell.cleanup=effect();});},
  useMemo(factory,deps){const i=cursor++,old=cells[i];if(!old||deps.some((v,n)=>!Object.is(v,old.deps?.[n])))cells[i]={deps,value:factory()};return cells[i].value;},
  useCallback(fn,deps){return react.useMemo(()=>fn,deps);},
 };
 const context={actor,active:true,ready:true,snapshot:null,canAct:()=>permitted,
  adopt(next){adopted.push(next);context.snapshot=next;needsRender=true;},reload(){context.snapshot={...bindSnapshot(row,actor,S),location:null};needsRender=true;},retry(){}};
 const window={localStorage,addEventListener(name,fn){if(!events.has(name))events.set(name,new Set());events.get(name).add(fn);},removeEventListener(name,fn){events.get(name)?.delete(fn);},confirm(message){confirmations.push(message);return confirmAllowed;}};
 const document={visibilityState:'visible',addEventListener:window.addEventListener,removeEventListener:window.removeEventListener};
 const navigator={locks:{async request(_key,_options,work){if(lockHeld)return work(null);lockHeld=true;try{return await work({name:_key});}finally{lockHeld=false;}}}};
 const router={replace:href=>routes.push(href)};
 const receipt=(command,state,attemptId,revision)=>({schema_version:1,content_type:'service',actor_user_id:U,identity_id:I,request_key:command.requestKey,
  state,attempt_id:attemptId,service_id:S,edit_revision:revision,publication_event_id:state==='published'?E:null,
  slots:command.gallery.flatMap((image,ordinal)=>image.clientFileId?[{slot_id:`bbbbbbbb-bbbb-4bbb-8bbb-${String(ordinal+1).padStart(12,'0')}`,
    client_file_id:image.clientFileId,ordinal,expected_bytes:image.byteLength,expected_sha256:image.sha256}]:[])});
 const request=async(_actor,action,body,signal)=>{
  assert.deepEqual(plain(_actor),actor);requests.push({action,body:plain(body)});if(signal.aborted)throw Error('context_changed');
  if(action==='owner-read'){if(failedRead)throw Error('outcome_unknown');return plain(row);}
  if(action==='owner-read-with-location'){if(failedRead)throw Error('outcome_unknown');return {snapshot:plain(row),location:null};}
  if(action==='status')return plain(results.get(body.requestKey));
  if(action==='cancel'){
   if(cancelFails)throw Error('outcome_unknown');
   const current=results.get(body.requestKey);if(current.state==='published')return plain(current);
   const cancelled={...current,state:'cancelled',publication_event_id:null};results.set(body.requestKey,cancelled);return plain(cancelled);
  }
  if(action==='prepare'||action==='prepare-with-location'){if(!create&&body.expectedRevision!==row.edit_revision)throw Error('revision_conflict');const result=receipt(body,'prepared',uuid(),create?'1':row.edit_revision);results.set(body.requestKey,result);return plain(result);}
  if(action==='image-prepare'||action==='image-verify'){
   const current=JSON.parse(storage.get(key)),result=results.get(current.requestKey),slot=result.slots.find(item=>item.slot_id===body.slotId);
   if(uploaded.has(slot.slot_id))return {kind:'ready',receipt:{schema_version:1,attempt_id:result.attempt_id,slot_id:slot.slot_id,receipt_id:P,job_id:E,pipeline_version:'listing-web-v1'}};
   assert.equal(action,'image-prepare');return {kind:'part',attemptId:result.attempt_id,slotId:slot.slot_id,upload:{
    url:`https://abcdefghijklmnopqrst.supabase.co/storage/v1/s3/listing-publication-private/v1/${result.attempt_id}/${slot.slot_id}/source.upload?partNumber=1&uploadId=synthetic`,
    headers:{'content-type':'application/octet-stream'},expiresAt:Date.now()+60000,expectedBytes:slot.expected_bytes,sha256:slot.expected_sha256}};
  }
  if(action==='publish'){
   if(publishWait)await publishWait;
   if(failPublish)throw Error('outcome_unknown');
   const command=JSON.parse(storage.get(key)).command,previous=results.get(body.requestKey);
   if(!create)assert.equal(command.expectedRevision,row.edit_revision);
   row={...row,content:{...command.content,serviceId:S,priceAmount:command.content.priceAmount===null?null:command.content.priceAmount.toFixed(2)},status:create||row.status==='draft'?'published':row.status,
    published_at:time,edit_revision:String(BigInt(create?'1':row.edit_revision)+BigInt(1))};
   const result=receipt(command,'published',previous.attempt_id,row.edit_revision);results.set(body.requestKey,result);return plain(result);
  }
  throw Error('Unexpected action '+action);
 };
 const Fields=()=>null,Gallery=()=>null,Gate=()=>null,Action=()=>null,Progress=()=>null,Categories=()=>null,Activity=()=>null;
 const policy={snapshot:policies,loading:false,refresh(){}};
 const overrides={
  'src/features/service-editor/model/useServiceOwnerContext.ts':{useServiceOwnerContext:()=>context},
  'src/features/service-editor/model/useServicePolicy.ts':{useServicePolicy:()=>policy},
  'src/shared/location/offerLocationClient.ts':{readOfferLocationDefault:async()=>profileDefault},
  'src/shared/location/OfferLocationFields.tsx':{__esModule:true,default:()=>null},
  'src/entities/service/api/servicePublicationClient.ts':{servicePublicationRequest:request},
  'src/entities/service/api/serviceDraftPhotoStore.ts':{createServiceDraftPhotoStore:()=>({read:async key=>photoRecords.get(key)||[],write:async(key,photos)=>photoRecords.set(key,photos),clear:async key=>photoRecords.delete(key)})},
  'src/entities/listing/api/publicationJourneyClient.ts':{async putPublicationPart(url){uploaded.add(new URL(url).pathname.split('/').at(-2));}},
  'src/entities/listing/model/listingPhotoPreparation.ts':{async prepareListingPhoto(bytes){preparedPhotos.push(bytes);return {bytes,recipe:'original-v1'};}},
  'src/shared/config/v2Integration.ts':{publicationUploadOrigin:()=>undefined},
  'src/features/service-editor/components/ServiceFields.tsx':{__esModule:true,default:Fields},
  'src/features/service-editor/components/ServiceGalleryEditor.tsx':{__esModule:true,default:Gallery,serviceEditorPhotos:()=>[],serviceGalleryDirty:(_original,photos)=>photos.length>0},
  'src/features/service-editor/components/ServicePolicyGate.tsx':{__esModule:true,default:Gate},
  'src/features/service-editor/components/ServicePublicationActions.tsx':{__esModule:true,default:Action,ServicePublicationProgress:Progress},
  'src/features/service-editor/components/ServiceStoreCategoryCard.tsx':{__esModule:true,default:Categories},
  'src/features/service-activity/components/ServiceActivityCard.tsx':{__esModule:true,default:Activity},
 };
 const cache=new Map();
 function load(name){
  const file=path.resolve(root,name),relative=path.relative(root,file).split(path.sep).join('/');assert.ok(file.startsWith(root+path.sep));
  if(Object.hasOwn(overrides,relative))return overrides[relative];
  if(relative==='src/shared/i18n/V2LanguageProvider.tsx')return{useV2Translation:catalog=>({language,t:(key,params={})=>Object.entries(params).reduce((out,[name,value])=>out.replaceAll(`{${name}}`,String(value)),catalog[language][key])})};
  if(cache.has(file))return cache.get(file).exports;const module={exports:{}};cache.set(file,module);
  const output=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file,compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}});
  const requireLocal=name=>{
   if(name==='react')return react;
   if(name==='react/jsx-runtime')return{jsx:(type,props,key)=>({type,props:props||{},key}),jsxs:(type,props,key)=>({type,props:props||{},key}),Fragment:'fragment'};
   if(name==='next/link')return{__esModule:true,default:props=>({type:'a',props})};if(name==='next/navigation')return{useRouter:()=>router};
   assert.ok(name.startsWith('.'),'Unexpected dependency '+name);const resolved=path.resolve(path.dirname(file),name);return load(fs.existsSync(resolved+'.ts')?resolved+'.ts':resolved+'.tsx');
  };
  vm.runInThisContext('(function(module,exports,require,window,navigator,localStorage,process,crypto,document,indexedDB){'+output.outputText+'\n})',{filename:file,timeout:2000})
   (module,module.exports,requireLocal,window,navigator,localStorage,{env:{NEXT_PUBLIC_SUPABASE_URL:'https://abcdefghijklmnopqrst.supabase.co'}},{randomUUID:uuid,subtle:webcrypto.subtle},document,draftDb.factory);
  return module.exports;
 }
 const {bindServiceOwnerSnapshot:bindSnapshot,bindServicePrepare}=load('src/entities/service/model/servicePublication.ts');
 const {serviceEditorForm,buildServiceContent}=load('src/features/service-editor/model/serviceEditorForm.ts');
 const seedCompleted=title=>{
  const target=create?null:S,content={...buildServiceContent(serviceEditorForm(bindSnapshot(row,actor,S).service),target),title};
  const command=bindServicePrepare({expectedUserId:U,expectedIdentityId:I,requestKey:uuid(),serviceId:target,expectedRevision:create?null:row.edit_revision,content,gallery:[],policySnapshot:policies},actor,target);
  const attemptId=uuid();row={...row,content:{...row.content,title},edit_revision:String(BigInt(row.edit_revision)+BigInt(1))};
  results.set(command.requestKey,receipt(command,'published',attemptId,row.edit_revision));storage.set(key,JSON.stringify({version:1,requestKey:command.requestKey,command,attemptId,dispatched:[],preparation:[]}));return command;
 };
 context.snapshot=create?null:{...bindSnapshot(row,actor,S),location:null};
 if(completed){seedCompleted('Verified latest title');if(!staleInitialRead)context.snapshot={...bindSnapshot(row,actor,S),location:null};}
 const Editor=load('src/features/service-editor/components/ServiceEditor.tsx').default;
 const componentNode=type=>walk(tree).find(node=>node.type===type);
 function render(){let count=0;while(needsRender){assert.ok(++count<40,'render settles');needsRender=false;cursor=0;pendingEffects=[];tree=Editor({userId:U,serviceId:create?null:S});
  const fields=componentNode(Fields),action=componentNode(Action);frames.push({disabled:fields?.props.disabled,title:fields?.props.form.title,revision:context.snapshot?.editRevision,phase:action?.props.view.phase,hasSession:!!action?.props.session});
  const effects=pendingEffects;pendingEffects=[];effects.forEach(effect=>effect());}}
 async function flush(){let idle=0;for(let n=0;n<120&&idle<12;n++){render();await tick();if(needsRender)idle=0;else idle++;}render();}
 const seedLocationRecovery=()=>{
  const location={country_code:'EE',country_name:'Estonia',place_name:'Tartu',region_name:'Tartumaa',latitude:58.38,longitude:26.72,
   precision:'locality',source:'geoapify',source_id:'fixture:tartu',source_kind:'city'};
  const content={...buildServiceContent(serviceEditorForm(bindSnapshot(row,actor,S).service),create?null:S),
   title:'Restored unfinished service',description:'Retained unsaved description',city:'Tartu'};
  const command={expectedUserId:U,expectedIdentityId:I,requestKey:uuid(),serviceId:create?null:S,
   expectedRevision:create?null:row.edit_revision,content,gallery:[],policySnapshot:policies,
   location:{action:'select',selection:{location,proof:'expired.fixture',expires_at:1800000000}}};
  results.set(command.requestKey,{...receipt(command,'cancelled',null,null),service_id:null});
  storage.set(key,JSON.stringify({version:1,requestKey:command.requestKey,command,attemptId:null,dispatched:[],preparation:[],
   expectedLocation:location,locationRecovery:'editing'}));return command;
 };
 const seedPending=(state='prepared',currency='USD',photoCount=0,cached=false)=>{
  const content={...buildServiceContent(serviceEditorForm(bindSnapshot(row,actor,S).service),create?null:S),currency,title:'Pending service',description:'Retained exact values'};
  const photos=Array.from({length:photoCount},(_,n)=>{const text='retained photo '+n,bytes=new Blob([text]),hash=createHash('sha256').update(text).digest('hex');
   return {bytes,preparation:{version:1,clientFileId:uuid(),recipe:'original-v1',originalBytes:bytes.size,originalSha256:hash,uploadBytes:bytes.size,uploadSha256:hash}};});
  const gallery=photos.map(({preparation:p},n)=>({clientFileId:p.clientFileId,byteLength:p.uploadBytes,sha256:p.uploadSha256,isPrimary:n===photoCount-1}));
  const command=bindServicePrepare({expectedUserId:U,expectedIdentityId:I,requestKey:uuid(),serviceId:create?null:S,expectedRevision:create?null:row.edit_revision,content,gallery,policySnapshot:policies},actor,create?null:S);
  const attemptId=uuid();results.set(command.requestKey,receipt(command,state,attemptId,row.edit_revision));
  storage.set(key,JSON.stringify({version:1,requestKey:command.requestKey,command,attemptId,dispatched:[],preparation:photos.map(photo=>photo.preparation)}));
  if(cached)photoRecords.set(command.requestKey,photos);return command;
 };
 const locality=()=>walk(componentNode(Fields)?.props.locationSlot).find(node=>node.props.kind==='service'&&node.props.draft);
 return {flush,context,requests,adopted,frames,storage,key,routes,draftDb,seedLocationRecovery,seedPending,confirmations,preparedPhotos,
  confirm(value){confirmAllowed=value;},
  get locality(){return locality();},
  async chooseLocation(){const model=load('src/entities/location/model/offerLocation.ts');locality().props.onChange(model.selectOfferLocation(locality().props.draft,{location:{country_code:'EE',country_name:'Estonia',place_name:'Tartu',region_name:'',latitude:58.38,longitude:26.72,precision:'locality',source:'geoapify',source_id:'fixture:tartu',source_kind:'city'},proof:'synthetic.proof',expires_at:2000000000}));await flush();},
  async clearLocation(){const model=load('src/entities/location/model/offerLocation.ts');locality().props.onChange(model.clearOfferLocation(locality().props.draft));await flush();},
  async foreignRetirement(){storage.delete(key);for(const f of events.get('storage')||[])f({key});await flush();},
  get unloadBlocked(){let blocked=false;for(const f of events.get('beforeunload')||[])f({preventDefault(){blocked=true;}});return blocked;},
  async next(){componentNode(Action).props.onNext();await flush();},
  async clear(){componentNode(Action).props.onClear();await flush();},
  async revise(){await componentNode(Action).props.session.revise();await flush();},
  async resume(){void componentNode(Action).props.session.resume();await flush();},
  async currency(value){componentNode(Fields).props.onCurrencyChange(value);await flush();},
  async cancelRecovery(){cancelFails=false;await flush();},
  get recoveryIsBeforeFields(){const nodes=walk(tree);return nodes.indexOf(componentNode(Action))<nodes.indexOf(componentNode(Fields));},
  get progressIsAfterPolicy(){const nodes=walk(tree);return nodes.indexOf(componentNode(Progress))>nodes.indexOf(componentNode(Gate));},
  get unsavedNotice(){return walk(tree).some(node=>node.type==='p'&&node.props.children===(language==='et'?'Muudatused ei ole veel salvestatud.':'You have unsaved changes.'));},
 get draftNotice(){return walk(tree).find(node=>node.type==='p'&&typeof node.props.children==='string'&&/Mustand|mustand|draft/.test(node.props.children));},
  get clearButton(){return walk(tree).find(node=>node.type==='button'&&node.props.children===(language==='et'?'Tühjenda väljad':'Clear fields'));},
  get progress(){return componentNode(Progress);},
  get action(){return componentNode(Action);},get fields(){return componentNode(Fields);},get row(){return row;},
  get activity(){return componentNode(Activity);},get gallery(){return componentNode(Gallery);},get categories(){return componentNode(Categories);},
  async change(patch){assert.equal(componentNode(Fields).props.disabled,false);componentNode(Fields).props.onChange({...componentNode(Fields).props.form,...patch});await flush();},
  async save(){componentNode(Action).props.onSubmit();await flush();},
  async foreignSave(title){seedCompleted(title);for(const f of events.get('storage')||[])f({key});await flush();},
  async reload(){walk(tree).find(node=>node.type==='button'&&node.props.children===(language==='et'?'Laadi salvestatud versioon':'Load saved version')).props.onClick();await flush();},
  async recoverRead(){failedRead=false;await componentNode(Action).props.session.inspect();await flush();},
  async revoke(){permitted=false;context.active=false;context.ready=false;context.error='contextChanged';needsRender=true;await flush();},
  close(){for(const cell of cells)cell?.cleanup?.();},
 };
}
for(const language of ['et','en'])test(language+': edit opens writable, uses existing policy and waits for changed fields',async()=>{
 const h=harness({language});await h.flush();assert.equal(h.fields.props.disabled,false);assert.equal(h.action.props.canSubmit,false);assert.equal(h.action.props.publish,false);
 await h.change({title:'First edit'});assert.equal(h.action.props.canSubmit,true);assert.equal(h.requests.length,0);assert.ok(h.frames.every(f=>f.disabled!==false||f.hasSession));h.close();
});

test('a fresh service with remembered currency and the profile place has no unsaved warning or clear action',async()=>{
 const h=harness({create:true,profileDefault:profileSelection});try{
  h.storage.set(`selqiro:v2:service-currency:1:${U}:${I}`,'SEK');await h.flush();
  assert.equal(h.fields.props.form.title,'');assert.equal(h.fields.props.form.currency,'SEK');assert.equal(h.locality.props.draft.placeQuery,'Paide');
  assert.equal(h.locality.props.draft.mode,'select','the initial place still must be copied into the published service');
  assert.equal(h.unsavedNotice,false);assert.equal(h.clearButton,undefined);assert.equal(h.unloadBlocked,false);assert.equal(h.storage.has(h.key),false);
 }finally{h.close();}
});
test('clearing real service edits restores clean defaults, while explicitly removing the profile place is an unsaved change',async()=>{
 const h=harness({create:true,profileDefault:profileSelection});try{
  h.storage.set(`selqiro:v2:service-currency:1:${U}:${I}`,'SEK');await h.flush();
  await h.change({title:'Unfinished service'});assert.ok(h.draftNotice);assert.ok(h.clearButton);assert.equal(h.unloadBlocked,true);
  await h.clear();assert.equal(h.fields.props.form.title,'');assert.equal(h.fields.props.form.currency,'SEK');assert.equal(h.locality.props.draft.placeQuery,'Paide');
  assert.equal(h.unsavedNotice,false);assert.equal(h.clearButton,undefined);assert.equal(h.unloadBlocked,false);
  await h.clearLocation();assert.equal(h.locality.props.draft.placeQuery,'');assert.ok(h.draftNotice);assert.equal(h.unloadBlocked,true);
  await h.clear();assert.equal(h.locality.props.draft.placeQuery,'Paide');assert.equal(h.unsavedNotice,false);assert.equal(h.clearButton,undefined);assert.equal(h.unloadBlocked,false);
 }finally{h.close();}
});
test('publishing then adding the next service starts clean and still sends the copied profile place',async()=>{
 const h=harness({create:true,profileDefault:profileSelection});try{
  await h.flush();await h.currency('USD');await h.change({title:'Service with profile place',category:'vehicle_machinery'});await h.save();
  assert.equal(h.action.props.view.phase,'published');assert.equal(h.fields,undefined);
  assert.equal(h.action.props.timing?.outcome,'published');assert.equal(h.action.props.timing.action,'start');
  const canDownload=h.action.props.canDownloadTiming;assert.equal(canDownload(),true);
  const prepared=h.requests.find(request=>request.action==='prepare-with-location');assert.equal(prepared.body.location.action,'select');
  assert.deepEqual(prepared.body.location.selection,profileSelection);assert.equal(h.row.content.city,'Paide');
  await h.next();assert.equal(h.fields.props.form.title,'');assert.equal(h.fields.props.form.currency,'USD');assert.equal(h.locality.props.draft.placeQuery,'Paide');
  assert.equal(h.action.props.timing,null,'a next form must not expose the preceding service timing');
  assert.equal(canDownload(),false,'a stale download action must not outlive the completed report');
  assert.equal(h.unsavedNotice,false);assert.equal(h.clearButton,undefined);assert.equal(h.unloadBlocked,false);assert.equal(h.storage.has(h.key),false);
  await h.change({description:'A real next draft'});assert.ok(h.draftNotice);assert.equal(h.unloadBlocked,true);
 }finally{h.close();}
});
for(const create of [false,true])test((create?'create':'edit')+': pending publication keeps noninteractive progress at the bottom submit position',async()=>{
 let finish;const publishWait=new Promise(resolve=>{finish=resolve});const h=harness({create,publishWait});try{
  await h.flush();await h.change({title:'Save in progress',category:'vehicle_machinery'});assert.equal(h.progress,undefined);await h.save();
  assert.equal(h.action.props.view.phase,'busy');assert.equal(h.fields.props.disabled,true);assert.equal(h.progress.props.view.phase,'busy');
  assert.equal(h.progressIsAfterPolicy,true);assert.equal(h.action.props.announceFeedback,false);assert.equal(h.requests.filter(request=>request.action==='publish').length,1);
  finish();await h.flush();assert.equal(h.progress,undefined);
  assert.equal(create?h.action.props.view.phase:h.action.props.view.message,create?'published':'changesSaved');
 }finally{finish();await h.flush();h.close();}
});
test('resuming a restored service shows progress and leaves a visible recovery status when publication is uncertain',async()=>{
 let finish;const publishWait=new Promise(resolve=>{finish=resolve});const h=harness({create:true,publishWait,failPublish:true});try{
  h.seedPending();await h.flush();assert.equal(h.recoveryIsBeforeFields,true);
  await h.resume();assert.equal(h.action.props.view.phase,'busy');assert.equal(h.progress.props.view.phase,'busy');assert.equal(h.progressIsAfterPolicy,true);
  finish();await h.flush();assert.equal(h.action.props.view.phase,'unknown');assert.equal(h.progress.props.view.phase,'unknown');
  assert.equal(h.fields.props.disabled,true);assert.equal(h.recoveryIsBeforeFields,true);assert.equal(h.progressIsAfterPolicy,true);assert.equal(h.action.props.announceFeedback,false);
 }finally{finish();await h.flush();h.close();}
});
test('two consecutive saves adopt fresh revisions and keep a paused service paused',async()=>{
 const h=harness();await h.flush();await h.change({title:'First saved edit'});await h.save();
 assert.equal(h.row.status,'archived');assert.equal(h.fields.props.disabled,false);assert.equal(h.context.snapshot.editRevision,'13');assert.equal(h.action.props.canSubmit,false);assert.equal(h.action.props.view.message,'changesSaved');assert.equal(h.storage.has(h.key),false);
 await h.change({title:'Second saved edit'});assert.equal(h.action.props.view.message,'');await h.save();
 assert.equal(h.fields.props.form.title,'Second saved edit');assert.equal(h.context.snapshot.editRevision,'14');assert.equal(h.row.status,'archived');assert.equal(h.action.key,'form');
 const writes=h.requests.filter(r=>r.action==='prepare-with-location').map(r=>r.body);assert.equal(writes.length,2);assert.equal(writes[0].expectedRevision,'12');assert.equal(writes[1].expectedRevision,'13');assert.notEqual(writes[0].requestKey,writes[1].requestKey);
 assert.ok(writes.every(w=>w.policySnapshot.length===1&&!Object.hasOwn(w,'confirmations')));h.close();
});
test('completed historical save opens its verified snapshot immediately, without Edit Again',async()=>{
 const h=harness({completed:true,staleInitialRead:true});await h.flush();assert.equal(h.fields.props.form.title,'Verified latest title');assert.equal(h.context.snapshot.editRevision,'13');
 assert.equal(h.fields.props.disabled,false);assert.equal(h.storage.has(h.key),false);assert.equal(h.adopted.length,1);assert.deepEqual(h.requests.map(r=>r.action),['status','owner-read']);
 assert.ok(h.frames.filter(f=>f.disabled===false).every(f=>f.title==='Verified latest title'&&f.revision==='13'));h.close();
});
test('foreign completion preserves unsaved text and blocks save until explicit reload',async()=>{
 const h=harness();await h.flush();await h.change({title:'My unsaved edit'});await h.foreignSave('Other tab saved title');
 assert.equal(h.fields.props.form.title,'My unsaved edit');assert.equal(h.context.snapshot.editRevision,'12');assert.equal(h.action.props.canSubmit,false);assert.equal(h.action.props.view.message,'savedElsewhere');
 await h.save();assert.equal(h.requests.some(r=>r.action==='prepare-with-location'),false);await h.reload();assert.equal(h.fields.props.form.title,'Other tab saved title');assert.equal(h.context.snapshot.editRevision,'13');
 await h.change({title:'Fresh edit'});await h.save();assert.equal(h.row.content.title,'Fresh edit');assert.equal(h.context.snapshot.editRevision,'14');h.close();
});
test('published historical edit still requires a verified owner snapshot before changing saved fields',async()=>{
 const h=harness({completed:true,failedRead:true});await h.flush();assert.equal(h.fields.props.disabled,true);assert.equal(h.action.props.view.phase,'published');assert.ok(h.storage.has(h.key));
 assert.equal(h.action.props.view.message,'publishedReadUnavailable');assert.equal(h.recoveryIsBeforeFields,true);
 await h.recoverRead();assert.equal(h.fields.props.disabled,false);assert.equal(h.fields.props.form.title,'Verified latest title');assert.equal(h.storage.has(h.key),false);assert.equal(h.requests.some(r=>r.action==='publish'),false);h.close();
});
test('new service with a committed receipt and failed owner read shows a result, can start next and never republishes',async()=>{
 const h=harness({create:true,failedRead:true});await h.flush();await h.change({title:'Created service',category:'vehicle_machinery'});await h.save();
 assert.equal(h.row.status,'published');assert.equal(h.fields,undefined);assert.equal(h.action.props.view.phase,'published');assert.equal(h.action.props.view.confirmed,null);
 assert.equal(h.action.props.view.message,'published');assert.ok(h.storage.has(h.key));assert.equal(h.unloadBlocked,false);
 await h.save();assert.equal(h.requests.filter(r=>r.action==='publish').length,1);
 const calls=h.requests.length;await h.next();assert.equal(h.fields.props.disabled,false);assert.equal(h.fields.props.form.title,'');
 assert.equal(h.storage.has(h.key),false);assert.equal(h.requests.length,calls);assert.equal(h.requests.filter(r=>r.action==='publish').length,1);h.close();
});
test('old unpublished service publishes using the same editor and then saves normally',async()=>{
 const h=harness({status:'draft'});await h.flush();assert.equal(h.action.props.publish,true);assert.equal(h.action.props.canSubmit,true);await h.save();assert.equal(h.row.status,'published');assert.equal(h.action.props.publish,false);
 await h.change({description:'Later edit'});await h.save();assert.equal(h.row.status,'published');assert.equal(h.row.content.description,'Later edit');h.close();
});
test('new service remains on its saved result until explicit next, then opens a fresh editable form',async()=>{
 const h=harness({create:true});await h.flush();await h.change({title:'Created service',category:'vehicle_machinery'});await h.save();
 assert.deepEqual(h.routes,[]);assert.equal(h.row.status,'published');assert.equal(h.storage.has(h.key),true);assert.equal(h.action.props.canSubmit,false);assert.equal(h.fields,undefined);
 await h.save();assert.equal(h.requests.filter(r=>r.action==='prepare-with-location').length,1);
 await h.next();assert.equal(h.fields.props.form.title,'');assert.equal(h.fields.props.disabled,false);assert.equal(h.storage.has(h.key),false);h.close();
});
test('identity invalidation hides the owner form and prevents further writes',async()=>{
 const h=harness();await h.flush();await h.change({title:'Unsaved owner text'});const priorAction=h.action;await h.revoke();assert.equal(h.fields,undefined);priorAction.props.onSubmit();await h.flush();
 assert.equal(h.requests.some(r=>r.action==='prepare-with-location'||r.action==='publish'),false);h.close();
});
test('a completed timing download is retired when its service controller unmounts even for the same actor',async()=>{
 const h=harness({create:true});await h.flush();await h.change({title:'Completed measured save',category:'vehicle_machinery'});await h.save();
 const oldDownload=h.action.props.canDownloadTiming,oldSession=h.action.props.session;
 assert.equal(oldDownload(),true);assert.equal(oldSession.getTimingSnapshot().outcome,'published');
 h.close();assert.equal(h.context.canAct(),true,'same actor may remain active on another service route');
 assert.equal(oldSession.getTimingSnapshot(),null);assert.equal(oldDownload(),false);
});

for(const status of ['published','archived'])test(status+': unrelated text edits retain legacy missing category and amount',async()=>{
 const h=harness({status,legacy:true});await h.flush();assert.equal(h.fields.props.form.category,'');assert.equal(h.fields.props.form.priceAmount,'');
 await h.change({description:'Edited description only'});await h.save();assert.equal(h.row.content.category,null);assert.equal(h.row.content.priceAmount,null);assert.equal(h.row.content.priceType,'hourly');assert.equal(h.row.status,status);
 assert.equal(h.context.snapshot.editRevision,'13');assert.equal(h.fields.props.disabled,false);h.close();
});

test('independent activity busy/read feedback preserves unsaved title, local photo and category draft',async()=>{
 const f=harness();await f.flush();await f.change({title:'Unsaved owner title'});
 const photo={id:'local-photo',file:new Blob(['synthetic photo']),previewUrl:'blob:synthetic-photo',isPrimary:true};
 f.gallery.props.onChange([photo]);f.categories.props.onPendingChange(true);await f.flush();
 assert.equal(f.activity.props.blocked,true);assert.equal(f.activity.props.pendingChanges,true);
 const fields=f.fields.props.form,photos=f.gallery.props.photos;
 f.activity.props.onBusyChange(true);await f.flush();assert.equal(f.action.props.canSubmit,false);
 assert.equal(f.fields.props.form,fields);assert.equal(f.gallery.props.photos,photos);
 f.activity.props.onBusyChange(false);f.activity.props.onCheckRequired(true);await f.flush();
 f.activity.props.onCheckRequired(false);await f.flush();
 assert.equal(f.fields.props.form.title,'Unsaved owner title');assert.equal(f.gallery.props.photos[0],photo);
 assert.equal(f.activity.props.pendingChanges,true);assert.equal(f.adopted.length,0);
 assert.equal(f.requests.some(call=>call.action==='publish'),false);
});

for(const create of [true,false])test((create?'create':'edit')+': remounted expired recovery restores captured text and waits for deliberate place selection',async()=>{
 const h=harness({create});try{
  const command=h.seedLocationRecovery();await h.flush();assert.equal(h.action.props.view.phase,'editing');
  assert.equal(h.fields.props.disabled,false);assert.equal(h.fields.props.form.title,'Restored unfinished service');
  assert.equal(h.fields.props.form.description,'Retained unsaved description');assert.equal(h.fields.props.form.city,'Tartu');
  assert.equal(h.action.props.canSubmit,false);assert.equal(h.requests.filter(r=>r.action==='prepare-with-location').length,0);
  const retained=JSON.parse(h.storage.get(h.key));assert.equal(retained.locationRecovery,'editing');assert.deepEqual(retained.command,command);
 }finally{h.close()}
});

test('remounted unfinished request displays exact fields before revision and stays recoverable after safe revision',async()=>{
 const h=harness({create:true});try{
  const command=h.seedPending();await h.flush();assert.equal(h.fields.props.form.title,command.content.title);assert.equal(h.fields.props.form.currency,'USD');
  assert.equal(h.fields.props.disabled,true);assert.equal(h.recoveryIsBeforeFields,true);assert.equal(h.unloadBlocked,true);
  await h.revise();assert.equal(h.fields.props.disabled,false);assert.equal(h.fields.props.form.description,'Retained exact values');
  assert.equal(h.action.props.view.recoveryDraft,true);assert.equal(JSON.parse(h.storage.get(h.key)).draftRecovery,true);
  assert.equal(h.requests.filter(r=>r.action==='publish').length,0);assert.deepEqual(h.requests.map(r=>r.action),['status','cancel']);
  await h.clear();assert.equal(h.fields.props.form.title,'');assert.equal(h.fields.props.disabled,false);assert.equal(h.storage.has(h.key),false);
 }finally{h.close();}
});
for(const language of ['et','en'])test(language+': ten missing photos plus one replacement has an explicit counted publish choice, not a disabled hidden gate',async()=>{
 const h=harness({create:true,language});try{
  const command=h.seedPending('prepared','USD',10);await h.flush();await h.revise();await h.chooseLocation();
  assert.equal(h.gallery.props.photos.length,0);assert.deepEqual(plain(h.action.props.photoReview),{previous:10,count:0});
  h.gallery.props.onChange([{key:'replacement',file:new Blob(['replacement photo']),isPrimary:true}]);await h.flush();
  assert.equal(h.action.props.canSubmit,true);assert.deepEqual(plain(h.action.props.photoReview),{previous:10,count:1});
  h.confirm(false);const before=h.requests.length;await h.save();assert.equal(h.requests.length,before);
  assert.equal(JSON.parse(h.storage.get(h.key)).requestKey,command.requestKey);
  assert.match(h.confirmations.at(-1),language==='et'?/oli 10 fotot.*1 fotoga/:/had 10 photos.*1 photos/);
  h.confirm(true);await h.save();if(h.action.props.view.phase==='busy'){await h.action.props.session.inspect();await h.flush();}
  assert.equal(h.action.props.view.phase,'published');
  const prepared=h.requests.filter(r=>r.action==='prepare-with-location');assert.equal(prepared.length,1);
  assert.equal(prepared[0].body.gallery.length,1);assert.notEqual(prepared[0].body.requestKey,command.requestKey);
  assert.equal(h.requests.filter(r=>r.action==='publish').length,1);
 }finally{h.close();}
});
test('all ten verified cached photos restore to the editable gallery, preserving order and primary photo without a missing-file gate',async()=>{
 const h=harness({create:true});try{
  const command=h.seedPending('prepared','USD',10,true);await h.flush();await h.action.props.session.inspect();await h.flush();
  assert.equal(h.gallery.props.disabled,true);assert.equal(h.gallery.props.photos.length,10,'verified cached previews are already visible before resuming');
  await h.revise();
  assert.equal(h.gallery.props.photos.length,10);assert.equal(h.gallery.props.photos[9].isPrimary,true);
  assert.deepEqual(h.gallery.props.photos.map(photo=>photo.key),command.gallery.map(photo=>photo.clientFileId));
  assert.equal(h.action.props.photoReview,undefined);assert.equal(h.action.props.view.photoStorageUnavailable,false);
  await h.chooseLocation();assert.equal(h.action.props.canSubmit,true);
  await h.save();if(h.action.props.view.phase==='busy'){await h.action.props.session.inspect();await h.flush();}
  assert.equal(h.action.props.view.phase,'published');assert.equal(h.confirmations.length,0);
  assert.equal(h.requests.find(r=>r.action==='prepare-with-location').body.gallery.length,10);
 }finally{h.close();}
});
test('clear with a failed cancellation preserves pending values and can be retried',async()=>{
 const h=harness({create:true,cancelFails:true});try{
  h.seedPending();await h.flush();const old=h.storage.get(h.key);await h.clear();
  assert.equal(h.storage.get(h.key),old);assert.equal(h.fields.props.form.title,'Pending service');assert.equal(h.fields.props.disabled,true);
  await h.cancelRecovery();await h.clear();assert.equal(h.storage.has(h.key),false);assert.equal(h.fields.props.form.title,'');assert.equal(h.fields.props.disabled,false);
  assert.equal(h.requests.some(r=>r.action==='publish'||r.action.startsWith('prepare')),false);
 }finally{h.close();}
});
test('new-service currency is explicit, scoped and retained after completion; existing editing never changes default',async()=>{
 const currencyKey=`selqiro:v2:service-currency:1:${U}:${I}`;
 const h=harness({create:true,failedRead:true});try{
  h.storage.set(currencyKey,'SEK');await h.flush();assert.equal(h.fields.props.form.currency,'SEK');
  await h.currency('USD');assert.equal(h.storage.get(currencyKey),'USD');
  await h.change({priceType:'contact',title:'Currency service',category:'vehicle_machinery'});await h.save();
  assert.equal(h.row.content.currency,'USD');assert.equal(h.row.content.priceAmount,null);await h.next();assert.equal(h.fields.props.form.currency,'USD');
  const stale=h.fields.props.onCurrencyChange;await h.revoke();stale('GBP');await h.flush();assert.equal(h.storage.get(currencyKey),'USD');
 }finally{h.close();}
 const edit=harness();try{edit.storage.set(currencyKey,'SEK');await edit.flush();assert.equal(edit.fields.props.form.currency,'EUR');await edit.currency('GBP');assert.equal(edit.storage.get(currencyKey),'SEK');}finally{edit.close();}
});
test('restored currency wins over a remembered default and is not remembered without an explicit change',async()=>{
 const h=harness({create:true});try{
  const key=`selqiro:v2:service-currency:1:${U}:${I}`;h.storage.set(key,'SEK');h.seedPending('prepared','USD');await h.flush();
  assert.equal(h.fields.props.form.currency,'USD');await h.revise();assert.equal(h.fields.props.form.currency,'USD');assert.equal(h.storage.get(key),'SEK');
  await h.clear();assert.equal(h.fields.props.form.currency,'SEK');
 }finally{h.close();}
});

test('another tab retiring a confirmed create does not reopen its published values as a new form',async()=>{
 const h=harness({create:true});try{
  await h.flush();await h.change({title:'Already published',category:'vehicle_machinery'});await h.save();await h.foreignRetirement();
  assert.equal(h.action.props.view.phase,'published');assert.equal(h.fields,undefined);assert.equal(h.unloadBlocked,false);
  await h.next();assert.equal(h.fields.props.form.title,'');assert.equal(h.fields.props.disabled,false);assert.equal(h.requests.filter(r=>r.action==='publish').length,1);
 }finally{h.close();}
});
for(const choice of ['text','photo','location'])test('foreign completed create preserves this tab’s unrelated '+choice+' draft when continuing',async()=>{
 const h=harness({create:true});try{
  await h.flush();const photo={file:new Blob(['local draft photo']),key:'local-photo',isPrimary:true};
  if(choice==='text')await h.change({title:'My separate unfinished service'});
  if(choice==='photo'){h.gallery.props.onChange([photo]);await h.flush();}
  if(choice==='location')await h.chooseLocation();
  await h.foreignSave('Other tab completed service');assert.equal(h.action.props.view.phase,'published');assert.equal(h.action.props.separateDraft,true);
  assert.equal(h.fields,undefined);assert.equal(h.unloadBlocked,true);await h.next();assert.equal(h.fields.props.disabled,false);
  if(choice==='text')assert.equal(h.fields.props.form.title,'My separate unfinished service');
  if(choice==='photo')assert.equal(h.gallery.props.photos[0],photo);
  if(choice==='location')assert.equal(h.locality.props.draft.placeQuery,'Tartu');
  assert.equal(h.requests.some(r=>r.action==='publish'||r.action.startsWith('prepare')),false);
 }finally{h.close();}
});
test('clicking old Next reconciles a newer pending journal and exposes effective recovery controls',async()=>{
 const h=harness({create:true});try{
  await h.flush();await h.change({title:'Already published',category:'vehicle_machinery'});await h.save();
  const next=h.seedPending();await h.next();assert.equal(h.action.props.view.phase,'resume');assert.equal(h.action.props.view.intent.requestKey,next.requestKey);
  assert.equal(h.fields.props.form.title,'Pending service');assert.equal(h.fields.props.disabled,true);assert.equal(h.storage.has(h.key),true);
  const writes=h.requests.filter(r=>r.action==='cancel'||r.action==='publish'||r.action.startsWith('prepare'));assert.equal(writes.length,2);
 }finally{h.close();}
});

for(const cached of [false,true])test('clearing a restored service immediately retires recovery feedback with '+(cached?'ten cached photos':'ten missing photos'),async()=>{
 const h=harness({create:true});try{
  h.storage.set(`selqiro:v2:service-currency:1:${U}:${I}`,'SEK');
  h.seedPending('prepared','USD',10,cached);await h.flush();await h.action.props.session.inspect();await h.flush();await h.revise();
  assert.equal(h.action.props.view.recoveryDraft,true);assert.ok(h.clearButton);
  assert.equal(h.gallery.props.photos.length,cached?10:0);
  await h.clear();
  assert.equal(h.fields.props.form.title,'');assert.equal(h.fields.props.form.description,'');
  assert.equal(h.fields.props.form.currency,'SEK');assert.equal(h.fields.props.disabled,false);
  assert.equal(h.gallery.props.photos.length,0);assert.equal(h.storage.has(h.key),false);
  assert.equal(h.action.props.view.phase,'editing');assert.equal(h.action.props.view.intent,null);
  assert.equal(h.action.props.view.message,'');assert.deepEqual(plain(h.action.props.view.restoredPhotos),[]);
  assert.equal(h.action.props.view.photoStorageUnavailable,false);
  assert.equal(h.action.props.view.recoveryDraft,false,'clearing resets session recovery state without a page reload');
  assert.equal(h.clearButton,undefined);assert.equal(h.unsavedNotice,false);assert.equal(h.unloadBlocked,false);
  assert.equal(h.requests.some(r=>r.action==='publish'||r.action.startsWith('prepare')),false);
 }finally{h.close();}
});

test('clearing an expired location recovery immediately opens a clean form without stale recovery feedback',async()=>{
 const h=harness({create:true,profileDefault:profileSelection});try{
  h.seedLocationRecovery();await h.flush();assert.equal(h.action.props.view.recoveryDraft,true);
  assert.equal(h.fields.props.form.title,'Restored unfinished service');assert.ok(h.clearButton);
  await h.clear();
  assert.equal(h.fields.props.form.title,'');assert.equal(h.fields.props.form.description,'');
  assert.equal(h.locality.props.draft.placeQuery,'Paide');assert.equal(h.storage.has(h.key),false);
  assert.equal(h.action.props.view.intent,null);assert.equal(h.action.props.view.message,'');
  assert.equal(h.action.props.view.recoveryDraft,false,'clearing expired location recovery resets the same canonical view');
  assert.equal(h.clearButton,undefined);assert.equal(h.unsavedNotice,false);assert.equal(h.unloadBlocked,false);
  assert.equal(h.requests.some(r=>r.action==='publish'||r.action.startsWith('prepare')),false);
 }finally{h.close();}
});
test('new-service draft restores title, deliberately cleared currency and ten original photos before publish',async()=>{
 const first=harness({create:true,profileDefault:profileSelection});await first.flush();await first.change({title:'Draft before publish',category:'vehicle_machinery'});await first.currency('');
 const photos=Array.from({length:10},(_,n)=>({key:`dddddddd-dddd-4ddd-8ddd-${String(n+1).padStart(12,'0')}`,
 file:new File(['original '+n],`original-${n}.jpg`,{type:'image/jpeg',lastModified:1700000000000+n}),isPrimary:n===8}));
 first.gallery.props.onChange(photos);await first.flush();assert.equal(first.requests.length,0);assert.ok(first.draftNotice);
 const storage=first.storage,draftDb=first.draftDb;first.close();const next=harness({create:true,profileDefault:profileSelection,sharedStorage:storage,draftDb});
 await next.flush();assert.equal(next.fields.props.form.title,'Draft before publish');assert.equal(next.fields.props.form.currency,'');assert.equal(next.gallery.props.photos.length,10);
 assert.equal(next.gallery.props.photos[8].isPrimary,true);assert.equal(next.gallery.props.photos[9].file.name,'original-9.jpg');assert.equal(next.requests.length,0);next.close();
});
test('published create cache restores offline and exact next reset does not revive its original local draft',async()=>{
 const first=harness({create:true});await first.flush();await first.change({title:'Published draft',category:'vehicle_machinery'});await first.save();assert.equal(first.action.props.view.phase,'published');
 const storage=first.storage,draftDb=first.draftDb;first.close();const next=harness({create:true,sharedStorage:storage,draftDb});await next.flush();
 assert.equal(next.action.props.view.phase,'published');assert.equal(next.requests.length,0);assert.equal(next.action.props.separateDraft,false);await next.next();
 assert.equal(next.fields.props.form.title,'');assert.equal(next.storage.has(next.key),false);next.close();const again=harness({create:true,sharedStorage:storage,draftDb});await again.flush();
 assert.equal(again.fields.props.form.title,'');assert.equal(again.action.props.view.phase,'editing');assert.equal(again.requests.length,0);again.close();
});
test('a newer local draft survives restoration and cancellation of an older immutable service request',async()=>{
 const h=harness({create:true,failPublish:true});await h.flush();await h.change({title:'Old request',category:'vehicle_machinery'});await h.save();assert.equal(h.action.props.view.phase,'unknown');
 const oldJournal=JSON.parse(h.storage.get(h.key));const draftDb=h.draftDb,storage=h.storage;h.close();
 const record=[...draftDb.records.values()][0];record.draft.contentRevision='eeeeeeee-eeee-4eee-8eee-000000000001';const fields=JSON.parse(record.draft.fields);fields.form.title='Newer separate draft';record.draft.fields=JSON.stringify(fields);
 const next=harness({create:true,sharedStorage:storage,draftDb});
 // The fixture's remote outcome map is new after remount; retain a valid old request for cancellation.
 next.seedPending('prepared','EUR',0,false);const newKey=JSON.parse(storage.get(next.key)).requestKey;
 const old={...oldJournal,requestKey:newKey,command:{...oldJournal.command,requestKey:newKey}};old.attemptId=JSON.parse(storage.get(next.key)).attemptId;storage.set(next.key,JSON.stringify(old));
 await next.flush();await next.revise();assert.equal(next.action.props.view.phase,'editing');assert.equal(next.fields.props.form.title,'Newer separate draft');
 assert.notEqual(next.action.props.view.editorBinding.contentRevision,record.draft.contentRevision);next.close();
});
test('clearing an exact submitted draft after selected-location recovery retires its reselected revision',async()=>{
 const h=harness({create:true,profileDefault:profileSelection,failPublish:true});try{
  await h.flush();await h.change({title:'Selected location draft',category:'vehicle_machinery'});await h.save();assert.equal(h.action.props.view.phase,'unknown');
  const submitted=JSON.parse(h.storage.get(h.key)).editorBinding;await h.revise();assert.equal(h.action.props.view.phase,'editing');
  assert.equal(h.fields.props.form.title,'Selected location draft');assert.equal(h.locality.props.draft.mode,'editing');
  assert.deepEqual(JSON.parse(h.storage.get(h.key)).editorBinding,submitted);
  await h.clear();assert.equal(h.fields.props.form.title,'');assert.equal(h.gallery.props.photos.length,0);assert.equal(h.storage.has(h.key),false);
  assert.equal(h.locality.props.draft.placeQuery,'Paide');assert.equal(h.requests.filter(r=>r.action==='publish').length,1);
 }finally{h.close();}
});
test('real service form warms ten selected originals without publishing and reuses their preparations on explicit submit',async()=>{
 const h=harness({create:true,profileDefault:profileSelection});try{
  await h.flush();await h.change({title:'Ten locally prepared photos',category:'vehicle_machinery'});
  const originals=Array.from({length:10},(_,i)=>({key:`dddddddd-dddd-4ddd-8ddd-${String(i+1).padStart(12,'0')}`,
   file:new Blob(['original '+i]),isPrimary:i===4}));
  h.gallery.props.onChange(originals);await h.flush();
  assert.equal(h.preparedPhotos.length,10);assert.equal(h.requests.length,0);assert.equal(h.storage.has(h.key),false);
  assert.equal(h.action.props.timing,null,'warming photos is not an explicit publication measurement');
  const draft=[...h.draftDb.records.values()].find(record=>record.draft?.photos.length===10).draft;
  for(let i=0;i<10;i++)assert.equal(await draft.photos[i].bytes.text(),await originals[i].file.text());
  await h.change({description:'Typing continues while photos are already prepared'});assert.equal(h.preparedPhotos.length,10);
  h.action.props.onSubmit();await h.action.props.session.inspect();await h.flush();
  assert.equal(h.action.props.view.phase,'published');assert.equal(h.preparedPhotos.length,10);
  const timing=h.action.props.timing;assert.equal(timing?.outcome,'published');assert.equal(timing.photos.uploaded,10);
  assert.equal(timing.client.find(metric=>metric.stage==='upload').count,10);
  assert.equal(timing.client.find(metric=>metric.stage==='image_verify').count,10);
  for(const value of h.storage.values())assert.ok(!value.includes('selqiro-service-publication-timing-v1'),'timing is not persisted in the publication journal or preferences');
  await h.action.props.session.inspect({automatic:true});await h.flush();assert.deepEqual(h.action.props.timing,timing,'background reads retain the explicit completed report');
  const prepared=h.requests.find(request=>request.action==='prepare-with-location');
  assert.deepEqual(prepared.body.gallery.map(photo=>photo.isPrimary),originals.map(photo=>photo.isPrimary));
  await h.next();assert.equal(h.gallery.props.photos.length,0);assert.equal(h.fields.props.form.title,'');
  assert.equal(h.action.props.timing,null);
  assert.equal(h.preparedPhotos.length,10);assert.equal(h.storage.has(h.key),false);
 }finally{h.close();}
});
