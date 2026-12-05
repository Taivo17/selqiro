'use strict';
// Actual current TypeScript modules and synthetic wire values. No live database, storage or browser.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const ts = require('typescript');
const root = path.resolve(__dirname, '../..');
const E = 'src/entities/listing/model/';
const U = '11111111-1111-4111-8111-111111111111', I = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const H = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const stamp = '2026-12-05T12:00:00.000001+00:00';
const clone = v => JSON.parse(JSON.stringify(v));
function realm(options = {}) {
  const cache = new Map(), calls = [];
  function load(relative) {
    const file = path.resolve(root, relative), name = path.relative(root,file).split(path.sep).join('/');
    assert.ok(file.startsWith(root+path.sep));
    if (name === 'src/shared/i18n/V2LanguageProvider.tsx') return {
      useV2Language:()=>({language:options.language ?? 'et'}),
      useV2Translation:catalog=>({language:options.language ?? 'et',t:(key,params)=>
        load('lib/i18n/useTranslation.ts').getCatalogTranslation(options.language ?? 'et',catalog,key,params)}),
    };
    if (name === 'src/shared/media/usePublicImage.ts') return {usePublicImage:()=>({ref:()=>{},key:'test',src:null,failed:false,loading:false,onLoad:()=>{},onError:()=>{},retry:()=>{}})};
    if (name === 'src/features/listing-edit/components/ManagedOwnerImage.tsx') return {__esModule:true,default:()=>null};
    if (name === 'src/shared/config/v2Integration.ts') return {v2IntegrationEnabled:()=>options.ready !== false,installHostedPreviewCapability:()=>options.ready !== false};
    if (name === 'src/entities/listing/api/getListingActivityActor.ts') return {getListingActivityActor:async()=>({userId:U,identityId:I})};
    if (name === 'src/shared/supabase/browserClient.ts') return {supabaseBrowserClient:{rpc(name,args){
      const call={name,args}; calls.push(call);
      const result=Promise.resolve(options.transport?.(call) ?? {data:marketplace([card()]),error:null});
      result.abortSignal=signal=>{call.signal=signal;return result;};
      return result;
    }}};
    if (cache.has(file)) return cache.get(file).exports;
    if(file.endsWith('.json')) return JSON.parse(fs.readFileSync(file,'utf8'));
    const built = ts.transpileModule(fs.readFileSync(file,'utf8'), {fileName:file,reportDiagnostics:true,
      compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,esModuleInterop:true,jsx:ts.JsxEmit.ReactJSX}});
    assert.equal(built.diagnostics?.filter(d=>d.category===ts.DiagnosticCategory.Error).length ?? 0,0);
    const mod={exports:{}};cache.set(file,mod);
    const local=spec=>{
      if(spec==='react') return {useEffect:()=>{},useRef:value=>({current:value}),
        useState:value=>[options.hookState ?? (typeof value==='function'?value():value),()=>{}]};
      if(spec==='react/jsx-runtime') return {jsx:(type,props)=>({type,props}),jsxs:(type,props)=>({type,props}),Fragment:'fragment'};
      if(spec==='next/link') return {__esModule:true,default:props=>({type:'a',props})};
      assert.ok(spec.startsWith('.') || spec.startsWith('@/'),'External dependency: '+spec);
      const base=spec.startsWith('@/')?path.join(root,spec.slice(2)):path.resolve(path.dirname(file),spec);
      const candidate=[base+'.ts',base+'.tsx',base+'.json',base].find(p=>fs.existsSync(p)&&fs.statSync(p).isFile());
      assert.ok(candidate,spec);return load(candidate);
    };
    vm.runInNewContext(built.outputText,{module:mod,exports:mod.exports,require:local,Date,Intl,URL,URLSearchParams,
      Object,Array,Reflect,JSON,Number,String,Map,Set,Error,BigInt,AbortController,TextEncoder,setTimeout,clearTimeout},
      {filename:file,timeout:2000});
    return mod.exports;
  }
  return {load,calls};
}
const terms=(kind='sale',period=null)=>({version:1,transaction_kind:kind,rental_period:period});
const price=(kind='fixed',amount='999999999999999999.999',currency='KWD')=>({version:1,kind,
  amount:kind==='fixed'?amount:null,currency:kind==='fixed'?currency:null,legacy_text:null,legacy_amount:null});
function card(t=terms()) {return {content_type:'listing',content_id:'9007199254740993',offer_type:null,
  title:'Example',description_preview:'User text',price:t?.transaction_kind==='free_transfer'?price('free'):price(),terms:t,
  category:'vehicles',subcategory:'cars',detail_category:'passenger_cars',condition:'used',country:'EE',city:'Paide',
  image_url:null,seller_name:'Example seller',seller_slug:'example',seller_avatar_url:null,seller_type:'private',created_at:stamp};}
function horse(kind='sale') {return {...card(null),content_type:'horse_offer',content_id:H,offer_type:kind,
  category:'horses',subcategory:kind,detail_category:null,condition:null,
  price:kind==='wanted'?{kind:'budget',amount:'25.50',currency:'EUR',period:null}
    :kind==='free_transfer'?{kind:'free',amount:null,currency:'EUR',period:null}
    :{kind:'fixed',amount:'25.50',currency:'EUR',period:['lease','co_rider'].includes(kind)?'month':null}};}
const marketplace=(items,limit=24)=>({schema_version:2,content_scope:'marketplace',sort:'newest',items,total_count:String(items.length),
  result_limit:limit,result_offset:0,has_more:false,next_offset:null,window_limit_reached:false});
function detail(t=terms()) {const c=card(t);return {schema_version:2,content_scope:'public_ordinary_listing_detail',requested_id:c.content_id,
  item:{content_type:'listing',content_id:c.content_id,title:c.title,description:'Full user text',title_truncated:false,
    description_truncated:false,price:c.price,terms:c.terms,category:c.category,subcategory:c.subcategory,
    detail_category:c.detail_category,condition:c.condition,country:c.country,city:c.city,image_url:null,images:[],images_has_more:false,
    details:[],details_truncated:false,seller_name:c.seller_name,seller_slug:c.seller_slug,seller_avatar_url:null,seller_type:'private',created_at:stamp,active_until:null}};}
function owner(t=terms()) {const c=card(t);return {schema_version:4,actor_id:U,identity_id:I,result_limit:30,result_offset:0,
  has_more:false,next_offset:null,window_limit_reached:false,items:[{
    content_type:'listing',content_id:c.content_id,identity_id:I,source_status:'active',lifecycle_status:'active',content_variant:null,
    title:c.title,title_truncated:false,description_excerpt:'User text',description_truncated:false,image_url:null,
    category:c.category,subcategory:c.subcategory,condition:'used',city:'Paide',region:null,location_label:'Paide',
    active_until:null,published_at:null,created_at:stamp,sort_at:stamp,money:{role:'listing_price',value:c.price},terms:c.terms}]};}
const r=realm(), M=r.load(E+'publicRead/publicMarketplace.ts'), D=r.load(E+'publicRead/publicDetailV1.ts');
const P=r.load(E+'publicRead/publicProfileMarketplaceV2.ts'), O=r.load('src/entities/marketplace-item/model/ownerRead/ownerMarketplaceV3.ts');
const S=r.load(E+'publicSearch.ts'), F=r.load(E+'listingOfferPresentation.ts'), PR=r.load(E+'publicRead/presentation.ts');
const request={sellerSlug:'example',storeCategoryId:null,offset:0,limit:24};
const ownerRequest=O.ownerReadRequest({actorId:U,identityId:I});

for (const t of [null,terms('sale'),terms('wanted'),terms('free_transfer'),terms('rent','day')]) {
  test('current public, detail, profile and owner retain ordinary terms '+JSON.stringify(t),()=>{
    const listing=card(t), page=marketplace([listing]);
    assert.deepEqual(clone(M.parsePublicMarketplace(page,0).items[0].terms),t);
    const detailed=D.parsePublicDetailV1(detail(t),listing.content_id).item;
    assert.deepEqual(clone(detailed.terms),t);
    assert.deepEqual(clone(PR.publicDetail(detailed).terms),t);
    assert.equal(PR.publicDetail(detailed).priceAmount,t?.transaction_kind==='free_transfer'?null:'999999999999999999.999');
    const profile={...page,schema_version:3,content_scope:'public_profile_marketplace',seller_slug:'example',store_category_id:null,profile_available:true};
    assert.deepEqual(clone(P.parsePublicProfileMarketplaceV2(profile,request).items[0].terms),t);
    const result=O.parseOwnerReadPage(owner(t),{actorId:U,identityId:I},ownerRequest).items[0];
    assert.deepEqual(clone(result.terms),t);assert.equal(result.content_variant,null);assert.equal(result.city,'Paide');
  });
}
test('current contracts reject old schema and absent terms rather than infer a transaction type',()=>{
  const page=marketplace([card()]);page.schema_version=1;assert.throws(()=>M.parsePublicMarketplace(page,0));
  page.schema_version=2;delete page.items[0].terms;assert.throws(()=>M.parsePublicMarketplace(page,0));
  const d=detail();d.schema_version=1;assert.throws(()=>D.parsePublicDetailV1(d,d.requested_id));
  d.schema_version=2;delete d.item.terms;assert.throws(()=>D.parsePublicDetailV1(d,d.requested_id));
  const o=owner();o.schema_version=3;assert.throws(()=>O.parseOwnerReadPage(o,{actorId:U,identityId:I},ownerRequest));
  o.schema_version=4;delete o.items[0].terms;assert.throws(()=>O.parseOwnerReadPage(o,{actorId:U,identityId:I},ownerRequest));
});
for(const [name,mutate] of [
  ['wanted cannot use free price',x=>{x.terms=terms('wanted');x.price=price('free');}],
  ['free transfer cannot have a fixed price',x=>{x.terms=terms('free_transfer');}],
  ['fixed rent needs a period',x=>{x.terms=terms('rent');}],
  ['sale cannot carry a period',x=>{x.terms=terms('sale','day');}],
  ['unknown transaction type',x=>{x.terms=terms('auction');}],
  ['unknown period',x=>{x.terms=terms('rent','fortnight');}],
  ['unknown version',x=>{x.terms.version=2;}],
  ['extra authority data',x=>{x.terms.private_path='secret';}],
  ['structured terms cannot pair with legacy money',x=>{x.price={...price(),kind:null,amount:null,currency:null,legacy_text:'1',legacy_amount:null};}],
]) test('read refuses contradictory or malformed tuple: '+name,()=>{
  const c=card();mutate(c);assert.throws(()=>M.parsePublicMarketplace(marketplace([c]),0));
  const d=detail();d.item.terms=c.terms;d.item.price=c.price;assert.throws(()=>D.parsePublicDetailV1(d,d.requested_id));
  const o=owner();o.items[0].terms=c.terms;o.items[0].money.value=c.price;
  assert.throws(()=>O.parseOwnerReadPage(o,{actorId:U,identityId:I},ownerRequest));
});
for(const kind of ['sale','free_transfer','lease','co_rider','wanted']) test('horse '+kind+' keeps its separate contract and null ordinary terms',()=>{
  const c=horse(kind), result=M.parsePublicMarketplace(marketplace([c]),0).items[0];
  assert.equal(result.terms,null);assert.equal(result.offerType,kind);assert.equal(result.contentType,'horse_offer');
  c.terms=terms('sale');assert.throws(()=>M.parsePublicMarketplace(marketplace([c]),0));
});
test('unknown historical terms do not infer free transfer or sale from a legacy text',()=>{
  const c=card(null);c.price={version:1,kind:null,amount:null,currency:null,legacy_text:'0 EUR',legacy_amount:'0'};
  const item=M.parsePublicMarketplace(marketplace([c]),0).items[0];assert.equal(item.terms,null);
  assert.equal(F.purposeAwareListingPrice(item.displayPrice,item.terms,'et').priceLabel,'0 EUR');
});
test('budget and rental text preserve exact amount/currency and localize from explicit terms',()=>{
  const base=PR.priceReadDisplay(price());
  assert.equal(F.purposeAwareListingPrice(base,terms('wanted'),'et').priceLabel,'Eelarve kuni 999999999999999999.999 KWD');
  assert.equal(F.purposeAwareListingPrice(base,terms('wanted'),'en').priceLabel,'Budget up to 999999999999999999.999 KWD');
  assert.equal(F.purposeAwareListingPrice(base,terms('rent','month'),'et').priceLabel,'999999999999999999.999 KWD / kuu');
  assert.equal(F.purposeAwareListingPrice(PR.priceReadDisplay(price('free')),terms('free_transfer'),'et').priceLabel,'Tasuta');
  assert.equal(F.purposeAwareListingPrice(PR.priceReadDisplay(price('negotiable')),terms('wanted'),'et').priceLabel,'Eelarve kokkuleppel');
  assert.equal(F.purposeAwareListingPrice(PR.priceReadDisplay(price('unspecified')),terms('wanted'),'en').priceLabel,'Ask about budget');
  assert.equal(F.purposeAwareListingPrice(base,terms('sale'),'en').priceLabel,base.priceLabel);
});
test('owner status and contact words cannot describe every transaction as a sale',()=>{
  assert.equal(F.listingClosedLabel(terms('wanted'),'et'),'Leitud');
  assert.equal(F.listingClosedLabel(terms('free_transfer'),'et'),'Üle antud');
  assert.equal(F.listingClosedLabel(terms('rent'),'et'),'Lõpetatud');
  assert.equal(F.listingClosedLabel(terms('sale'),'et'),'Müüdud');
  assert.equal(F.listingContactLabels(terms('wanted'),'en').button,'Contact the buyer');
  assert.equal(F.listingContactLabels(null,'et').button,'Võta avaldajaga ühendust');
  assert.equal(F.listingTransactionKindLabel('wanted','et'),'Ost');
});
for(const kind of ['sale','wanted','free_transfer','rent']) test('search URL/key/count and clear preserve the transaction dimension '+kind,()=>{
  const input={...S.EMPTY_PUBLIC_SEARCH,transactionKind:kind,offset:60,query:' vehicle '};
  const url=S.publicSearchUrl(input),parsed=S.parsePublicSearch(new URLSearchParams(url.split('?')[1]));
  assert.equal(parsed.error,null);assert.deepEqual(clone(parsed.input),input);assert.equal(S.publicFilterCount(input),1);
  assert.notEqual(S.publicSearchKey(input),S.publicSearchKey({...input,transactionKind:''}));
  const horse=S.changePublicSearch(input,{category:'horses',subcategory:'wanted'});
  assert.equal(horse.transactionKind,'');assert.equal(horse.offset,0);assert.equal(horse.subcategory,'wanted');
});
for(const query of ['transaction_kind=auction','transaction_kind=rent&transaction_kind=sale','category=horses&transaction_kind=rent'])
  test('bad or ambiguous transaction filter cannot silently broaden: '+query,()=>assert.ok(S.parsePublicSearch(new URLSearchParams(query)).error));
test('one current search RPC sends the kind before server pagination without per-card calls',async()=>{
  const r=realm({transport:()=>({data:marketplace([card(terms('wanted'))],S.PUBLIC_SEARCH_PAGE_SIZE),error:null})});
  const signal=new AbortController().signal;
  const page=await r.load('src/entities/listing/api/searchPublicListings.ts').searchPublicListings({...S.EMPTY_PUBLIC_SEARCH,transactionKind:'wanted'},signal);
  assert.equal(r.calls.length,1);assert.equal(r.calls[0].name,'search_public_marketplace_v2');
  assert.equal(r.calls[0].args.p_transaction_kind,'wanted');assert.equal(r.calls[0].args.p_result_offset,0);
  assert.equal(r.calls[0].signal,signal);assert.equal(page.items[0].terms.transaction_kind,'wanted');
});
test('readiness failure makes no old search/detail/owner fallback request',async()=>{
  const r=realm({ready:false});
  await assert.rejects(r.load('src/entities/listing/api/searchPublicListings.ts').searchPublicListings(S.EMPTY_PUBLIC_SEARCH,new AbortController().signal));
  await assert.rejects(r.load('src/entities/listing/api/getListingById.ts').getListingById('1'));
  await assert.rejects(r.load('src/entities/marketplace-item/api/getMyMarketplaceItems.ts').getMyMarketplaceItems());
  assert.equal(r.calls.length,0);
});
test('current owner adapter preserves exact price and ordinary wanted location',async()=>{
  const r=realm({transport:()=>({data:{...owner(terms('wanted')),result_limit:80},error:null})});
  const result=await r.load('src/entities/marketplace-item/api/getMyMarketplaceItems.ts').getMyMarketplaceItems();
  assert.equal(result[0].terms.transaction_kind,'wanted');assert.equal(result[0].contentVariant,null);
  assert.equal(result[0].city,'Paide');assert.equal(result[0].priceAmountText,'999999999999999999.999');
  assert.equal(result[0].priceAmount,null);assert.equal(r.calls.length,1);
});

function render(element) {
  if(element == null || typeof element === 'boolean') return [];
  if(Array.isArray(element)) return element.flatMap(render);
  if(typeof element !== 'object') return [String(element)];
  if(typeof element.type === 'function') return render(element.type(element.props ?? {}));
  return [{type:element.type,props:element.props ?? {},children:render(element.props?.children)}];
}
const textOf=nodes=>nodes.map(n=>typeof n==='string'?n:textOf(n.children)).join(' ').replace(/\s+/g,' ').trim();
const elements=nodes=>nodes.flatMap(n=>typeof n==='string'?[]:[n,...elements(n.children)]);
function view(file,props,options={}) {const r=realm(options),tree=render(r.load(file).default(props));return {tree,text:textOf(tree),elements:elements(tree)};}
test('current search and public profile cards visibly carry wanted budget and rental period',()=>{
  const wanted=M.parsePublicMarketplace(marketplace([card(terms('wanted'))]),0).items[0];
  const rental=M.parsePublicMarketplace(marketplace([card(terms('rent','day'))]),0).items[0];
  for(const name of ['src/features/public-listing-search/components/SearchResultCard.tsx','src/features/public-profile/components/PublicProfileListingCard.tsx']) {
    const w=view(name,{item:wanted,expanded:true,onOpen:()=>{}});
    assert.match(w.text,/Ost/);assert.match(w.text,/Eelarve kuni 999999999999999999\.999 KWD/);
    const r=view(name,{item:rental,expanded:true,onOpen:()=>{}});
    assert.match(r.text,/Rent/);assert.match(r.text,/999999999999999999\.999 KWD \/ päev/);
  }
});
test('search filter shows one ordinary type control and keeps the separate horse subtype',()=>{
  const name='src/features/public-listing-search/components/SearchFilters.tsx',common={onChange:()=>{},onClear:()=>{},onClose:()=>{}};
  const ordinary=view(name,{...common,input:{...S.EMPTY_PUBLIC_SEARCH,transactionKind:'wanted'}});
  assert.match(ordinary.text,/Tehingu liik/);assert.match(ordinary.text,/Tasuta üleandmine/);
  assert.ok(ordinary.elements.some(e=>e.type==='select'&&e.props.value==='wanted'));
  const horses=view(name,{...common,input:{...S.EMPTY_PUBLIC_SEARCH,category:'horses',subcategory:'co_rider'}});
  assert.doesNotMatch(horses.text,/Tehingu liik/);
  assert.ok(horses.elements.some(e=>e.type==='select'&&e.props.value==='co_rider'));
});
test('owner status keeps backend sold value while presenting the correct completion word',()=>{
  const v=view('src/features/my-area/components/OwnerListingActions.tsx',{itemKey:'listing:1',title:'Example',status:'active',
    activity:{state:'active',label:'Aktiivne'},canRenew:false,busy:false,disabled:false,editHref:'/v2/my-area/listings/1/edit',
    onRenew:()=>{},onStatus:()=>{},closedLabel:F.listingClosedLabel(terms('wanted'),'et')});
  const closed=v.elements.find(e=>e.type==='option'&&e.props.value==='sold');
  assert.equal(textOf(closed.children),'Leitud');
});
test('hosted capability failure does not mount any old or current child reader',()=>{
  let mounts=0;const child={type:()=>{mounts++;return 'reader mounted';},props:{}};
  const unavailable=view('src/features/v2-shell/components/HostedPreviewGate.tsx',{capability:null,children:child},{hookState:'unavailable'});
  assert.equal(mounts,0);assert.match(unavailable.text,/Portaal pole hetkel kättesaadav/);
  assert.equal(unavailable.elements.filter(e=>e.type==='button').length,1);
  const ready=view('src/features/v2-shell/components/HostedPreviewGate.tsx',{capability:null,children:child},{hookState:'ready'});
  assert.equal(mounts,1);assert.match(ready.text,/reader mounted/);
});
