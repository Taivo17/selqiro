const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {transform}=require('lightningcss');
const {React,renderToStaticMarkup}=require('../publication-followup-v1/client-render-runtime.cjs');
const {loader,actor,parseNewsResponse,groups,collection,group,publisher,announcement,service,serviceId,job,jobId,I}=require('./client-fixtures.cjs');
const t=catalog=>({language:'et',t:(key,params={})=>Object.entries(params).reduce((text,[name,value])=>text.replaceAll('{'+name+'}',String(value)),catalog.et[key]??catalog.en[key])});
function setup(state){
  return loader({
    'src/shared/i18n/V2LanguageProvider.tsx':{useV2Translation:t,useV2Language:()=>({language:'et'})},
    'src/shared/profile-media/ProfileAvatar.tsx':{__esModule:true,default:()=>React.createElement('span',{'data-test-avatar':true})},
    'src/shared/media/usePublicImage.ts':{usePublicImage:src=>({key:'image',src,failed:false,loading:false})},
    'src/shared/discovery/DiscoveryNavigationLink.tsx':{__esModule:true,default:({children,...props})=>React.createElement('a',props,children)},
    'src/shared/i18n/V2LanguageSelect.tsx':{__esModule:true,default:()=>null},
    'src/features/v2-shell/components/V2AccountActions.tsx':{__esModule:true,default:()=>null},
    'src/features/news/model/useNews.ts':{useNews:()=>({account:{actor:actor(),loading:false,anonymous:false,error:null,refresh(){}},
      view:{phase:'ready',page:parseNewsResponse(groups()),groupCursor:null,previousGroupCursors:[],collection:null,collectionCursor:null,previousCollectionCursors:[],busy:null,error:false,checking:false,checkError:false,hasNew:false},remember(){},...state})},
  });
}
test('group renders four compact offers plus separate announcement and exact-period expansion',()=>{
  const load=setup(),Component=load('src/features/news/components/NewsPublisherGroup.tsx').default;
  const html=renderToStaticMarkup(React.createElement(Component,{group:parseNewsResponse(groups()).groups[0],ownIdentityId:I,disabled:false,remember(){},open(){}}));
  assert.equal((html.match(/data-news-anchor="listing:/g)||[]).length,4);
  assert.match(html,/<ul[^>]*data-news-offer-strip/);assert.equal((html.match(/<li\b/g)||[]).length,4);
  assert.match(html,/A separate public announcement/);assert.match(html,/Vaata kõiki selle perioodi kuulutusi/);assert.doesNotMatch(html,/Muuda|Kustuta|Energy/);
});
test('own published group uses public content with a quiet own-profile label',()=>{
  const load=setup(),Component=load('src/features/news/components/NewsPublisherGroup.tsx').default;
  const g=parseNewsResponse(groups({groups:[group({publisher:publisher({identityId:I}),announcement:announcement({identityId:I})})]})).groups[0];
  const html=renderToStaticMarkup(React.createElement(Component,{group:g,ownIdentityId:I,disabled:false,remember(){},open(){}}));
  assert.match(html,/Sinu profiil/);assert.doesNotMatch(html,/mustand|Muuda|Kustuta/);
});
test('a publisher with services alone appears with correct public prices, photos and service detail links',()=>{
  const load=setup(),Component=load('src/features/news/components/NewsPublisherGroup.tsx').default;
  const services=[service(1),service(2,{price_type:'from',price_amount:'70'}),service(3,{price_type:'hourly',price_amount:'20'}),service(4,{price_type:'contact',price_amount:null,images:[]})];
  const g=parseNewsResponse(groups({groups:[group({previews:[],hasMoreListings:false,announcement:null,services,hasMoreServices:true})]})).groups[0];
  const html=renderToStaticMarkup(React.createElement(Component,{group:g,ownIdentityId:I,disabled:false,remember(){},open(){}})).replaceAll('\u00a0',' ');
  assert.equal((html.match(/data-news-anchor="service:/g)||[]).length,4);
  assert.match(html,/data-news-content="services"[^>]*bg-teal-50/);assert.match(html,/Vaata kõiki selle perioodi teenuseid/);
  assert.match(html,/45 €/);assert.match(html,/Alates 70 €/);assert.match(html,/20 € \/ h/);assert.match(html,/Hind kokkuleppel/);
  assert.match(html,new RegExp('href="/v2/service/'+serviceId(1)+'"'));assert.match(html,new RegExp('src="/api/v2/service-media/'+serviceId(1)+'/0\\?variant=card"'));
  assert.match(html,/Pildita/);assert.doesNotMatch(html,/data-news-content="listings"|data-news-content="announcements"|Muuda|Kustuta/);
});
test('mixed publisher keeps four listings, services and jobs plus its announcement as separate content types',()=>{
  const load=setup(),Component=load('src/features/news/components/NewsPublisherGroup.tsx').default;
  const g=parseNewsResponse(groups({groups:[group({services:[1,2,3,4].map(n=>service(n)),hasMoreServices:true,jobs:[1,2,3,4].map(n=>job(n)),hasMoreJobs:true})]})).groups[0];
  const html=renderToStaticMarkup(React.createElement(Component,{group:g,ownIdentityId:I,disabled:false,remember(){},open(){}}));
  assert.equal((html.match(/data-news-anchor="listing:/g)||[]).length,4);assert.equal((html.match(/data-news-anchor="service:/g)||[]).length,4);
  assert.equal((html.match(/data-news-anchor="job:/g)||[]).length,4);
  assert.equal((html.match(/data-news-offer-strip/g)||[]).length,3);assert.match(html,/A separate public announcement/);
  assert.match(html,/bg-amber-50/);assert.match(html,/bg-teal-50/);assert.match(html,/bg-blue-50/);assert.match(html,/bg-rose-50/);
});
test('publisher service collection shows its service cards and type label instead of treating them as announcements',()=>{
  const load=setup(),Component=load('src/features/news/components/NewsPublisherCollection.tsx').default;
  const page=parseNewsResponse(collection({kind:'services',items:[service(5),service(6,{price_type:'contact',price_amount:null})]}));
  const html=renderToStaticMarkup(React.createElement(Component,{page,disabled:false,remember(){},close(){}}));
  assert.match(html,/data-news-collection="services"/);assert.match(html,/>Teenused</);assert.match(html,/Tagasi profiilide juurde/);
  assert.equal((html.match(/data-news-anchor="service:/g)||[]).length,2);assert.doesNotMatch(html,/announcement-/);
});
test('job-only publishers show blue job and task cards with current salary semantics and detail links',()=>{
  const load=setup(),Component=load('src/features/news/components/NewsPublisherGroup.tsx').default;
  const jobs=[job(1,{content:{...job().content,title:'Remote engineer',workplaceType:'remote',salaryMin:'1250.51',salaryMax:'2400',salaryCurrency:'EUR',salaryPeriod:'month'}}),
    job(2,{content:{...job().content,title:'Repair the fence',employmentType:'task',salaryMin:'125.51',salaryMax:null,salaryCurrency:'USD',salaryPeriod:'task'}})];
  const g=parseNewsResponse(groups({groups:[group({previews:[],hasMoreListings:false,announcement:null,jobs})]})).groups[0];
  const html=renderToStaticMarkup(React.createElement(Component,{group:g,ownIdentityId:I,disabled:false,remember(){},open(){}}));
  assert.match(html,/data-news-content="jobs"[^>]*bg-blue-50/);assert.match(html,/Kaugtöö/);assert.match(html,/Tööots/);
  assert.match(html,/1250.51–2400 EUR/);assert.match(html,/125.51 USD kogu töö eest/);
  assert.match(html,new RegExp('href="/v2/job/'+jobId(1)+'"'));assert.equal((html.match(/data-news-anchor="job:/g)||[]).length,2);
  assert.doesNotMatch(html,/data-news-content="listings"|data-news-content="services"|data-news-content="announcements"|Muuda|Kustuta/);
});
test('job collection uses compact jobs and the correct collection type instead of announcement cards',()=>{
  const load=setup(),Component=load('src/features/news/components/NewsPublisherCollection.tsx').default;
  const page=parseNewsResponse(collection({kind:'jobs',items:[job(5),job(6)]}));
  const html=renderToStaticMarkup(React.createElement(Component,{page,disabled:false,remember(){},close(){}}));
  assert.match(html,/data-news-collection="jobs"/);assert.match(html,/>Töö</);assert.match(html,/Tagasi profiilide juurde/);
  assert.equal((html.match(/data-news-anchor="job:/g)||[]).length,2);assert.doesNotMatch(html,/announcement-/);
});
test('anonymous page offers sign-in return to News without rendering an actor feed',()=>{
  const load=setup({account:{actor:null,anonymous:true,loading:false,error:null}}),Component=load('src/features/news/components/NewsPage.tsx').default;
  const html=renderToStaticMarkup(React.createElement(Component));assert.match(html,/\/auth\?next=%2Fv2%2Fnews/);assert.doesNotMatch(html,/Public publisher|A separate public announcement/);
});
test('new posts are an explicit action and no-follows can still show own published content',()=>{
  const page=parseNewsResponse(groups({hasFollowedProfiles:false}));
  const load=setup({view:{phase:'ready',page,groupCursor:null,previousGroupCursors:[],collection:null,collectionCursor:null,previousCollectionCursors:[],hasNew:true}});
  const html=renderToStaticMarkup(React.createElement(load('src/features/news/components/NewsPage.tsx').default));
  assert.match(html,/Uusi postitusi on lisandunud/);assert.match(html,/Näita uusi/);assert.match(html,/Sa ei jälgi veel/);assert.match(html,/Public publisher/);
});
test('desktop and five-item mobile navigation have a real News destination',()=>{
  const load=setup();
  const desktop=renderToStaticMarkup(React.createElement(load('components/v2/layout/V2Header.tsx').default));
  const mobile=renderToStaticMarkup(React.createElement(load('src/features/v2-shell/components/V2MobileNavigation.tsx').default,{pathname:'/v2/news'}));
  assert.match(desktop,/href="\/v2\/news"/);assert.match(mobile,/href="\/v2\/news" aria-current="page"/);assert.match(mobile,/grid-cols-5/);
});

function compiledOfferStyles(){
  const filename=path.resolve(__dirname,'../../src/features/news/components/newsPublisherGroup.module.css');
  const compiled=transform({filename,code:fs.readFileSync(filename),cssModules:true,minify:true,errorRecovery:false});
  assert.deepEqual(compiled.warnings,[]);
  let rules;
  const parsed=transform({filename:'emitted-news.css',code:compiled.code,errorRecovery:false,
    visitor:{StyleSheet(sheet){rules=sheet.rules;}}});
  assert.deepEqual(parsed.warnings,[]);
  return {rules,names:Object.fromEntries(Object.entries(compiled.exports).map(([key,value])=>[key,value.name]))};
}
function properties(rules,name){
  const rule=rules.find(rule=>rule.type==='style'&&rule.value.selectors.some(selector=>
    selector.length===1&&selector[0].type==='class'&&selector[0].name===name));
  assert.ok(rule,`emitted CSS rule for ${name} is missing`);
  return Object.fromEntries(rule.value.declarations.declarations.map(declaration=>[declaration.property,declaration.value]));
}
function mediaAt(rules,rem){
  const rule=rules.find(rule=>rule.type==='media'&&rule.value.query.mediaQueries.some(query=>{
    const feature=query.condition?.value;
    return query.condition?.type==='feature'&&feature.type==='range'&&feature.name==='width'
      &&feature.operator==='greater-than-equal'&&feature.value.type==='length'
      &&feature.value.value.value.unit==='rem'&&feature.value.value.value.value===rem;
  }));
  assert.ok(rule,`emitted ${rem}rem breakpoint is missing`);
  return rule.value.rules;
}
test('emitted mobile offer CSS keeps a native one-row scroller and prevents cards shrinking to fit',()=>{
  const {rules,names}=compiledOfferStyles(),strip=properties(rules,names.offerStrip),item=properties(rules,names.offerItem);
  assert.equal(strip.display.inside.type,'flex');assert.equal(strip['flex-wrap'],'nowrap');
  assert.equal(strip['overflow-x'],'auto');assert.equal(strip.width.value.type,'percentage');assert.equal(strip.width.value.value,1);
  assert.equal(strip['box-sizing'],'border-box');
  assert.equal(item.flex.grow,0);assert.equal(item.flex.shrink,0);
  assert.equal(item.flex.basis.type,'length-percentage');assert.equal(item.flex.basis.value.type,'percentage');
  assert.ok(item.flex.basis.value.value>0.6&&item.flex.basis.value.value<1,'cards reserve most of the row and leave a next-card hint');
  assert.deepEqual(item['max-width'],{type:'length-percentage',value:{type:'dimension',value:{unit:'rem',value:18}}});
});
test('emitted desktop offer CSS restores two/four columns and removes the mobile width cap',()=>{
  const {rules,names}=compiledOfferStyles(),tablet=mediaAt(rules,48),desktop=mediaAt(rules,64);
  const strip=properties(tablet,names.offerStrip),wide=properties(desktop,names.offerStrip);
  assert.equal(strip.display.inside.type,'grid');assert.deepEqual(strip.overflow,{x:'visible',y:'visible'});
  for(const [style,count]of [[strip,2],[wide,4]]){
    const track=style['grid-template-columns'].items[0];
    assert.equal(track.type,'track-repeat');assert.deepEqual(track.value.count,{type:'number',value:count});
  }
  assert.deepEqual(properties(tablet,names.offerItem)['max-width'],{type:'none'});
});
