// Actual React StrictMode editor recovery checks. No live writes or authenticated data.
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {mkdir,readFile,writeFile,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
const require=createRequire(import.meta.url), root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const output=path.resolve(process.env.SELQIRO_FORM_RECOVERY_OUTPUT||path.join(root,'../checks/offer-form-recovery'));
await mkdir(output,{recursive:true});
const fixture=path.join(root,'tests/offer-form-recovery/fixture.jsx'), loader=path.join(output,'loader.cjs');
await writeFile(loader,`const ts=require(${JSON.stringify(require.resolve('typescript'))});module.exports=function(source){return ts.transpileModule(source,{fileName:this.resourcePath,compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;};`);
const imported=`import {fixture} from ${JSON.stringify(fixture)};`;
const sources={
 'next/link':"import React from 'react';export default function Link({children,prefetch,...props}){return <a {...props}>{children}</a>;}",
 'next/navigation':`${imported}export const useRouter=()=>fixture.router;`,
 'src/shared/i18n/V2LanguageProvider.tsx':"export const useV2Translation=catalog=>({language:'et',t:(key,params={})=>Object.entries(params).reduce((s,[name,value])=>s.replaceAll('{'+name+'}',String(value)),catalog.et?.[key]??catalog.en[key])});",
 'src/entities/listing/api/getListingActivityActor.ts':`${imported}export const getListingActivityActor=async()=>fixture.actor;`,
 'src/entities/service/api/servicePublicationClient.ts':`${imported}export const readServiceOwner=(...args)=>fixture.readOwner(...args);export const servicePublicationRequest=(...args)=>fixture.request(...args);`,
 'src/shared/supabase/browserClient.ts':`${imported}export const supabaseBrowserClient={rpc:(...args)=>fixture.client.rpc(...args),auth:{onAuthStateChange:(...args)=>fixture.client.auth.onAuthStateChange(...args)}};`,
 'src/features/service-editor/model/useServicePolicy.ts':`${imported}export const useServicePolicy=()=>fixture.policy;`,
 'src/features/service-category-selection/model/useServiceCategories.ts':`${imported}export const useServiceCategories=()=>({categories:fixture.categories,loading:false,error:null,refresh(){}});`,
 'src/shared/location/offerLocationClient.ts':`${imported}export const readOfferLocationDefault=(...args)=>fixture.readDefault(...args);export const suggestOfferLocation=(...args)=>fixture.suggest(...args);`,
 'src/features/service-editor/components/ServiceGalleryEditor.tsx':'export default function Gallery(){return null};export const serviceEditorPhotos=()=>[];export const serviceGalleryDirty=()=>false;',
 'src/features/service-editor/components/ServiceStoreCategoryCard.tsx':'export default function Categories(){return null}',
 'src/features/service-activity/components/ServiceActivityCard.tsx':'export default function Activity(){return null}',
 'src/entities/listing/api/publicationJourneyClient.ts':"export const putPublicationPart=()=>{throw Error('Unexpected image upload')};",
 'src/entities/listing/model/listingPhotoPreparation.ts':"export const prepareListingPhoto=()=>{throw Error('Unexpected image preparation')};",
 'src/shared/config/v2Integration.ts':'export const publicationUploadOrigin=()=>undefined;',
 'src/entities/identity/api/getActiveIdentity.ts':`${imported}export const getActiveIdentity=async()=>({id:fixture.actor.identityId,type:'business',displayName:'Näidisettevõte'});`,
 'src/features/listing-conversation/model/useConversationActor.ts':`${imported}export const useConversationActor=()=>fixture.context;`,
 'src/features/jobs/model/useJobCategories.ts':"const items=[{code:'engineering',labels:{et:'Tehnika',en:'Engineering'}}];export const useJobCategories=()=>({items,loading:false,error:false,reload(){}});",
};
const mocks=new Map();
for(const [index,[key,body]] of Object.entries(sources).entries()){
 const file=path.join(output,`mock-${index}.jsx`);await writeFile(file,body);mocks.set(key,file);
}
const webpack=require('next/dist/compiled/webpack/webpack').webpack;
const compiler=webpack({mode:'development',devtool:false,target:'web',context:root,entry:fixture,
 output:{path:output,filename:'app.js'},optimization:{minimize:false},
 resolve:{extensions:['.tsx','.ts','.jsx','.js'],modules:[path.join(root,'node_modules'),'node_modules']},
 module:{rules:[{test:/\.(?:tsx?|jsx)$/,exclude:/node_modules/,use:[{loader}]}]},
 plugins:[new webpack.DefinePlugin({'process.env.NEXT_PUBLIC_SUPABASE_URL':JSON.stringify('https://abcdefghijklmnopqrst.supabase.co')}),
 new webpack.NormalModuleReplacementPlugin(/.*/,resource=>{
  if(mocks.has(resource.request)){resource.request=mocks.get(resource.request);return;}
  const candidate=resource.request.startsWith('.')?path.resolve(resource.context,resource.request):resource.request;
  for(const suffix of ['','.ts','.tsx']){
   const relative=path.relative(root,candidate+suffix).split(path.sep).join('/');
   if(mocks.has(relative)){resource.request=mocks.get(relative);return;}
  }
 })]});
const stats=await new Promise((resolve,reject)=>compiler.run((error,value)=>error?reject(error):resolve(value)));
await new Promise((resolve,reject)=>compiler.close(error=>error?reject(error):resolve()));
if(stats.hasErrors())throw Error(stats.toString({all:false,errors:true}));
const sha=data=>createHash('sha256').update(data).digest('hex');
const proof={format:'selqiro-offer-form-recovery-browser-v1',started_at:new Date().toISOString(),
 boundary:'Actual React StrictMode ServiceEditor/owner/publication/location hooks and JobEditorPage/useJobEditor/form/API/strict parsing, with synthetic auth, HTTP and policy/category catalogs. No live actor state, provider, database, Storage, network or production is verified. 55P03 is a fault-injected recovery case, not a diagnosis of the user screenshots.',
 cases:[],errors:[],inputs:[],mocks:Object.keys(sources)};
for(const file of stats.compilation.fileDependencies)if(file.startsWith(root+path.sep)&&!file.includes(`${path.sep}node_modules${path.sep}`)&&(await stat(file)).isFile())proof.inputs.push({path:path.relative(root,file),sha256:sha(await readFile(file))});
proof.harness_sha256=sha(await readFile(fileURLToPath(import.meta.url)));
const js=await readFile(path.join(output,'app.js'));proof.bundle_sha256=sha(js);
if(process.env.SELQIRO_FORM_RECOVERY_BUILD_ONLY==='1'){
 proof.passed=null;proof.status='COMPILED_ONLY';proof.boundary+=' Browser execution was not performed; this is compilation evidence only.';
 proof.finished_at=new Date().toISOString();await writeFile(path.join(output,'report.json'),JSON.stringify(proof,null,2)+'\n');
 process.stdout.write('Compiled actual React recovery fixture; browser not executed.\n');process.exit(0);
}
const server=createServer((request,response)=>{
 if(request.url==='/app.js'){response.setHeader('content-type','application/javascript');response.end(js);}
 else {response.setHeader('content-type','text/html; charset=utf-8');response.end('<!doctype html><html lang="et"><head><meta charset="utf-8"><style>body{font-family:sans-serif;max-width:980px;margin:20px auto}section{margin:18px 0;padding:16px;border:1px solid #ddd}label{display:block;margin:12px 0}input,textarea,select{display:block;padding:8px}button{padding:10px;margin:5px}[hidden]{display:none!important}</style></head><body><div id="root"></div><script src="/app.js"></script></body></html>');}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin=`http://127.0.0.1:${server.address().port}`, {chromium}=require('playwright');
let browser;
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.SELQIRO_BROWSER_EXECUTABLE||undefined,args:['--disable-dev-shm-usage']});
 const page=await browser.newPage({viewport:{width:1250,height:900}});page.setDefaultTimeout(10000);
 page.on('pageerror',error=>proof.errors.push(String(error)));page.on('dialog',dialog=>dialog.accept());
 await page.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
 const ready=async scenario=>{await page.goto(`${origin}/?case=${scenario}`);await page.waitForFunction(()=>!!window.__offerRecovery);};
 const record=name=>{proof.cases.push({name});process.stdout.write(`PASS ${name}\n`);};
 const aboveFields=()=>page.evaluate(()=>{
  const actions=document.querySelector('[data-service-publication-phase]'),fields=document.querySelector('input[name="service-title"]');
  return !!(actions.compareDocumentPosition(fields)&Node.DOCUMENT_POSITION_FOLLOWING);
 });
 await ready('retained');
 await page.getByText('Sinu teenus on avaldatud.',{exact:true}).waitFor();
 assert.equal(await page.locator('input[name="service-title"]').count(),0);
 assert.equal(await page.getByRole('button',{name:'Avalda',exact:true}).count(),0);
 assert.equal(await page.getByRole('link',{name:'Vaata teenust',exact:true}).getAttribute('href'),'/v2/service/33333333-3333-4333-8333-333333333333');
 assert.equal(await page.getByRole('button',{name:'Kontrolli salvestatud tulemust',exact:true}).count(),0);
 await page.screenshot({path:path.join(output,'retained-saved-result.png'),fullPage:true});
 const firstCalls=await page.evaluate(()=>window.__offerRecovery.calls.map(call=>call.action));assert.ok(firstCalls.every(action=>action==='status'));
 await page.evaluate(()=>window.__offerRecovery.remount());
 await page.getByText('Sinu teenus on avaldatud.',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Lisa uus teenus',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('input[name="service-title"]:enabled'));
 assert.equal(await page.locator('input[name="service-title"]').inputValue(),'');
 assert.equal(await page.evaluate(()=>window.__offerRecovery.calls.some(call=>call.action==='publish'||call.action.startsWith('prepare')||call.action.startsWith('owner-read'))),false);
 record('A retained published create survives StrictMode remount, shows saved result and opens a fresh form with status reads only');

 await ready('create');
 await page.waitForFunction(()=>document.querySelector('input[name="service-title"]:enabled'));
 await page.locator('input[name="service-title"]').fill('Uus sünteetiline teenus');
 await page.locator('select[name="service-category"]').selectOption('vehicle_machinery');
 await page.getByRole('button',{name:'Avalda',exact:true}).click();
 await page.getByText('Sinu teenus on avaldatud.',{exact:true}).waitFor();
 assert.equal(await page.locator('input[name="service-title"]').count(),0);
 await page.evaluate(()=>window.__offerRecovery.remount());await page.getByText('Sinu teenus on avaldatud.',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Lisa uus teenus',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('input[name="service-title"]:enabled'));
 assert.equal(await page.locator('input[name="service-title"]').inputValue(),'');
 const calls=await page.evaluate(()=>window.__offerRecovery.calls.map(call=>call.action));
 assert.equal(calls.filter(action=>action==='prepare-with-location').length,1);assert.equal(calls.filter(action=>action==='publish').length,1);assert.equal(calls.some(action=>action.startsWith('owner-read')),false);
 record('A new service publishes once, shows success without a display read and allows another service');

 await ready('prepared');
 await page.getByRole('button',{name:'Jätka muutmist',exact:true}).waitFor();
 assert.equal(await page.locator('input[name="service-title"]').inputValue(),'Pooleli olnud teenus');
 assert.equal(await page.locator('input[name="service-title"]').isDisabled(),true);assert.equal(await aboveFields(),true);
 await page.getByRole('button',{name:'Jätka muutmist',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('input[name="service-title"]:enabled'));
 assert.equal(await page.locator('input[name="service-title"]').inputValue(),'Pooleli olnud teenus');
 await page.evaluate(()=>window.__offerRecovery.remount());
 await page.waitForFunction(()=>document.querySelector('input[name="service-title"]:enabled'));
 assert.equal(await page.locator('input[name="service-title"]').inputValue(),'Pooleli olnud teenus');
 await page.getByRole('button',{name:'Tühjenda väljad',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('input[name="service-title"]:enabled')?.value==='');
 assert.equal(await page.evaluate(()=>window.__offerRecovery.calls.some(call=>call.action==='publish'||call.action.startsWith('prepare'))),false);
 record('An unfinished request shows its exact fields, safely returns to editing across remount and can be cleared');

 await ready('cancel-failed');await page.getByRole('button',{name:'Tühjenda väljad',exact:true}).click();
 await page.getByRole('button',{name:'Proovi uuesti',exact:true}).waitFor();
 assert.equal(await page.locator('input[name="service-title"]').inputValue(),'Pooleli olnud teenus');assert.equal(await page.locator('input[name="service-title"]').isDisabled(),true);
 await page.evaluate(()=>{window.__offerRecovery.cancelFails=false;});await page.getByRole('button',{name:'Tühjenda väljad',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('input[name="service-title"]:enabled')?.value==='');
 record('A failed cancellation preserves the pending values and clearing succeeds only after confirmation');

 await ready('cancel-lost');await page.getByRole('button',{name:'Jätka muutmist',exact:true}).click();
 await page.getByRole('button',{name:'Proovi uuesti',exact:true}).waitFor();
 await page.evaluate(()=>window.__offerRecovery.remount());
 await page.waitForFunction(()=>document.querySelector('input[name="service-title"]:enabled'));
 assert.equal(await page.locator('input[name="service-title"]').inputValue(),'Pooleli olnud teenus');
 assert.equal(await page.evaluate(()=>window.__offerRecovery.calls.some(call=>call.action==='publish'||call.action.startsWith('prepare'))),false);
 record('A lost cancellation reply recovers the requested editable draft from a cancelled status after remount');

 await ready('publish-race');await page.getByRole('button',{name:'Tühjenda väljad',exact:true}).click();
 await page.getByText('Sinu teenus on avaldatud.',{exact:true}).waitFor();assert.equal(await page.locator('input[name="service-title"]').count(),0);
 assert.equal(await page.evaluate(()=>window.__offerRecovery.calls.some(call=>call.action==='publish'||call.action.startsWith('prepare'))),false);
 record('A publication winning the cancellation race remains a saved service and is never deleted or duplicated');

 await ready('default');
 await page.getByRole('button',{name:'Laadi profiili asukoht uuesti',exact:true}).click();
 await page.waitForFunction(()=>window.__offerRecovery.defaultRequests.length===2);
 await page.evaluate(()=>window.__offerRecovery.resolveDefault());
 await page.waitForFunction(()=>document.querySelector('input[aria-controls],input[role="combobox"]'));
 assert.equal(await page.getByRole('combobox',{name:'Linn või piirkond',exact:true}).inputValue(),'Paide');
 record('Service default failure has an explicit retry and adopts a recovered profile point');

 await ready('default');
 await page.getByRole('button',{name:'Laadi profiili asukoht uuesti',exact:true}).click();
 await page.waitForFunction(()=>window.__offerRecovery.defaultRequests.length===2);
 await page.getByRole('combobox',{name:'Riik',exact:true}).fill('Eesti');
 await page.getByRole('option',{name:'Eesti EE',exact:true}).click();
 await page.getByRole('combobox',{name:'Linn või piirkond',exact:true}).fill('Tartu');
 await page.getByRole('option',{name:'Tartu Eesti',exact:true}).click();
 await page.evaluate(()=>window.__offerRecovery.resolveDefault());
 assert.equal(await page.getByRole('combobox',{name:'Linn või piirkond',exact:true}).inputValue(),'Tartu');
 assert.equal(await page.getByRole('button',{name:'Laadi profiili asukoht uuesti',exact:true}).count(),0);
 record('Manual service locality remains selected after a late retried profile default');

 await ready('job');
 const documentTime=await page.evaluate(()=>performance.timeOrigin);
 await page.getByRole('button',{name:'Ava tööpakkumise vorm',exact:true}).click();
 await page.getByRole('textbox',{name:'Pealkiri',exact:true}).waitFor();
 await page.getByRole('textbox',{name:'Pealkiri',exact:true}).fill('Kliendinavigatsiooni kontroll');
 assert.equal(await page.getByRole('textbox',{name:'Pealkiri',exact:true}).inputValue(),'Kliendinavigatsiooni kontroll');
 assert.equal(await page.evaluate(()=>performance.timeOrigin),documentTime);
 const jobCalls=await page.evaluate(()=>window.__offerRecovery.jobCalls);
 assert.equal(jobCalls.length,2);assert.ok(jobCalls.every(call=>call.name==='get_my_job_policies_v1'));assert.deepEqual(jobCalls[0].args,jobCalls[1].args);
 await page.screenshot({path:path.join(output,'job-navigation-recovery.png'),fullPage:true});
 record('A real job editor opens on client navigation after one injected lock failure without document refresh');
 assert.deepEqual(proof.errors,[]);proof.passed=true;
}catch(error){proof.passed=false;proof.failure=String(error);throw error;}
finally{
 if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));
 proof.finished_at=new Date().toISOString();await writeFile(path.join(output,'report.json'),JSON.stringify(proof,null,2)+'\n');
}
