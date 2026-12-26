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
const useWebKit=process.argv.includes('--webkit');

function testProfiles(devices) {
  if(useWebKit)return ['iPhone SE','iPhone 13','iPhone 14 Pro Max'].map(name=>{
    const {defaultBrowserType,...options}=devices[name];
    assert(defaultBrowserType==='webkit' && options.isMobile && options.hasTouch);
    return {name,options};
  });
  return [[1440,900],[390,844],[320,640]].map(([width,height])=>({
    name:'Chrome '+width,options:{viewport:{width,height},hasTouch:width<600,isMobile:width<600,deviceScaleFactor:1},
  }));
}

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
  const wrapper = require('next/dist/compiled/webpack/webpack');
  wrapper.init?.();
  const webpack = wrapper.webpack;
  const compiler = webpack({mode:'production',target:'web',context:root,entry,
    output:{path:dir,filename:'app.js'},optimization:{minimize:false},
    resolve:{extensions:['.tsx','.ts','.jsx','.js'],modules:[path.join(root,'node_modules'),'node_modules']},
    module:{rules:[{test:/\.(?:tsx?|jsx)$/,exclude:/node_modules/,use:[{loader}]}]},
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
  const productionFiles=[
    'src/features/advertising-review/components/AdvertisingOwnerReview.tsx',
    'src/features/advertising-review/model/messages.ts',
    'src/features/advertising-review/components/AdvertisingAdminPage.tsx',
    'src/features/advertising-review/components/AdvertisingAdminDetail.tsx',
  ].map(p=>path.join(root,p));
  for(const file of [...productionFiles,link,...mocks.values()])assert(stats.compilation.fileDependencies.has(file),file);
  const cssSource=(await fs.readFile(path.join(root,'app/globals.css'),'utf8')).replace('@import "tailwindcss";',
    '@import "tailwindcss" source(none);\n@source "./src";\n@source "./tests/advertising-review/rollout-browser";');
  const postcss=require('postcss')([require('@tailwindcss/postcss')({base:root})]);
  const {css}=await postcss.process(cssSource,{from:path.join(root,'review.css')});
  for(const expected of ['.min-h-11','.max-w-7xl','.px-4'])assert(css.includes(expected),expected);
  const bytes=await require('sharp')(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="800" height="160">'+
    '<path fill="#d0ede8" d="M0 0h800v160H0z"/><circle fill="#ffc76c" cx="510" cy="65" r="44"/>'+
    '<path fill="#3b8076" d="M0 128L220 36 590 160H0z"/><path fill="#14544f" d="M160 160L640 42 800 131V160Z"/></svg>')).webp().toBuffer();
  const js=await fs.readFile(path.join(dir,'app.js'),'utf8');
  return {photo:bytes,js,css};
}

function localServer({js,css},scenario) {
  const html='<!doctype html><html lang="et"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'+
    '<link rel="icon" href="data:,"><link rel="stylesheet" href="/view.css"><title>Selqiro · vaatekatse</title>'+
    '<body class="bg-[#f8f8f6] text-black antialiased"><div id="root"></div><script src="/app.js"></script></body></html>';
  const assets=new Map([['/',['text/html',html]],['/app.js',['text/javascript',js]],['/view.css',['text/css',css]]]);
  return createServer((req,res)=>{
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src blob: data:; connect-src 'self'");
    if(scenario && req.url.startsWith('/api/'))return scenario.handle(req,res);
    if(req.method!=='GET')return res.writeHead(405).end();
    const asset=assets.get(scenario && ['/owner','/admin'].includes(req.url)?'/':req.url);
    if(asset)return res.writeHead(200,{'Content-Type':asset[0]+'; charset=utf-8'}).end(asset[1]);
    res.writeHead(404).end();
  });
}

async function main() {
  const dir=await fs.mkdtemp(path.join(tmpdir(),'owner-review-'));
  let assets;
  try {assets=await build(dir);}
  finally {await fs.rm(dir,{recursive:true,force:true});}
  const result={js:hash(assets.js),css:hash(assets.css),candidate:process.env.CANDIDATE_SHA,corrections:[],passed:false};
  console.log('Bundle',result.js,result.css);
  if(process.argv.includes('--bundle'))return;
  await fs.mkdir(output,{recursive:true});
  assert.equal(result.candidate,'41d7acb6b7c8f3cdb6b590757eaa4fa2f7a1d54d');
  console.log('Candidate',result.candidate);
  let browser;
  try {
    const driver=require('playwright-core');
    const profiles=testProfiles(driver.devices);
    const engine=useWebKit?driver.webkit:driver.chromium;
    browser=await engine.launch({headless:true,...(useWebKit?{}:{executablePath:process.env.REVIEW_BROWSER})});
    result.engine=engine.name();
    result.browser=browser.version();
    console.log(result.engine,result.browser);
    const {runJourney}=require('./journey.cjs');
    for(const profile of profiles){
      try {result.corrections.push(await runJourney({browser,profile,assets,localServer,output,revise:true}));}
      catch(error){
        console.error(error);
        result.corrections.push({name:profile.name,error:error.message});
      }
    }
    result.passed=result.corrections.length===3 && result.corrections.every(view=>!view.error);
    assert(result.passed,'At least one viewport failed');
  } finally {
    await browser?.close();
    await fs.writeFile(path.join(output,'results.json'),JSON.stringify(result,null,2)+'\n');
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
