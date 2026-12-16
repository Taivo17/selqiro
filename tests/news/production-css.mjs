import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const require=createRequire(import.meta.url);
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const out=path.resolve(process.env.SELQIRO_NEWS_CSS_OUTPUT||path.join(root,'../checks/news-jobs-production-css'));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
await mkdir(out,{recursive:true});

// Read the actual route's ordered stylesheet references from the completed build.
// No Tailwind, PostCSS or CSS-module recompilation is performed in this check.
const productionHtml=await readFile(path.join(root,'.next/server/app/v2/news.html'),'utf8');
const cssUrls=[...new Set([...productionHtml.matchAll(/<link\b[^>]*href="([^\"]+\.css(?:\?[^\"]*)?)"[^>]*>/g)].map(match=>match[1]))];
assert.ok(cssUrls.length>0,'the built News route must reference emitted stylesheets');
const emitted=[];
for(const url of cssUrls){
  const pathname=new URL(url,'http://fixture.invalid').pathname;
  assert.match(pathname,/^\/_next\/static\/[A-Za-z0-9_./-]+\.css$/);
  const relative='.next/'+pathname.slice('/_next/'.length),file=path.resolve(root,relative);
  assert.ok(file.startsWith(path.join(root,'.next/static')+path.sep));
  const bytes=await readFile(file);emitted.push({url,relative,bytes,sha256:sha(bytes)});
}
const cssText=emitted.map(item=>item.bytes.toString()).join('\n');
const names={};
for(const local of ['offerStrip','offerItem']){
  const matches=[...new Set([...cssText.matchAll(new RegExp('\\.([A-Za-z_][A-Za-z0-9_-]*_'+local+')(?=[\\s.{:#,>+~])','g'))].map(match=>match[1]))];
  assert.equal(matches.length,1,'one emitted News module class must bind '+local);
  names[local]=matches[0];
}

const {React,renderToStaticMarkup}=require('./../publication-followup-v1/client-render-runtime.cjs');
const {loader,actor,publisher,job,jobId,service,listing,announcement,group,groups}=require('./client-fixtures.cjs');
const translate=catalog=>({language:'et',t:(key,params={})=>Object.entries(params).reduce(
  (text,[name,value])=>text.replaceAll('{'+name+'}',String(value)),catalog.et?.[key]??catalog.en[key])});
const rawGroups=[1,2,4].map((count,index)=>{
  const identityId=jobId(900+index),author=publisher({identityId,slug:'css-publisher-'+count,displayName:'CSS publisher '+count});
  const jobs=Array.from({length:count},(_,n)=>{
    const number=index*100+n+1,source=job(number);
    return job(number,{identity_id:identityId,employer:{name:author.displayName,slug:author.slug,logo_url:null,identity_type:'business'},
      content:{...source.content,title:'Production CSS job '+number,
        description:'Synthetic job description for the production layout. '.repeat(4).trim(),
        workplaceType:n%2?'remote':'on_site',salaryMin:'1250.51',salaryMax:'2400',salaryCurrency:'EUR',salaryPeriod:'month'}});
  });
  const mixed=count===4;
  return group({publisher:author,previews:mixed?[1,2,3,4].map(n=>listing(n,{seller_name:author.displayName,seller_slug:author.slug})):[],
    services:mixed?[1,2,3,4].map(n=>service(n,{identity_id:identityId,images:[],seller_name:author.displayName,seller_slug:author.slug})):[],
    jobs,announcement:mixed?announcement({identityId,text:'Synthetic announcement alongside listings, services and jobs.',photos:[]}):null,
    hasMoreListings:mixed,hasMoreServices:mixed,hasMoreJobs:mixed,hasMoreAnnouncements:false});
});

let readyPage;
const load=loader({
  'src/shared/i18n/V2LanguageProvider.tsx':{useV2Translation:translate,useV2Language:()=>({language:'et'})},
  'src/features/news/components/newsPublisherGroup.module.css':{__esModule:true,default:Object.freeze({...names})},
  'src/features/news/model/useNews.ts':{useNews:()=>({account:{actor:actor(),loading:false,anonymous:false,error:null,refresh(){}},
    view:{phase:'ready',page:readyPage,groupCursor:null,previousGroupCursors:[],collection:null,collectionCursor:null,
      previousCollectionCursors:[],busy:null,error:false,checking:false,checkError:false,hasNew:false},
    remember(){},openCollection(){},closeCollection(){},changePeriod(){},refresh(){},retry(){},checkNew(){},next(){},previous(){}})},
  // Keep the real shell container and News page/group markup. Header/navigation
  // interaction is covered by the separate hydrated browser fixture.
  'components/v2/layout/V2Header.tsx':{__esModule:true,default:()=>null},
  'src/features/v2-shell/components/V2MobileNavigation.tsx':{__esModule:true,default:()=>null,shouldShowV2MobileNavigation:()=>true},
});
readyPage=load('src/entities/news/model/protocol.ts').parseNewsResponse(groups({groups:rawGroups,nextCursor:null}));
const NewsPage=load('src/features/news/components/NewsPage.tsx').default;
const V2Shell=load('components/v2/layout/V2Shell.tsx').default;
const markup=renderToStaticMarkup(React.createElement(V2Shell,null,React.createElement(NewsPage)));
assert.ok(markup.includes(names.offerStrip)&&markup.includes(names.offerItem));
assert.equal((markup.match(/data-news-anchor="job:/g)||[]).length,7);
const html='<!doctype html><html lang="et"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
  +cssUrls.map(url=>'<link rel="stylesheet" href="'+url+'">').join('')+'</head><body>'+markup+'</body></html>';
const sourceNames=['components/v2/layout/V2Shell.tsx','src/features/news/components/NewsPage.tsx',
  'src/features/news/components/NewsPublisherGroup.tsx','src/features/news/components/NewsOfferSection.tsx',
  'src/features/news/components/NewsJobPreview.tsx','src/features/news/components/NewsServicePreview.tsx',
  'src/features/news/components/NewsListingPreview.tsx','src/features/profile-announcements/components/PublicAnnouncementCard.tsx'];
const proof={format:'selqiro-news-jobs-production-css-v1',status:'RUNNING',
  boundary:'Actual current NewsPage, publisher/job/service/listing/announcement components and V2Shell container rendered by the accepted client SSR loader; real emitted CSS modules mapped from the completed Next production build and all route stylesheets in emitted order. Synthetic public records and ready-state/translation only; header/mobile-navigation perimeter omitted. Native local Chromium geometry, colors and horizontal wheel; no hydration or hosted requests.',
  build_id:(await readFile(path.join(root,'.next/BUILD_ID'),'utf8')).trim(),html_sha256:sha(html),
  emitted_css_sha256:Object.fromEntries(emitted.map(item=>[item.relative,item.sha256])),
  css_module_names:names,rendered_component_sha256:Object.fromEntries(sourceNames.map(name=>{
    assert.ok(load.inputs.has(name),'actual source was loaded for '+name);return [name,load.inputs.get(name)];
  })),source_css_sha256:sha(await readFile(path.join(root,'src/features/news/components/newsPublisherGroup.module.css'))),
  cases:[],page_errors:[],blocked_requests:[],asset_errors:[]};
await writeFile(path.join(out,'fixture.html'),html);

const server=createServer(async(request,response)=>{
  const pathname=new URL(request.url,'http://fixture.invalid').pathname;
  try{
    if(pathname==='/'||pathname==='/v2/news'){
      response.setHeader('content-type','text/html; charset=utf-8');response.end(html);return;
    }
    if(pathname==='/favicon.ico'){response.statusCode=204;response.end();return;}
    if(pathname.startsWith('/_next/static/')){
      const file=path.resolve(root,'.next',pathname.slice('/_next/'.length));
      assert.ok(file.startsWith(path.join(root,'.next/static')+path.sep));
      response.setHeader('content-type',pathname.endsWith('.css')?'text/css; charset=utf-8':pathname.endsWith('.woff2')?'font/woff2':'application/octet-stream');
      response.end(await readFile(file));return;
    }
  }catch{ /* The error is recorded as a local asset failure below. */ }
  proof.asset_errors.push(pathname);response.statusCode=404;response.end();
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin=`http://127.0.0.1:${server.address().port}`;
let browser;
try{
  let playwright;
  try{playwright=require('playwright');}catch(error){
    if(!process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES)throw error;
    playwright=createRequire(path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'package.json'))('playwright');
  }
  browser=await playwright.chromium.launch({headless:true,
    ...(process.env.SELQIRO_NEWS_CHROMIUM?{executablePath:process.env.SELQIRO_NEWS_CHROMIUM}:{}),args:['--disable-dev-shm-usage']});
  proof.browser=browser.version();
  const page=await browser.newPage({viewport:{width:1280,height:1000}});page.setDefaultTimeout(15000);
  page.on('pageerror',error=>proof.page_errors.push(error.message));
  await page.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():
    (proof.blocked_requests.push(route.request().url()),route.abort()));
  await page.goto(origin+'/v2/news',{waitUntil:'networkidle'});
  const publishers=page.locator('section[data-news-anchor^="publisher:"]');
  assert.equal(await publishers.count(),3);
  const mixed=publishers.nth(2),jobSection=mixed.locator('[data-news-content="jobs"]');
  const row=jobSection.locator('[data-news-offer-strip]');
  const geometry=()=>publishers.evaluateAll(nodes=>nodes.map(group=>{
    const row=group.querySelector('[data-news-content="jobs"] [data-news-offer-strip]');
    const cards=[...row.querySelectorAll('[data-news-anchor^="job:"]')];
    return {count:cards.length,row_width_px:row.clientWidth,scroll_width_px:row.scrollWidth,
      display:getComputedStyle(row).display,columns:getComputedStyle(row).gridTemplateColumns,
      item_flex_shrink:getComputedStyle(cards[0].parentElement).flexShrink,
      card_widths_px:cards.map(card=>card.getBoundingClientRect().width),
      card_top_px:cards.map(card=>card.getBoundingClientRect().top)};
  }));
  const desktop=await geometry();
  assert.deepEqual(desktop.map(item=>item.count),[1,2,4]);
  for(const item of desktop){
    assert.equal(item.display,'grid');assert.equal(item.columns.split(' ').length,4);
    assert.equal(item.scroll_width_px,item.row_width_px);
    assert.equal(new Set(item.card_top_px.map(value=>Math.round(value))).size,1);
  }
  const noOverflow=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
  assert.equal(await noOverflow(),true);
  proof.desktop={viewport_px:1280,columns:4,groups:desktop,document_horizontal_overflow:false};
  proof.cases.push('The current production styles render one, two and four job cards in four desktop columns; the mixed publisher also retains listings, services and an announcement without document overflow.');
  for(const kind of ['listings','services','announcements'])
    assert.equal(await mixed.locator('[data-news-content="'+kind+'"]').count(),1);
  assert.equal(await mixed.locator('[data-news-anchor^="listing:"]').count(),4);
  assert.equal(await mixed.locator('[data-news-anchor^="service:"]').count(),4);

  const theme=await jobSection.evaluate(element=>{
    const color=value=>{
      const canvas=document.createElement('canvas');canvas.width=canvas.height=1;
      const context=canvas.getContext('2d');context.fillStyle=value;context.fillRect(0,0,1,1);
      const bytes=[...context.getImageData(0,0,1,1).data];
      return {rgba:bytes,hex:'#'+bytes.slice(0,3).map(value=>value.toString(16).padStart(2,'0')).join('')};
    };
    const surface=getComputedStyle(element),accent=getComputedStyle(element,'::before');
    return {surface:color(surface.backgroundColor),accent:color(accent.backgroundColor),accent_height_px:Number.parseFloat(accent.height),accent_content:accent.content};
  });
  for(const color of [theme.surface,theme.accent]){
    assert.equal(color.rgba[3],255);assert.ok(color.rgba[2]>color.rgba[1]&&color.rgba[1]>color.rgba[0]);
  }
  assert.equal(theme.accent_height_px,6);assert.notEqual(theme.accent_content,'none');
  proof.job_theme=theme;proof.cases.push('The actual emitted job surface and six-pixel accent render in distinct opaque blue tones.');
  await jobSection.scrollIntoViewIfNeeded();
  await page.screenshot({path:path.join(out,'news-jobs-production-desktop.png'),fullPage:false});

  await page.setViewportSize({width:390,height:844});
  const mobile=await geometry(),width=mobile[0].card_widths_px[0];
  for(const item of mobile){
    assert.equal(item.display,'flex');assert.equal(item.item_flex_shrink,'0');
    assert.equal(new Set(item.card_top_px.map(value=>Math.round(value))).size,1);
    for(const observed of item.card_widths_px)assert.ok(Math.abs(observed-width)<1,'one, two and four previews retain the same width');
    assert.equal(item.scroll_width_px>item.row_width_px,item.count>1);
  }
  assert.equal(await noOverflow(),true);
  await row.scrollIntoViewIfNeeded();await row.hover();
  const before=await row.evaluate(element=>({left:element.scrollLeft,vertical:window.scrollY}));
  await page.mouse.wheel(2000,0);
  await page.waitForFunction(()=>{
    const groups=document.querySelectorAll('section[data-news-anchor^="publisher:"]');
    const row=groups[2].querySelector('[data-news-content="jobs"] [data-news-offer-strip]');
    const card=row.querySelector('li:last-child article').getBoundingClientRect(),bounds=row.getBoundingClientRect();
    return row.scrollLeft>0&&card.left>=bounds.left-1&&card.right<=bounds.right+1;
  });
  const after=await row.evaluate(element=>({left:element.scrollLeft,vertical:window.scrollY}));
  assert.ok(after.left>before.left);assert.equal(after.vertical,before.vertical);
  assert.equal(await noOverflow(),true);
  proof.mobile={viewport_px:390,groups:mobile,card_width_px:width,flex_shrink:0,
    native_horizontal_input_advanced_row:true,horizontal_scroll_before_px:before.left,horizontal_scroll_after_px:after.left,
    horizontal_input_preserved_vertical_position:true,document_horizontal_overflow:false};
  proof.cases.push('At 390px the emitted module keeps stable non-shrinking card widths for one, two and four jobs; native horizontal wheel input reveals the final card without scrolling the document vertically or widening it.');
  await row.evaluate(element=>element.scrollTo({left:0,behavior:'instant'}));
  await jobSection.evaluate(element=>window.scrollBy(0,element.getBoundingClientRect().top-16));
  await page.screenshot({path:path.join(out,'news-jobs-production-mobile.png'),fullPage:false});
  assert.deepEqual(proof.page_errors,[]);assert.deepEqual(proof.blocked_requests,[]);assert.deepEqual(proof.asset_errors,[]);
  proof.status='PASS';
}catch(error){proof.status='FAIL';proof.failure=String(error);throw error;}
finally{
  await writeFile(path.join(out,'production-css-proof.json'),JSON.stringify(proof,null,2)+'\n');
  await browser?.close();await new Promise(resolve=>server.close(resolve));
  console.log(JSON.stringify(proof));
}
