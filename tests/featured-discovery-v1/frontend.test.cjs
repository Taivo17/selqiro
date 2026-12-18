'use strict';
const {test} = require('node:test'), assert = require('node:assert/strict');
const {loader, job, deferred} = require('../helpers/jobs-public-loader.cjs');
const {service, fixture} = require('../account-service-read-v1/fixtures.cjs');
const {hookHarness} = require('../discovery-location-v1/frontend-hook-harness.cjs');
const load = loader(), wire = load('src/shared/discovery/featuredDiscoveryResponse.ts');
const domains = load('src/shared/discovery/discoveryFilters.ts');
const normal = load('src/shared/discovery/locationSearchResponse.ts');
const cardParser = load('src/entities/listing/model/publicRead/publicMarketplace.ts').parsePublicMarketplaceCard;
const SEED = '11111111-1111-4111-8111-111111111111', CENTER = '22222222-2222-4222-8222-222222222222';
const OTHER = '33333333-3333-4333-8333-333333333333', NOW = '2026-12-18T12:00:00+00:00', END = '2026-12-19T12:00:00+00:00';
const listing = (id = '1') => ({content_type:'listing',content_id:id,offer_type:null,terms:null,title:'Pakkumine '+id,
 description_preview:'Kirjeldus',price:{version:1,kind:'fixed',amount:'100',currency:'EUR',legacy_text:null,legacy_amount:null},
 category:'vehicles',subcategory:'cars',detail_category:'passenger_cars',condition:'used',country:'Eesti',city:'Türi',
 image_url:null,seller_name:'Pakkuja',seller_slug:'pakkuja',seller_avatar_url:null,seller_type:'private',created_at:'2026-12-01T10:00:00Z'});
const item = (card = listing(), extra = {}) => ({card,distance_m:null,location_precision:'locality',featured_until:END,impression_token:'opaque-synthetic-signed-token-'+card.content_id,...extra});
const context = extra => ({scope:'marketplace',location:{countryCode:'EE',centerId:null},view:'local',limit:15,seed:SEED,...extra});
const page = extra => ({schema_version:1,scope:'marketplace',country_code:'EE',center_id:null,view:'local',visit_seed:SEED,
 result_limit:15,total_count:1,items:[item()],has_more:false,next_cursor:null,read_at:NOW,...extra});
const ref = card => ({kind:card.contentType,id:card.id});
const parse = (value, expected = context()) => wire.parseFeaturedPage(value,expected,cardParser,ref);
const status = extra => ({schema_version:1,scope:'marketplace',country_code:'EE',center_id:null,view:'local',items:[],read_at:NOW,...extra});

test('featured parser keeps seeded order and opaque tokens; normal nearest-order validation stays strict', () => {
 const records=[item(listing('2'),{distance_m:900}),item(listing('1'),{distance_m:20})];
 const parsed=parse(page({center_id:CENTER,total_count:2,items:records}),context({location:{countryCode:'EE',centerId:CENTER}}));
 assert.deepEqual(parsed.items.map(value=>value.card.id),['2','1']);assert.equal(parsed.items[0].distanceM,900);
 assert.equal(parsed.items[0].impressionToken,records[0].impression_token);assert.ok(Object.isFrozen(parsed.items));
 assert.throws(()=>normal.parseLocationSearchPage({schema_version:1,scope:'marketplace',country_code:'EE',center_id:CENTER,view:'local',
 sort:'nearest',result_limit:15,items:records.map(({card,distance_m,location_precision})=>({card,distance_m,location_precision})),
 has_more:false,next_cursor:null,read_at:NOW},context({location:{countryCode:'EE',centerId:CENTER}}),cardParser,card=>card.id));
});
test('featured response cannot cross country, center, domain, view, limit or visit seed', () => {
 for(const change of [{country_code:'FI'},{center_id:CENTER},{scope:'services'},{view:'remote'},{result_limit:30},{visit_seed:OTHER},{schema_version:2},{private_data:'hidden'}])
  assert.throws(()=>parse(page(change)),JSON.stringify(change));
 assert.throws(()=>parse(page(),context({seed:'not-a-seed'})));
});
test('featured response rejects duplicate, malformed, expired or out-of-scope cards', () => {
 for(const records of [[item(),item()],[item(listing('01'))],[item(listing('1'),{featured_until:NOW})],[item(listing('1'),{featured_until:'tomorrow'})],
  [item(listing('1'),{impression_token:'short'})],[item(listing('1'),{impression_token:'contains a space and is invalid'})],
  [item(listing('1'),{distance_m:20})],[item(listing('1'),{location_precision:'street'})]])
  assert.throws(()=>parse(page({items:records,total_count:records.length})));
 assert.equal(wire.validFeaturedRef({kind:'listing',id:'9007199254740993'}),true);
 assert.equal(wire.validFeaturedRef({kind:'listing',id:'9223372036854775807'}),true);
 assert.equal(wire.validFeaturedRef({kind:'listing',id:'9223372036854775808'}),false);
 assert.equal(wire.validFeaturedRef({kind:'job',id:'1'}),false);
 assert.equal(wire.validFeaturedRef({kind:'service',id:OTHER.toUpperCase()}),true); // digits-only canonical UUID
});
test('bounded featured pages require coherent pagination and permit an empty eligible pool', () => {
 const rows=Array.from({length:15},(_,i)=>item(listing(String(i+1))));
 const cursor={version:1,context:'opaque-hash',rank:'opaque-rank',kind:'listing',id:'15'};
 assert.equal(parse(page({items:rows,total_count:21,has_more:true,next_cursor:cursor})).nextCursor.id,'15');
 for(const change of [{items:rows,total_count:14},{items:rows.concat(item(listing('16'))),total_count:16},
  {has_more:true,next_cursor:cursor},{next_cursor:cursor},{total_count:-1},{total_count:'1'},{items:rows,total_count:30,has_more:true,next_cursor:null}])
  assert.throws(()=>parse(page(change)));
 const empty=parse(page({items:[],total_count:0}));assert.deepEqual(empty.items,[]);assert.equal(empty.totalCount,0);
 assert.throws(()=>parse(page({items:rows,total_count:30,has_more:true,next_cursor:{constructor:'invalid'}})));
});
test('natural-result badges may include items outside the 15-card row but only requested canonical refs', () => {
 const requested=[{kind:'listing',id:'42'},{kind:'listing',id:'90'}];
 const parsed=wire.parseFeaturedStatus(status({items:[{kind:'listing',id:'90',featured_until:END}]}),context(),requested);
 assert.deepEqual(parsed.items,[{kind:'listing',id:'90',featuredUntil:END}]);
 for(const rows of [[{kind:'listing',id:'1',featured_until:END}],[{kind:'listing',id:'90',featured_until:NOW}],
  [{kind:'listing',id:'90',featured_until:END},{kind:'listing',id:'90',featured_until:END}],
  [{kind:'job',id:OTHER,featured_until:END}]])assert.throws(()=>wire.parseFeaturedStatus(status({items:rows}),context(),requested));
 assert.throws(()=>wire.parseFeaturedStatus(status(),context(),Array.from({length:61},(_,i)=>({kind:'listing',id:String(i+1)}))));
});

function clientFixture(reply) {
 const f=fixture(reply,()=>{});return {...f,featured:f.load('src/shared/discovery/featuredDiscoveryClient.ts'),ordinary:f.load('src/shared/discovery/locationSearchClient.ts')};
}
function responseFor(call) {
 const a=call.args, scope=a.p_scope ?? (call.name.includes('marketplace')?'marketplace':call.name.includes('services')?'services':'jobs');
 const view=a.p_filters.view??'local';
 if(call.name==='search_public_featured_discovery_v1')return {data:page({scope,country_code:a.p_country_code,center_id:a.p_center_id,view,visit_seed:a.p_visit_seed,
  result_limit:a.p_result_limit,items:[],total_count:0}),error:null};
 return {data:{schema_version:1,scope,country_code:a.p_country_code,center_id:a.p_center_id,view,sort:a.p_center_id?'nearest':'newest',
  result_limit:a.p_result_limit,items:[],has_more:false,next_cursor:null,read_at:NOW},error:null};
}
test('each featured request uses exactly the ordinary country, place and domain filter contract', async () => {
 const f=clientFixture(responseFor), location={countryCode:'EE',centerId:CENTER}, signal=new AbortController().signal;
 const market=domains.readMarketplaceDiscoveryFilters(new URLSearchParams('q=BMW&category=vehicles&subcategory=cars&condition=used&transaction_kind=sale')).input;
 const services=domains.readServiceDiscoveryFilters(new URLSearchParams('q=Lumi&category=other&subcategory=snow')).input;
 const jobs=domains.readJobDiscoveryFilters(new URLSearchParams('q=Ehitaja&employment=task')).input;
 for(const [query,read] of [[f.featured.marketplaceFeaturedQuery(market,location),()=>f.ordinary.searchMarketplaceByLocation(market,location,null,signal)],
  [f.featured.serviceFeaturedQuery(services,location),()=>f.ordinary.searchServicesByLocation(services,location,null,signal)],
  [f.featured.jobFeaturedQuery(jobs,location,'local'),()=>f.ordinary.searchJobsByLocation(jobs,location,'local',null,signal)]]) {
  await read();await f.featured.readFeaturedOffers(query,SEED,15,null,signal);
  const [before,after]=f.calls.slice(-2);assert.deepEqual(after.args.p_filters,before.args.p_filters);
  assert.equal(after.args.p_country_code,before.args.p_country_code);assert.equal(after.args.p_center_id,before.args.p_center_id);
  assert.equal(after.args.p_visit_seed,SEED);assert.equal(after.args.p_result_limit,15);
 }
});
test('remote jobs discard the local center in both search paths while retaining the country', async () => {
 const f=clientFixture(responseFor), filters=domains.readJobDiscoveryFilters(new URLSearchParams('q=Engineer&view=remote'));
 const location={countryCode:'FI',centerId:CENTER}, signal=new AbortController().signal;
 await f.ordinary.searchJobsByLocation(filters.input,location,'remote',null,signal);
 await f.featured.readFeaturedOffers(f.featured.jobFeaturedQuery(filters.input,location,'remote'),SEED,15,null,signal);
 assert.ok(f.calls.every(call=>call.args.p_country_code==='FI'&&call.args.p_center_id===null&&call.args.p_filters.workplace_type==='remote'));
});
test('job card expiry is bounded by the job lifetime even when its featured grant lasts longer', async () => {
 const active='2026-12-18T12:05:00+00:00', f=clientFixture(()=>({data:page({scope:'jobs',items:[item(job({active_until:active}))]}),error:null}));
 const input=domains.readJobDiscoveryFilters(new URLSearchParams()).input;
 const query=f.featured.jobFeaturedQuery(input,{countryCode:'EE',centerId:null},'local');
 const result=await f.featured.readFeaturedOffers(query,SEED,15,null,new AbortController().signal);
 assert.equal(result.items[0].featuredUntil,active);
 assert.throws(()=>query.parseCard(job({active_until:NOW}),NOW));
 assert.throws(()=>query.parseCard(job({content:{...job().content,workplaceType:'remote'}}),NOW));
});
test('actual service cards parse through the shared public media and publisher contract', async () => {
 const f=clientFixture(()=>({data:page({scope:'services',items:[item(service())]}),error:null}));
 const query=f.featured.serviceFeaturedQuery({query:'',category:'',subcategory:''},{countryCode:'EE',centerId:null});
 const result=await f.featured.readFeaturedOffers(query,SEED,15,null,new AbortController().signal);
 assert.equal(result.items[0].card.sellerName,'Readable seller');assert.equal(query.offerRef(result.items[0].card).kind,'service');
 assert.throws(()=>query.parseCard(service({images:[{id:OTHER,url:'https://tracker.invalid/photo'}]})));
});
test('featured transport errors and aborted requests do not fall back to legacy boost tables', async () => {
 const f=clientFixture(()=>({data:null,error:{message:'unavailable'}}));
 const query=f.featured.serviceFeaturedQuery({query:'',category:'',subcategory:''},{countryCode:'EE',centerId:null});
 await assert.rejects(f.featured.readFeaturedOffers(query,SEED,15,null,new AbortController().signal));
 const aborted=new AbortController();aborted.abort();await assert.rejects(f.featured.readFeaturedOffers(query,SEED,15,null,aborted.signal));
 assert.equal(f.calls.length,1);assert.equal(f.calls[0].name,'search_public_featured_discovery_v1');
});
test('View all keeps exact filters and filter clearing keeps only its valid mode plus location', () => {
 const nav=load('src/shared/discovery/featuredDiscoveryReturn.ts'), locations=load('src/shared/discovery/discoveryLocation.ts');
 const search=new URLSearchParams({country:'EE',center:CENTER,q:'Türi õmblus',category:'other',subcategory:'repair'});
 const all=new URL(nav.featuredViewUrl('services',search,true),'https://test.invalid');
 assert.equal(all.searchParams.get('featured'),'all');search.forEach((value,key)=>assert.equal(all.searchParams.get(key),value));
 assert.equal(all.searchParams.has('seed'),false);assert.equal(all.searchParams.has('visit_seed'),false);
 const cleared=locations.clearDiscoveryFilters(all.searchParams);assert.equal(cleared.get('featured'),'all');
 assert.equal(cleared.get('center'),CENTER);assert.equal(cleared.get('country'),'EE');assert.equal(cleared.has('q'),false);assert.equal(cleared.has('category'),false);
 for(const bad of ['featured=invalid','featured=all&featured=all'])assert.equal(nav.featuredMode(new URLSearchParams(bad)),'invalid');
 assert.equal(locations.clearDiscoveryFilters(new URLSearchParams('featured=invalid')).has('featured'),false);
});
test('quiet revalidation keeps displayed cards, replaces them on success and retires an old audience response', async () => {
 const pager=load('src/shared/discovery/scrollPages.ts').createScrollPages(), calls=[];
 const options=key=>({key,ready:true,initialCursor:null,isCurrent:()=>true,read:()=>{const work=deferred();calls.push(work);return work.promise;},
  nextCursor:()=>null,merge:(_old,value)=>value});
 const flush=()=>new Promise(resolve=>setImmediate(resolve));
 pager.reset(options('first'));calls[0].resolve({id:'before'});await flush();
 const refresh=pager.revalidate();assert.equal(pager.getSnapshot().page.id,'before');calls[1].resolve({id:'after'});await refresh;
 assert.equal(pager.getSnapshot().page.id,'after');const old=pager.revalidate();pager.reset(options('second'));
 calls[3].resolve({id:'new-audience'});await flush();calls[2].resolve({id:'retired'});await old;
 assert.equal(pager.getSnapshot().page.id,'new-audience');pager.retire();
});
test('ordinary badges are requested in bounded batches and late previous-scope results cannot add labels', async t => {
 const calls=[], listeners=new Map(), h=hookHarness({'src/shared/discovery/featuredDiscoveryClient.ts':{readFeaturedStatuses(query,refs,signal){
  const work=deferred();calls.push({query,refs,signal,...work});return work.promise;}}},{document:{visibilityState:'visible',
  addEventListener(name,fn){listeners.set(name,fn);},removeEventListener(name){listeners.delete(name);}}});t.after(()=>h.close());
 const hook=h.load('src/shared/discovery/useFeaturedBadges.ts').useFeaturedBadges;
 let key='EE',query={scope:'marketplace'},refs=Array.from({length:65},(_,i)=>({kind:'listing',id:String(i+1)}));
 h.mount(()=>hook(query,key,true,refs));assert.equal(calls[0].refs.length,60);
 calls[0].resolve({items:[{...refs[59],featuredUntil:END}],readAt:NOW});await h.flush();
 assert.equal(calls[1].refs.length,5);assert.equal(h.current(refs[59]),true);assert.equal(h.current(refs[0]),false);
 key='FI';query={scope:'marketplace',country:'FI'};refs=[{kind:'listing',id:'2'}];h.rerender();
 assert.equal(calls[1].signal.aborted,true);calls[1].resolve({items:[{kind:'listing',id:'65',featuredUntil:END}],readAt:NOW});await h.flush();
 assert.equal(h.current({kind:'listing',id:'65'}),false);assert.equal(calls[2].query.country,'FI');
 calls[2].resolve({items:[],readAt:NOW});await h.flush();assert.equal(h.current(refs[0]),false);
});
test('natural job badge expires at the earlier source deadline without sending source metadata in the RPC refs', async t => {
 let clock=Date.parse(NOW);t.mock.method(Date,'now',()=>clock);
 const calls=[], h=hookHarness({'src/shared/discovery/featuredDiscoveryClient.ts':{async readFeaturedStatuses(_query,refs){
  calls.push(refs);return {items:[{...refs[0],featuredUntil:END}],readAt:NOW};}}},
  {document:{visibilityState:'visible',addEventListener(){},removeEventListener(){}}});t.after(()=>h.close());
 const hook=h.load('src/shared/discovery/useFeaturedBadges.ts').useFeaturedBadges, ref={kind:'job',id:OTHER};
 let expires=new Date(clock+60000).toISOString();h.mount(()=>hook({scope:'jobs'},'jobs',true,[ref],{['job:'+OTHER]:expires}));
 await h.flush();assert.equal(h.current(ref),true);assert.deepEqual(calls,[[ref]]);
 expires=new Date(clock+1000).toISOString();h.rerender();assert.equal(h.current(ref),false);
 await h.flush();assert.equal(h.current(ref),true);assert.deepEqual(calls,[[ref],[ref]]);
 clock+=1100;h.advance(1100);await h.flush();assert.equal(h.current(ref),false);assert.equal(calls.length,2);
});
test('manual scrolling while featured layout is pending cancels a later natural-card restoration', async t => {
 const cleared=[],scrolled=[],snapshot={token:'natural-return',cursor:null,cardId:'1',top:80};
 const h=hookHarness({'src/shared/discovery/locationSearchReturn.ts':{readLocationReturn:()=>snapshot,
  clearLocationReturn:token=>cleared.push(token),saveLocationReturn(){}}},{window:{scrollTo:value=>scrolled.push(value)},
  document:{querySelectorAll:()=>[{dataset:{discoveryId:'1'},getBoundingClientRect:()=>({top:500})}]}});t.after(()=>h.close());
 let layoutReady=false;const hook=h.load('src/shared/discovery/useLocationResults.ts').useLocationResults;
 h.mount(()=>hook({tab:'products',key:'natural',ready:true,layoutReady,id:card=>card.id,read:async()=>({
  items:[{card:{id:'1'},distanceM:null,precision:null}],hasMore:false,nextCursor:null,readAt:NOW,sort:'newest'})}));
 h.advance(300);await h.flush();h.emit('wheel');layoutReady=true;h.rerender();h.advance(500);await h.flush();
 assert.deepEqual(scrolled,[]);assert.ok(cleared.includes(snapshot.token));assert.equal(h.window.history.scrollRestoration,'auto');
});
test('Retry repeats the exact failed revalidation or load-more cursor without skipping a page', async () => {
 const pager=load('src/shared/discovery/scrollPages.ts').createScrollPages(), calls=[];
 const options={key:'all',ready:true,initialCursor:null,isCurrent:()=>true,read(cursor,_signal,initial){const work=deferred();calls.push({cursor,initial,...work});return work.promise;},
  nextCursor:page=>page.next,merge:(before,after)=>({...after,ids:[...before.ids,...after.ids]})};
 const flush=()=>new Promise(resolve=>setImmediate(resolve));pager.reset(options);
 calls[0].resolve({ids:['first'],next:{page:2}});await flush();const failed=pager.revalidate();calls[1].reject(Error('temporary'));await failed;
 const retry=pager.retry();assert.equal(calls[2].cursor,null);assert.equal(calls[2].initial,true);calls[2].resolve({ids:['fresh'],next:{page:2}});await retry;
 const more=pager.loadMore();calls[3].reject(Error('temporary'));await more;const again=pager.retry();assert.deepEqual(calls[4].cursor,{page:2});
 assert.equal(calls[4].initial,false);calls[4].resolve({ids:['second'],next:null});await again;
 assert.deepEqual(pager.getSnapshot().page.ids,['fresh','second']);pager.retire();
});
test('expiring the last featured card during restoration releases timers and native scroll restoration', t => {
 const consumed=[],scrolled=[],h=hookHarness({'src/shared/discovery/featuredDiscoveryReturn.ts':{
  consumeFeaturedReturn:token=>consumed.push(token)}},{window:{scrollTo:value=>scrolled.push(value)}});t.after(()=>h.close());
 const hook=h.load('src/shared/discovery/useFeaturedPosition.ts').useFeaturedPosition;
 const root={current:{querySelectorAll:()=>[]}},context={token:'expired-return',offerRef:{kind:'listing',id:'1'},top:80,scrollY:400};
 h.mount(()=>hook(root,context,true));h.advance(0);assert.equal(scrolled.length,1);
 root.current=null;h.advance(500);assert.equal(scrolled.length,1);assert.deepEqual(consumed,[context.token]);
 assert.equal(h.window.history.scrollRestoration,'auto');
});
