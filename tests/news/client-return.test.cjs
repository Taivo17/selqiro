const test=require('node:test'),assert=require('node:assert/strict');
const {loader,U,I,P,S,OTHER,serviceId,jobId}=require('./client-fixtures.cjs');
function fixture(run){
  const previousWindow=Object.getOwnPropertyDescriptor(globalThis,'window'),previousDocument=Object.getOwnPropertyDescriptor(globalThis,'document');
  const storage=new Map(), browser={scrollY:320,location:{pathname:'/v2/news',search:'',hash:'',href:'https://test.invalid/v2/news'},
    history:{state:{nextInternal:true},replaceState(state){this.state=state;}},sessionStorage:{getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value),removeItem:key=>storage.delete(key)},scrollTo({top}){this.scrollY=top;}};
  Object.defineProperty(globalThis,'window',{configurable:true,value:browser});Object.defineProperty(globalThis,'document',{configurable:true,value:{querySelectorAll:()=>[]}});
  const load=loader(), api=load('src/features/news/model/newsReturnContext.ts');
  const resume={snapshot:S,periodOffset:0,groupCursor:'g1',previousGroupCursors:[null],collection:{publisherIdentityId:P,kind:'listings',cursor:'c2',previousCursors:[null,'c1']}};
  const input={userId:U,identityId:I,resume,anchor:'listing:8',anchorTop:140,targetHref:'/v2/listing/8'};
  function navigate(path){browser.location.pathname=path;browser.location.href='https://test.invalid'+path;browser.history.state={nextInternal:true};}
  try{return run({api,browser,storage,resume,input,navigate});}finally{if(previousWindow)Object.defineProperty(globalThis,'window',previousWindow);else delete globalThis.window;if(previousDocument)Object.defineProperty(globalThis,'document',previousDocument);else delete globalThis.document;}
}
test('detail return is tied to this history entry and ID; next internals and same snapshot are preserved',()=>fixture(({api,browser,input,navigate})=>{
  api.saveNewsReturn(input);assert.equal(browser.history.state.nextInternal,true);
  navigate('/v2/listing/8');assert.equal(api.readNewsDetailReturn('9'),null);
  const detail=api.readNewsDetailReturn('8');assert.equal(detail.resume.snapshot,S);
  api.prepareNewsReturn(detail);navigate('/v2/news');
  assert.deepEqual(api.readNewsSourceReturn(U,I).resume,input.resume);assert.equal(api.readNewsSourceReturn(U,OTHER),null);assert.equal(api.readNewsSourceReturn(OTHER,I),null);
}));
test('direct detail entry has no invented News return and unrelated route cannot adopt a pending context',()=>fixture(({api,input,navigate})=>{
  navigate('/v2/listing/8');assert.equal(api.readNewsDetailReturn('8'),null);
  navigate('/v2/news');api.saveNewsReturn(input);navigate('/v2/listing/99');assert.equal(api.readNewsDetailReturn('99'),null);
}));
test('service detail return restores the selected service collection, snapshot and service anchor without cross-content adoption',()=>fixture(({api,input,navigate})=>{
  const id=serviceId(8),serviceInput={...input,anchor:'service:'+id,targetHref:'/v2/service/'+id,resume:{...input.resume,collection:{...input.resume.collection,kind:'services'}}};
  navigate('/v2/service/'+id);assert.equal(api.readNewsDetailReturn(id),null);
  navigate('/v2/news');api.saveNewsReturn(serviceInput);navigate('/v2/horse-offer/'+id);assert.equal(api.readNewsDetailReturn(id),null);
  navigate('/v2/service/'+id);const detail=api.readNewsDetailReturn(id);assert.equal(detail.version,3);assert.equal(detail.anchor,serviceInput.anchor);
  assert.equal(detail.resume.collection.kind,'services');assert.equal(detail.resume.snapshot,S);
  api.prepareNewsReturn(detail);navigate('/v2/news');assert.deepEqual(api.readNewsSourceReturn(U,I).resume,serviceInput.resume);
}));
test('old News metadata, invalid service IDs and service URLs with query or external targets are rejected',()=>fixture(({api,input})=>{
  api.saveNewsReturn(input);const context=api.readNewsSourceReturn(U,I);
  for(const patch of [{version:1},{version:2},{targetHref:'/v2/service/not-a-service'},{targetHref:'/v2/service/'+'0'.repeat(36)},
    {targetHref:'/v2/service/00000000-0000-0000-0000-000000000000'},{targetHref:'/v2/service/'+serviceId(1)+'?redirect=//evil.invalid'},
    {targetHref:'https://evil.invalid/v2/service/'+serviceId(1)}])assert.equal(api.normalizeNewsReturn({...context,...patch}),null);
}));
test('job detail returns to its job collection and captured actor, never another offer type with the same id',()=>fixture(({api,input,navigate})=>{
  const id=jobId(8),jobInput={...input,anchor:'job:'+id,targetHref:'/v2/job/'+id,resume:{...input.resume,collection:{...input.resume.collection,kind:'jobs'}}};
  navigate('/v2/job/'+id);assert.equal(api.readNewsDetailReturn(id),null);
  navigate('/v2/news');api.saveNewsReturn(jobInput);navigate('/v2/service/'+id);assert.equal(api.readNewsDetailReturn(id),null);
  navigate('/v2/job/'+id);const detail=api.readNewsDetailReturn(id);assert.equal(detail.version,3);assert.equal(detail.anchor,jobInput.anchor);
  assert.equal(detail.resume.collection.kind,'jobs');assert.equal(detail.resume.snapshot,S);
  api.prepareNewsReturn(detail);navigate('/v2/news');assert.equal(api.readNewsSourceReturn(U,OTHER),null);
  assert.deepEqual(api.readNewsSourceReturn(U,I).resume,jobInput.resume);
  for(const targetHref of ['/v2/job/not-a-job','/v2/job/00000000-0000-0000-0000-000000000000','/v2/job/'+id+'?return=elsewhere'])
    assert.equal(api.normalizeNewsReturn({...detail,targetHref}),null);
}));
test('stored return payload whitelists metadata and excludes content, bearer, arbitrary URLs and excessive history',()=>fixture(({api,input,storage,browser})=>{
  api.saveNewsReturn({...input,title:'Private title',accessToken:'secret',resume:{...input.resume,content:['private']}});
  const serialized=JSON.stringify(browser.history.state)+[...storage.values()].join('');assert.doesNotMatch(serialized,/Private title|secret|private/);
  const context=api.readNewsSourceReturn(U,I);
  for(const patch of [{targetHref:'https://evil.invalid/'},{targetHref:'//evil.invalid/'},{createdAt:Date.now()-3*60*60*1000},
    {resume:{...input.resume,previousGroupCursors:Array(21).fill(null)}},{anchor:'[data-secret]'}])assert.equal(api.normalizeNewsReturn({...context,...patch}),null);
}));
test('restore aligns a surviving anchor and falls back to saved scroll when content has disappeared',()=>fixture(({api,browser})=>{
  globalThis.document.querySelectorAll=()=>[{dataset:{newsAnchor:'listing:8'},closest:()=>null,getBoundingClientRect:()=>({top:200})}];
  api.restoreNewsAnchor({anchor:'listing:8',anchorTop:140,scrollY:1000});assert.equal(browser.scrollY,380);
  api.restoreNewsAnchor({anchor:'listing:missing',anchorTop:140,scrollY:1000});assert.equal(browser.scrollY,1000);
}));
test('return reveals a mobile strip offer on either side while restoring the saved vertical anchor',()=>fixture(({api,browser})=>{
  const moves=[],strip={clientWidth:300,scrollWidth:900,scrollLeft:0,getBoundingClientRect:()=>({left:40,right:340}),
    scrollBy({left}){moves.push(left);this.scrollLeft+=left;}};
  const card={dataset:{newsAnchor:'listing:8'},closest:()=>strip,
    getBoundingClientRect:()=>({top:200,left:540-strip.scrollLeft,right:740-strip.scrollLeft})};
  globalThis.document.querySelectorAll=()=>[card];
  api.restoreNewsAnchor({anchor:'listing:8',anchorTop:140,scrollY:1000});
  assert.equal(strip.scrollLeft,400);assert.equal(browser.scrollY,380);
  assert.deepEqual(moves,[400]);
  strip.scrollLeft=600;browser.scrollY=320;
  api.restoreNewsAnchor({anchor:'listing:8',anchorTop:140,scrollY:1000});
  assert.equal(strip.scrollLeft,500);assert.equal(browser.scrollY,380);
  assert.deepEqual(moves,[400,-100]);
}));
test('return leaves a visible offer and a desktop grid horizontal position alone',()=>fixture(({api})=>{
  const strip={clientWidth:300,scrollWidth:900,getBoundingClientRect:()=>({left:40,right:340}),scrollBy(){assert.fail('horizontal movement is unnecessary');}};
  const card={dataset:{newsAnchor:'listing:8'},closest:()=>strip,getBoundingClientRect:()=>({top:200,left:50,right:250})};
  globalThis.document.querySelectorAll=()=>[card];
  api.restoreNewsAnchor({anchor:'listing:8',anchorTop:140,scrollY:1000});
  strip.scrollWidth=300;card.getBoundingClientRect=()=>({top:200,left:400,right:600});
  api.restoreNewsAnchor({anchor:'listing:8',anchorTop:140,scrollY:1000});
}));
