import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {mkdtemp,readFile,writeFile,mkdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {testServer} from './server.mjs';

const require = createRequire(import.meta.url);
const root = resolve(import.meta.dirname,'../../..');
const output = join(root,'receipt-browser-results');
const hash = data => createHash('sha256').update(data).digest('hex');

async function bundle(dir) {
  const modules = join(root,'node_modules');
  const components = join(root,'src/features/advertising-observation/components');
  const loader = join(dir,'ts.cjs');
  await writeFile(loader,`const ts=require(${JSON.stringify(require.resolve('typescript'))});
    module.exports=function(source){return ts.transpileModule(source,{fileName:this.resourcePath,
      compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,
        jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;};`);
  let css = '';
  const styles = [];
  for (const name of ['RedirectCaseReview','RedirectStatusPanel']) {
    const file = join(components,name+'.module.css');
    const classes = {};
    css += (await readFile(file,'utf8')).replace(/\.([A-Za-z][\w-]*)/g,(_,key) => {
      classes[key] = name+'_'+key;
      return '.'+classes[key];
    })+'\n';
    const fileLoader = join(dir,name+'.cjs');
    await writeFile(fileLoader,'module.exports=()=>'+JSON.stringify('export default '+JSON.stringify(classes)+';'));
    styles.push({test:/\.module\.css$/,include:[file],use:[{loader:fileLoader}]});
  }
  const wrapper = require('next/dist/compiled/webpack/webpack');
  wrapper.init?.();
  const build = wrapper.webpack({mode:'production',target:'web',context:root,
    entry:join(import.meta.dirname,'client.js'),output:{path:dir,filename:'app.js'},
    optimization:{minimize:false},
    resolve:{extensions:['.tsx','.ts','.js'],modules:[modules,'node_modules']},
    module:{rules:[{test:/\.tsx?$/,exclude:/node_modules/,use:[{loader}]},...styles]}});
  const stats = await new Promise((ok,fail) => build.run((error,result) => error ? fail(error) : ok(result)));
  await new Promise((ok,fail) => build.close(error => error ? fail(error) : ok()));
  if (stats.hasErrors()) throw Error(stats.toString({all:false,errors:true}));
  for (const file of ['components/RedirectCaseReview.tsx','components/RedirectCaseReview.module.css',
    'components/RedirectStatusPanel.module.css','model/reviewStore.ts','model/confirmationJournal.ts']) {
    assert.ok(stats.compilation.fileDependencies.has(resolve(components,'..',file)));
  }
  return {script:await readFile(join(dir,'app.js')),css};
}

async function exercise(browser,assets,profile,scenario) {
  const tasks = [];
  const {language,reload} = scenario;
  const name = profile.name+'-'+language+(reload ? '-reload' : '-direct');
  const word = (et,en) => language==='et' ? et : en;
  const blocked = word('Blokeeritud','Blocked');
  const recheck = word('Alusta järelkontrolli','Start follow-up check');
  const confirm = word('Kinnita tulemus','Confirm result');
  const submit = word('Kinnita ja eemalda blokeering','Confirm and remove block');
  const query = word('Kontrolli kinnituse tulemust','Check confirmation result');
  const refresh = word('Värskenda olekut','Refresh status');
  const unclear = word('Kinnituse tulemus jäi ebaselgeks.','The outcome of the confirmation is unclear.');
  const unknown = word('Kinnituse jõustumist ei õnnestunud tõendada.','The confirmation could not be verified.');
  const removed = word('Kinnitus jõustus ja toonane blokeering eemaldati.','The confirmation took effect and the original block was removed.');
  let host;
  try {
    host = await testServer({after:fn => tasks.push(fn)},assets,scenario);
    const context = await browser.newContext({...profile.options,timezoneId:'Europe/Tallinn',
      locale:word('et-EE','en-GB'),serviceWorkers:'block'});
    tasks.push(() => context.close());
    const page = await context.newPage();
    page.setDefaultTimeout(16000);
    const posts = [];
    let outside = 0, pageErrors = 0;
    page.on('pageerror',() => pageErrors++);
    page.on('request',req => {
      if (req.method()==='POST') posts.push(new URL(req.url()).pathname.slice(1));
    });
    await context.route('**/*',route => {
      if (new URL(route.request().url()).origin===host.origin) return route.continue();
      outside++;
      return route.abort();
    });
    const main = page.locator('main');
    const button = label => main.getByRole('button',{name:label,exact:true});
    const see = async label => main.getByText(label,{exact:false}).first().waitFor({state:'visible'});
    async function press(label) {
      if (profile.options.hasTouch) await button(label).tap();
      else await button(label).click();
    }
    async function journal(exists) {
      const match = await page.evaluate(expected => {
        const scope = document.querySelector('main').dataset.scope;
        const key = 'selqiro:confirmation:v1:'+scope;
        if (!expected) return sessionStorage.length===0;
        const entry = JSON.parse(sessionStorage.getItem(key));
        return sessionStorage.length===1 && entry && Object.keys(entry).sort().join(',')==='expiresAt,operationId'
          && typeof entry.operationId==='string' && entry.expiresAt>Date.now();
      },exists);
      assert.equal(match,true);
    }
    async function snapshot(step,buttons) {
      const labels = await main.getByRole('button').allTextContents();
      assert.deepEqual(labels.map(v=>v.trim()).sort(),[...buttons].sort());
      assert.equal(await main.locator('a').count(),0);
      assert.doesNotMatch(await main.innerText(),/https?:|[0-9a-f]{64}|[0-9a-f]{8}-[0-9a-f]{4}-|\/final|\/offer/i);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth<=window.innerWidth+1));
      await page.screenshot({path:join(output,name+'-'+step+'.png'),fullPage:true});
    }
    async function uncertain(step) {
      await see(unclear);
      await see(word('Uut Google’i päringut ei tehta','It does not contact Google'));
      await journal(true);
      await snapshot(step,[query,refresh]);
      await host.verifyStage(step==='restored'?2:1,0);
    }
    await page.goto(host.origin+'/');
    await press(word('Leia blokeeritud juhtum','Find blocked case'));
    await see(word('Sihtaadressil tuvastati oht.','A threat was detected at the destination.'));
    await see(blocked);
    await press(recheck);
    await see(word('Kas alustada sõltumatut järelkontrolli?','Start an independent follow-up check?'));
    await press(recheck);
    await button(confirm).waitFor({state:'visible'});
    await see(blocked);
    await journal(false);
    await press(confirm);
    await see(word('Kas kinnitada tulemus ja eemaldada blokeering?','Confirm the result and remove the block?'));
    await press(submit);
    await uncertain('interrupted');
    if (reload) {
      await page.reload();
      await uncertain('restored');
      await press(query);
      await see(unknown);
      await journal(true);
      await snapshot('unverified',[query,refresh]);
      await host.verifyStage(2,1);
    }
    await press(query);
    await see(removed);
    await see(word('See ei tõenda lingi praegust ohutust.','This does not establish that the link is safe now.'));
    await journal(false);
    await snapshot('receipt',[refresh]);
    assert.equal(await main.locator('time[datetime]').count(),2);
    const evidence = await host.verifyStage(reload?2:1,reload?2:1);
    assert.deepEqual(posts,evidence.requests);
    assert.equal(outside,0);
    assert.equal(pageErrors,0);
    assert.equal(context.pages().length,1);
    return {name,...evidence,outside,pageErrors,clearedJournal:true};
  } finally {
    try {for (const end of tasks.reverse()) await end();}
    finally {host?.failIfBroken();}
  }
}

async function main() {
  const dir = await mkdtemp(join(tmpdir(),'receipt-browser-'));
  let assets;
  try {assets = await bundle(dir);}
  finally {await rm(dir,{recursive:true,force:true});}
  const engine = process.argv[2];
  const result = {engine,script:hash(assets.script),css:hash(assets.css),cases:[],passed:false};
  console.log('Bundle',result.script,result.css);
  if (engine==='--bundle') return;
  assert.ok(['chrome','webkit'].includes(engine));
  const {chromium,webkit,devices} = require('playwright-core');
  const {defaultBrowserType,...iphone} = devices['iPhone 13'];
  assert.equal(defaultBrowserType,'webkit');
  const profile = engine==='webkit' ? {name:'iphone13',options:iphone}
    : {name:'desktop',options:{viewport:{width:1440,height:900}}};
  await mkdir(output,{recursive:true});
  const browser = engine==='webkit' ? await webkit.launch() :
    await chromium.launch({executablePath:process.env.REVIEW_BROWSER});
  try {
    result.version = browser.version();
    for (const language of ['et','en']) for (const reload of [false,true]) {
      const scenario = {language,reload,late:reload};
      console.log('Scenario',engine,language,reload?'reload':'direct');
      const row = await exercise(browser,assets,profile,scenario);
      result.cases.push(row);
      console.log('Verified',JSON.stringify(row));
    }
    result.passed = result.cases.length===4;
    assert.ok(result.passed);
  } finally {
    await browser.close();
    await writeFile(join(output,'results.json'),JSON.stringify(result,null,2)+'\n');
  }
}
await main();
