'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
const root=path.resolve(__dirname,'../..');
const actor={userId:'11111111-1111-4111-8111-111111111111',identityId:'22222222-2222-4222-8222-222222222222'};
const location={country_code:'EE',country_name:'Estonia',place_name:'Paide',region_name:'Jarvamaa',latitude:58.89,longitude:25.56,
 precision:'locality',source:'geoapify',source_id:'fixture:paide',source_kind:'city'};
const selection={location,proof:'synthetic.fixture',expires_at:1890738000};
const deferred=()=>{let resolve,reject;const promise=new Promise((r,j)=>{resolve=r;reject=j});return{promise,resolve,reject}};
const tick=()=>new Promise(r=>setImmediate(r));
function harness(overrides={}){
 const cells=[],cache=new Map(),requests=[];let cursor=0,effects=[],renderNeeded=true,view;
 const context={actor,serviceId:null,active:true,canAct:()=>true,snapshot:null,session:{},view:{phase:'editing',intent:null},...overrides};
 const react={useCallback(fn,deps){const n=cursor++,old=cells[n];if(!old||deps.some((v,i)=>!Object.is(v,old.deps[i])))cells[n]={deps,value:fn};return cells[n].value;},useRef(initial){const n=cursor++;if(!cells[n])cells[n]={current:initial};return cells[n]},useState(initial){const n=cursor++;if(!cells[n])cells[n]={value:typeof initial==='function'?initial():initial};const cell=cells[n];
  return[cell.value,next=>{const value=typeof next==='function'?next(cell.value):next;if(!Object.is(value,cell.value)){cell.value=value;renderNeeded=true}}]},
  useEffect(effect,deps){const n=cursor++,old=cells[n];if(!old||deps.some((v,i)=>!Object.is(v,old.deps[i])))effects.push(()=>{old?.cleanup?.();const cell={deps};cells[n]=cell;cell.cleanup=effect()})}};
 function load(file){file=path.resolve(file);if(cache.has(file))return cache.get(file).exports;
  if(file.endsWith('/shared/location/offerLocationClient.ts'))return{readOfferLocationDefault:(bound,kind,signal)=>{const wait=deferred();requests.push({actor:bound,kind,signal,...wait});return wait.promise}};
  const module={exports:{}};cache.set(file,module);const output=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file,
   compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText;
  const requireLocal=name=>{if(name==='react')return react;assert.ok(name.startsWith('.'));return load(path.resolve(path.dirname(file),name)+'.ts')};
  vm.runInThisContext('(function(module,exports,require){'+output+'\n})',{filename:file})(module,module.exports,requireLocal);return module.exports;
 }
 const {useServiceOfferLocation:hook}=load(path.join(root,'src/features/service-editor/model/useServiceOfferLocation.ts'));
 const model=load(path.join(root,'src/entities/location/model/offerLocation.ts'));
 const render=()=>{let n=0;while(renderNeeded){assert.ok(++n<25);cursor=0;effects=[];renderNeeded=false;view=hook(context);effects.forEach(fn=>fn())}};
 const flush=async()=>{for(let n=0;n<4;n++){render();await tick()}render()};
 return{context,requests,model,flush,get view(){return view},rerender(){renderNeeded=true},
  replayEffects(){for(const cell of cells)if(cell.deps){cell.cleanup?.();cell.deps=cell.deps.map(()=>Symbol())}renderNeeded=true},
  change(fn){view.change(fn(view.draft));renderNeeded=true},unmount(){for(const cell of cells)cell.cleanup?.()}};
}
test('new service starts with one coarse profile default; later profile responses and ordinary rerenders do not replace it',async()=>{
 const f=harness();await f.flush();assert.equal(f.requests.length,1);assert.equal(f.requests[0].kind,'service');
 f.requests[0].resolve(selection);await f.flush();assert.equal(f.view.draft.placeQuery,'Paide');assert.equal(f.view.valid,true);
 assert.equal(f.view.dirty,false,'automatic profile defaults are not unsaved user input');
 assert.equal(f.model.offerLocationCommand(f.view.draft).action,'select','the default is still persisted to the new offer');
 f.rerender();await f.flush();assert.equal(f.requests.length,1);assert.equal(f.view.draft.selection.location.precision,'locality');
 f.unmount();
});
for(const choice of ['manual','clear'])test(choice+' while a default is loading wins over its late response',async()=>{
 const f=harness();await f.flush();const request=f.requests[0];
 f.change(draft=>choice==='clear'?f.model.clearOfferLocation(draft):f.model.selectOfferLocation(draft,
  {...selection,location:{...location,place_name:'Tartu',latitude:58.38,longitude:26.72,source_id:'fixture:tartu'}}));
 await f.flush();assert.equal(request.signal.aborted,true);request.resolve(selection);await f.flush();
 assert.equal(f.view.draft.placeQuery,choice==='clear'?'':'Tartu');assert.equal(f.requests.length,1);assert.equal(f.view.valid,true);f.unmount();
});
test('manual incomplete text also prevents late default from masking the required place choice',async()=>{
 const f=harness();await f.flush();f.change(draft=>f.model.changeOfferLocationCountry(draft,'Finland','FI'));
 await f.flush();f.requests[0].resolve(selection);await f.flush();assert.equal(f.view.draft.countryCode,'FI');
 assert.equal(f.view.draft.selection,null);assert.equal(f.view.valid,false);f.unmount();
});
test('reopened service uses its own saved point and old unconfirmed service retains its old text',async()=>{
 for(const saved of [location,null]){
  const f=harness({serviceId:'33333333-3333-4333-8333-333333333333',snapshot:{location:saved,service:{country:'Estonia',city:'Paide'}}});
  await f.flush();assert.equal(f.requests.length,0);assert.equal(f.view.draft.mode,'keep');assert.equal(f.view.draft.placeQuery,'Paide');
  assert.equal(f.view.valid,true);assert.equal(f.view.dirty,false);assert.deepEqual(f.model.selectedOfferLocation(f.view.draft),saved);f.unmount();
 }
});
test('pending publication is inspected first and restores its point without a profile request',async()=>{
 const intent={location:{action:'select',selection:{...selection,location:{...location,place_name:'Tartu'}}},content:{country:'Estonia',city:'Tartu'}};
 const f=harness({view:{phase:'resume',intent}});await f.flush();assert.equal(f.requests.length,0);assert.equal(f.view.draft.placeQuery,'Tartu');
 f.context.view={phase:'editing',intent:null};f.rerender();await f.flush();assert.equal(f.requests.length,0);assert.equal(f.view.draft.placeQuery,'Tartu');f.unmount();
});
test('legacy pending intent never adopts the current profile default, including after cancellation',async()=>{
 const f=harness({view:{phase:'resume',intent:{content:{country:'Finland',city:'Helsinki'}}}});await f.flush();
 assert.equal(f.requests.length,0);assert.equal(f.view.draft.countryQuery,'Finland');assert.equal(f.view.draft.placeQuery,'Helsinki');
 assert.equal(f.view.valid,false,'legacy resumed publication stays v1; a new location command requires an explicit new selection');
 f.context.view={phase:'editing',intent:null};f.rerender();await f.flush();assert.equal(f.requests.length,0);f.unmount();
});
test('unknown journal state and an unbound session make no profile default request',async()=>{
 for(const patch of [{session:null},{view:{phase:'unknown',intent:null}},{active:false}]){
  const f=harness(patch);await f.flush();assert.equal(f.requests.length,0);f.unmount();
 }
});
test('actor suspension ignores late default and failure permits a manual explicit choice',async()=>{
 const f=harness();await f.flush();f.context.active=false;f.context.canAct=()=>false;f.rerender();await f.flush();
 f.requests[0].resolve(selection);await f.flush();assert.equal(f.view.draft.selection,null);f.unmount();
 const failed=harness();await failed.flush();failed.requests[0].reject(Error('offline'));await failed.flush();
 assert.equal(failed.view.defaultUnavailable,true);assert.equal(failed.view.draft.initialized,true);
 failed.change(draft=>failed.model.selectOfferLocation(draft,selection));await failed.flush();
 assert.equal(failed.view.defaultUnavailable,false);assert.equal(failed.view.draft.placeQuery,'Paide');assert.equal(failed.requests.length,1);failed.unmount();
});
test('a failed untouched default can be retried without reopening the new service',async()=>{
 const f=harness();await f.flush();f.requests[0].reject(Error('temporary read failure'));await f.flush();
 assert.equal(f.view.defaultUnavailable,true);f.view.retryDefault();await f.flush();assert.equal(f.requests.length,2);
 f.requests[1].resolve(selection);await f.flush();assert.equal(f.view.defaultUnavailable,false);assert.equal(f.view.draft.placeQuery,'Paide');f.unmount();
});
for(const choice of ['manual','clear','text'])test('default retry never overwrites '+choice+' including a stale button handler',async()=>{
 const f=harness();await f.flush();f.requests[0].reject(Error('temporary read failure'));await f.flush();const staleRetry=f.view.retryDefault;
 f.view.retryDefault();await f.flush();assert.equal(f.requests.length,2);
 f.change(draft=>choice==='clear'?f.model.clearOfferLocation(draft):choice==='text'?f.model.changeOfferLocationPlace(draft,'Tartu'):
  f.model.selectOfferLocation(draft,{...selection,location:{...location,place_name:'Tartu'}}));
 staleRetry();f.requests[1].resolve(selection);await f.flush();
 assert.equal(f.view.draft.placeQuery,choice==='clear'?'':'Tartu');assert.equal(f.requests.length,2);f.unmount();
});

test('expired recovery remount restores the captured place as requiring deliberate reselect, without profile default',async()=>{
 const intent={requestKey:'aaaaaaaa-aaaa-4aaa-8aaa-111111111111',location:{action:'select',selection},content:{country:'Estonia',city:'Paide'}};
 for(const serviceId of [null,'33333333-3333-4333-8333-333333333333']){
  const f=harness({serviceId,snapshot:serviceId?{location:{...location,place_name:'Tartu'},service:{country:'Estonia',city:'Tartu'}}:null,
   view:{phase:'editing',intent,recoveryDraft:true}});await f.flush();assert.equal(f.requests.length,0);
  assert.equal(f.view.draft.placeQuery,'Paide');assert.equal(f.view.valid,false);
  f.change(draft=>f.model.selectOfferLocation(draft,{...selection,proof:'fresh.proof'}));await f.flush();
  f.rerender();await f.flush();assert.equal(f.view.valid,true);assert.equal(f.view.draft.selection.proof,'fresh.proof');f.unmount();
 }
});

test('StrictMode setup-cleanup-setup starts a live default lookup after aborting the first setup',async()=>{
 const f=harness();await f.flush();assert.equal(f.requests.length,1);const abandoned=f.requests[0];
 f.replayEffects();await f.flush();assert.equal(abandoned.signal.aborted,true);assert.equal(f.requests.length,2);
 abandoned.resolve({...selection,location:{...location,place_name:'Wrong abandoned result'}});
 f.requests[1].resolve(selection);await f.flush();assert.equal(f.view.draft.placeQuery,'Paide');assert.equal(f.view.valid,true);f.unmount();
});

for(const kind of ['authChanged','actorChanged','forbidden'])test(kind+': failed default admission blocks manual editing until explicit context retry',async()=>{
 const f=harness();let retries=0;f.context.retry=()=>{retries++};await f.flush();
 f.requests[0].reject(new f.model.OfferLocationError(kind));await f.flush();
 assert.equal(f.view.contextFailure,true);assert.equal(f.view.defaultUnavailable,false);assert.equal(f.view.valid,false);
 f.change(draft=>f.model.selectOfferLocation(draft,selection));await f.flush();assert.equal(f.view.draft.initialized,false);
 f.rerender();await f.flush();assert.equal(f.requests.length,1);
 f.view.retryContext();await f.flush();assert.equal(retries,1);assert.equal(f.requests.length,2);
 f.requests[1].resolve(selection);await f.flush();assert.equal(f.view.contextFailure,false);assert.equal(f.view.valid,true);f.unmount();
});

for(const mode of ['clear','keep','legacy'])test('general recovery restores '+mode+' location intent rather than the owner baseline',async()=>{
 for(const edit of [false,true]){
  const base={location,service:{country:'Estonia',city:'Paide'}};
  const intent={requestKey:'aaaaaaaa-aaaa-4aaa-8aaa-111111111111',content:mode==='clear'?{country:null,city:null}:mode==='legacy'?{country:'Finland',city:'Helsinki'}:{country:'Estonia',city:'Paide'},
   ...(mode==='legacy'?{}:{location:{action:mode}})};
  const f=harness({serviceId:edit?'33333333-3333-4333-8333-333333333333':null,snapshot:edit?base:null,
   view:{phase:'editing',intent,recoveryDraft:true}});await f.flush();assert.equal(f.requests.length,0);
  if(mode==='clear'){assert.equal(f.view.draft.mode,'clear');assert.equal(f.view.draft.placeQuery,'');assert.equal(f.view.valid,true);}
  if(mode==='keep'){assert.equal(f.view.draft.mode,'keep');assert.equal(f.view.draft.placeQuery,'Paide');assert.equal(f.view.valid,true);}
  if(mode==='legacy'){assert.equal(f.view.draft.mode,'editing');assert.equal(f.view.draft.placeQuery,'Helsinki');assert.equal(f.view.valid,false);}
  f.unmount();
 }
});
test('a pending location is displayed without replacing the unrelated local choice underneath',async()=>{
 const f=harness();await f.flush();f.requests[0].resolve(selection);await f.flush();assert.equal(f.view.manualChange,false);
 f.change(draft=>f.model.selectOfferLocation(draft,{...selection,location:{...location,place_name:'Tartu'}}));await f.flush();assert.equal(f.view.manualChange,true);
 f.context.view={phase:'resume',intent:{requestKey:'aaaaaaaa-aaaa-4aaa-8aaa-111111111111',location:{action:'clear'},content:{country:null,city:null}}};f.rerender();await f.flush();
 assert.equal(f.view.displayedDraft.mode,'clear');assert.equal(f.view.displayedDraft.placeQuery,'');assert.equal(f.view.draft.placeQuery,'Tartu');
 f.context.view={phase:'editing',intent:null};f.rerender();await f.flush();assert.equal(f.view.displayedDraft.placeQuery,'Tartu');f.unmount();
});
test('starting a fresh service resets location once and lets the profile default load again',async()=>{
 const f=harness();await f.flush();f.requests[0].resolve(selection);await f.flush();
 f.change(draft=>f.model.clearOfferLocation(draft));await f.flush();assert.equal(f.view.manualChange,true);f.view.reset();await f.flush();
 assert.equal(f.requests.length,2);assert.equal(f.view.manualChange,false);assert.equal(f.view.dirty,false);
 f.requests[1].resolve(selection);await f.flush();assert.equal(f.view.draft.placeQuery,'Paide');assert.equal(f.view.dirty,false);f.unmount();
});
test('manual clearing of the default remains dirty even though no location text is left',async()=>{
 const f=harness();await f.flush();f.requests[0].resolve(selection);await f.flush();
 f.change(draft=>f.model.clearOfferLocation(draft));await f.flush();assert.equal(f.view.draft.placeQuery,'');
 assert.equal(f.view.dirty,true);assert.equal(f.model.offerLocationCommand(f.view.draft).action,'clear');f.unmount();
});
test('a restored location-only draft remains unsaved without any new manual interaction',async()=>{
 const intent={requestKey:'aaaaaaaa-aaaa-4aaa-8aaa-111111111111',location:{action:'select',selection},content:{country:'Estonia',city:'Paide'}};
 const f=harness({view:{phase:'editing',intent,recoveryDraft:true}});await f.flush();
 assert.equal(f.requests.length,0);assert.equal(f.view.manualChange,false);assert.equal(f.view.dirty,true);assert.equal(f.view.valid,false);f.unmount();
});
