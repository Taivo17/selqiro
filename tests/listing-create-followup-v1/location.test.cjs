'use strict';
// Actual hook, draft, currency and publication-session source. Deterministic
// useEffect/cleanup scheduler; no React runtime, DOM, browser or network proof.
const {test,after}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
const crypto=require('node:crypto'),root=path.resolve(__dirname,'../..');
const inputs=new Map(),proof={kind:'ordinary-listing-location-followup-v1',actualReactRuntime:false,
 actualDOM:false,network:false,cases:[],boundary:'Actual location hook/effect bodies, draft-entry lifecycle, currency hook/preference and ordinary publication session. A deterministic useEffect scheduler deliberately exposes intermediate renders; journal, actor and transport are synthetic.'};
const id=n=>`71000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const U=id(1),A=id(2),B=id(3),STAMP='2026-12-05T17:00:00.000000Z';
const actor=identityId=>({userId:U,identityId}),copy=v=>structuredClone(v);
const later=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return{promise,resolve,reject};};
const tick=async()=>{await Promise.resolve();await Promise.resolve();await new Promise(r=>setImmediate(r));};
const suggestion=(place='Paide')=>({location:{country_code:'EE',country_name:'Eesti',place_name:place,region_name:'Järvamaa',latitude:58.886,longitude:25.557,
 precision:'locality',source:'geoapify',source_id:'synthetic-'+place,source_kind:'city'},proof:'synthetic.'+place,expires_at:Math.floor(Date.now()/1000)+1800});
function loader(effect,readDefault){
 const cache=new Map();
 function load(name){
  const file=path.resolve(root,name),relative=path.relative(root,file).split(path.sep).join('/');
  if(relative==='src/shared/location/offerLocationClient.ts')return{readOfferLocationDefault:readDefault};
  if(cache.has(file))return cache.get(file).exports;
  const module={exports:{}};cache.set(file,module);
  const baseline=process.env.SELQIRO_LOCATION_FOLLOWUP_BASELINE;
  const baselineFile=baseline&&['useOrdinaryListingLocation.ts','listingCreateDrafts.ts'].includes(path.basename(file))?path.join(baseline,path.basename(file)):file;
  const bytes=fs.readFileSync(baselineFile),sha=crypto.createHash('sha256').update(bytes).digest('hex');
  if(inputs.has(relative))assert.equal(inputs.get(relative),sha);inputs.set(relative,sha);
  if(file.endsWith('.json')){module.exports=JSON.parse(bytes);return module.exports;}
  const local=name=>{
   if(name==='react')return{useEffect:effect};
   if(!name.startsWith('.'))return require(name);
   const p=path.resolve(path.dirname(file),name);return load(fs.existsSync(p)?p:fs.existsSync(p+'.ts')?p+'.ts':p+'.tsx');
  };
  const output=ts.transpileModule(bytes.toString(),{fileName:file,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText;
  vm.runInThisContext('(function(module,exports,require){'+output+'\n})',{filename:file})(module,module.exports,local);
  return module.exports;
 }
 return load;
}
class Effects {
 constructor(){this.slots=[];this.pending=[];this.active=false;this.running=false;}
 useEffect=(setup,deps)=>{
  const index=this.cursor++,old=this.slots[index];
  if(old&&deps.length===old.deps.length&&deps.every((v,i)=>Object.is(v,old.deps[i])))return;
  const slot={deps,cleanup:null};this.slots[index]=slot;this.pending.push({index,old,slot,setup});
 };
 render=()=>{
  if(!this.active)return;this.cursor=0;this.body();
  if(this.running)return;this.running=true;
  try{while(this.pending.length){const {index,old,slot,setup}=this.pending.shift();old?.cleanup?.();
   if(this.slots[index]!==slot)continue;const cleanup=setup();
   if(this.slots[index]===slot)slot.cleanup=cleanup;else cleanup?.();
  }}finally{this.running=false;}
 };
 mount(body){this.body=body;this.active=true;this.render();}
 close(){this.active=false;for(const slot of this.slots)slot.cleanup?.();this.slots=[];}
}
function fixture(options={}){
 const effects=new Effects(),calls=[],rejections=[],memory=new Map();let currencyReads=0;
 const load=loader(effects.useEffect,(expected,kind,signal)=>{
  const row={actor:copy(expected),kind,signal};calls.push(row);
  return options.readDefault?options.readDefault(row,calls.length):Promise.resolve(suggestion());
 });
 const {ListingCreateDrafts}=load('src/features/listing-create/model/listingCreateDrafts.ts');
 const {OrdinaryPublicationSession}=load('src/features/listing-create/model/ordinaryPublicationSession.ts');
 const location=load('src/entities/location/model/offerLocation.ts');
 const fields=load('src/features/listing-create/model/ordinaryListingFields.ts');
 const {buildOrdinaryListingInput}=load('src/features/listing-create/model/ordinaryListingInput.ts');
 const {useOrdinaryListingLocation}=load('src/features/listing-create/model/useOrdinaryListingLocation.ts');
 const {useOrdinaryListingCurrency}=load('src/features/listing-create/model/useOrdinaryListingCurrency.ts');
 const preference=load('src/features/listing-create/model/listingCurrencyPreference.ts');
 const f={calls,rejections,load,location,fields,effects,journal:options.journal?copy(options.journal):null,requests:[],writes:[],clears:0,sequence:0,
  remote:options.remote?copy(options.remote):null,published:false,currentActor:actor(A),ordinary:true};
 const storage={getItem:k=>{currencyReads++;return memory.get(k)??null;},setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)};
 f.previousWindow=Object.getOwnPropertyDescriptor(global,'window');Object.defineProperty(global,'window',{value:{localStorage:storage},configurable:true,writable:true});
 preference.rememberListingCurrency(actor(A),'EUR',storage);
 const api={actor:async()=>actor(A),create:async()=>assert.fail('no horse write'),update:async()=>assert.fail('no horse write')};
 f.drafts=new ListingCreateDrafts(U,api);f.entry=f.drafts.forActor(actor(A));
 const receipt=()=>({schema_version:1,attempt_id:f.remote.attempt_id,request_key:f.remote.request_key,
  actor_user_id:U,identity_id:A,listing_id:'5001',state:'published',published_at:STAMP,content_deleted:false,files_remaining:0});
 const deps={actor:actor(A),projectOrigin:'https://abcdefghijklmnopqrst.supabase.co',
  readJournal:()=>copy(f.journal),writeJournal:j=>{f.journal=copy(j);f.writes.push(copy(j));},clearJournal:()=>{f.journal=null;f.clears++;},
  withLock:async work=>work(),uuid:()=>id(100+(++f.sequence)),digest:async()=>assert.fail('no image digest'),putPart:async()=>assert.fail('no image upload'),
  request:async(action,body)=>{
   f.requests.push({action,body:copy(body)});
   if(options.request){const override=await options.request(action,body,f);if(override!==undefined)return override;}
   if(action==='prepare-with-terms'){
    f.remote={schema_version:2,attempt_id:id(90),request_key:body.requestKey,actor_user_id:U,identity_id:A,state:'open',
     created_at:STAMP,expires_at:'2026-12-12T17:00:00.000000Z',payload:{version:1,...copy(body.listing)},terms:copy(body.terms),slots:[]};return copy(f.remote);
   }
   if(action==='publish'){f.published=true;return{...receipt(),replayed:false};}
   if(action==='status')return{schema_version:3,snapshot:copy(f.remote),receipt:f.published?receipt():null,intent_closed:false};
   if(action==='cancel')return{schema_version:3,snapshot:f.remote?{...copy(f.remote),state:'cancelled',payload:null}:null,receipt:null,intent_closed:true};
   throw Error('unexpected '+action);
  }};
 f.session=new OrdinaryPublicationSession(deps);
 f.publication={enabled:true,contextReady:options.contextReady??true,view:f.session.view,session:{current:f.session},epoch:{current:0},
  canAct:expected=>!!f.currentActor&&f.currentActor.userId===expected.userId&&f.currentActor.identityId===expected.identityId,
  ownsForm:expected=>f.currentActor?.identityId===expected.identityId,rejectContext:expected=>rejections.push(copy(expected))};
 let entryUnsubscribe=f.entry.subscribe(effects.render),sessionUnsubscribe=f.session.subscribe(v=>{f.publication.view=v;effects.render();});
 f.mount=()=>effects.mount(()=>{
  useOrdinaryListingLocation(f.entry,f.publication,f.ordinary);
  f.chooseCurrency=useOrdinaryListingCurrency(f.entry,f.publication,f.ordinary);
 });
 f.render=effects.render;
 f.publish=async()=>{
  const entry=f.entry,g=entry.getSnapshot().generation;
  entry.change(g,'title',{value:'Synthetic ordinary listing',source:'manual'});entry.change(g,'description',{value:'Ordinary listing location test',source:'manual'});
  entry.change(g,'ordinaryFields',v=>({...v,transactionKind:'sale',condition:'used',categoryPath:['vehicles','trucks_commercial','trucks'],amountInput:'125',currencyInput:'EUR'}));
  const draft=entry.getSnapshot().value,input=buildOrdinaryListingInput(draft.ordinaryFields,draft.title.value,draft.description.value);
  await f.session.start(input,[],fields.buildOrdinaryListingTerms(draft.ordinaryFields),entry.captureSubmission(),location.offerLocationCommand(draft.ordinaryLocation));
  return f.session.view;
 };
 f.switchActor=identity=>{
  f.publication.epoch.current++;sessionUnsubscribe();f.session.invalidate();entryUnsubscribe();
  f.currentActor=actor(identity);f.entry=f.drafts.forActor(f.currentActor);f.session=new OrdinaryPublicationSession({...deps,actor:f.currentActor});
  f.publication.session.current=f.session;entryUnsubscribe=f.entry.subscribe(effects.render);
  sessionUnsubscribe=f.session.subscribe(v=>{f.publication.view=v;effects.render();});effects.render();
 };
 f.close=()=>{effects.close();entryUnsubscribe();sessionUnsubscribe();f.drafts.close();f.session.invalidate();
  if(f.previousWindow)Object.defineProperty(global,'window',f.previousWindow);else delete global.window;};
 f.currencyReads=()=>currencyReads;
 return f;
}
const state=f=>f.entry.getSnapshot().value;
function scenario(name,run){test(name,async()=>{try{await run();proof.cases.push({name,status:'PASS'});}catch(e){proof.cases.push({name,status:'FAIL',error:e.message});throw e;}});}

for(const kind of ['wanted','free_transfer','rent'])scenario(`published sale -> intermediate published render -> new ${kind} keeps fresh profile default eligible`,async()=>{
 const next=later();const f=fixture({readDefault:(_row,n)=>n===1?Promise.resolve(suggestion()):next.promise});
 try{
  f.mount();await tick();assert.equal(state(f).ordinaryFields.city,'Paide');await f.publish();assert.equal(f.session.view.phase,'published');
  let intermediate;
  await f.session.reset(key=>{assert.equal(f.entry.finishOrdinary(key),true);intermediate={phase:f.publication.view.phase,initialized:state(f).ordinaryLocation.initialized,country:state(f).ordinaryFields.country};});
  assert.deepEqual(intermediate,{phase:'published',initialized:false,country:''});assert.equal(f.calls.length,2);
  assert.equal(state(f).ordinaryFields.currencyInput,'EUR');assert.equal(state(f).ordinaryFields.amountInput,'');
  f.entry.change(1,'ordinaryFields',v=>f.fields.selectOrdinaryTransactionKind(v,kind));
  next.resolve(suggestion('Tartu'));await tick();
  assert.equal(state(f).ordinaryFields.country,'Eesti');assert.equal(state(f).ordinaryFields.city,'Tartu');
  assert.equal(state(f).ordinaryFields.transactionKind,kind);assert.equal(state(f).ordinaryLocation.mode,'select');
  assert.equal(state(f).ordinaryFields.currencyInput,kind==='free_transfer'?'':'EUR');assert.equal(f.requests.filter(r=>r.action==='prepare-with-terms').length,1);
 }finally{next.resolve(null);f.close();}
});
scenario('non-editing phases wait without consuming an untouched draft default',async()=>{
 const f=fixture();try{
  for(const phase of ['busy','resume','needs_files','unknown','needs_attention','published','closed']){
   f.session.view={...f.session.view,phase};f.publication.view=f.session.view;if(!f.effects.active)f.mount();else f.render();
   assert.equal(state(f).ordinaryLocation.initialized,false);assert.equal(f.calls.length,0);
  }
  f.session.view={...f.session.view,phase:'editing'};f.publication.view=f.session.view;f.render();await tick();
  assert.equal(state(f).ordinaryFields.city,'Paide');assert.equal(f.calls.length,1);
 }finally{f.close();}
});
for(const choose of ['point','country','place','clear'])scenario(`manual ${choose} wins over a late profile default`,async()=>{
 const held=later(),f=fixture({readDefault:()=>held.promise});try{
  f.mount();const before=state(f).ordinaryLocation;
  const selected=choose==='point'?f.location.selectOfferLocation(before,suggestion('Tartu')):
   choose==='country'?f.location.changeOfferLocationCountry(before,'Soome','FI'):
   choose==='place'?f.location.changeOfferLocationPlace(before,'Pärnu'):f.location.clearOfferLocation(before);
  f.entry.changeOrdinaryLocation(0,selected);held.resolve(suggestion());await tick();
  assert.equal(state(f).ordinaryLocation,selected);assert.equal(f.calls[0].signal.aborted,true);
 }finally{held.resolve(null);f.close();}
});
scenario('late default and suppression cannot change a submitted value even before effect cleanup',async()=>{
 const held=later(),f=fixture({readDefault:()=>held.promise});try{
  f.mount();f.effects.close();f.entry.captureSubmission()(id(50));const submitted=state(f);
  f.entry.prefillOrdinaryLocation(0,suggestion());f.entry.suppressOrdinaryLocationPrefill(0);held.resolve(suggestion());await tick();
  assert.equal(state(f),submitted);assert.equal(state(f).ordinaryLocation.initialized,false);
 }finally{held.resolve(null);f.close();}
});
scenario('submitted request appearing while the view is editing retires an in-flight default',async()=>{
 const held=later(),f=fixture({readDefault:()=>held.promise});try{
  f.mount();f.entry.captureSubmission()(id(50));const submitted=state(f);assert.equal(f.calls[0].signal.aborted,true);
  held.resolve(suggestion());await tick();assert.equal(state(f),submitted);assert.equal(f.calls.length,1);
 }finally{held.resolve(null);f.close();}
});
scenario('session entering busy without a rendered phase change rejects its late default',async()=>{
 const held=later(),f=fixture({readDefault:()=>held.promise});try{
  f.mount();f.session.view={...f.session.view,phase:'busy'};held.resolve(suggestion());await tick();
  assert.equal(state(f).ordinaryLocation.initialized,false);assert.equal(state(f).ordinaryFields.country,'');
 }finally{held.resolve(null);f.close();}
});
scenario('a replaced session cannot apply the previous session default or context failure',async()=>{
 for(const rejected of [false,true]){
  const held=later(),f=fixture({readDefault:()=>held.promise});try{
   f.mount();f.publication.session.current=null;
   if(rejected)held.reject(new f.location.OfferLocationError('forbidden'));else held.resolve(suggestion());await tick();
   assert.equal(state(f).ordinaryLocation.initialized,false);assert.deepEqual(f.rejections,[]);
  }finally{held.resolve(null);f.close();}
 }
});
scenario('A -> B -> A cannot adopt either earlier actor response',async()=>{
 const held=[later(),later(),later()],f=fixture({readDefault:(_row,n)=>held[n-1].promise});try{
  f.mount();const a=f.entry;f.switchActor(B);const b=f.entry;f.switchActor(A);assert.equal(f.entry,a);
  held[0].resolve(suggestion('OldA'));held[1].resolve(suggestion('OldB'));await tick();
  assert.equal(a.getSnapshot().value.ordinaryLocation.initialized,false);assert.equal(b.getSnapshot().value.ordinaryLocation.initialized,false);
  held[2].resolve(suggestion('CurrentA'));await tick();assert.equal(state(f).ordinaryFields.city,'CurrentA');
  assert.deepEqual(f.calls.map(r=>r.actor.identityId),[A,B,A]);assert.equal(f.calls[0].signal.aborted,true);assert.equal(f.calls[1].signal.aborted,true);
 }finally{held.forEach(p=>p.resolve(null));f.close();}
});
scenario('closed account and obsolete draft generation reject late defaults and auth errors',async()=>{
 for(const close of [false,true]){
  const held=later(),next=later(),f=fixture({readDefault:(_row,n)=>n===1?held.promise:next.promise});try{
   f.mount();const entry=f.entry;if(close){f.publication.epoch.current++;f.currentActor=null;entry.close();}
   else{entry.captureSubmission()(id(50));entry.finishOrdinary(id(50));}
   held.reject(new f.location.OfferLocationError('authChanged'));await tick();
   assert.equal(entry.getSnapshot().value.ordinaryFields.country,'');assert.deepEqual(f.rejections,[]);
  }finally{held.resolve(null);next.resolve(null);f.close();}
 }
});
scenario('current actor rejection is reported while ordinary default absence remains a deliberate empty choice',async()=>{
 for(const outcome of ['none','unavailable','forbidden']){
  const held=later(),f=fixture({readDefault:()=>held.promise});try{
   f.mount();
   if(outcome==='none')held.resolve(null);
   else held.reject(outcome==='forbidden'?new f.location.OfferLocationError('forbidden'):new Error('unavailable'));
   await tick();
   assert.equal(state(f).ordinaryLocation.initialized,outcome!=='forbidden');
   assert.equal(state(f).ordinaryFields.country,'');assert.deepEqual(f.rejections,outcome==='forbidden'?[actor(A)]:[]);
   f.render();assert.equal(f.calls.length,1);
  }finally{held.resolve(null);f.close();}
 }
});
scenario('restored rejected location is retained instead of requesting the current profile default',async()=>{
 const selected=suggestion('SavedPlace'),journal={version:2,requestKey:id(50),dispatched:[],locationCommand:{action:'select',selection:selected},prepareRejected:'offer_location_expired'};
 const f=fixture({journal});try{await f.session.inspect();f.mount();await tick();assert.equal(state(f).ordinaryFields.city,'SavedPlace');assert.equal(f.calls.length,0);assert.deepEqual(f.journal,journal);assert.equal(f.writes.length,0);}finally{f.close();}
});
for(const action of ['keep','clear'])scenario(`restored rejected ${action} never invents a profile point`,async()=>{
 const journal={version:2,requestKey:id(50),dispatched:[],locationCommand:{action},prepareRejected:'offer_location_expired'};
 const f=fixture({journal});try{await f.session.inspect();f.mount();await tick();assert.equal(state(f).ordinaryLocation.initialized,true);assert.equal(state(f).ordinaryLocation.selection,null);assert.equal(f.calls.length,0);assert.deepEqual(f.journal,journal);}finally{f.close();}
});
scenario('malformed recovery evidence stops automatic prefill without removing its journal',async()=>{
 const journal={version:2,requestKey:'invalid',dispatched:[],locationCommand:{action:'keep'},prepareRejected:'offer_location_expired'};
 const f=fixture({journal});try{f.mount();await tick();assert.equal(state(f).ordinaryLocation.initialized,true);assert.equal(f.calls.length,0);assert.deepEqual(f.journal,journal);assert.equal(f.clears,0);}finally{f.close();}
});
scenario('restored terminal attempt leaves no draft owner but next listing receives its own default',async()=>{
 const f=fixture();try{
  f.entry.prefillOrdinaryLocation(0,suggestion('SavedPlace'));await f.publish();const retainedJournal=copy(f.journal);
  f.drafts.close();const Drafts=f.load('src/features/listing-create/model/listingCreateDrafts.ts').ListingCreateDrafts;
  const entry=new Drafts(U,{actor:async()=>actor(A),create:async()=>assert.fail(),update:async()=>assert.fail()}).forActor(actor(A));
  f.entry=entry;const stop=entry.subscribe(f.render);f.mount();assert.equal(f.calls.length,0);assert.equal(entry.getSnapshot().submittedRequestKey,null);
  assert.deepEqual(f.journal,retainedJournal);await f.session.reset(key=>assert.equal(entry.finishOrdinary(key),false));await tick();
  assert.equal(entry.getSnapshot().value.ordinaryFields.city,'Paide');assert.equal(entry.getSnapshot().generation,0);assert.equal(f.calls.length,1);stop();entry.close();
 }finally{f.close();}
});
scenario('restored open attempt and its payload are unchanged while defaults wait',async()=>{
 const f=fixture({request:action=>{if(action==='publish')throw Error('offline');}});try{
  f.entry.prefillOrdinaryLocation(0,suggestion('SavedPlace'));await f.publish();const original=copy(f.journal),payload=copy(f.remote.payload);
  await f.session.inspect();assert.equal(f.session.view.phase,'resume');f.mount();await tick();
  assert.equal(f.calls.length,0);assert.deepEqual(f.journal,original);assert.deepEqual(f.remote.payload,payload);assert.equal(f.clears,0);
 }finally{f.close();}
});
scenario('missing session, unready actor and horse forms do not consume ordinary defaults',async()=>{
 const f=fixture({contextReady:false});try{
  f.mount();assert.equal(f.calls.length,0);f.publication.contextReady=true;f.ordinary=false;f.render();assert.equal(f.calls.length,0);
  f.ordinary=true;f.publication.session.current=null;f.render();assert.equal(f.calls.length,0);assert.equal(state(f).ordinaryLocation.initialized,false);
 }finally{f.close();}
});
after(()=>{
 proof.passed=proof.cases.filter(c=>c.status==='PASS').length;proof.failed=proof.cases.filter(c=>c.status==='FAIL').length;
 proof.inputs=[...inputs].sort().map(([path,sha256])=>({path,sha256}));
 proof.testFileSha256=crypto.createHash('sha256').update(fs.readFileSync(__filename)).digest('hex');
 proof.baselineSubstitution=!!process.env.SELQIRO_LOCATION_FOLLOWUP_BASELINE;
 if(process.env.SELQIRO_LOCATION_FOLLOWUP_PROOF)fs.writeFileSync(process.env.SELQIRO_LOCATION_FOLLOWUP_PROOF,JSON.stringify(proof,null,2)+'\n');
});
