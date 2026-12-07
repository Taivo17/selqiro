'use strict';
// Real form, session and currency modules; deterministic React scheduling and no remote I/O.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
const {loader,root,U,I,J,P,job:publicJob}=require('./helpers/jobs-public-loader.cjs');
const load=loader({'src/entities/job/api/jobClient.ts':{jobClient:{}}});
const {readOfferCurrencyPreference:read,rememberOfferCurrency:remember}=load('src/shared/currency/offerCurrencyPreference.ts');
const {emptyJobForm,jobFormContent}=load('src/features/jobs/model/jobForm.ts');
const actor={userId:U,identityId:I},otherActor={userId:U,identityId:P},otherAccount={userId:P,identityId:I};
const content=publicJob().content;
const storage=(values=new Map())=>({values,getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key)});
const owner=(patch={})=>({schema_version:1,content_type:'job',actor_user_id:U,identity_id:I,job_id:J,edit_revision:'1',status:'published',
 content,created_at:'2026-12-02T10:00:00Z',updated_at:'2026-12-02T10:00:00Z',published_at:'2026-12-02T10:00:00Z',active_until:'2027-01-02T10:00:00Z',last_confirmed_at:null,...patch});
function pending(currency='GBP'){
 const input={job_id:null,expected_revision:null,content:{...content,salaryMin:currency?'1500':null,salaryCurrency:currency||null,salaryPeriod:currency?'month':null},policy_snapshot:[]};
 const intent=load('src/entities/job/model/jobIntent.ts').parseJobIntent({actor,requestKey:P,operation:'save',input},actor);
 return{version:1,actor,scope:'new',jobId:null,intent,publishNext:null};
}
const walk=node=>Array.isArray(node)?node.flatMap(walk):node&&typeof node==='object'?[node,...walk(node.props?.children)]:[];

test('preferences isolate offer type, account and active profile; a newer manual choice wins and unspecified clears it',()=>{
 const saved=storage();assert.equal(read('job',actor,saved),'');assert.equal(read('service',actor,saved),'');
 assert.equal(remember('job',actor,'USD',saved),true);assert.equal(remember('service',actor,'EUR',saved),true);
 assert.equal(remember('job',otherActor,'GBP',saved),true);assert.equal(remember('job',otherAccount,'SEK',saved),true);
 assert.equal(read('job',actor,saved),'USD');assert.equal(read('service',actor,saved),'EUR');
 assert.equal(read('job',otherActor,saved),'GBP');assert.equal(read('job',otherAccount,saved),'SEK');
 remember('job',actor,'JPY',saved);assert.equal(read('job',actor,saved),'JPY');
 remember('job',actor,'',saved);assert.equal(read('job',actor,saved),'');assert.equal(read('service',actor,saved),'EUR');
 assert.equal(read('job',otherActor,saved),'GBP');assert.equal(read('job',otherAccount,saved),'SEK');
});
test('invalid preferences and unavailable browser storage fall back without blocking the form',()=>{
 const saved=storage();remember('job',actor,'EUR',saved);
 for(const code of ['ZZZ','eur',' EUR','USD\n','<script>'])assert.equal(remember('job',actor,code,saved),false);
 assert.equal(read('job',actor,saved),'EUR');assert.equal(remember('job',{...actor,identityId:'new'},'USD',saved),false);
 assert.equal(read('job',{...actor,userId:''},saved),'');
 saved.setItem([...saved.values.keys()][0],'ZZZ');assert.equal(read('job',actor,saved),'');
 const denied={getItem(){throw Error('denied');},setItem(){throw Error('denied');},removeItem(){throw Error('denied');}};
 assert.equal(read('job',actor,denied),'');assert.equal(remember('job',actor,'EUR',denied),false);assert.equal(remember('job',actor,'',denied),false);
 assert.equal(read('service',actor,null),'');assert.equal(remember('service',actor,'EUR',null),false);
 assert.equal(read('job',actor),'');assert.equal(remember('job',actor,'EUR'),false);
});

function formHarness({saved=storage(),identity=actor,initial=null,work=null,enabled=true,scope=initial?J:'new',defaultTask=false,storageDenied=false}={}){
 const cells=[],cache=new Map(),events=new Map(),calls=[];let cursor=0,effects=[],dirty=true,tree,allowed=true;
 const react={
  useState(initial){const i=cursor++;if(!cells[i])cells[i]={value:typeof initial==='function'?initial():initial};const cell=cells[i];return[cell.value,next=>{const value=typeof next==='function'?next(cell.value):next;if(!Object.is(value,cell.value)){cell.value=value;dirty=true;}}];},
  useRef(initial){const i=cursor++;if(!cells[i])cells[i]={current:initial};return cells[i];},
  useEffect(effect,deps){const i=cursor++,old=cells[i];if(!old||!deps||deps.some((v,n)=>!Object.is(v,old.deps?.[n])))effects.push(()=>{old?.cleanup?.();const cell={deps};cells[i]=cell;cell.cleanup=effect();});},
 };
 const window={addEventListener:(name,fn)=>{if(!events.has(name))events.set(name,new Set());events.get(name).add(fn);},removeEventListener:(name,fn)=>events.get(name)?.delete(fn),confirm:()=>true};
 Object.defineProperty(window,'localStorage',{get:()=>{if(storageDenied)throw Error('unavailable');return saved;}});
 const Fields=()=>null,Nothing=()=>null;
 const location={draft:load('src/entities/location/model/offerLocation.ts').newOfferLocationDraft(),contextError:false,defaultError:false,change(){},retryDefault(){}};
 const categories={items:[],loading:false,error:false,reload(){}};
 const overrides={
  'src/entities/job/api/jobClient.ts':{jobClient:{}},
  'src/features/jobs/components/JobFields.tsx':{default:Fields},
  'src/features/jobs/components/JobActionFeedback.tsx':{default:Nothing},
  'src/features/jobs/components/JobActivityActions.tsx':{default:Nothing},
  'src/features/jobs/model/useJobCategories.ts':{useJobCategories:()=>categories},
  'src/features/jobs/model/useJobOfferLocation.ts':{useJobOfferLocation:()=>location},
  // This suite isolates currency preference after draft hydration. Real draft
  // loading/persistence is exercised by job-create-alignment-ui and job-publication-alignment.
  'src/features/jobs/model/useJobEditableDraft.ts':{useJobEditableDraft:()=>({controller:null,ready:true,initial:null,status:'ready'})},
  'src/shared/location/OfferLocationFields.tsx':{default:Nothing},
  'src/shared/i18n/V2LanguageProvider.tsx':{useV2Translation:()=>({t:key=>key})},
 };
 function localLoad(name){
  const file=path.resolve(root,name),relative=path.relative(root,file).split(path.sep).join('/');assert.ok(file.startsWith(root+path.sep));
  if(Object.hasOwn(overrides,relative))return overrides[relative];if(cache.has(file))return cache.get(file).exports;
  const module={exports:{}};cache.set(file,module);
  const output=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file,compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}});
  const requireLocal=name=>{
   if(name==='react')return react;if(name==='next/link')return{default:'a'};
   if(name==='react/jsx-runtime')return{jsx:(type,props,key)=>({type,props:props||{},key}),jsxs:(type,props,key)=>({type,props:props||{},key}),Fragment:'fragment'};
   assert.ok(name.startsWith('.'),'Unexpected import '+name);const resolved=path.resolve(path.dirname(file),name);
   return localLoad(fs.existsSync(resolved+'.ts')?resolved+'.ts':resolved+'.tsx');
  };
  vm.runInThisContext('(function(module,exports,require,window){'+output.outputText+'\n})',{filename:file})(module,module.exports,requireLocal,window);
  return module.exports;
 }
 const {JobSession}=localLoad('src/features/jobs/model/jobSession.ts');
 const store={read:()=>work,write:value=>{calls.push('pending-write');work=value;},clear:()=>{calls.push('pending-clear');work=null;}};
 const client={},controller=new AbortController();
 const session=new JobSession({actor:identity,scope,initial,store,canAct:()=>allowed,signal:()=>controller.signal,client});
 const Component=localLoad('src/features/jobs/components/JobEditorForm.tsx').default;
 function render(){let count=0;while(dirty){assert.ok(++count<30,'form settles');dirty=false;cursor=0;effects=[];
  tree=Component({session,view:session.getSnapshot(),enabled,policies:[],reloadPolicies(){},defaultTask});const pendingEffects=effects;effects=[];pendingEffects.forEach(effect=>effect());}return tree;}
 const fields=()=>walk(tree).find(node=>node.type===Fields);
 render();
 return{saved,calls,session,location,categories,events,render,get form(){return fields().props.form;},get fields(){return fields();},get work(){return work;},
  change(key,value){fields().props.change(key,value);render();},rerender(){dirty=true;render();},
  async rejectPending(){
   client.receipt=async intent=>({schema_version:1,actor_user_id:identity.userId,identity_id:identity.identityId,request_key:intent.requestKey,found:false,operation:null,request:null,result:null});
   client.write=async()=>{throw new (localLoad('src/entities/job/model/types.ts').JobError)('invalid');};
   await session.check();await session.retrySame();dirty=true;render();
  },
  enable(value){enabled=value;dirty=true;render();},revoke(){allowed=false;},close(){session.retire();for(const cell of cells)cell?.cleanup?.();}};
}

test('new job uses the remembered currency once and a manual replacement persists to the next new form',()=>{
 const saved=storage();remember('job',actor,'USD',saved);
 const h=formHarness({saved,enabled:false});assert.equal(h.form.salaryCurrency,'');assert.equal(h.fields.props.disabled,true);
 h.enable(true);assert.equal(h.form.salaryCurrency,'USD');assert.equal(h.events.get('beforeunload')?.size??0,0,'a prefilled default is not an unsaved edit');
 h.change('salaryCurrency','GBP');assert.equal(h.form.salaryCurrency,'GBP');assert.equal(read('job',actor,saved),'GBP');
 remember('job',actor,'SEK',saved);h.rerender();assert.equal(h.form.salaryCurrency,'GBP','other renders never overwrite the current draft');
 h.change('salaryCurrency','JPY');h.close();const next=formHarness({saved});assert.equal(next.form.salaryCurrency,'JPY');assert.deepEqual(next.calls,[]);next.close();
});
test('empty job currency is an explicit choice and does not immediately restore the old preference',()=>{
 const saved=storage();remember('job',actor,'USD',saved);const h=formHarness({saved});h.change('salaryCurrency','');
 h.rerender();assert.equal(h.form.salaryCurrency,'');assert.equal(read('job',actor,saved),'');h.close();
 const next=formHarness({saved});assert.equal(next.form.salaryCurrency,'');next.close();
});
test('saved job values and restored pending choices including unspecified win over a remembered default',()=>{
 const saved=storage();remember('job',actor,'USD',saved);
 for(const currency of ['GBP','']){
  const savedContent={...content,salaryMin:currency?'1500':null,salaryCurrency:currency||null,salaryPeriod:currency?'month':null};
  const editing=formHarness({saved,initial:owner({content:savedContent})});assert.equal(editing.form.salaryCurrency,currency);
  editing.change('salaryCurrency','EUR');assert.equal(editing.form.salaryCurrency,'EUR');assert.equal(read('job',actor,saved),'USD','existing editing must not replace the new-form preference');editing.close();
  const work=pending(currency),before=JSON.stringify(work),restored=formHarness({saved,work});assert.equal(restored.form.salaryCurrency,currency);assert.equal(restored.fields.props.disabled,true);
  restored.change('salaryCurrency','EUR');assert.equal(restored.form.salaryCurrency,currency);assert.equal(JSON.stringify(restored.work),before);assert.deepEqual(restored.calls,[]);restored.close();
 }
});
test('a restored draft remains an unsaved change after a known save rejection releases its pending command',async()=>{
 const saved=storage();remember('job',actor,'USD',saved);const h=formHarness({saved,work:pending('GBP')});
 await h.rejectPending();assert.equal(h.session.getSnapshot().phase,'editing');assert.equal(h.work,null);
 assert.equal(h.form.salaryCurrency,'GBP');assert.equal(read('job',actor,saved),'USD');
 assert.equal(h.events.get('beforeunload')?.size,1,'restored user content is not treated as an empty initial form');h.close();
});
test('actor changes cannot write through a stale callback and each replacement actor receives only its own preference',()=>{
 const saved=storage();remember('job',actor,'USD',saved);remember('job',otherActor,'GBP',saved);
 const old=formHarness({saved});const change=old.fields.props.change;old.revoke();change('salaryCurrency','JPY');old.render();
 assert.equal(old.form.salaryCurrency,'USD');assert.equal(read('job',actor,saved),'USD');old.close();
 const next=formHarness({saved,identity:otherActor});assert.equal(next.form.salaryCurrency,'GBP');next.change('salaryCurrency','SEK');
 assert.equal(read('job',otherActor,saved),'SEK');assert.equal(read('job',actor,saved),'USD');next.close();
 const account=formHarness({saved,identity:otherAccount});assert.equal(account.form.salaryCurrency,'');account.close();
});
test('disabled categories, unverified context and retired sessions cannot remember a selection',()=>{
 const saved=storage(),h=formHarness({saved});const change=h.fields.props.change;
 h.categories.loading=true;change('salaryCurrency','USD');h.render();assert.equal(read('job',actor,saved),'');
 h.categories.loading=false;h.location.contextError=true;h.rerender();h.change('salaryCurrency','GBP');assert.equal(read('job',actor,saved),'');
 h.location.contextError=false;h.rerender();const stale=h.fields.props.change;h.session.retire();stale('salaryCurrency','JPY');h.render();assert.equal(read('job',actor,saved),'');h.close();
});
test('a job without pay omits currency from the request but preserves the choice for later paid jobs and tasks',()=>{
 const saved=storage(),h=formHarness({saved});h.change('salaryCurrency','EUR');h.change('employmentType','task');
 assert.equal(h.form.salaryCurrency,'EUR');h.change('employmentType','full_time');assert.equal(h.form.salaryCurrency,'EUR');
 const noPay=jobFormContent({...emptyJobForm(),...content,salaryMin:'',salaryMax:'',salaryCurrency:h.form.salaryCurrency,salaryPeriod:'month',
  countryCode:'EE',city:'Paide',locationLabel:'',employmentType:'',workingTime:''});
 assert.equal(noPay.salaryCurrency,null);assert.equal(noPay.salaryPeriod,null);assert.equal(read('job',actor,saved),'EUR');h.close();
 const next=formHarness({saved,defaultTask:true});assert.equal(next.form.salaryCurrency,'EUR');assert.equal(next.form.employmentType,'task');next.close();
});
test('denied local storage leaves fresh job forms usable and explicit values editable',()=>{
 const h=formHarness({storageDenied:true});assert.equal(h.form.salaryCurrency,'');assert.equal(h.fields.props.disabled,false);
 h.change('salaryCurrency','EUR');assert.equal(h.form.salaryCurrency,'EUR');h.close();
});
