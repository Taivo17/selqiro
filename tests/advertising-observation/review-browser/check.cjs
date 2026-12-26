/* eslint-disable @typescript-eslint/no-require-imports */
// The same review page at three sizes. Serve the test only on loopback.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const {createHash} = require('node:crypto');
const {createServer} = require('node:http');
const {tmpdir} = require('node:os');
const path = require('node:path');
const root = path.resolve(__dirname, '../../..');
const output = path.join(root, 'review-browser-results');
const hash = data => createHash('sha256').update(data).digest('hex');
const sizes = [[1440,900],[390,844],[320,640]];

async function build(dir) {
  const write = async (name, body) => {
    const file = path.join(dir,name);
    await fs.writeFile(file,body);
    return file;
  };
  const entry = path.join(__dirname,'fixture.tsx');
  const from = ' from ' + JSON.stringify(entry) + ';';
  const loader = await write('loader.cjs','const ts=require('+JSON.stringify(require.resolve('typescript'))+');'+
    'module.exports=function(source){return ts.transpileModule(source,{fileName:this.resourcePath,compilerOptions:{'+
    'target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;};');
  const link = await write('link.jsx','export default function Link(props){return <a {...props}/>;}');
  const mocks = new Map([
    [path.join(root,'src/shared/i18n/V2LanguageProvider'),await write('language.js','export {useFixtureTranslation as useV2Translation}'+from)],
    [path.join(root,'src/features/advertising-draft/model/useAdvertisingOwner'),await write('owner.js','export {useFixtureOwner as useAdvertisingOwner}'+from)],
  ]);
  const panel = path.join(root,'src/features/advertising-observation/components/RedirectStatusPanel.module.css');
  const classes = {};
  const scoped = (await fs.readFile(panel,'utf8')).replace(/\.([a-zA-Z][\w-]*)/g,(_,key)=>{
    classes[key]='review_'+key;
    return '.'+classes[key];
  });
  const cssLoader = await write('css.cjs','module.exports=()=>'+JSON.stringify('export default '+JSON.stringify(classes)+';'));
  const wrapper = require('next/dist/compiled/webpack/webpack');
  wrapper.init?.();
  const webpack = wrapper.webpack;
  const compiler = webpack({mode:'production',target:'web',context:root,entry,
    output:{path:dir,filename:'app.js'},optimization:{minimize:false},
    resolve:{extensions:['.tsx','.ts','.jsx','.js'],modules:[path.join(root,'node_modules'),'node_modules']},
    module:{rules:[{test:/\.(?:tsx?|jsx)$/,exclude:/node_modules/,use:[{loader}]},
      {test:/\.module\.css$/,include:[panel],use:[{loader:cssLoader}]}]},
    plugins:[new webpack.NormalModuleReplacementPlugin(/.*/,resource=>{
      if(resource.request==='next/link') resource.request=link;
      else if(resource.request.startsWith('.')){
        const match=mocks.get(path.resolve(resource.context,resource.request).replace(/\.tsx?$/,''));
        if(match)resource.request=match;
      }
    })]});
  const stats = await new Promise((resolve,reject)=>compiler.run((err,result)=>err?reject(err):resolve(result)));
  await new Promise((resolve,reject)=>compiler.close(err=>err?reject(err):resolve()));
  if(stats.hasErrors())throw Error(stats.toString({all:false,errors:true}));
  for(const file of [panel,link,...mocks.values()])assert(stats.compilation.fileDependencies.has(file),file);
  const cssSource=(await fs.readFile(path.join(root,'app/globals.css'),'utf8')).replace('@import "tailwindcss";',
    '@import "tailwindcss" source(none);\n@source "./src";\n@source "./tests/advertising-observation/review-browser";');
  const postcss=require('postcss')([require('@tailwindcss/postcss')({base:root})]);
  const {css}=await postcss.process(cssSource,{from:path.join(root,'review.css')});
  for(const expected of ['.min-h-11','.max-w-7xl','.px-4'])assert(css.includes(expected),expected);
  const width=800, height=160;
  const bytes=await require('sharp')(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="800" height="160">'+
    '<path fill="#d0ede8" d="M0 0h800v160H0z"/><circle fill="#ffc76c" cx="510" cy="65" r="44"/>'+
    '<path fill="#3b8076" d="M0 128L220 36 590 160H0z"/><path fill="#14544f" d="M160 160L640 42 800 131V160Z"/></svg>')).webp().toBuffer();
  const photo={bytes:bytes.toString('base64'),sha256:hash(bytes),width,height};
  const js='window.testPhoto='+JSON.stringify(photo)+';\n'+await fs.readFile(path.join(dir,'app.js'),'utf8');
  return {js,css:css+'\n'+scoped};
}

function localServer({js,css}) {
  const html='<!doctype html><html lang="et"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'+
    '<link rel="icon" href="data:,"><link rel="stylesheet" href="/view.css"><title>Selqiro · vaatekatse</title>'+
    '<body class="bg-[#f8f8f6] text-black antialiased"><div id="root"></div><script src="/app.js"></script></body></html>';
  const assets=new Map([['/',['text/html',html]],['/app.js',['text/javascript',js]],['/view.css',['text/css',css]]]);
  return createServer((req,res)=>{
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src blob: data:; connect-src 'self'");
    if(req.method!=='GET')return res.writeHead(405).end();
    const asset=assets.get(req.url);
    if(asset)return res.writeHead(200,{'Content-Type':asset[0]+'; charset=utf-8'}).end(asset[1]);
    if(!/^\/hold\/[1-5]$/.test(req.url))return res.writeHead(404).end();
    const n=Number(req.url.at(-1)), asOf=Date.now();
    if(n===4)return; // Let the real eight-second deadline abort this GET.
    const data={blocked:true,canNavigate:false,publishable:false,asOf};
    const advice=n===2 || n===3 ? {reason:n===2?'unverified':'failed',next:'recheck',gate:null,retryAt:null}
      : {reason:'threat',next:'wait',gate:'window',retryAt:asOf+120000};
    res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({...data,...advice}));
  });
}

async function check(browser,origin,width,height) {
  const mobile=width<600;
  const context=await browser.newContext({viewport:{width,height},hasTouch:mobile,isMobile:mobile,
    deviceScaleFactor:1,locale:'et-EE',timezoneId:'Europe/Tallinn',serviceWorkers:'block'});
  const page=await context.newPage();
  page.setDefaultTimeout(11000);
  const errors=[], requests=[], measurements=[];
  page.on('pageerror',error=>{errors.push(error.message);console.error(error.message);});
  page.on('request',req=>{
    const url=new URL(req.url());
    if(['data:','blob:'].includes(url.protocol))return;
    if(url.origin!==origin || req.method()!=='GET')errors.push('unexpected request');
    requests.push(url.pathname);
  });
  const panel=page.locator('section[aria-label="Sihtlingi turvakontroll"]');
  const refresh=panel.getByRole('button',{name:'Värskenda olekut',exact:true});
  const save=(name)=>page.screenshot({path:path.join(output,width+'-'+name+'.png'),fullPage:true});
  const activate=button=>mobile?button.tap():button.click();
  const unavailable=async()=>{
    await panel.getByText(/Olekut ei saa kinnitada.*Ära ava linki/).waitFor();
    assert.equal(await panel.locator('dl,time').count(),0);
    assert.equal(await panel.getByText('Blokeeritud',{exact:true}).count(),0);
    assert(await refresh.isEnabled());
  };
  const loading=async n=>{
    await page.waitForFunction(i=>window.reviewProbe.waiting(i),n);
    await panel.getByText('Loen salvestatud olekut…',{exact:true}).waitFor();
    assert(await refresh.isDisabled());
    assert.equal(await panel.getAttribute('aria-busy'),'true');
    assert.equal(await panel.locator('dl,time').count(),0);
  };
  async function measure(state,times) {
    await refresh.evaluate(b=>b.scrollIntoView({block:'center',behavior:'instant'}));
    const metrics=await panel.evaluate(section=>{
      const button=section.querySelector('button'), b=button.getBoundingClientRect();
      const bounds=section.getBoundingClientRect(), doc=document.documentElement;
      const stacked=[...section.querySelectorAll('dt')].map(dt=>
        dt.nextElementSibling.getBoundingClientRect().top>=dt.getBoundingClientRect().bottom-1);
      return {viewport:doc.clientWidth,pageWidth:doc.scrollWidth,panelWidth:bounds.width,
        fits:bounds.left>=0 && bounds.right<=doc.clientWidth+1 && section.scrollWidth<=section.clientWidth+1,
        buttonHeight:b.height,visible:b.top>=0 && b.bottom<=innerHeight && b.left>=0 && b.right<=innerWidth,
        hit:button.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)),
        layout:getComputedStyle(button.parentElement).flexDirection,stacked,
        title:getComputedStyle(section.querySelector('h3')).fontSize};
    });
    console.log(width,state,JSON.stringify(metrics));
    measurements.push({state,...metrics});
    await save(state);
    assert.equal(metrics.viewport,width);
    assert(metrics.pageWidth<=width+1 && metrics.fits,'horizontal overflow');
    assert(metrics.hit && metrics.visible && metrics.buttonHeight>=44,'unusable refresh control');
    assert.equal(metrics.layout,mobile?'column':'row');
    assert.equal(metrics.title,mobile?'18px':'19px');
    assert.equal(metrics.stacked.length,times?times+1:0);
    assert(metrics.stacked.every(value=>value===mobile));
    assert.equal(await panel.locator('time').count(),times);
    assert.equal(await panel.locator('a,form,button').count(),1);
    assert.equal(await panel.locator('[role=status][aria-live=polite]').count(),1);
    assert(await refresh.isEnabled());
    if(times)await panel.getByText('Blokeeritud',{exact:true}).waitFor();
  }
  async function disconnectAndReturn(count,saveState) {
    await context.setOffline(true);
    await page.waitForFunction(()=>!navigator.onLine);
    await unavailable();
    if(saveState)await measure('offline',0);
    await context.setOffline(false);
    await page.waitForFunction(()=>navigator.onLine);
    await page.waitForTimeout(300);
    await unavailable();
    assert.equal(await page.evaluate(()=>window.reviewProbe.reads),count);
  }
  try {
    await page.goto(origin);
    await activate(page.getByRole('button',{name:'Vaata reklaam üle',exact:true}));
    await panel.getByText(/Järelkontroll tuvastas/).waitFor();
    await page.waitForFunction(()=>Array.from(document.images).some(img=>img.src.startsWith('blob:') && img.naturalWidth===800));
    await measure('blocked',2);
    await activate(refresh);
    await loading(2);
    await disconnectAndReturn(2,true);
    assert.deepEqual(await page.evaluate(()=>window.reviewProbe.cancelled),[2]);
    if(mobile)await refresh.tap();
    else {await refresh.focus();await refresh.press('Enter');}
    await loading(3);
    await page.evaluate(()=>window.reviewProbe.release(2));
    await page.waitForFunction(()=>window.reviewProbe.returned.includes(2));
    await loading(3);
    await page.evaluate(()=>window.reviewProbe.release(3));
    await panel.getByText(/Kontrolliteenus ei andnud/).waitFor();
    await measure('restored',1);
    await disconnectAndReturn(3,false);
    await activate(refresh);
    await page.waitForFunction(()=>window.reviewProbe.cancelled.includes(4));
    await unavailable();
    await activate(refresh);
    await panel.getByText(/Järelkontroll tuvastas/).waitFor();
    await measure('after-timeout',2);
    const probe=await page.evaluate(()=>{
      const {reads,returned,cancelled,calls}=window.reviewProbe;
      return {reads,returned,cancelled,calls};
    });
    assert.deepEqual(probe,{reads:5,returned:[1,2,3,5],cancelled:[2,4],calls:['admin-list','admin-detail','admin-photo']});
    assert.deepEqual(requests.filter(p=>p.startsWith('/hold/')),['/hold/1','/hold/2','/hold/3','/hold/4','/hold/5']);
    assert.deepEqual(errors,[]);
    console.log('PASS',width,JSON.stringify(probe));
    return {width,height,measurements,probe,requests};
  } catch(error) {
    await save('failure').catch(()=>{});
    console.error(width,requests,errors,await page.locator('body').innerText({timeout:1500}).catch(()=>''));
    throw error;
  } finally {await context.close();}
}

async function main() {
  const dir=await fs.mkdtemp(path.join(tmpdir(),'review-hold-'));
  let assets;
  try {assets=await build(dir);}
  finally {await fs.rm(dir,{recursive:true,force:true});}
  const result={js:hash(assets.js),css:hash(assets.css),views:[],passed:false};
  console.log('Bundle',result.js,result.css);
  if(process.argv.includes('--bundle'))return;
  await fs.mkdir(output,{recursive:true});
  const server=localServer(assets);
  await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
  let browser;
  try {
    browser=await require('playwright-core').chromium.launch({executablePath:process.env.REVIEW_BROWSER,headless:true});
    result.browser=browser.version();
    console.log('Chrome',result.browser);
    const origin='http://127.0.0.1:'+server.address().port;
    const checks=await Promise.allSettled(sizes.map(([w,h])=>check(browser,origin,w,h)));
    result.views=checks.map((v,i)=>v.status==='fulfilled'?v.value:{width:sizes[i][0],error:v.reason.message});
    for(const v of checks)if(v.status==='rejected')console.error(v.reason);
    result.passed=checks.every(v=>v.status==='fulfilled');
    assert(result.passed,'At least one viewport failed');
  } finally {
    server.close();
    server.closeAllConnections();
    await browser?.close();
    await fs.writeFile(path.join(output,'results.json'),JSON.stringify(result,null,2)+'\n');
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
