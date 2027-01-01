'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {loader, J, I, origin, config, job, jsonResponse} = require('./helpers/jobs-public-loader.cjs');
const {readAnonymousOfferPreview} = loader()('src/server/sharing/anonymousOfferPreview.ts');
const preview = (kind, body) => readAnonymousOfferPreview(kind, kind === 'listing' ? '193' : J,
  config, async () => jsonResponse(body));
const start = '2026-01-02T00:00:00Z', until = '2099-12-01T00:00:00Z';
const common = {
  title:'Avalik näidis', description:'Kirjeldus', country:'EE', city:'Paide',
  images:[], seller_name:'Näide', seller_slug:'seller', seller_type:'private',
};
const fixed = {version:1,kind:'fixed',amount:'185000',currency:'EUR',legacy_text:null,legacy_amount:null};
const listing = extra => ({
  schema_version:2, content_scope:'public_ordinary_listing_detail', requested_id:'193',
  item:{...common, content_type:'listing', content_id:'193', title_truncated:false, description_truncated:false,
    price:fixed, terms:null, category:null, subcategory:null, detail_category:null, condition:null,
    image_url:null, images_has_more:false, details:[], details_truncated:false, seller_avatar_url:null,
    created_at:start, active_until:until, ...extra}
});
const service = extra => ({
  ...common, schema_version:1, content_type:'service', content_id:J, identity_id:I, category:null, subcategory:null,
  price_type:'hourly', price_amount:'25.50', currency:'EUR', location_label:'Täpne aadress 123',
  published_at:start, updated_at:start, ...extra,
});
const work = extra => job({content:{...job().content,salaryMin:'1800',salaryMax:'2200',
  salaryCurrency:'EUR',salaryPeriod:'month',locationLabel:'Täpne aadress 123',...extra}});

test('the public ordinary listing preserves exact prices, rental units and area',async () => {
  const sale = await preview('listing', listing());
  assert.equal(sale.price, '185 000 €');
  assert.equal(sale.region, 'Paide piirkond');
  const rental = listing({price:{...fixed,amount:'9007199254740993.01',currency:'USD'},
    terms:{version:1, transaction_kind:'rent', rental_period:'week'}});
  assert.equal((await preview('listing', rental)).price, '9 007 199 254 740 993,01 USD nädalas');
  assert.equal(await preview('listing', listing({created_at:'2000-01-02T00:00:00Z',active_until:'2000-01-02T00:01:00Z'})), null);
});

test('legacy price prose and hidden locality stay off the card',async () => {
  const old = listing({price:{version:1,kind:null,amount:null,currency:null,
    legacy_text:'Telefon 55512345',legacy_amount:'12'},country:null});
  const result = await preview('listing', old);
  assert.equal(result.price,undefined);
  assert.equal(result.region,undefined);
  assert.doesNotMatch(JSON.stringify(result),/55512345|Paide/);
});

test('hourly and starting prices keep their qualifier, an absent amount is not a zero',async () => {
  const hourly = await preview('service',service());
  assert.equal(hourly.price,'25,5 € tunnis');
  assert.doesNotMatch(JSON.stringify(hourly),/aadress/);
  assert.equal((await preview('service',service({price_type:'from',price_amount:'12.00'}))).price,'Alates 12 €');
  assert.equal((await preview('service',service({price_amount:null}))).price,undefined);
  assert.equal((await preview('service',service({price_type:'contact',price_amount:null}))).price,'Hind kokkuleppel');
});

test('job ranges and one-sided salary limits preserve the period and currency',async () => {
  const full = await preview('job',work());
  assert.equal(full.price,'1 800–2 200 € kuus');
  assert.equal(full.region,'Paide piirkond');
  assert.equal((await preview('job',work({salaryMin:null}))).price,'Kuni 2 200 € kuus');
  assert.equal((await preview('job',work({salaryMax:null}))).price,'Alates 1 800 € kuus');
  assert.equal((await preview('job',work({salaryMax:'1800',salaryPeriod:'task',employmentType:'task'}))).price,'1 800 € töö eest');
  assert.equal((await preview('job',job())).price,undefined);
  assert.equal(await preview('job',work({salaryPeriod:null})),null);
});

test('horse rentals retain the requested pricing period, untrusted region is ignored',async () => {
  const horse = {...common,schema_version:1,content_type:'horse_offer',content_id:J,offer_type:'lease',
    fields:{},region:'Täpne aadress 123',published_at:start,active_until:until,
    price:{kind:'from',amount:'175.00',currency:'EUR',period:'month'}};
  const result = await preview('horse',horse);
  assert.equal(result.price,'Alates 175 € kuus');
  assert.equal(result.region,'Paide piirkond');
  assert.doesNotMatch(JSON.stringify(result),/aadress/);
});

test('only canonical places reach the image, with no raw address or contact fallback',async () => {
  for (const city of ['Paide, Pikk 3','Tammiku talu','59.1, 24.7','test@example.org','Paide\u202e',null]) {
    const result = await preview('service',service({city}));
    assert.equal(result.region,'Eesti');
    assert.doesNotMatch(JSON.stringify(result),/aadress|Paide|Pikk|Tammiku|59\.1|example\.org/);
  }
  assert.equal((await preview('job',work({workplaceType:'remote'}))).region,'Eesti');
  assert.equal((await preview('service',service({country:'Finland'}))).region,'Soome');
  assert.equal((await preview('service',service({country:'EE / Paide'}))).region,undefined);
});

const firstMedia = '/api/v2/listing-media/' + I + '/0';
const secondMedia = '/api/v2/listing-media/' + J + '/1';
const first = {id:I, is_primary:false, sort_order:8, medium_url:firstMedia, thumb_url:null, original_url:null};
const second = {id:J, is_primary:true, sort_order:0, medium_url:secondMedia, thumb_url:null, original_url:null};

test('listing preview follows the displayed order even if flags and legacy cover disagree', async () => {
  const page = listing({image_url:secondMedia, images:[first, second]});
  assert.equal((await preview('listing',page)).image, origin + firstMedia);
  page.item.images.reverse();
  assert.equal((await preview('listing',page)).image, origin + secondMedia);
});

test('listing variants stay on the first photograph and reject an untrusted source', async () => {
  const safe = {...first, medium_url:'https://external.invalid/image.png', thumb_url:firstMedia};
  const page = listing({image_url:secondMedia, images:[safe,second]});
  assert.equal((await preview('listing',page)).image, origin + firstMedia);
  safe.thumb_url = null;
  assert.equal((await preview('listing',page)).image, null);
});

test('the first visible photo skips empty rows and uses the legacy cover only for an empty gallery', async () => {
  const empty = {...first, medium_url:null};
  const page = listing({image_url:firstMedia, images:[empty,second]});
  assert.equal((await preview('listing',page)).image, origin + secondMedia);
  page.item.images = [empty];
  assert.equal((await preview('listing',page)).image, origin + firstMedia);
  page.item.image_url = null;
  assert.equal((await preview('listing',page)).image, null);
});

const {listingSharePrice, listingShareTitle} = loader()('src/shared/sharing/listingShareTitle.ts');
const {offerMetadata} = loader()('src/server/sharing/offerMetadata.ts');
const {shareOfferLink} = loader()('src/shared/sharing/shareOffer.ts');
test('the native title, social text and image model agree on the validated amount and canonical URL',async()=>{
  const body = listing({title:'Test car', price:{...fixed,amount:'8900'}, images:[first,second]});
  const data = await preview('listing',body);
  const meta = offerMetadata('listing','193',data);
  const price = listingSharePrice({priceAmount:body.item.price.amount,currency:'EUR'});
  const title = listingShareTitle(body.item.title,price);
  assert.equal(title,'Test car · 8 900 €');
  assert.equal(data.price,price);
  assert.equal(meta.title,'Test car | Selqiro');
  assert.equal(meta.openGraph.title,title);
  assert.equal(meta.openGraph.images[0].alt,title);
  assert.equal(meta.twitter.title,title);
  assert.equal(meta.openGraph.url,origin+'/v2/listing/193');
  assert.equal(meta.alternates.canonical,meta.openGraph.url);
  assert.equal(data.image,origin+firstMedia);
  const received = [];
  assert.equal(await shareOfferLink({kind:'listing',id:'193',title},{share:async p=>received.push(p)}),'shared');
  assert.deepEqual(received,[{title,url:meta.openGraph.url}]);
  body.item.price.amount='19.99';
  assert.equal(offerMetadata('listing','193',await preview('listing',body)).openGraph.title,'Test car · 19,99 €');
});

test('missing currency, unavailable, legacy, and unqualified prices never create a numeric suffix',async()=>{
  for (const price of [
    {...fixed,kind:null,amount:null,currency:null,legacy_text:'Phone 55512345',legacy_amount:'55512345'},
    {...fixed,kind:'unspecified',amount:null,currency:null},
  ]) {
    const data=await preview('listing',listing({price}));
    assert.equal(offerMetadata('listing','193',data).openGraph.title,data.title);
    assert.equal(listingSharePrice({priceAmount:price.legacy_amount,currency:null}),undefined);
  }
  assert.equal(listingSharePrice({priceAmount:'12',currency:'EUR',terms:{transaction_kind:'rent',rental_period:null}}),undefined);
  assert.equal(listingSharePrice({priceAmount:10,currency:'EUR'}),undefined);
  assert.equal(listingSharePrice({priceAmount:'99 EUR or call',currency:'EUR'}),undefined);
  const hidden=offerMetadata('listing','193',null);
  assert.equal(hidden.openGraph.title,'Selqiro');
  assert.deepEqual(hidden.openGraph.images,[]);
});

test('rental units, budget qualifiers, free and negotiable offers remain explicit',async()=>{
  const terms = {version:1,transaction_kind:'wanted',rental_period:null};
  const data = await preview('listing',listing({terms}));
  assert.equal(data.price,'Eelarve kuni 185 000 €');
  assert.equal(listingSharePrice({priceLabelKey:'negotiable',terms}),'Eelarve kokkuleppel');
  assert.equal(listingSharePrice({priceLabelKey:'free'}),'Tasuta');
  const label=listingSharePrice({priceAmount:'9007199254740993.01',currency:'USD',
    terms:{version:1,transaction_kind:'rent',rental_period:'month'}});
  assert.equal(label,'9 007 199 254 740 993,01 USD kuus');
  const title=listingShareTitle('Pikk 🙂'.repeat(50),label);
  assert.ok(Array.from(title).length<=72 && title.endsWith('… · '+label));
  assert.equal(listingShareTitle(title,label),title);
  assert.doesNotMatch(title,/\uFFFD/);
});
