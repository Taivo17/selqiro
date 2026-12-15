'use strict';
// Actual TS hooks and shared controllers with deterministic scheduling. This is
// deliberately not a React DOM, browser, network or Supabase implementation.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
const root=path.resolve(__dirname,'../..'), tick=()=>new Promise(resolve=>setImmediate(resolve));
function hookHarness(overrides={},surface={}){
 const cells=[],cache=new Map(),pending=[],timers=new Map(),listeners=new Map();let cursor=0,dirty=true,render,current,timerId=0,now=0;
 const React={
  useState(initial){const i=cursor++;if(!cells[i])cells[i]={value:typeof initial==='function'?initial():initial};const cell=cells[i];return[cell.value,value=>{const next=typeof value==='function'?value(cell.value):value;if(!Object.is(cell.value,next)){cell.value=next;dirty=true;}}];},
  useRef(initial){const i=cursor++;if(!cells[i])cells[i]={current:initial};return cells[i];},
  useEffect(effect,deps){const i=cursor++,old=cells[i];if(!old||!deps||deps.some((value,index)=>!Object.is(value,old.deps?.[index])))pending.push(()=>{old?.cleanup?.();const cell={deps,effect};cells[i]=cell;cell.cleanup=effect();});},
  useMemo(fn,deps){const i=cursor++,old=cells[i];if(!old||deps.some((value,index)=>!Object.is(value,old.deps[index])))cells[i]={deps,value:fn()};return cells[i].value;},
  useCallback(fn,deps){return React.useMemo(()=>fn,deps);},
  useSyncExternalStore(subscribe,snapshot){React.useEffect(()=>subscribe(()=>{dirty=true;}),[subscribe]);return snapshot();},
  useId(){const ref=React.useRef('test-id-'+cursor);return ref.current;},
 };React.useLayoutEffect=React.useEffect;
 if(overrides.react?.useTransition)React.useTransition=overrides.react.useTransition;
 const schedule=(fn,delay=0)=>{const id=++timerId;timers.set(id,{fn,at:now+delay});return id;},cancel=id=>timers.delete(id);
 const window={location:{pathname:'/v2/products',search:'?country=EE'},history:{scrollRestoration:'auto',state:null,replaceState(){}},scrollY:0,scrollTo(){},
  setTimeout:schedule,clearTimeout:cancel,addEventListener(name,fn){if(!listeners.has(name))listeners.set(name,new Set());listeners.get(name).add(fn);},removeEventListener(name,fn){listeners.get(name)?.delete(fn);},...surface.window};
 const document={querySelectorAll:()=>[],getElementById:()=>null,...surface.document};
 function load(name){const file=path.resolve(root,name),relative=path.relative(root,file).split(path.sep).join('/');
  if(Object.hasOwn(overrides,relative))return overrides[relative];if(cache.has(file))return cache.get(file).exports;
  if(relative.endsWith('.css'))return {__esModule:true,default:new Proxy({},{get:(_target,key)=>String(key)})};
  const module={exports:{}};cache.set(file,module);
  const compiled=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file,compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,esModuleInterop:true,jsx:ts.JsxEmit.ReactJSX}});
  const local=request=>{if(request==='react')return React;if(request==='react/jsx-runtime')return{jsx:(type,props,key)=>({type,props,key}),jsxs:(type,props,key)=>({type,props,key}),Fragment:Symbol.for('fragment')};if(Object.hasOwn(overrides,request))return overrides[request];if(!request.startsWith('.')&&!request.startsWith('@/'))return require(request);
   const resolved=request.startsWith('@/')?path.join(root,request.slice(2)):path.resolve(path.dirname(file),request);return load(fs.existsSync(resolved)?resolved:fs.existsSync(resolved+'.ts')?resolved+'.ts':resolved+'.tsx');};
  vm.runInThisContext('(function(module,exports,require,window,document,setTimeout,clearTimeout){'+compiled.outputText+'\n})',{filename:file})(module,module.exports,local,window,document,schedule,cancel);return module.exports;
 }
 function draw(){let n=0;while(dirty){if(++n>80)throw Error('hook_did_not_settle');dirty=false;cursor=0;current=render();pending.splice(0).forEach(effect=>effect());}return current;}
 return{load,window,document,get current(){return current;},mount(fn){render=fn;draw();},rerender(){dirty=true;draw();},async flush(){for(let n=0;n<6;n++){draw();await tick();}draw();},advance(ms){const target=now+ms;let count=0;while(true){const next=[...timers].filter(([,task])=>task.at<=target).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;if(++count>100)throw Error('timer_loop');now=next[1].at;timers.delete(next[0]);next[1].fn();}now=target;draw();},emit(name){for(const fn of listeners.get(name)||[])fn();draw();},replayEffects(){for(const cell of cells)if(cell?.effect){cell.cleanup?.();cell.cleanup=cell.effect();}draw();},close(){for(const cell of cells)cell?.cleanup?.();timers.clear();}};
}
function nodes(root,predicate){const found=[];function visit(value){if(Array.isArray(value)){value.forEach(visit);return;}if(!value||typeof value!=='object')return;if(predicate(value))found.push(value);visit(value.props?.children);}visit(root);return found;}
module.exports={hookHarness,nodes};
