'use strict';
// Actual component/controller/parser modules with deterministic hook scheduling.
// This validates lifecycle wiring, not ReactDOM, browser layout or production IO.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
const root=path.resolve(__dirname,'..'),reportFixture=require('./fixtures/upload-cleanup-runtime-report.json');
const id=n=>`71000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const summary=(pending=0)=>({schema_version:1,pending,blocked:0,needs_attention:0,
  oldest_pending_seconds:600,reserved_bytes:256*1024*1024});
const result=(pending=0,confirmed=1,stop={scope:'account',stage:'pass',outcome:'complete'})=>({schema_version:1,
  summary:summary(pending),cleanup:{...structuredClone(reportFixture),confirmed:{source:confirmed,terminal:0,total:confirmed},stop,
    events:confirmed?[{scope:'source',stage:'record',outcome:'recorded_deleted',elapsedMs:1}]:[]}});
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return{promise,resolve,reject};};
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function eventTarget(){const listeners=new Map();return{
  addEventListener(name,fn){if(!listeners.has(name))listeners.set(name,new Set());listeners.get(name).add(fn);},
  removeEventListener(name,fn){listeners.get(name)?.delete(fn);},
  dispatch(name,event={}){for(const fn of [...listeners.get(name)??[]])fn(event);},
  count(){return[...listeners.values()].reduce((total,items)=>total+items.size,0);},
};}
function nodes(tree,type){if(!tree||typeof tree!=='object')return[];const children=tree.props?.children;
  return[...(tree.type===type?[tree]:[]),...(Array.isArray(children)?children:[children]).flatMap(child=>nodes(child,type))];}
function text(tree){if(tree===null||tree===undefined||typeof tree==='boolean')return'';
  if(typeof tree==='string'||typeof tree==='number')return String(tree);
  const children=tree.props?.children;return(Array.isArray(children)?children:[children]).map(text).join('');}

function fixture(options={}){
  const cells=[],cache=new Map(),effects=[],timers=new Map(),authCallbacks=new Set();
  let cursor=0,dirty=true,render,current,clock=0,timerId=0,closed=false;
  const f={actor:{userId:id(1),identityId:id(2)},calls:[],lockCalls:[],copied:[],staleStateWrites:0,
    read:async()=>summary(12),continue:async()=>result(),lockHeld:false,identityPending:false};
  const w=eventTarget(),d=Object.assign(eventTarget(),{visibilityState:'visible'});
  const navigator={onLine:true,clipboard:{writeText:async value=>{f.copied.push(value);}}};
  if(!options.noLocks)navigator.locks={request:async(name,options,callback)=>{
    f.lockCalls.push({name,options});return callback(f.lockHeld?null:{name});}};
  const react={
    useState(initial){const i=cursor++;if(!cells[i])cells[i]={value:typeof initial==='function'?initial():initial};
      const cell=cells[i];return[cell.value,value=>{if(closed){f.staleStateWrites++;return;}
        const next=typeof value==='function'?value(cell.value):value;if(!Object.is(cell.value,next)){cell.value=next;dirty=true;}}];},
    useRef(initial){const i=cursor++;if(!cells[i])cells[i]={current:initial};return cells[i];},
    useEffect(effect,deps){const i=cursor++,old=cells[i];
      if(!old||deps.some((value,n)=>!Object.is(value,old.deps?.[n])))effects.push(()=>{
        old?.cleanup?.();const cell={deps,effect};cells[i]=cell;cell.cleanup=effect();});},
  };
  const jsx=(type,props,key)=>({type,props,key}),auth={onAuthStateChange(callback){
    authCallbacks.add(callback);return{data:{subscription:{unsubscribe(){authCallbacks.delete(callback);}}}};}};
  const overrides={
    'src/shared/i18n/V2LanguageProvider.tsx':{useV2Translation:catalog=>({language:'et',t:key=>catalog.et?.[key]??key})},
    'src/shared/supabase/browserClient.ts':{supabaseBrowserClient:{auth}},
    'src/features/v2-shell/model/identityEvents.ts':{ACTIVE_IDENTITY_CHANGED_EVENT:'identity-changed',
      ACTIVE_IDENTITY_CHANGING_EVENT:'identity-changing',ACTIVE_IDENTITY_STORAGE_KEY:'active-identity',
      identityChangePending:()=>f.identityPending},
    'src/features/v2-shell/model/useV2IdentitySwitcher.ts':{ACTIVE_IDENTITY_CHANGED_EVENT:'identity-changed'},
    'src/entities/listing/api/publicationJourneyClient.ts':{publicationJourneyRequest:async(actor,action,body,signal)=>{
      const call={actor:{...actor},action,body,signal};f.calls.push(call);
      if(action==='owner-cleanup-status')return f.read(call);
      assert.equal(action,'owner-cleanup-continue');return f.continue(call);
    }},
  };
  const setTimeout=(fn,ms)=>{const handle=++timerId;timers.set(handle,{at:clock+ms,fn});return handle;};
  const clearTimeout=handle=>timers.delete(handle);
  function load(name){
    let file=path.resolve(root,name);if(!fs.existsSync(file))file+=fs.existsSync(file+'.ts')?'.ts':'.tsx';
    const relative=path.relative(root,file).split(path.sep).join('/');assert.ok(file.startsWith(root+path.sep));
    if(Object.hasOwn(overrides,relative))return overrides[relative];
    if(cache.has(file))return cache.get(file).exports;
    if(file.endsWith('.json'))return JSON.parse(fs.readFileSync(file,'utf8'));
    const module={exports:{}};cache.set(file,module);
    const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file,
      compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
    const local=spec=>{
      if(spec==='react')return react;if(spec==='react/jsx-runtime')return{jsx,jsxs:jsx,Fragment:'fragment'};
      assert.ok(spec.startsWith('.')||spec.startsWith('@/'),'No runtime dependency: '+spec);
      return load(spec.startsWith('@/')?spec.slice(2):path.resolve(path.dirname(file),spec));
    };
    vm.runInThisContext('(function(module,exports,require,window,document,navigator,setTimeout,clearTimeout){'+code+'\n})',
      {filename:file})(module,module.exports,local,w,d,navigator,setTimeout,clearTimeout);
    return module.exports;
  }
  const Component=load(options.recovery?'src/features/listing-create/components/PublicationRecoveryDetails.tsx'
    :'src/features/my-area/components/PublicationCleanupStatus.tsx').default;
  const draw=()=>{let count=0;while(dirty&&!closed){assert.ok(++count<50,'Component lifecycle did not settle');
    dirty=false;cursor=0;current=render();effects.splice(0).forEach(effect=>effect());}return current;};
  f.mount=()=>{render=()=>Component(options.recovery?{detail:f.detail}:{actor:f.actor});draw();};
  f.rerender=()=>{dirty=true;draw();};
  f.flush=async()=>{for(let n=0;n<8;n++){draw();await tick();}draw();};
  f.advance=async ms=>{clock+=ms;for(const[handle,timer]of[...timers])if(timer.at<=clock&&timers.has(handle)){
    timers.delete(handle);timer.fn();}await f.flush();};
  f.replayEffects=()=>{for(const cell of cells)if(cell?.effect){cell.cleanup?.();cell.cleanup=cell.effect();}draw();};
  f.close=()=>{for(const cell of cells)cell?.cleanup?.();closed=true;};
  f.auth=(userId)=>{for(const callback of [...authCallbacks])callback('SIGNED_IN',userId?{user:{id:userId}}:null);};
  f.hide=()=>{d.visibilityState='hidden';d.dispatch('visibilitychange');};
  f.offline=()=>{navigator.onLine=false;w.dispatch('offline');};
  f.beginIdentityChange=()=>{f.identityPending=true;w.dispatch('identity-changing');};
  f.changeIdentity=()=>w.dispatch('identity-changed');
  f.storage=key=>w.dispatch('storage',{key});
  f.show=()=>{d.visibilityState='visible';d.dispatch('visibilitychange');};
  f.online=()=>{navigator.onLine=true;w.dispatch('online');};
  f.text=()=>text(current);f.nodes=type=>nodes(current,type);f.tree=()=>current;
  f.click=label=>{const button=f.nodes('button').find(node=>text(node)===label);assert.ok(button,'Button '+label);button.props.onClick();};
  f.listenerCount=()=>w.count()+d.count()+authCallbacks.size;f.timerCount=()=>timers.size;
  return f;
}
const continuations=f=>f.calls.filter(call=>call.action==='owner-cleanup-continue');

test('maintenance component is quiet after success and never labels live WEB bytes as a quota',async()=>{
  const f=fixture();try{f.mount();await f.flush();assert.equal(f.tree(),null);assert.equal(continuations(f).length,1);
    assert.equal(f.calls[0].action,'owner-cleanup-status');assert.equal(f.timerCount(),0);
    assert.deepEqual(f.lockCalls[0].options,{ifAvailable:true});
  }finally{f.close();}assert.equal(f.listenerCount(),0);assert.equal(f.staleStateWrites,0);
});
test('hidden page aborts an in-progress read and ignores its late pending summary',async()=>{
  const f=fixture(),held=deferred();f.read=()=>held.promise;
  try{f.mount();await f.flush();assert.equal(f.calls.length,1);f.hide();await f.flush();
    assert.equal(f.calls[0].signal.aborted,true);assert.match(f.text(),/ootab jätkamist/);
    held.resolve(summary(12));await f.flush();assert.equal(continuations(f).length,0);
    f.show();await f.flush();assert.equal(f.calls.length,1,'returning visibility does not replay automatically');
  }finally{held.resolve(summary());f.close();}assert.equal(f.staleStateWrites,0);
});
test('offline transition aborts the current continuation and cannot display a late success or replay',async()=>{
  const f=fixture(),held=deferred();f.continue=()=>held.promise;
  try{f.mount();await f.flush();assert.equal(continuations(f).length,1);assert.match(f.text(),/Korrastame/);
    f.offline();await f.flush();assert.equal(continuations(f)[0].signal.aborted,true);assert.match(f.text(),/ootab jätkamist/);
    held.resolve(result(11,1));await f.flush();f.online();await f.flush();assert.equal(continuations(f).length,1);
    assert.match(f.text(),/ootab jätkamist/);
  }finally{held.resolve(result());f.close();}
});
test('ninety-second visit ceiling pauses work even if a transport promise stays unsettled',async()=>{
  const f=fixture(),held=deferred();f.continue=()=>held.promise;
  try{f.mount();await f.flush();await f.advance(89_999);assert.match(f.text(),/Korrastame/);
    await f.advance(1);assert.equal(continuations(f)[0].signal.aborted,true);assert.match(f.text(),/ootab jätkamist/);
    held.resolve(result(11,1));await f.flush();assert.equal(continuations(f).length,1);assert.equal(f.timerCount(),0);
  }finally{held.resolve(result());f.close();}
});
test('account sign-out clears old UI and aborts in-progress maintenance',async()=>{
  const f=fixture(),held=deferred();f.continue=()=>held.promise;
  try{f.mount();await f.flush();f.auth(null);await f.flush();assert.equal(f.tree(),null);
    assert.equal(continuations(f)[0].signal.aborted,true);held.resolve(result(11,1));await f.flush();
    assert.equal(f.tree(),null);assert.equal(continuations(f).length,1);
  }finally{held.resolve(result());f.close();}
});
test('identity change begins cancellation before the server-side switch finishes',async()=>{
  const f=fixture(),held=deferred();f.continue=()=>held.promise;
  try{f.mount();await f.flush();f.beginIdentityChange();await f.flush();assert.equal(f.tree(),null);
    assert.equal(continuations(f)[0].signal.aborted,true);held.resolve(result(11,1));await f.flush();
    assert.equal(continuations(f).length,1);assert.equal(f.tree(),null);
  }finally{held.resolve(result());f.close();}
});
test('late old-identity replies cannot replace the new identity result',async()=>{
  const f=fixture(),held=deferred(),oldId=f.actor.identityId;
  f.read=call=>call.actor.identityId===oldId?held.promise:summary();
  try{f.mount();await f.flush();f.actor={...f.actor,identityId:id(3)};f.rerender();await f.flush();
    assert.equal(f.calls[0].signal.aborted,true);assert.equal(f.tree(),null);held.resolve(summary(12));await f.flush();
    assert.equal(f.tree(),null);assert.equal(continuations(f).length,0);
    assert.deepEqual(f.calls.map(call=>call.body.p_expected_identity_id),[oldId,id(3)]);
  }finally{held.resolve(summary());f.close();}
});
test('unmount removes subscriptions and late work cannot update component state',async()=>{
  const f=fixture(),held=deferred();f.continue=()=>held.promise;f.mount();await f.flush();f.close();
  assert.equal(f.listenerCount(),0);assert.equal(f.timerCount(),0);assert.equal(continuations(f)[0].signal.aborted,true);
  held.resolve(result(11,1));await f.flush();assert.equal(f.staleStateWrites,0);assert.equal(continuations(f).length,1);
});
test('effect replay aborts the discarded read and only the active effect may continue',async()=>{
  const f=fixture();try{f.mount();f.replayEffects();await f.flush();
    assert.equal(f.calls[0].signal.aborted,true);assert.equal(continuations(f).length,1);assert.equal(f.tree(),null);
  }finally{f.close();}
});
test('another tab holding the lock permits only a read until an explicit retry can acquire it',async()=>{
  const f=fixture();f.lockHeld=true;
  try{f.mount();await f.flush();assert.equal(continuations(f).length,0);assert.match(f.text(),/ootab jätkamist/);
    f.lockHeld=false;f.click('Proovi uuesti');await f.flush();assert.equal(continuations(f).length,1);assert.equal(f.tree(),null);
  }finally{f.close();}
});
test('a browser without Web Locks still uses one bounded server-protected maintenance run',async()=>{
  const f=fixture({noLocks:true});try{f.mount();await f.flush();assert.equal(continuations(f).length,1);
    assert.equal(f.tree(),null);assert.equal(f.lockCalls.length,0);
  }finally{f.close();}
});
for(const state of ['hidden','offline','identity pending'])
  test('initial '+state+' state cannot start an automatic mutation',async()=>{
    const f=fixture();if(state==='hidden')f.hide();else if(state==='offline')f.offline();else f.identityPending=true;
    try{f.mount();await f.flush();assert.equal(continuations(f).length,0);assert.equal(f.calls.length,1);
      assert.match(f.text(),/ootab jätkamist/);
    }finally{f.close();}
  });
for(const key of [null,'active-identity','sb-synthetic-auth-token'])
  test('cross-tab storage invalidation '+String(key)+' aborts old work without waiting for a response',async()=>{
    const f=fixture(),held=deferred();f.continue=()=>held.promise;
    try{f.mount();await f.flush();f.storage(key);await f.flush();assert.equal(f.tree(),null);
      assert.equal(continuations(f)[0].signal.aborted,true);held.resolve(result(11,1));await f.flush();
      assert.equal(f.tree(),null);assert.equal(continuations(f).length,1);
    }finally{held.resolve(result());f.close();}
  });
test('unrelated storage updates do not interrupt a bounded continuation',async()=>{
  const f=fixture(),held=deferred();f.continue=()=>held.promise;
  try{f.mount();await f.flush();f.storage('unrelated-display-preference');await f.flush();
    assert.equal(continuations(f)[0].signal.aborted,false);assert.match(f.text(),/Korrastame/);
    held.resolve(result());await f.flush();assert.equal(f.tree(),null);
  }finally{held.resolve(result());f.close();}
});
test('three-pass cap is visible as a recoverable incomplete state without automatic polling',async()=>{
  const f=fixture();f.continue=async()=>result(12,1);
  try{f.mount();await f.flush();assert.equal(continuations(f).length,3);assert.match(f.text(),/veel pooleli/);
    assert.equal(f.timerCount(),0);await f.advance(300_000);assert.equal(continuations(f).length,3);
    assert.doesNotMatch(f.text(),/256|MiB|49126/);
  }finally{f.close();}
});
test('publication diagnostic copy includes only a validated cleanup report',async()=>{
  for(const valid of [true,false]){const f=fixture({recovery:true});
    f.detail={code:'capacity_bytes',stage:'prepare',cleanupReport:valid?reportFixture:{...reportFixture,token:'private-token'}};
    try{f.mount();await f.flush();f.click('Kopeeri tõrkeinfo');await f.flush();assert.equal(f.copied.length,1);
      const copied=JSON.parse(f.copied[0]);assert.equal(copied.format,'selqiro-publication-recovery-v1');
      assert.equal(Object.hasOwn(copied,'cleanupReport'),valid);assert.ok(!f.copied[0].includes('private-token'));
    }finally{f.close();}
  }
});
