import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {checkMobileLayout} from './mobile-browser-checks.mjs';
import {checkNewsServices} from './service-browser-checks.mjs';
import {checkNewsJobs} from './job-browser-checks.mjs';
import {checkNewsAvatars} from './avatar-browser-checks.mjs';
const require=createRequire(import.meta.url),root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const out=path.resolve(process.env.SELQIRO_NEWS_BROWSER_OUTPUT||path.join(root,'../checks/news-browser'));
await mkdir(out,{recursive:true});
const fixture=path.join(root,'tests/news/browser-fixture.jsx'),loader=path.join(out,'loader.cjs');
await writeFile(loader,`const ts=require(${JSON.stringify(require.resolve('typescript'))});module.exports=function(source){return ts.transpileModule(source,{fileName:this.resourcePath,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;};`);
const cssInjector=path.join(out,'inject-css.cjs');
await writeFile(cssInjector,`module.exports=function(){};module.exports.pitch=function(request){return 'const css=require('+JSON.stringify('!!'+request)+');const style=document.createElement("style");style.textContent=css.toString();document.head.appendChild(style);module.exports=css.locals;';};`);
const mocks={
  'src/shared/i18n/V2LanguageProvider.tsx':`import {useSyncExternalStore} from 'react';let language='et';const listeners=new Set();const subscribe=fn=>{listeners.add(fn);return()=>listeners.delete(fn)};export const useV2Language=()=>({language:useSyncExternalStore(subscribe,()=>language,()=>language),canChange:true,status:'ready',error:null,refresh:()=>{},setLanguage:async value=>{language=value;for(const fn of listeners)fn();}});export const useV2Translation=catalog=>{const {language}=useV2Language();return {language,t:(key,params={})=>Object.entries(params).reduce((s,[k,v])=>s.replaceAll('{'+k+'}',String(v)),catalog[language]?.[key]??catalog.en[key])};};`,
  'lib/useAuth.ts':`export const useAuth=()=>({user:{id:'11111111-1111-4111-8111-111111111111',email:'synthetic@example.invalid'},loading:false,error:null,retry:()=>{}});`,
  'src/shared/supabase/browserClient.ts':`export const supabaseBrowserClient={auth:{signOut:async()=>({error:null})}};`,
  'src/features/v2-shell/model/useV2IdentitySwitcher.ts':`export {useIdentitySwitcher as useV2IdentitySwitcher} from ${JSON.stringify(fixture)};`,
  'src/features/listing-conversation/model/useConversationActor.ts':`export {useActor as useConversationActor} from ${JSON.stringify(fixture)};`,
  'src/shared/provider-controls/useViewerReadScope.ts':`import {useSyncExternalStore} from 'react';import {providerControlRevision,subscribeProviderControlChanges} from ${JSON.stringify(path.join(root,'src/shared/provider-controls/providerControlEvents.ts'))};export const useProviderControlRevision=(scope)=>useSyncExternalStore(fn=>subscribeProviderControlChanges(fn,scope),()=>providerControlRevision(scope),()=>0);`,
};
const replacements=new Map();let n=0;
for(const[name,code]of Object.entries(mocks)){const file=path.join(out,`mock-${n++}.jsx`);await writeFile(file,code);replacements.set(name,file);}
const link=path.join(out,'next-link.jsx'),nav=path.join(out,'next-navigation.jsx');
await writeFile(link,`import React from 'react';export default function Link({children,prefetch,...props}){return <a {...props}>{children}</a>}`);
await writeFile(nav,`export const usePathname=()=>location.pathname;export const useSearchParams=()=>new URLSearchParams(location.search);export const useRouter=()=>({push:href=>location.assign(href),replace:href=>location.replace(href),refresh:()=>location.reload(),back:()=>history.back()});`);
const webpack=require('next/dist/compiled/webpack/webpack').webpack;
const compiler=webpack({mode:'development',devtool:false,target:'web',context:root,entry:fixture,output:{path:out,filename:'app.js'},optimization:{minimize:false},
  resolve:{extensions:['.tsx','.ts','.jsx','.js'],modules:[path.join(root,'node_modules'),'node_modules'],alias:{'@':root,'next/link':link,'next/navigation':nav}},
  module:{rules:[{test:/\.(?:tsx?|jsx)$/,exclude:/node_modules/,use:[{loader}]},
    {test:/\.module\.css$/,use:[{loader:cssInjector},
      {loader:require.resolve('next/dist/build/webpack/loaders/css-loader/src/index'),options:{esModule:false,postcss:async()=>({postcss:require('postcss')}),modules:{mode:'pure',getLocalIdent:require('next/dist/build/webpack/config/blocks/css/loaders/getCssModuleLocalIdent').getCssModuleLocalIdent}}}]}]},
  plugins:[new webpack.DefinePlugin({'process.env.NEXT_PUBLIC_SUPABASE_URL':JSON.stringify('https://profile-media.example.invalid')}),{apply(compiler){compiler.hooks.compilation.tap('FixtureNextTrace',compilation=>{
    webpack.NormalModule.getCompilationHooks(compilation).loader.tap('FixtureNextTrace',context=>{
      context.currentTraceSpan=require('next/dist/trace').trace('browser-fixture-loader');
    });
  });}},new webpack.NormalModuleReplacementPlugin(/.*/,resource=>{
    const candidate=resource.request.startsWith('.')?path.resolve(resource.context,resource.request):resource.request.startsWith('@/')?path.resolve(root,resource.request.slice(2)):resource.request;
    for(const suffix of['','.ts','.tsx']){const relative=path.relative(root,candidate+suffix).split(path.sep).join('/');if(replacements.has(relative)){resource.request=replacements.get(relative);return;}}
  })]});
const stats=await new Promise((resolve,reject)=>compiler.run((error,result)=>error?reject(error):resolve(result)));await new Promise(resolve=>compiler.close(resolve));
if(stats.hasErrors())throw Error(stats.toString({all:false,errors:true}));
const postcss=require('postcss'),tailwind=require('@tailwindcss/postcss');
const css=(await postcss([tailwind({base:root})]).process(await readFile(path.join(root,'app/globals.css'),'utf8'),{from:path.join(root,'app/globals.css')})).css;
const js=await readFile(path.join(out,'app.js'));
const server=createServer((request,response)=>{
  if(request.url==='/app.js'){response.setHeader('content-type','application/javascript; charset=utf-8');response.end(js);}
  else if(request.url==='/app.css'){response.setHeader('content-type','text/css; charset=utf-8');response.end(css);}
  else if(request.url.startsWith('/api/v2/announcements/media/')||request.url.startsWith('/api/v2/service-media/')){response.setHeader('content-type','image/svg+xml');response.end('<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480"><rect width="640" height="480" fill="#8ac4bc"/></svg>');}
  else{response.setHeader('content-type','text/html; charset=utf-8');response.end('<!doctype html><html lang="et"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/app.css"></head><body><div id="root"></div><script src="/app.js"></script></body></html>');}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin=`http://127.0.0.1:${server.address().port}`;
const {chromium}=require('playwright');let browser;
const proof={format:'selqiro-news-browser-v3',boundary:'Actual React StrictMode V2 shell/header/account/identity/language UI, News hook/session/transport/parser/components, current publisher avatar rendering, shared photo gallery/text, listing/service/job return controls; synthetic auth, identity, profile-image responses, language persistence and bounded HTTP responses, navigation adapter, no hosted DB/storage/account operations.',cases:[],errors:[],blockedRequests:[]};
try{
  browser=await chromium.launch({headless:true,...(process.env.SELQIRO_NEWS_CHROMIUM?{executablePath:process.env.SELQIRO_NEWS_CHROMIUM}:{}),args:['--disable-dev-shm-usage']});const page=await browser.newPage({viewport:{width:1280,height:1000}});page.setDefaultTimeout(15000);
  page.on('pageerror',error=>proof.errors.push(error.message));await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.origin===origin)return route.continue();
    if(url.origin==='https://profile-media.example.invalid'&&url.pathname.startsWith('/storage/v1/object/public/profile-media/'))
      return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><circle cx="32" cy="32" r="29" fill="'+(url.pathname.endsWith('managed-b.webp')?'#c40016':'#285c80')+'"/></svg>'});
    proof.blockedRequests.push(route.request().url());return route.abort();
  });
  await page.goto(origin+'/v2/news');await page.getByText('Own profile',{exact:true}).first().waitFor();
  assert.equal(await page.locator('section[data-news-anchor^="publisher:"]').count(),10);
  const first=page.locator('section[data-news-anchor^="publisher:"]').first();assert.equal(await first.locator('[data-news-anchor^="listing:"]').count(),4);
  assert.equal(await first.locator('article[id^="announcement-"]').count(),1);proof.cases.push('Desktop shows ten author groups with four offer previews and a separately reserved announcement.');
  await page.getByRole('button',{name:'Näita kogu teksti',exact:true}).click();await page.getByRole('button',{name:'Näita vähem',exact:true}).waitFor();
  const thumbnails=first.locator('button[aria-label]').filter({has:page.locator('img')});
  await thumbnails.first().click();await page.locator('dialog[open]').waitFor();await page.keyboard.press('Escape');await page.locator('dialog[open]').waitFor({state:'detached'});proof.cases.push('The existing public notice text expansion and thumbnail gallery work inside News.');
  await first.getByRole('button',{name:'Vaata kõiki selle perioodi kuulutusi'}).click();await page.getByRole('button',{name:'Tagasi profiilide juurde'}).waitFor();
  assert.equal(await page.locator('[data-news-anchor^="listing:"]').count(),24);
  await page.getByRole('button',{name:'Edasi',exact:true}).click();await page.getByText('News listing 25',{exact:true}).waitFor();assert.equal(await page.locator('[data-news-anchor^="listing:"]').count(),6);
  const scoped=await page.evaluate(()=>window.__news.requests.filter(q=>q.mode==='publisher'));assert.equal(scoped.at(-1).snapshot,scoped.at(-2).snapshot);assert.equal(scoped.at(-1).cursor,'c24');proof.cases.push('Publisher collection uses exact snapshot and ordinary 24-item pages.');
  const expected=await page.evaluate(()=>window.__news.requests.filter(q=>q.mode==='publisher').at(-1).snapshot);
  await page.getByText('News listing 25',{exact:true}).click();await page.getByRole('button',{name:'Tagasi uudistesse'}).waitFor();await page.getByRole('button',{name:'Tagasi uudistesse'}).click();
  await page.getByText('News listing 25',{exact:true}).waitFor();assert.equal(await page.evaluate(()=>window.__news.requests.filter(q=>q.mode==='publisher').at(-1).snapshot),expected);proof.cases.push('Listing detail return rereads the same author page and snapshot without storing content.');
  await page.evaluate(()=>{window.__news.hasNew=true;});await page.getByRole('button',{name:'Kontrolli uusi postitusi'}).click();await page.getByRole('button',{name:'Näita uusi',exact:true}).waitFor();assert.equal(await page.getByText('News listing 25',{exact:true}).count(),1);proof.cases.push('New content produces an explicit refresh action while the current collection remains stable.');
  await page.getByRole('button',{name:'Näita uusi',exact:true}).click();await page.getByText('Own profile',{exact:true}).first().waitFor();
  await page.setViewportSize({width:390,height:844});
  const strip=first.locator('[data-news-content="listings"] [data-news-offer-strip]'),offers=strip.locator('[data-news-anchor^="listing:"]');
  await strip.scrollIntoViewIfNeeded();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth),false);
  assert.equal(await offers.evaluateAll(nodes=>new Set(nodes.map(n=>Math.round(n.getBoundingClientRect().top))).size),1);
  assert.equal(await strip.evaluate(element=>element.scrollWidth>element.clientWidth),true);
  assert.equal(await offers.nth(1).evaluate(element=>{const card=element.getBoundingClientRect(),row=element.closest('[data-news-offer-strip]').getBoundingClientRect();return card.left<row.right&&card.right>row.right;}),true);
  await page.getByRole('link',{name:'Uudised',exact:true}).waitFor();
  await page.screenshot({path:path.join(out,'news-mobile.png'),fullPage:false});
  const beforeHorizontal=await page.evaluate(()=>window.scrollY);
  await strip.hover();await page.mouse.wheel(2000,0);
  await page.waitForFunction(()=>{const row=document.querySelector('[data-news-offer-strip]'),card=row.querySelector('li:last-child article').getBoundingClientRect(),bounds=row.getBoundingClientRect();return card.left>=bounds.left-1&&card.right<=bounds.right+1;});
  assert.equal(await page.evaluate(()=>window.scrollY),beforeHorizontal);
  await strip.evaluate(element=>element.scrollTo({left:0,behavior:'instant'}));
  await offers.first().getByRole('link').focus();
  for(let i=0;i<3;i++)await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(()=>document.activeElement?.getAttribute('href')),'/v2/listing/4');
  await page.waitForFunction(()=>{const row=document.querySelector('[data-news-offer-strip]'),card=document.activeElement.getBoundingClientRect(),bounds=row.getBoundingClientRect();return card.left>=bounds.left-1&&card.right<=bounds.right+1;});
  proof.cases.push('390px mobile previews use one contained horizontal row with a next-card hint; horizontal input and keyboard focus reach the last offer without moving the page sideways.');
  await page.keyboard.press('Enter');await page.getByRole('button',{name:'Tagasi uudistesse'}).waitFor();
  const mobileReturn=await page.evaluate(()=>({anchorTop:history.state.__selqiroNewsReturnV3.context.anchorTop,snapshot:history.state.__selqiroNewsReturnV3.context.resume.snapshot}));
  await page.getByRole('button',{name:'Tagasi uudistesse'}).click();await page.getByText('News listing 4',{exact:true}).waitFor();
  await page.waitForFunction(expectedTop=>{const card=document.querySelector('[data-news-anchor="listing:4"]'),row=card?.closest('[data-news-offer-strip]');if(!row)return false;const bounds=row.getBoundingClientRect(),offer=card.getBoundingClientRect();return offer.left>=bounds.left-1&&offer.right<=bounds.right+1&&Math.abs(offer.top-expectedTop)<2;},mobileReturn.anchorTop);
  assert.equal(await page.evaluate(()=>window.__news.requests.filter(q=>q.mode==='groups').at(-1).snapshot),mobileReturn.snapshot);
  proof.cases.push('Returning from a mobile offer reveals its card in the horizontal row, keeps the saved vertical anchor and rereads the same News snapshot without storing content.');
  await page.setViewportSize({width:1280,height:1000});
  assert.equal(await strip.evaluate(element=>element.scrollWidth>element.clientWidth),false);
  assert.equal(await offers.evaluateAll(nodes=>new Set(nodes.map(n=>Math.round(n.getBoundingClientRect().top))).size),1);
  await page.screenshot({path:path.join(out,'news-desktop.png'),fullPage:false});
  await checkNewsServices(page,origin,out,proof);
  await checkNewsJobs(page,origin,out,proof);
  await checkNewsAvatars(page,origin,out,proof);
  await page.evaluate(()=>{window.__news.pending=true;});await first.getByRole('button',{name:'Vaata kõiki selle perioodi kuulutusi'}).click();
  await page.waitForFunction(()=>!!window.__news.release);await page.evaluate(()=>window.__news.changeIdentity());await page.getByText('Switched profile',{exact:true}).first().waitFor();
  await page.evaluate(()=>window.__news.release());assert.equal(await page.getByText('Own profile',{exact:true}).count(),0);assert.equal(await page.getByRole('button',{name:'Tagasi profiilide juurde'}).count(),0);proof.cases.push('Identity switching aborts an in-flight collection and rejects its late response.');
  await checkMobileLayout(page,origin,out,proof);
  assert.deepEqual(proof.errors,[]);assert.deepEqual(proof.blockedRequests,[]);proof.status='PASS';
}catch(error){proof.status='FAIL';proof.failure=String(error);throw error;}finally{await writeFile(path.join(out,'browser-proof.json'),JSON.stringify(proof,null,2));await browser?.close();await new Promise(resolve=>server.close(resolve));console.log(JSON.stringify(proof));}
