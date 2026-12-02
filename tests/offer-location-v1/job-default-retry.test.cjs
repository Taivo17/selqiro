'use strict';
// Actual JOB location hook with deterministic effect scheduling; no browser or live transport claim.
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
const root=path.resolve(__dirname,'../..'),tick=()=>new Promise(resolve=>setImmediate(resolve));
const actor={userId:'11111111-1111-4111-8111-111111111111',identityId:'22222222-2222-4222-8222-222222222222'};
const suggestion=name=>({location:{country_code:'EE',country_name:'Eesti',place_name:name,region_name:'',latitude:58.89,longitude:25.56,
 precision:'locality',source:'geoapify',source_id:`fixture-${name}`,source_kind:'city'},proof:'synthetic.proof',expires_at:2000000000});
function fixture(){
 const cells=[],cache=new Map(),requests=[];let cursor=0,effects=[],dirty=true,view,enabled=true;
 const state={phase:'editing',job:null,pending:null,message:null,completion:0};
 const session={getActor:()=>actor,canPrefillLocation:()=>enabled};
 const react={
  useRef(initial){const index=cursor++;if(!cells[index])cells[index]={current:initial};return cells[index];},
  useState(initial){const index=cursor++;if(!cells[index])cells[index]={value:typeof initial==='function'?initial():initial};const cell=cells[index];
   return[cell.value,next=>{const value=typeof next==='function'?next(cell.value):next;if(!Object.is(value,cell.value)){cell.value=value;dirty=true;}}];},
  useEffect(effect,deps){const index=cursor++,old=cells[index];if(!old||deps.some((value,n)=>!Object.is(value,old.deps[n])))effects.push(()=>{old?.cleanup?.();const cell={deps};cells[index]=cell;cell.cleanup=effect();});},
 };
 function load(file){
  file=path.resolve(file);if(cache.has(file))return cache.get(file).exports;
  if(file.endsWith('/shared/location/offerLocationClient.ts'))return {readOfferLocationDefault:(actor,kind,signal)=>new Promise((resolve,reject)=>requests.push({actor,kind,signal,resolve,reject}))};
  const module={exports:{}};cache.set(file,module);
  const output=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file,compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText;
  const local=name=>{if(name==='react')return react;assert.ok(name.startsWith('.'));return load(path.resolve(path.dirname(file),name)+'.ts');};
  vm.runInThisContext('(function(module,exports,require){'+output+'\n})',{filename:file})(module,module.exports,local);return module.exports;
 }
 const {useJobOfferLocation:hook}=load(path.join(root,'src/features/jobs/model/useJobOfferLocation.ts'));
 const model=load(path.join(root,'src/entities/location/model/offerLocation.ts'));
 function render(){let cycles=0;while(dirty){assert.ok(++cycles<25);cursor=0;effects=[];dirty=false;view=hook(session,state,enabled);effects.forEach(effect=>effect());}}
 return {requests,model,get view(){return view;},async flush(){for(let n=0;n<4;n++){render();await tick();}render();},
  change(transform){view.change(transform(view.draft));dirty=true;},setEnabled(value){enabled=value;dirty=true;},close(){for(const cell of cells)cell.cleanup?.();}};
}
test('an untouched JOB default failure permits an explicit retry and adopts it once',async()=>{
 const f=fixture();await f.flush();f.requests[0].reject(Error('offline'));await f.flush();assert.equal(f.view.defaultError,true);
 f.view.retryDefault();await f.flush();assert.equal(f.requests.length,2);f.requests[1].resolve(suggestion('Paide'));await f.flush();
 assert.equal(f.view.draft.placeQuery,'Paide');assert.equal(f.view.defaultError,false);f.close();
});
for(const choice of ['manual','clear','text'])test(`JOB ${choice} defeats a retried default and a stale retry handler`,async()=>{
 const f=fixture();await f.flush();f.requests[0].reject(Error('offline'));await f.flush();const stale=f.view.retryDefault;
 f.view.retryDefault();await f.flush();
 f.change(draft=>choice==='clear'?f.model.clearOfferLocation(draft):choice==='text'?f.model.changeOfferLocationPlace(draft,'Tartu'):f.model.selectOfferLocation(draft,suggestion('Tartu')));
 stale();f.requests[1].resolve(suggestion('Paide'));await f.flush();
 assert.equal(f.view.draft.placeQuery,choice==='clear'?'':'Tartu');assert.equal(f.requests.length,2);assert.equal(f.view.defaultError,false);f.close();
});
test('a late unavailable JOB default does not offer a dead retry after manual selection',async()=>{
 const f=fixture();await f.flush();f.change(draft=>f.model.selectOfferLocation(draft,suggestion('Tartu')));await f.flush();
 f.requests[0].reject(Error('offline'));await f.flush();assert.equal(f.view.draft.placeQuery,'Tartu');assert.equal(f.view.defaultError,false);f.close();
});
test('typed JOB actor refusal still blocks manual state and cannot use default retry',async()=>{
 const f=fixture();await f.flush();f.change(draft=>f.model.selectOfferLocation(draft,suggestion('Tartu')));await f.flush();
 f.requests[0].reject(new f.model.OfferLocationError('forbidden'));await f.flush();assert.equal(f.view.contextError,true);assert.equal(f.view.defaultError,false);
 f.view.retryDefault();f.change(draft=>f.model.clearOfferLocation(draft));await f.flush();assert.equal(f.view.draft.placeQuery,'Tartu');assert.equal(f.requests.length,1);f.close();
});
