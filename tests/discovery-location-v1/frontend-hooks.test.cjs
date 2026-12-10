'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {hookHarness,nodes}=require('./frontend-hook-harness.cjs'),{deferred}=require('../helpers/jobs-public-loader.cjs');
const A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222';
const place=(country='EE',name='Türi')=>({country_code:country,country_name:country==='EE'?'Eesti':'Soome',place_name:name,region_name:null,latitude:58.808,longitude:25.431,precision:'locality',source:'geoapify',source_id:name,source_kind:'city'});
const location=(country='EE',id=A,error=null)=>({value:{countryCode:country,centerId:id},error,legacyPlace:''});
class Failure extends Error{constructor(kind){super(kind);this.kind=kind;}}
test('shared shell search links expose native context URLs while detail and unrelated navigation stay unchanged', t=>{
 let pathname='/v2/jobs',search='country=EE&center='+A+'&q=T%C3%BCri&category=logistics';
 const Link=()=>null,h=hookHarness({'next/link':{__esModule:true,default:Link},'next/navigation':{usePathname:()=>pathname,useSearchParams:()=>new URLSearchParams(search)},
  'src/shared/i18n/V2LanguageProvider.tsx':{useV2Translation:()=>({language:'et',t:key=>key})},
  'src/features/v2-shell/components/V2AccountActions.tsx':{__esModule:true,default:()=>null},'src/shared/i18n/V2LanguageSelect.tsx':{__esModule:true,default:()=>null}});t.after(()=>h.close());
 const Navigation=h.load('src/shared/discovery/DiscoveryNavigationLink.tsx').default,props={href:'/v2/products',children:'Leia','aria-current':'page',className:'kept',target:'_blank'};
 const shell=Navigation(props);assert.equal(shell.props.fallback.props.href,'/v2/products');
 h.mount(()=>shell.props.children.type(shell.props.children.props));
 let url=new URL(h.current.props.href,'https://test.invalid');assert.equal(url.searchParams.get('center'),A);assert.equal(url.searchParams.get('q'),'Türi');assert.equal(url.searchParams.has('category'),false);
 assert.equal(h.current.type,Link);assert.equal(h.current.props.target,'_blank');assert.equal(h.current.props['aria-current'],'page');assert.equal(h.current.props.onClick,undefined);
 pathname='/v2/job/one';h.rerender();assert.equal(h.current.props.href,'/v2/products');
 assert.equal(Navigation({...props,href:'/v2/messages'}).props.href,'/v2/messages');
 const Header=h.load('components/v2/layout/V2Header.tsx').default;
 const headerTree=Header({}),desktop=nodes(headerTree,node=>node.type==='nav')[0];
 assert.equal(nodes(desktop,node=>node.type===Navigation&&['/v2/products','/v2/services','/v2/jobs'].includes(node.props.href)).length,3);
 assert.equal(nodes(headerTree,node=>node.type===Navigation&&node.props.children==='Selqiro')[0].props.href,'/v2/products');
 const Mobile=h.load('src/features/v2-shell/components/V2MobileNavigation.tsx').default;
 const mobileTree=Mobile({pathname:'/v2/jobs'}),find=nodes(mobileTree,node=>node.props?.item?.id==='find')[0];
 assert.ok(find);const findLink=find.type(find.props);assert.equal(findLink.type,Navigation);assert.equal(findLink.props.href,'/v2/products');
});
test('center resolution ignores late previous countries and invalid shared context never starts a read',async t=>{
 const calls=[],h=hookHarness({'src/shared/discovery/discoveryLocationClient.ts':{DiscoveryLocationError:Failure,resolveDiscoveryCenter(country,id,signal){const work=deferred();calls.push({country,id,signal,...work});return work.promise;}}});t.after(()=>h.close());let value=location();const useCenter=h.load('src/shared/discovery/useDiscoveryCenter.ts').useDiscoveryCenter;h.mount(()=>useCenter(value));
 assert.equal(calls.length,1);assert.equal(h.current.ready,false);assert.equal(h.current.pending,true);
 value=location('FI',B);h.rerender();assert.equal(calls[0].signal.aborted,true);assert.equal(calls.length,2);
 calls[0].resolve({id:A,location:place()});await h.flush();assert.equal(h.current.ready,false);assert.equal(h.current.center,null);
 calls[1].resolve({id:B,location:place('FI','Turku')});await h.flush();assert.equal(h.current.ready,true);assert.equal(h.current.center.id,B);
 value=location('EE',A,'invalid');h.rerender();assert.equal(h.current.ready,false);assert.equal(h.current.center,null);assert.equal(calls.length,2);
 value=location('EE',null);h.rerender();assert.equal(h.current.ready,true);assert.equal(h.current.center,null);assert.equal(calls.length,2);
});
test('missing center stays a visible error until an explicit retry and old failures cannot overwrite the retry',async t=>{
 const calls=[],h=hookHarness({'src/shared/discovery/discoveryLocationClient.ts':{DiscoveryLocationError:Failure,resolveDiscoveryCenter(){const work=deferred();calls.push(work);return work.promise;}}});t.after(()=>h.close());const useCenter=h.load('src/shared/discovery/useDiscoveryCenter.ts').useDiscoveryCenter;h.mount(()=>useCenter(location()));calls[0].reject(new Failure('missing'));await h.flush();assert.equal(h.current.error,'missing');assert.equal(h.current.ready,false);assert.equal(calls.length,1);
 h.current.retry();h.rerender();assert.equal(h.current.pending,true);assert.equal(h.current.error,null);assert.equal(calls.length,2);calls[1].resolve({id:A,location:place()});await h.flush();assert.equal(h.current.ready,true);
});
const result=(ids,next=null)=>({items:ids.map(id=>({card:{id},distanceM:10,precision:'locality'})),hasMore:!!next,nextCursor:next,sort:'nearest',readAt:'2026-12-09T12:00:00Z'});
function resultsHarness(snapshot=null){const calls=[],saved=[],cleared=[],h=hookHarness({'src/shared/discovery/locationSearchReturn.ts':{readLocationReturn:()=>snapshot,saveLocationReturn:value=>saved.push(value),clearLocationReturn:value=>cleared.push(value)}});let key='EE:'+A,ready=true;const useResults=h.load('src/shared/discovery/useLocationResults.ts').useLocationResults;
 const read=(cursor,signal)=>{const work=deferred();calls.push({key,cursor,signal,...work});return work.promise;};h.mount(()=>useResults({tab:'products',key,ready,read,id:card=>card.id}));return{h,calls,saved,cleared,set:(next,enabled=true)=>{key=next;ready=enabled;h.rerender();},read};}
test('location pagination retires late appended pages on country changes and retains each matching card once',async t=>{
 const{h,calls,saved,set}=resultsHarness();t.after(()=>h.close());h.advance(300);await h.flush();assert.equal(calls.length,1);assert.equal(calls[0].cursor,null);calls[0].resolve(result(['a','b'],{id:'b'}));await h.flush();assert.deepEqual(h.current.page.items.map(row=>row.card.id),['a','b']);
 void h.current.loadMore();await h.flush();assert.equal(calls.length,2);calls[1].resolve(result(['b','c'],{id:'c'}));await h.flush();assert.deepEqual(h.current.page.items.map(row=>row.card.id),['a','b','c']);h.current.remember({id:'c'},100);assert.deepEqual(saved[0].cursor,{id:'b'});
 void h.current.loadMore();await h.flush();assert.equal(calls.length,3);set('FI:'+B);assert.equal(h.current.page,null);assert.equal(calls[2].signal.aborted,true);h.advance(300);await h.flush();calls[3].resolve(result(['fi']));await h.flush();calls[2].resolve(result(['old-ee']));await h.flush();assert.deepEqual(h.current.page.items.map(row=>row.card.id),['fi']);assert.equal(calls[3].cursor,null);
 set('FI:'+B,false);assert.equal(h.current.page,null);h.advance(1000);await h.flush();assert.equal(calls.length,4);
});
test('clicked-page resume performs one fresh cursor read and a stale cursor requires explicit start from beginning',async t=>{
 const snapshot={token:'resume',cursor:{id:'page30',context:'exact'},cardId:'card35',top:100};const{h,calls,cleared}=resultsHarness(snapshot);t.after(()=>h.close());h.advance(300);await h.flush();assert.equal(calls.length,1);assert.deepEqual(calls[0].cursor,snapshot.cursor);assert.equal(h.current.resumed,true);
 calls[0].reject(Error('cursor_context_changed'));await h.flush();assert.equal(h.current.error,true);assert.equal(h.current.page,null);h.advance(1000);await h.flush();assert.equal(calls.length,1);
 h.current.fromBeginning();h.rerender();h.advance(300);await h.flush();assert.equal(calls.length,2);assert.equal(calls[1].cursor,null);assert.equal(h.current.resumed,false);calls[1].resolve(result(['first']));await h.flush();assert.equal(h.current.error,false);assert.equal(cleared.length,1);
});
test('StrictMode effect replay retires prior reads and does not create an extra persisted center operation',async t=>{
 const{h,calls}=resultsHarness();t.after(()=>h.close());h.replayEffects();h.advance(300);await h.flush();assert.equal(calls.length,1);h.replayEffects();assert.equal(calls[0].signal.aborted,true);h.advance(300);await h.flush();assert.equal(calls.length,2);calls[0].resolve(result(['old']));calls[1].resolve(result(['new']));await h.flush();assert.deepEqual(h.current.page.items.map(row=>row.card.id),['new']);
});
function pickerHarness(){const lookups=[],selections=[],changes=[],editing=[];const h=hookHarness({'src/shared/i18n/V2LanguageProvider.tsx':{useV2Translation:()=>({language:'et',t:key=>key})},'src/shared/discovery/discoveryLocationClient.ts':{DiscoveryLocationError:Failure,suggestDiscoveryLocations(input){const work=deferred();lookups.push({...input,...work});return work.promise;},selectDiscoveryCenter(country,suggestion,signal){const work=deferred();selections.push({country,suggestion,signal,...work});return work.promise;}}});
 const Picker=h.load('src/shared/discovery/DiscoveryLocationPicker.tsx').default;const onEditing=value=>editing.push(value);let read=location('EE',null);h.mount(()=>Picker({read,center:null,pending:false,error:read.error,onChange:value=>changes.push(value),onEditing,onRetry(){}}));
 return{h,lookups,selections,changes,editing,input:()=>nodes(h.current,node=>node.type==='input')[0],options:()=>nodes(h.current,node=>node.props?.role==='option'),country:()=>nodes(h.current,node=>node.type==='select')[0],setRead:value=>{read=value;h.rerender();}};
}
const suggestion=(country='EE',name='Türi')=>({location:place(country,name),proof:'signed-'+name,expires_at:4102444800});
test('editing a public place immediately hides old results and late selection cannot replace a newer query',async t=>{
 const{h,input,options,lookups,selections,changes,editing}=pickerHarness();t.after(()=>h.close());input().props.onChange({target:{value:'Tü'}});h.rerender();assert.equal(editing.at(-1),true);h.advance(400);await h.flush();assert.equal(lookups.length,1);lookups[0].resolve([suggestion()]);await h.flush();assert.equal(options().length,1);options()[0].props.onClick();h.rerender();await h.flush();assert.equal(selections.length,1);
 input().props.onChange({target:{value:'Val'}});h.rerender();assert.equal(selections[0].signal.aborted,true);selections[0].resolve({id:A,location:place()});await h.flush();assert.deepEqual(changes,[]);assert.equal(input().props.value,'Val');assert.equal(editing.at(-1),true);
});
test('country changes retire suggestions and keyboard Enter selects only the current highlighted result',async t=>{
 const{h,input,options,country,lookups,selections,changes,setRead}=pickerHarness();t.after(()=>h.close());input().props.onChange({target:{value:'Tü'}});h.rerender();h.advance(400);await h.flush();country().props.onChange({target:{value:'FI'}});setRead(location('FI',null));assert.equal(lookups[0].signal.aborted,true);lookups[0].resolve([suggestion()]);await h.flush();assert.equal(options().length,0);
 input().props.onChange({target:{value:'Tur'}});h.rerender();h.advance(400);await h.flush();lookups[1].resolve([suggestion('FI','Turku')]);await h.flush();let prevented=0;const key=key=>({key,nativeEvent:{isComposing:false},preventDefault(){prevented++;}});input().props.onKeyDown(key('Enter'));h.rerender();assert.equal(selections.length,0);input().props.onKeyDown(key('ArrowDown'));h.rerender();assert.ok(input().props['aria-activedescendant']);input().props.onKeyDown(key('Enter'));h.rerender();await h.flush();assert.equal(selections.length,1);assert.equal(selections[0].country,'FI');selections[0].resolve({id:B,location:place('FI','Turku')});await h.flush();assert.deepEqual(changes.at(-1),{countryCode:'FI',centerId:B});assert.equal(prevented,3);
});
test('URL filter edits do not legitimize a center lacking its country and browser Back restores actual context',async t=>{
 let router='center='+A;const window={location:{pathname:'/v2/products',search:'?'+router},history:{replaceState(_state,_title,url){const parsed=new URL(url,'https://test.invalid');window.location.pathname=parsed.pathname;window.location.search=parsed.search;}}};const h=hookHarness({'next/navigation':{useSearchParams:()=>new URLSearchParams(router)}},{window});t.after(()=>h.close());const useUrl=h.load('src/shared/discovery/useDiscoveryUrl.ts').useDiscoveryUrl;h.mount(()=>useUrl('products'));assert.equal(h.current.location.error,'invalid');h.current.change({q:'Test'});h.rerender();assert.equal(h.current.params.has('country'),false);assert.equal(h.current.location.error,'invalid');
 h.current.changeLocation({countryCode:'FI',centerId:B});h.rerender();assert.equal(h.current.location.error,null);assert.equal(h.current.params.get('q'),'Test');router='country=EE';window.location.search='?country=EE';h.emit('popstate');assert.deepEqual(h.current.location.value,{countryCode:'EE',centerId:null});
});
test('public center read settles after its 30 second local bound even when transport ignores abort',async t=>{
 const h=hookHarness(),work=deferred();t.after(()=>h.close());h.mount(()=>null);let calls=0,signal;
 t.mock.method(global,'fetch',(_path,options)=>{calls++;signal=options.signal;return work.promise;});
 const api=h.load('src/shared/discovery/discoveryLocationClient.ts');let settled=false;
 const promise=api.resolveDiscoveryCenter('EE',A,new AbortController().signal);const rejected=assert.rejects(promise,error=>error.kind==='unavailable').then(()=>{settled=true;});
 await h.flush();assert.equal(calls,1);h.advance(29999);await h.flush();assert.equal(settled,false);h.advance(1);await h.flush();await rejected;assert.equal(signal.aborted,true);assert.equal(calls,1);
 work.resolve(new Response(JSON.stringify({center:{id:A,location:place()}})));await h.flush();assert.equal(calls,1);assert.equal(settled,true);
});
