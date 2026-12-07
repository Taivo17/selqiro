'use strict';
// Actual form/location/draft/editor hooks with a deterministic React lifecycle.
// No native browser, IndexedDB, account, network or database execution is claimed.
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
const {loader,U,I,J,P,job:publicJob,deferred}=require('./helpers/jobs-public-loader.cjs');
const root=path.resolve(__dirname,'..'),F='src/features/jobs/',actor={userId:U,identityId:I};
const dataLoad=loader({'src/shared/supabase/browserClient.ts':{supabaseBrowserClient:{}}});
const shared=dataLoad('src/shared/drafts/editableDraftStore.ts');
const {captureJobEditableDraft}=dataLoad(F+'model/jobEditableDraft.ts');
const {emptyJobForm}=dataLoad(F+'model/jobForm.ts');
const locationModel=dataLoad('src/entities/location/model/offerLocation.ts');
const binding={draftId:U,contentRevision:I};
const location=locationModel.clearOfferLocation(locationModel.newOfferLocationDraft());
const editable={form:{...emptyJobForm(true),title:'Restored title',salaryMin:'12,',salaryCurrency:'USD',salaryPeriod:'task'},location};
const policy={documentId:P,version:'v1',contentHash:'a'.repeat(64),title:'Terms',body:'Original terms',locale:'en'};
const walk=node=>Array.isArray(node)?node.flatMap(walk):node&&typeof node==='object'?[node,...walk(node.props?.children)]:[];
const text=node=>Array.isArray(node)?node.map(text).join(' '):node&&typeof node==='object'?text(node.props?.children):typeof node==='string'?node:'';
const tick=()=>new Promise(setImmediate);
function harness(entry,{props,overrides={},storage={}}={}){
 const cells=[],cache=new Map(),events=new Map(),documents=new Map(),memory=new Map(Object.entries(storage));
 let cursor=0,effects=[],dirty=true,tree,serial=0;
 const react={
  useRef(initial){const i=cursor++;if(!cells[i])cells[i]={current:initial};return cells[i];},
  useState(initial){const i=cursor++;if(!cells[i])cells[i]={value:typeof initial==='function'?initial():initial};const c=cells[i];return[c.value,next=>{const value=typeof next==='function'?next(c.value):next;if(!Object.is(value,c.value)){c.value=value;dirty=true;}}];},
  useEffect(effect,deps){const i=cursor++,old=cells[i];if(!old||!deps||deps.some((v,n)=>!Object.is(v,old.deps?.[n])))effects.push(()=>{old?.cleanup?.();cells[i]={deps,effect,cleanup:effect()};});},
  useSyncExternalStore(subscribe,getSnapshot){react.useEffect(()=>subscribe(()=>{dirty=true;}),[subscribe]);return getSnapshot();},
 };
 const window={addEventListener:(k,fn)=>events.set(k,fn),removeEventListener:k=>events.delete(k),confirm:()=>true};
 const document={visibilityState:'visible',addEventListener:(k,fn)=>documents.set(k,fn),removeEventListener:k=>documents.delete(k)};
 const localStorage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)};
 function load(name){const file=path.resolve(root,name),relative=path.relative(root,file).split(path.sep).join('/');
  if(Object.hasOwn(overrides,relative))return overrides[relative];
  if(relative==='src/shared/i18n/V2LanguageProvider.tsx')return{useV2Translation:catalog=>({t:key=>catalog.en[key],language:'en'})};
  if(cache.has(file))return cache.get(file).exports;
  const module={exports:{}};cache.set(file,module);
  const output=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file,compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText;
  function local(name){
   if(name==='react')return react;if(name==='react/jsx-runtime')return{jsx:(type,props,key)=>({type,props,key}),jsxs:(type,props,key)=>({type,props,key})};
   if(name==='next/link')return{__esModule:true,default:'a'};
   assert.ok(name.startsWith('.'),'unexpected dependency '+name);const resolved=path.resolve(path.dirname(file),name);
   return load(fs.existsSync(resolved)?resolved:fs.existsSync(resolved+'.ts')?resolved+'.ts':resolved+'.tsx');
  }
  vm.runInThisContext('(function(module,exports,require,window,document,localStorage,sessionStorage,crypto){'+output+'\n})',{filename:file})
   (module,module.exports,local,window,document,localStorage,localStorage,{randomUUID:()=>`aaaaaaaa-aaaa-4aaa-8aaa-${String(++serial).padStart(12,'0')}`});
  return module.exports;
 }
 const module=load(entry),render=()=>{let cycles=0;while(dirty){assert.ok(++cycles<40,'render settles');cursor=0;effects=[];dirty=false;
  tree=module.default?module.default(props):module.useJobEditor(props);effects.forEach(fn=>fn());}return tree;};
 return{load,events,documents,document,async flush(){for(let i=0;i<8;i++){render();await tick();}render();},get tree(){return tree;},
  nodes:()=>walk(tree),rerender(next=props){props=next;dirty=true;render();},replay(){for(const c of cells)if(c.effect)c.cleanup?.();for(const c of cells)if(c.effect)c.cleanup=c.effect();dirty=true;},
  close(){for(const c of cells)c.cleanup?.();},storage:memory};
}
function formFixture({record=null,readGate=null}={}){
 let current=record,allowed=true,writes=0,defaults=0;const state={phase:'editing',job:null,pending:null,message:null,completion:0};
 const session={getActor:()=>actor,isCreate:()=>true,hasRecovery:()=>!!state.pending,getEditorBinding:()=>undefined,canUseDraft:()=>allowed,
  canStoreCreateDraft:()=>allowed&&state.phase==='editing'&&!state.job,canPrefillLocation:()=>allowed&&!state.pending&&!state.job,
  canEditContent:()=>allowed&&state.phase==='editing',canRememberCurrency:()=>true};
 const store={async read(){if(readGate)await readGate.promise;return current;},async compareAndWrite(revision,draft){
  assert.equal(revision,current?.revision??null);current={revision:'ffffffff-ffff-4fff-8fff-ffffffffffff',savedAt:1,draft};writes++;return current;}};
 const overrides={
  'src/shared/drafts/editableDraftStore.ts':{...shared,createEditableDraftStore:(pair,opts)=>{assert.deepEqual(pair,actor);assert.equal(opts.namespace,'job-create');return store;}},
  'src/shared/currency/offerCurrencyPreference.ts':{readOfferCurrencyPreference:()=> 'EUR',rememberOfferCurrency(){}},
  'src/shared/location/offerLocationClient.ts':{readOfferLocationDefault:async()=>{defaults++;return null;}},
  [F+'model/useJobCategories.ts']:{useJobCategories:()=>({items:[],loading:false,error:false,reload(){}})},
  [F+'components/JobFields.tsx']:{__esModule:true,default:'job-fields'},[F+'components/JobActionFeedback.tsx']:{__esModule:true,default:'job-feedback'},
  [F+'components/JobActivityActions.tsx']:{__esModule:true,default:'job-activity'},'src/shared/location/OfferLocationFields.tsx':{__esModule:true,default:'offer-location'},
 };
 const props={session,view:state,enabled:true,policies:[policy],reloadPolicies(){},defaultTask:true};
 const h=harness(F+'components/JobEditorForm.tsx',{props,overrides});
 return{h,props,session,state,fields:()=>h.nodes().find(n=>n.type==='job-fields'),get current(){return current;},get writes(){return writes;},get defaults(){return defaults;},setAllowed:v=>{allowed=v;}};
}
test('form hydration finishes before currency/location defaults and preserves partial raw pay',async()=>{
 const gate=deferred(),f=formFixture({record:{revision:P,savedAt:1,draft:captureJobEditableDraft(editable,binding)},readGate:gate});
 await f.h.flush();assert.equal(f.fields().props.disabled,true);assert.equal(f.defaults,0);assert.equal(f.writes,0);
 gate.resolve();await f.h.flush();assert.equal(f.fields().props.form.title,'Restored title');assert.equal(f.fields().props.form.salaryMin,'12,');
 assert.equal(f.fields().props.form.salaryCurrency,'USD');assert.equal(f.defaults,0);assert.equal(f.fields().props.disabled,false);
 assert.match(text(f.h.tree),/Draft saved on this device/);f.h.close();
});
test('fresh task/currency defaults survive effect replay and pagehide flushes the latest edit',async()=>{
 const f=formFixture();await f.h.flush();f.h.replay();await f.h.flush();
 assert.equal(f.fields().props.form.employmentType,'task');assert.equal(f.fields().props.form.salaryCurrency,'EUR');
 f.fields().props.change('title','Last typed value');await f.h.flush();f.h.events.get('pagehide')();await f.h.flush();
 assert.equal(JSON.parse(f.current.draft.fields).form.title,'Last typed value');assert.match(text(f.h.tree),/Draft saved on this device/);
 f.h.close();assert.equal(f.h.events.size,0);
});
test('identity invalidation makes stale field handlers unable to mutate or save the previous form',async()=>{
 const f=formFixture();await f.h.flush();const stale=f.fields().props.change;f.setAllowed(false);stale('title','Forbidden old actor');await f.h.flush();
 assert.notEqual(f.fields().props.form.title,'Forbidden old actor');f.h.events.get('pagehide')();await f.h.flush();assert.equal(f.writes,0);f.h.close();
});
test('published result view exposes Next without edit/status controls and distinguishes historical confirmation',async()=>{
 const f=formFixture();f.state.phase='published';f.state.job={job_id:J,status:'published',content:publicJob().content};f.state.message='publicationRecorded';
 f.session.next=async()=>false;await f.h.flush();assert.equal(f.fields(),undefined);assert.equal(f.h.nodes().some(n=>n.type==='job-activity'),false);
 assert.ok(f.h.nodes().some(n=>n.type==='button'&&text(n)==='Add the next job'));assert.match(text(f.h.tree),/Publishing this job was confirmed/);f.h.close();
});
test('cached publication remains visible after identity validation when an ancillary policies read fails; Next rechecks policies',async()=>{
 const abort=new AbortController(),a={expectedUserId:U,expectedIdentityId:I,accessToken:'fixture',signal:abort.signal};
 const context={actor:a,anonymous:false,loading:false,error:null,isCurrent:value=>value===context.actor&&!value.signal.aborted,refresh(){}};
 const saveKey='55555555-5555-4555-8555-555555555555',T='2026-12-06T15:00:00Z';
 const job={schema_version:1,content_type:'job',actor_user_id:U,identity_id:I,job_id:J,edit_revision:'2',status:'published',content:publicJob().content,
  created_at:T,updated_at:T,published_at:T,active_until:'2027-01-06T15:00:00Z',last_confirmed_at:T};
 const intent={actor,requestKey:saveKey,operation:'publish',input:{job_id:J,expected_revision:'1',policy_snapshot:[{documentId:P,version:'v1',contentHash:'a'.repeat(64),accepted:true}]}};
 const confirmed={version:3,actor,scope:'new',jobId:J,intent,publishNext:null,confirmedPublication:{schema_version:1,actor_user_id:U,identity_id:I,request_key:saveKey,operation:'publish',job,changed:true}};
 let policies=0,owner=0;
 const h=harness(F+'model/useJobEditor.ts',{props:'new',storage:{[`selqiro:job-action:v1:${U}:${I}:new`]:JSON.stringify(confirmed)},overrides:{
  'src/features/listing-conversation/model/useConversationActor.ts':{useConversationActor:()=>context},
  'src/entities/identity/api/getActiveIdentity.ts':{getActiveIdentity:async()=>({id:I,type:'business'})},
  'src/entities/job/api/jobClient.ts':{jobClient:{},getJobPolicies:async()=>{policies++;throw Error('policy read unavailable');},getOwnerJobWithLocation:async()=>{owner++;throw Error('must not read owner');}},
 }});
 await h.flush();assert.equal(h.tree.ready,true);assert.equal(h.tree.error,false);assert.equal(h.tree.view.phase,'published');assert.equal(owner,0);assert.equal(policies,1);
 assert.equal(await h.tree.bound.session.next(async()=>{}),true);await h.flush();assert.equal(policies,2);assert.equal(h.tree.ready,false);assert.equal(h.tree.error,true);
 assert.equal(h.tree.view.job,null);assert.equal(h.tree.view.pending,null);h.close();
});

function editorFixture({identity=async()=>({id:I,type:'private'}),policies=async()=>[policy],scope='new',owner=async()=>null}={}){
 const abort=new AbortController(),a={expectedUserId:U,expectedIdentityId:I,accessToken:'fixture',signal:abort.signal};
 const context={actor:a,anonymous:false,loading:false,error:null,isCurrent:value=>value===context.actor&&!value.signal.aborted,refresh(){}};
 const calls=[];
 const h=harness(F+'model/useJobEditor.ts',{props:scope,overrides:{
  'src/features/listing-conversation/model/useConversationActor.ts':{useConversationActor:()=>context},
  'src/entities/identity/api/getActiveIdentity.ts':{getActiveIdentity:async()=>{calls.push('identity');return identity();}},
  'src/entities/job/api/jobClient.ts':{jobClient:{},getJobPolicies:async(...args)=>{calls.push('policies');return policies(...args);},
   getOwnerJobWithLocation:async(...args)=>{calls.push('owner');return owner(...args);}},
 }});
 return{h,abort,context,calls};
}
test('job editor keeps only a finite safe stage for an initial load failure',async()=>{
 for(const stage of ['identity','policies','owner']){
  const failure=async()=>{throw new Error('secret token and SQL');};
  const f=editorFixture({[stage]:failure,...(stage==='owner'?{scope:J}:{})});await f.h.flush();
  assert.equal(f.h.tree.error,true);assert.equal(f.h.tree.ready,false);assert.deepEqual(f.h.tree.detail,{stage,code:'unavailable'});
  assert.ok(!JSON.stringify(f.h.tree.detail).includes('secret'));f.h.close();
 }
});
test('stalled identity read ends the local wait and cannot start policy reads after its deadline',async context=>{
 context.mock.timers.enable({apis:['setTimeout']});
 try{
  const gate=deferred(),f=editorFixture({identity:()=>gate.promise});await f.h.flush();assert.equal(f.h.tree.ready,false);
  context.mock.timers.tick(20000);await f.h.flush();assert.equal(f.h.tree.error,true);assert.deepEqual(f.h.tree.detail,{stage:'identity',code:'timeout'});
  gate.resolve({id:I,type:'private'});await f.h.flush();assert.deepEqual(f.calls,['identity']);assert.equal(f.h.tree.error,true);f.h.close();
 }finally{context.mock.timers.reset();}
});
test('manual initialization retry cancels the previous read and ignores its late response',async()=>{
 const old=deferred();let count=0,oldSignal;
 const f=editorFixture({policies:async(_actor,signal)=>{if(++count===1){oldSignal=signal;return old.promise;}return [policy];}});
 await f.h.flush();assert.equal(f.h.tree.ready,false);f.h.tree.reload();await f.h.flush();
 assert.equal(oldSignal.aborted,true);assert.equal(f.h.tree.ready,true);assert.equal(f.h.tree.error,false);
 old.reject(Error('obsolete read failure'));await f.h.flush();assert.equal(f.h.tree.ready,true);assert.equal(f.h.tree.detail,null);f.h.close();
});
test('identity change while initialization waits prevents old policies and removes old diagnostics',async()=>{
 const gate=deferred(),f=editorFixture({identity:()=>gate.promise});await f.h.flush();
 f.abort.abort();f.context.actor=null;f.context.loading=true;f.h.rerender();await f.h.flush();
 gate.resolve({id:I,type:'private'});await f.h.flush();assert.deepEqual(f.calls,['identity']);assert.equal(f.h.tree.ready,false);assert.equal(f.h.tree.detail,null);
 f.context.error='private account message';f.h.rerender();await f.h.flush();assert.deepEqual(f.h.tree.detail,{stage:'actor',code:'unavailable'});f.h.close();
});
test('load diagnostics remain collapsed and reject unexpected fields',()=>{
 const l=loader({'src/shared/i18n/V2LanguageProvider.tsx':{useV2Translation:catalog=>({t:key=>catalog.en[key]})}});
 const Details=l(F+'components/JobLoadDetails.tsx').default;
 const {React,renderToStaticMarkup}=require('./publication-followup-v1/client-render-runtime.cjs');
 const html=renderToStaticMarkup(React.createElement(Details,{detail:{stage:'policies',code:'lock_not_available',httpStatus:500}}));
 assert.match(html,/<details class=/);assert.doesNotMatch(html,/<details[^>]*\bopen(?:=|\s|>)/);
 assert.match(html,/selqiro-job-load-v1/);assert.match(html,/lock_not_available/);
 assert.equal(renderToStaticMarkup(React.createElement(Details,{detail:{stage:'policies',code:'timeout',secret:'private'}})),'');
});
