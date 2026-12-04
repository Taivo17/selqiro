"use strict";
// Optional real-browser IndexedDB smoke. Required Node tests are kept separate.
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFile,execFileSync}=require('node:child_process'),{promisify}=require('node:util'),ts=require('typescript');
const root=path.resolve(__dirname,'..'),chromium=process.env.CHROMIUM_BIN||'/usr/bin/chromium';
let nativeBrowser=false;try{nativeBrowser=/Chrom(?:e|ium)/.test(execFileSync(chromium,['--version'],{encoding:'utf8',stdio:['ignore','pipe','ignore']}));}catch{/* Explicitly skipped when no actual native browser is installed. */}
function browserBundle(entry){
  const modules=new Map();
  function add(file){
    file=path.resolve(file);if(modules.has(file))return;assert.ok(file.startsWith(root+path.sep));
    const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file,compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText;
    const links={};modules.set(file,{code,links});
    for(const match of code.matchAll(/require\(["']([^"']+)["']\)/g)){
      assert.ok(match[1].startsWith('.'),'only local application modules');
      const target=path.resolve(path.dirname(file),match[1])+'.ts';links[match[1]]=target;add(target);
    }
  }
  add(entry);
  return `const definitions=${JSON.stringify(Object.fromEntries(modules))};const loaded={};
    function load(id){if(loaded[id])return loaded[id].exports;const m={exports:{}};loaded[id]=m;
      const d=definitions[id];new Function('require','module','exports',d.code)(name=>load(d.links[name]),m,m.exports);return m.exports;}
    const {createServiceDraftPhotoStore}=load(${JSON.stringify(path.resolve(entry))});`;
}
function serviceDraftPhotoSmokeHtml(){
  const entry=path.join(root,'src/entities/service/api/serviceDraftPhotoStore.ts');
  const script=browserBundle(entry)+`
  (async()=>{
    const checks=[],check=(value,label)=>{if(!value)throw Error(label);checks.push(label);};
    const equal=async(a,b)=>JSON.stringify([...new Uint8Array(await a.arrayBuffer())])===JSON.stringify([...new Uint8Array(await b.arrayBuffer())]);
    const id=n=>'aaaaaaaa-aaaa-4aaa-8aaa-'+String(n).padStart(12,'0');
    const actor={userId:id(1),identityId:id(2)},request=id(3),other=id(4),options={canAct:()=>true};
    const store=createServiceDraftPhotoStore(actor,null,options);
    const photo=async(n,bytes=new Blob(['prepared photo '+n]))=>{const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',await bytes.arrayBuffer()))].map(x=>x.toString(16).padStart(2,'0')).join('');
      return {preparation:{version:1,clientFileId:id(100+n),recipe:'original-v1',originalBytes:bytes.size,originalSha256:hash,uploadBytes:bytes.size,uploadSha256:hash},bytes};};
    if(!sessionStorage.getItem('photos-stored')){
      await store.write(request,await Promise.all(Array.from({length:10},(_,n)=>photo(n))));
      sessionStorage.setItem('photos-stored','yes');location.reload();return;
    }
    const restored=await store.read(request);check(restored.length===10,'ten native Blob records survive document reload');
    check(await equal(restored[7].bytes,(await photo(7)).bytes),'structured cloned photo bytes are exact');
    check(restored.every(p=>Object.keys(p).sort().join(',')==='bytes,preparation'),'cache contains only prepared bytes and proof');
    check((await createServiceDraftPhotoStore({...actor,identityId:id(9)},null,options).read(request)).length===0,'other identity cannot recover photos');
    check((await createServiceDraftPhotoStore({...actor,userId:id(8)},null,options).read(request)).length===0,'other user cannot recover photos');
    check((await createServiceDraftPhotoStore(actor,id(7),options).read(request)).length===0,'edit target cannot read create cache');
    check((await store.read(other)).length===0,'other request has no photo bytes');
    await store.write(other,[await photo(11)]);await store.clear(request);
    check((await store.read(request)).length===0&&(await store.read(other)).length===1,'terminal cleanup deletes only matching request');
    let active=true;const scoped=createServiceDraftPhotoStore(actor,null,{canAct:()=>active});active=false;
    await scoped.read(other).then(()=>{throw Error('inactive scope read accepted');},()=>checks.push('inactive scope is denied'));
    for(let n=0;n<7;n++)await store.write(id(20+n),[await photo(20+n)]);
    await store.write(id(30),[await photo(30)]).then(()=>{throw Error('ninth live draft accepted');},()=>checks.push('live draft count is bounded without evicting others'));
    check((await store.read(other)).length===1,'capacity refusal preserves existing draft');
    for(let n=0;n<7;n++)await store.clear(id(20+n));await store.clear(other);
    let now=Date.now();const aging=createServiceDraftPhotoStore(actor,null,{canAct:()=>true,now:()=>now});
    await aging.write(request,[await photo(40)]);now+=7*24*60*60*1000+1;
    check((await aging.read(request)).length===0,'expired bytes are not restored');
    await aging.write(other,[await photo(41)]);await aging.clear(other);
    const reopened=createServiceDraftPhotoStore(actor,null,options);
    check((await reopened.read(request)).length===0,'write prunes expired records physically');
    const big=new Blob([new Uint8Array(25*1024*1024)]),hash='a'.repeat(64);
    const oversized=Array.from({length:5},(_,n)=>({bytes:big,preparation:{version:1,clientFileId:id(200+n),recipe:'original-v1',originalBytes:big.size,originalSha256:hash,uploadBytes:big.size,uploadSha256:hash}}));
    await store.write(request,oversized).then(()=>{throw Error('oversized request accepted');},()=>checks.push('aggregate request bytes are bounded'));
    const noStorage=createServiceDraftPhotoStore(actor,null,{canAct:()=>true,factory:{open(){throw new DOMException('Full','QuotaExceededError');}}});
    await noStorage.write(request,[await photo(50)]).then(()=>{throw Error('quota error hidden');},()=>checks.push('browser quota exception is explicit'));
    const blocked=createServiceDraftPhotoStore(actor,null,{canAct:()=>true,factory:{open(){return {};}}});
    await blocked.read(request).then(()=>{throw Error('blocked request completed');},()=>checks.push('nonresponsive storage has a bounded deadline'));
    document.body.textContent=JSON.stringify({ok:true,checks});
  })().catch(error=>{document.body.textContent=JSON.stringify({ok:false,error:String(error),stack:error.stack});});`;
  return '<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\' \'unsafe-eval\'"><body>pending<script>'+script.replaceAll('</script','<\\/script')+'</script>';
}
module.exports={serviceDraftPhotoSmokeHtml};
test('native IndexedDB survives reload, isolates actor/identity/request, limits retention, and reports unavailable storage',
  {skip:!nativeBrowser,timeout:40000},async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'selqiro-draft-photos-'));
  try{
    fs.writeFileSync(path.join(dir,'index.html'),serviceDraftPhotoSmokeHtml());
    const {stdout}=await promisify(execFile)(chromium,['--headless','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--disable-background-networking',
      '--user-data-dir='+path.join(dir,'browser'),'--dump-dom','--virtual-time-budget=15000','file://'+path.join(dir,'index.html')],{timeout:30000,maxBuffer:2*1024*1024});
    const match=stdout.match(/<body>(\{.*?\})<\/body>/s);assert.ok(match,'browser completed its local storage checks: '+stdout.slice(-1200));
    const result=JSON.parse(match[1].replaceAll('&amp;','&').replaceAll('&lt;','<').replaceAll('&gt;','>'));
    assert.equal(result.ok,true,JSON.stringify(result));assert.equal(result.checks.length,16);
  }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
