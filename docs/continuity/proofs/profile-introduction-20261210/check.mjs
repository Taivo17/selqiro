// Bounded candidate UI check. Actual profile render/editor; controlled read/actor/HTTP boundaries.
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {readFile, writeFile, mkdir, readdir, stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';

// Run from the repository root or pass its path first; pass a proof output directory second.
const root=path.resolve(process.env.SELQIRO_SOURCE_ROOT || process.argv[2] || process.cwd());
const output=path.resolve(process.env.SELQIRO_PROFILE_PROOF || process.argv[3] || 'profile-introduction-ui-proof');
const require=createRequire(path.join(root,'package.json')), sha=value=>createHash('sha256').update(value).digest('hex');
await mkdir(output,{recursive:true});
const proof={format:'selqiro-profile-introduction-ui-check-v1',started_at:new Date().toISOString(),source_root:root,
  boundary:'PublicProfilePage and its actual child section components are rendered with React SSR and shown in Chromium with the candidate production CSS. Profile data is synthetic; child read hooks supply controlled loading states. Provider controls are anonymous, map coordinates absent. Editor uses the existing profile-location-v1 synthetic actor/RPC/HTTP fixture with actual editor, hook, session and client. No Next server, live backend, account, DB, storage or production write is exercised.',
  cases:[],screenshots:[],inputs:[],page_errors:[],external_requests:[],failures:[]};
const {React,renderToStaticMarkup}=require(path.join(root,'tests/publication-followup-v1/client-render-runtime.cjs'));
const {loader}=require(path.join(root,'tests/helpers/jobs-public-loader.cjs'));
let language='et', profile;
const noop=()=>{}, categories={loading:false,error:null,categories:[],retry:noop}, results={error:null,page:null,retry:noop};
const publicOverrides={
  'src/shared/i18n/V2LanguageProvider.tsx':{useV2Translation:catalog=>({language,t:(key,params)=>translate(language,catalog,key,params)})},
  'src/features/public-profile/model/usePublicProfile.ts':{usePublicProfile:()=>({profile,loading:false,error:null})},
  'src/features/viewer-provider-controls/components/ProviderControlsBoundary.tsx':{__esModule:true,default:({children})=>children,useProviderControlsContext:()=>null},
  'src/features/public-profile/model/usePublicProfileListingView.ts':{PROFILE_LISTING_PREVIEW_SIZE:4,usePublicProfileListingView:()=>({loading:true,categories,results,selectedCategoryId:null,items:[],visibleItems:[]})},
  'src/features/public-profile/model/usePublicProfileServiceView.ts':{PROFILE_SERVICE_PREVIEW_SIZE:4,usePublicProfileServiceView:()=>({loading:true,error:null,categories,results,selectedCategoryId:null,services:[]})},
  'src/features/service-category-selection/model/useServiceCategories.ts':{useServiceCategories:()=>({categories:[]})},
  'src/features/public-profile/model/usePublicProfileProductShowcases.ts':{usePublicProfileProductShowcases:()=>({showcases:[],loading:true,error:null})},
  'src/features/jobs/model/usePublicJobs.ts':{usePublicJobs:()=>({loading:true,error:null,page:null})},
  'src/shared/supabase/browserClient.ts':{supabaseBrowserClient:new Proxy({},{get:()=>{throw new Error('Public fixture attempted backend use');}})},
  'lib/supabase.ts':{supabase:new Proxy({},{get:()=>{throw new Error('Public fixture attempted backend use');}})},
};
const load=loader(publicOverrides), {getCatalogTranslation:translate}=load('lib/i18n/useTranslation.ts');
const {default:PublicProfilePage}=load('src/features/public-profile/components/PublicProfilePage.tsx');
const {publicUiMessages}=load('lib/i18n/catalogs/publicUi.ts'), {jobMessages}=load('src/features/jobs/model/jobMessages.ts');
const baseProfile={identityId:'22222222-2222-4222-8222-222222222222',identityType:'private',legacyUserId:null,
  displayName:'Näidisprofiil',slug:'test-profile',bio:null,avatarUrl:null,bannerUrl:null,bannerDominantColor:null,
  country:'Eesti',city:'Paide',locationLabel:'Paide',locationVisibility:'city',mapLocation:null,businessMapPoint:null,
  websiteUrl:'https://example.test',businessAddress:null};
const multiline='Tutvustan siin enda tegemisi.\nTeine rida jääb eraldi.\n\nKolmas lõik on samuti alles.';
const variants={multiline:{bio:multiline},english:{bio:multiline,language:'en'},empty:{bio:''},null:{bio:null},whitespace:{bio:' \n\t '},
  html:{bio:'<img data-injected="yes" src="x" onerror="window.__attack=1"> & <script>window.__attack=1</script>'},long:{bio:'X'.repeat(2000)}};
const publicHtml=new Map();
const documentHtml=(content,lang='et',script='')=>'<!doctype html><html lang="'+lang+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/app.css"></head><body style="margin:0;background:#fafafa;font-family:Arial,sans-serif">'+content+script+'</body></html>';
for(const [name,value] of Object.entries(variants)) {
  language=value.language||'et';profile={...baseProfile,bio:value.bio};
  const content=renderToStaticMarkup(React.createElement(PublicProfilePage,{slug:profile.slug}));
  publicHtml.set('/public/'+name,documentHtml('<main style="max-width:1280px;margin:0 auto;padding:24px 16px;box-sizing:border-box">'+content+'</main>',language));
}
proof.public_read_boundaries=Object.keys(publicOverrides);
const inputMap=new Map(load.inputs);
for(const file of ['tests/helpers/jobs-public-loader.cjs','tests/publication-followup-v1/client-render-runtime.cjs','tests/profile-location-v1/browser-fixture.jsx']) inputMap.set(file,sha(await readFile(path.join(root,file))));

// Reuse existing actual editor fixture; no duplicated location suite or alternate save implementation.
const fixture=path.join(root,'tests/profile-location-v1/browser-fixture.jsx'), webpack=require('next/dist/compiled/webpack/webpack').webpack;
const loaderPath=path.join(output,'typescript-loader.cjs');
await writeFile(loaderPath,`const ts=require(${JSON.stringify(require.resolve('typescript'))});module.exports=function(source){return ts.transpileModule(source,{fileName:this.resourcePath,compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;};`);
const mockSources={
  'next/link':`import React from 'react';export default function Link({href,children,prefetch,...props}){return <a href={href} {...props}>{children}</a>;}`,
  'src/shared/i18n/V2LanguageProvider.tsx':`import {fixture} from ${JSON.stringify(fixture)};import {getCatalogTranslation} from ${JSON.stringify(path.join(root,'lib/i18n/useTranslation.ts'))};export const useV2Translation=catalog=>({language:fixture.language,t:(key,params)=>getCatalogTranslation(fixture.language,catalog,key,params)});`,
  'src/features/listing-conversation/model/useConversationActor.ts':`export {useFixtureActor as useConversationActor} from ${JSON.stringify(fixture)};`,
  'src/shared/supabase/browserClient.ts':`import {fixture} from ${JSON.stringify(fixture)};export const supabaseBrowserClient={rpc:(...args)=>fixture.rpc(...args)};`,
  'src/features/v2-shell/model/identityEvents.ts':`import {fixture} from ${JSON.stringify(fixture)};export const notifyIdentityResolutionNeeded=()=>{fixture.acknowledged++;};`,
  'src/features/profile-media/model/useProfileMediaEditor.ts':`export const useProfileMediaEditor=()=>({view:null});`,
  'src/features/profile-media/components/ProfileMediaEditor.tsx':`export default function MediaBoundary(){return null;}`,
};
const mocks=new Map();
for(const [index,[key,value]] of Object.entries(mockSources).entries()) {const file=path.join(output,`mock-${index}.jsx`);await writeFile(file,value);mocks.set(key,file);}
const compiler=webpack({mode:'production',target:'web',context:root,entry:fixture,output:{path:output,filename:'editor.js'},optimization:{minimize:false},
  resolve:{extensions:['.tsx','.ts','.jsx','.js'],modules:[path.join(root,'node_modules'),'node_modules']},
  module:{rules:[{test:/\.(?:tsx?|jsx)$/,exclude:/node_modules/,use:[{loader:loaderPath}]}]},
  plugins:[new webpack.NormalModuleReplacementPlugin(/.*/,resource=>{
    if(mocks.has(resource.request)){resource.request=mocks.get(resource.request);return;}
    const candidate=resource.request.startsWith('@/')?path.join(root,resource.request.slice(2)):resource.request.startsWith('.')?path.resolve(resource.context,resource.request):resource.request;
    for(const suffix of ['','.ts','.tsx']){const relative=path.relative(root,candidate+suffix).split(path.sep).join('/');if(mocks.has(relative)){resource.request=mocks.get(relative);return;}}
  })]});
const stats=await new Promise((resolve,reject)=>compiler.run((error,stats)=>error?reject(error):stats.hasErrors()?reject(new Error(stats.toString({all:false,errors:true}))):resolve(stats)));
await new Promise((resolve,reject)=>compiler.close(error=>error?reject(error):resolve()));
for(const file of stats.compilation.fileDependencies) if(file.startsWith(root+path.sep)&&!file.includes('/node_modules/')&&(await stat(file)).isFile()) inputMap.set(path.relative(root,file).split(path.sep).join('/'),sha(await readFile(file)));
proof.editor_boundaries=Object.keys(mockSources);proof.inputs=[...inputMap].sort(([a],[b])=>a.localeCompare(b)).map(([path,sha256])=>({path,sha256}));
async function files(dir){return (await Promise.all((await readdir(dir,{withFileTypes:true})).map(file=>file.isDirectory()?files(path.join(dir,file.name)):path.join(dir,file.name)))).flat();}
const cssFiles=(await files(path.join(root,'.next/static'))).filter(file=>file.endsWith('.css')).sort();assert.ok(cssFiles.length);
const cssParts=await Promise.all(cssFiles.map(file=>readFile(file))), css=Buffer.concat(cssParts), js=await readFile(path.join(output,'editor.js'));
proof.css=cssFiles.map((file,index)=>({path:path.relative(root,file),sha256:sha(cssParts[index])}));proof.build_id=(await readFile(path.join(root,'.next/BUILD_ID'),'utf8')).trim();
proof.harness_sha256=sha(await readFile(fileURLToPath(import.meta.url)));proof.editor_bundle_sha256=sha(js);
const server=createServer((request,response)=>{
  const url=new URL(request.url,'http://localhost');
  if(url.pathname==='/app.css'){response.setHeader('content-type','text/css');response.end(css);}
  else if(url.pathname==='/editor.js'){response.setHeader('content-type','application/javascript');response.end(js);}
  else if(url.pathname==='/editor'){response.setHeader('content-type','text/html');response.end(documentHtml('<div id="root"></div>','et','<script src="/editor.js"></script>'));}
  else if(publicHtml.has(url.pathname)){response.setHeader('content-type','text/html');response.end(publicHtml.get(url.pathname));}
  else {response.statusCode=404;response.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin=`http://127.0.0.1:${server.address().port}`, browserModules=process.env.SELQIRO_BROWSER_MODULES||process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;
const {chromium}=browserModules?require(path.join(browserModules,'playwright')):require('playwright');
let browser,page;
const geometry=()=>({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,intro:(()=>{const p=document.querySelector('[aria-labelledby="profile-introduction-title"] p');if(!p)return null;const r=p.getBoundingClientRect(),s=getComputedStyle(p);return {left:r.left,right:r.right,height:r.height,clientWidth:p.clientWidth,scrollWidth:p.scrollWidth,whiteSpace:s.whiteSpace,overflowWrap:s.overflowWrap,lineHeight:s.lineHeight};})()});
async function screenshot(name){const file=path.join(output,name+'.png');await page.screenshot({path:file,fullPage:true});proof.screenshots.push({file:path.basename(file),sha256:sha(await readFile(file))});}
try{
  let executablePath=process.env.SELQIRO_BROWSER_EXECUTABLE, args=['--disable-dev-shm-usage'];
  if(process.env.SELQIRO_BROWSER_HELPER){const imported=require(path.resolve(process.env.SELQIRO_BROWSER_HELPER)),helper=imported.default||imported;executablePath=executablePath||await helper.executablePath();args=helper.args;}
  browser=await chromium.launch({headless:true,executablePath,args});proof.browser=browser.version();
  const context=await browser.newContext({viewport:{width:1280,height:1000}});page=await context.newPage();
  page.on('pageerror',error=>proof.page_errors.push(error.message));
  await page.route('**/*',route=>{if(new URL(route.request().url()).origin===origin)return route.continue();proof.external_requests.push(route.request().url());return route.abort();});
  for(const [name,value] of Object.entries(variants)){
    await page.goto(origin+'/public/'+name);const intro=page.locator('[aria-labelledby="profile-introduction-title"]'), present=!!value.bio?.trim();
    assert.equal(await intro.count(),present?1:0);
    if(present){assert.equal(await intro.locator('p').textContent(),value.bio);assert.equal(await intro.locator('h2').textContent(),value.language==='en'?'Introduction':'Tutvustus');
      assert.equal(await page.evaluate(text=>{const walk=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let count=0,node;while(node=walk.nextNode())if(node.textContent===text)count++;return count;},value.bio),1);}
    const lang=value.language||'et', expected=[...(present?[lang==='en'?'Introduction':'Tutvustus']:[]),translate(lang,publicUiMessages,'what_this_profile_offers'),translate(lang,publicUiMessages,'services_offered'),translate(lang,publicUiMessages,'this_profile_s_listings'),translate(lang,jobMessages,'jobs'),'Paide'];
    assert.deepEqual((await page.locator('h2').allTextContents()).map(text=>text.trim()),expected);assert.equal(await page.locator('button').count(),0,'Anonymous controlled read fixture contains an inert public action');
    assert.equal(await page.locator('[data-profile-marketplace]').count(),1);assert.equal(await page.locator('[data-profile-services]').count(),1);
    if(name==='html'){assert.equal(await page.locator('[data-injected],script').count(),0);assert.equal(await page.evaluate(()=>window.__attack),undefined);}
    if(name==='multiline'){const g=await page.evaluate(geometry);assert.equal(g.intro.whiteSpace,'pre-line');assert.ok(g.intro.height>=4*parseFloat(g.intro.lineHeight));await screenshot('public-desktop-multiline');}
    proof.cases.push({name:'Public render: '+name,present,textOccurrences:present?1:0,childHeadings:expected});
  }
  for(const width of [320,390,1280]){
    await page.setViewportSize({width,height:900});await page.goto(origin+'/public/long');const g=await page.evaluate(geometry);
    assert.ok(g.scrollWidth<=width+1,`Page overflow at ${width}px`);assert.ok(g.intro.scrollWidth<=g.intro.clientWidth+1);assert.ok(g.intro.left>=0&&g.intro.right<=width);assert.equal(g.intro.overflowWrap,'anywhere');assert.ok(g.intro.height>parseFloat(g.intro.lineHeight));
    if(width===320)await screenshot('public-mobile-320-long-text');proof.cases.push({name:`2000 unbroken characters at ${width}px`,geometry:g});
  }
  await page.setViewportSize({width:390,height:844});await page.goto(origin+'/public/multiline');const mobile=await page.evaluate(geometry);assert.ok(mobile.scrollWidth<=390);await screenshot('public-mobile-390-multiline');
  await page.goto(origin+'/editor');await page.locator('#profile-bio:not([disabled])').waitFor();
  assert.equal(await page.locator('label[for="profile-bio"]').innerText(),'Tutvustus (Valikuline)');assert.equal(await page.locator('#profile-bio').getAttribute('required'),null);
  assert.equal(await page.locator('#profile-bio-help').textContent(),'Tutvusta ennast või oma ettevõtet. Tekst püsib avalikul profiilil, kuni seda muudad või eemaldad.');
  await page.locator('#profile-bio').fill(multiline);await page.getByRole('button',{name:'Salvesta muudatused',exact:true}).click();
  await page.waitForFunction(()=>window.__profileLocation.saves.length===1&&document.querySelector('#profile-bio')?.disabled===false);
  const save=await page.evaluate(()=>({body:window.__profileLocation.saves[0],saved:window.__profileLocation.saved,requests:window.__profileLocation.requests.map(item=>item.url)}));
  assert.equal(save.body.patch.bio,multiline);assert.deepEqual(save.body.location,{action:'keep'});assert.equal(save.body.patch.country,'Eesti');assert.equal(save.body.patch.city,'Paide');assert.equal(save.saved.profile.bio,multiline);assert.equal(save.saved.location,null);
  assert.deepEqual(save.requests,['/api/v2/profile-location/save-v3']);assert.equal(await page.locator('#profile-bio-count').textContent(),`${Array.from(multiline).length} / 2000`);
  const editorGeometry=await page.evaluate(geometry);assert.ok(editorGeometry.scrollWidth<=390);await page.locator('#profile-bio').scrollIntoViewIfNeeded();await screenshot('editor-mobile-390-saved-introduction');
  await page.evaluate(()=>{window.__profileLocation.language='en';window.__profileLocation.refresh();});await page.locator('#profile-bio:not([disabled])').waitFor();
  await page.getByLabel('Introduction (Optional)',{exact:true}).waitFor();assert.equal(await page.locator('#profile-bio-help').textContent(),'Introduce yourself or your business. This text stays on your public profile until you edit or remove it.');
  assert.equal(await page.locator('#profile-bio').inputValue(),multiline);assert.equal(await page.evaluate(()=>window.__profileLocation.saves.length),1);
  proof.cases.push({name:'Actual owner editor: optional ET/EN intro, one synthetic existing save preserves legacy locality, reread retains intro',request:save.body,saved:save.saved,geometry:editorGeometry});
  assert.deepEqual(proof.page_errors,[]);assert.deepEqual(proof.external_requests,[]);proof.status='PASS';await context.close();
}catch(error){proof.status='FAIL';proof.failures.push({message:error.message,stack:error.stack});if(page){await writeFile(path.join(output,'failure.html'),await page.content());await screenshot('failure');}process.exitCode=1;}
finally{
  proof.input_drift=[];for(const input of proof.inputs)if(sha(await readFile(path.join(root,input.path)))!==input.sha256)proof.input_drift.push(input.path);
  if(proof.input_drift.length){proof.status='FAIL';process.exitCode=1;}proof.finished_at=new Date().toISOString();await writeFile(path.join(output,'report.json'),JSON.stringify(proof,null,2));
  await browser?.close();await new Promise(resolve=>server.close(resolve));console.log(`${proof.status}: ${proof.cases.length} bounded cases; ${path.join(output,'report.json')}`);
}
