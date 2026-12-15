const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {transform}=require('lightningcss');
const {React,renderToStaticMarkup}=require('../publication-followup-v1/client-render-runtime.cjs');
const {loader,actor,parseNewsResponse,groups,collection,group,publisher,announcement,listing,I}=require('./client-fixtures.cjs');
const t=catalog=>({language:'et',t:(key,params={})=>Object.entries(params).reduce((text,[name,value])=>text.replaceAll('{'+name+'}',String(value)),catalog.et[key]??catalog.en[key])});
function setup(state){
  return loader({
    'src/shared/i18n/V2LanguageProvider.tsx':{useV2Translation:t,useV2Language:()=>({language:'et'})},
    'src/shared/profile-media/ProfileAvatar.tsx':{__esModule:true,default:()=>React.createElement('span',{'data-test-avatar':true})},
    'src/shared/media/usePublicImage.ts':{usePublicImage:()=>({key:'image',src:null,failed:false,loading:false})},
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
