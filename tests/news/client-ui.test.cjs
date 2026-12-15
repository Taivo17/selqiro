const test=require('node:test'),assert=require('node:assert/strict');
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
  assert.equal((html.match(/data-news-anchor="listing:/g)||[]).length,4);assert.match(html,/grid-cols-2[^"<>]*lg:grid-cols-4/);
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
