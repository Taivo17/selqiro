import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createRequire } from 'node:module';
import { setupFixture, result, ids, read, candidatePath, signature } from './fixture.mjs';

// Deliberately isolated: the release does not add a browser/app dependency.
// Install @electric-sql/pglite@0.3.14 in a test runtime and set this module path.
const { PGlite } = await import(process.env.SELQIRO_PGLITE_MODULE || '@electric-sql/pglite');
const require = createRequire(import.meta.url);
const { loader } = require('../helpers/jobs-public-loader.cjs');
const parse = loader()('src/entities/listing/model/publicRead/publicProfileMarketplaceV2.ts').parsePublicProfileMarketplaceV2;
const db = new PGlite();
await setupFixture(db);
after(() => db.close());

const request = ({slug='private-seller',category=null,limit=24,offset=0}={}) =>
 ({sellerSlug:slug,storeCategoryId:category,limit,offset});
const keys = page => page.items.map(v => v.content_type+':'+v.content_id);
const horseId = n => 'e1111111-1111-4111-8111-'+String(n).padStart(12,'0');
async function scenario(sql, run) {
 await db.exec('BEGIN');
 try {
  if(sql) await db.exec(sql);
  return await run(options => result(db,options,{ownTransaction:false}));
 } finally { await db.exec('ROLLBACK'); }
}
async function unchanged(query,options={}) {
 const before=await query({...options,prior:true});
 const after=await query(options);
 assert.deepEqual(after,before);
 return after;
}
async function asRole(sql,role) {
 await db.exec('BEGIN');
 try { await db.exec('SET LOCAL ROLE '+role); return await db.exec(sql); }
 finally { await db.exec('ROLLBACK'); }
}

test('current schema 3: ordinary terms, all five horse variants, totals and ordering match prior native SQL', async () => {
 const page=await scenario('',query=>unchanged(query,{limit:60}));
 assert.equal(page.schema_version,3);
 assert.equal(page.total_count,'53');
 assert.equal(page.items.length,53);
 assert.deepEqual(keys(page).slice(0,6),[
  'horse_offer:'+horseId(1),'listing:1','horse_offer:'+horseId(2),'listing:2','horse_offer:'+horseId(3),'listing:3']);
 assert.deepEqual(page.items.filter(v=>v.content_type==='horse_offer').map(v=>v.offer_type),['sale','free_transfer','lease','co_rider','wanted']);
 assert.equal(page.items.find(v=>v.offer_type==='wanted').city,'Tartu');
 assert.deepEqual(page.items.find(v=>v.content_id==='3').terms,{version:1,transaction_kind:'rent',rental_period:'month'});
 assert.equal(parse(page,request({limit:60})).items.length,53);
});

test('first, middle, last and empty pages retain exact counts and have no duplicates or skipped cards', async () => {
 const whole=await result(db,{limit:60});
 const seen=[];
 for(const offset of [0,24,48]) {
  const page=await scenario('',query=>unchanged(query,{limit:24,offset}));
  assert.equal(page.total_count,'53');
  assert.equal(page.items.length,Math.min(24,53-offset));
  assert.equal(page.has_more,offset+24<53);
  assert.equal(page.next_offset,offset+24<53?offset+24:null);
  assert.equal(page.window_limit_reached,false);
  assert.equal(parse(page,request({offset})).items.length,page.items.length);
  seen.push(...keys(page));
 }
 assert.deepEqual(seen,keys(whole));
 for(const offset of [53,100000]) {
  const page=await scenario('',query=>unchanged(query,{offset}));
  assert.equal(page.items.length,0); assert.equal(page.has_more,false);
 }
});

test('ties use numeric listing IDs descending after content type and keep pagination stable', async () => {
 await scenario(`INSERT INTO public.listings SELECT 9000,identity_id,user_id,created_at,status,active_until,title,description,price_kind,price_amount,currency,price_revision,price,category,subcategory,details,condition,country,city,image FROM public.listings WHERE id=2`,async query=>{
  const whole=await unchanged(query,{limit:60});
  assert.deepEqual(keys(whole).slice(0,5),['horse_offer:'+horseId(1),'listing:1','horse_offer:'+horseId(2),'listing:9000','listing:2']);
  const first=await unchanged(query,{limit:4}), second=await unchanged(query,{limit:4,offset:4});
  assert.deepEqual([...keys(first),...keys(second)],keys(whole).slice(0,8));
 });
});

test('store category scopes include descendants only for this identity', async () => {
 for(const category of [ids.root,ids.child]) {
  const page=await scenario('',query=>unchanged(query,{category,limit:60}));
  assert.equal(page.total_count,'29');
  assert.equal(page.items.filter(v=>v.content_type==='horse_offer').length,5);
  assert.ok(page.items.filter(v=>v.content_type==='listing').every(v=>BigInt(v.content_id)%2n===0n));
  parse(page,request({category,limit:60}));
 }
 for(const category of [ids.foreign,'b4444444-4444-4444-8444-444444444444']) {
  const page=await scenario('',query=>unchanged(query,{category}));
  assert.equal(page.total_count,'0'); assert.equal(page.profile_available,true);
 }
});

test('missing, inactive and ambiguous public profiles expose no cards', async () => {
 const missing=await scenario('',query=>unchanged(query,{slug:'not-present'}));
 assert.equal(missing.profile_available,false); assert.equal(missing.total_count,'0');
 await scenario(`UPDATE public.identities SET status='inactive' WHERE id='${ids.private}'`,async query=>{
  const page=await unchanged(query);assert.equal(page.profile_available,false);assert.equal(page.total_count,'0');
 });
 await scenario(`INSERT INTO public.identity_profiles(identity_id,slug,display_name) VALUES('${ids.other}','private-seller','Ambiguous')`,async query=>{
  const page=await unchanged(query);assert.equal(page.profile_available,false);assert.equal(page.total_count,'0');
 });
});

test('private account availability gate precedes content', async () => {
 await scenario(`UPDATE account_lifecycle_private.fixture_accounts SET available=false WHERE id='${ids.owner}'`,async query=>{
  const page=await unchanged(query);assert.equal(page.profile_available,false);assert.equal(page.total_count,'0');
 });
});

test('business profile uses canonical account owner, never creator or viewer', async () => {
 await scenario(`UPDATE account_lifecycle_private.fixture_accounts SET available=false WHERE id='${ids.owner}'`,async query=>{
  const page=await unchanged(query,{slug:'business-seller',actor:ids.viewer,role:'authenticated'});
  assert.equal(page.profile_available,true);assert.equal(page.total_count,'2');
 });
 await scenario(`UPDATE account_lifecycle_private.fixture_accounts SET available=false WHERE id='${ids.businessOwner}'`,async query=>{
  const page=await unchanged(query,{slug:'business-seller',actor:ids.owner,role:'authenticated'});
  assert.equal(page.profile_available,false);assert.equal(page.total_count,'0');
 });
});

test('account-unavailable profile does not call the added avatar resolver', async () => {
 await scenario(`UPDATE account_lifecycle_private.fixture_accounts SET available=false WHERE id='${ids.owner}';
 CREATE OR REPLACE FUNCTION profile_media_private.slot_url(p_identity_id uuid,p_slot text) RETURNS text LANGUAGE plpgsql STABLE SET search_path=pg_catalog AS $fn$ BEGIN RAISE EXCEPTION 'avatar_must_not_be_resolved';END $fn$;`,async query=>{
  const page=await query();assert.equal(page.profile_available,false);assert.equal(page.total_count,'0');
 });
});

test('ordinary status, expiry and null expiry remain fail closed, and horse finality gate remains authoritative', async () => {
 await scenario(`UPDATE public.listings SET status='draft' WHERE id=1;
 UPDATE public.listings SET active_until='2000-01-01' WHERE id=2;
 UPDATE public.listings SET active_until=NULL WHERE id=3;
 UPDATE public.horse_offers SET fixture_public=false WHERE id='${horseId(1)}';`,async query=>{
  const page=await unchanged(query,{limit:60});assert.equal(page.total_count,'49');
  for(const key of ['listing:1','listing:2','listing:3','horse_offer:'+horseId(1)])assert.ok(!keys(page).includes(key));
 });
});

test('user blocks work in both directions for ordinary and horse cards; anonymous reads stay viewer independent', async () => {
 for(const [from,to] of [[ids.viewer,ids.owner],[ids.owner,ids.viewer]]) {
  await scenario(`INSERT INTO public.user_blocks VALUES('${from}','${to}')`,async query=>{
   const blocked=await unchanged(query,{actor:ids.viewer,role:'authenticated',limit:60});
   assert.equal(blocked.total_count,'0');assert.equal(blocked.profile_available,true);
   const anon=await unchanged(query,{limit:60});assert.equal(anon.total_count,'53');
   const unrelated=await unchanged(query,{slug:'other-seller',actor:ids.viewer,role:'authenticated'});assert.equal(unrelated.total_count,'2');
  });
 }
});

test('a profile never merges content from another identity owned by the same user', async () => {
 const page=await scenario('',query=>unchanged(query,{limit:60,actor:ids.owner,role:'authenticated'}));
 assert.equal(page.total_count,'53');
 assert.ok(page.items.every(v=>v.seller_slug==='private-seller'));
 assert.ok(page.items.every(v=>v.content_type!=='listing'||BigInt(v.content_id)<10000n));
});

test('image priority, description preview and historical null terms are preserved', async () => {
 await scenario(`DELETE FROM listing_terms_private.listing_terms WHERE listing_id=1;
 UPDATE public.listings SET description=repeat('a',400),details='{"detailCategory":"cars"}',image='https://images.invalid/fallback.webp' WHERE id=1;
 UPDATE public.listing_images SET thumb_url=NULL,medium_url='https://images.invalid/medium.webp',original_url='https://images.invalid/original.webp' WHERE listing_id=1;
 INSERT INTO public.listing_images VALUES('d9999999-9999-4999-8999-999999999999',1,'https://images.invalid/non-primary.webp',NULL,NULL,false,-1,'2025-01-01');`,async query=>{
  const page=await unchanged(query);const card=page.items.find(v=>v.content_id==='1');
  assert.equal(card.terms,null);assert.equal(card.description_preview.length,280);
  assert.equal(card.detail_category,'cars');assert.equal(card.image_url,'https://images.invalid/medium.webp');
  assert.ok(parse(page,request()).items.some(v=>v.id==='1'&&v.terms===null));
 });
});

const managedAsset='a5555555-5555-4555-8555-555555555555';
const managedObject='test-owned-avatar.webp';
const managedUrl='https://vyjletlmwoiwxsnsunlm.supabase.co/storage/v1/object/public/identity-media/'+managedObject;
const manageAvatar=`INSERT INTO profile_media_private.identity_state VALUES('${ids.avatar}',true,'${managedAsset}',false,NULL);
 INSERT INTO profile_media_private.assets VALUES('${managedAsset}','${ids.avatar}','avatar','active','${managedObject}',512,512);`;

test('regression: current managed avatar replaces stale 3 MB inline bytes in every card', async () => {
 await scenario(`UPDATE public.identity_profiles SET avatar_url='data:image/png;base64,'||repeat('A',3000000) WHERE identity_id='${ids.avatar}';${manageAvatar}`,async query=>{
  const prior=await query({slug:'avatar-seller',prior:true});
  assert.equal(prior.items[0].seller_avatar_url.length,3000022);
  assert.ok(Buffer.byteLength(JSON.stringify(prior))>6000000);
  const page=await query({slug:'avatar-seller'});
  assert.equal(page.total_count,'2');assert.equal(page.items.length,2);
  assert.ok(page.items.every(v=>v.seller_avatar_url===managedUrl));
  assert.ok(Buffer.byteLength(JSON.stringify(page))<6000);
  assert.equal(parse(page,request({slug:'avatar-seller'})).items.length,2);
 });
});

test('managed removal or unavailable/mismatched asset never resurfaces an older picture', async () => {
 for(const mode of ['removed','deleted','wrong-identity','wrong-slot']) {
  const update=mode==='removed'?`UPDATE profile_media_private.identity_state SET avatar_asset_id=NULL WHERE identity_id='${ids.avatar}'`
   :mode==='deleted'?`UPDATE profile_media_private.assets SET status='deleted' WHERE asset_id='${managedAsset}'`
   :mode==='wrong-identity'?`UPDATE profile_media_private.assets SET identity_id='${ids.other}' WHERE asset_id='${managedAsset}'`
   :`UPDATE profile_media_private.assets SET slot='cover' WHERE asset_id='${managedAsset}'`;
  await scenario(`UPDATE public.identity_profiles SET avatar_url='https://images.invalid/stale.webp' WHERE identity_id='${ids.avatar}';${manageAvatar}${update}`,async query=>{
   const page=await query({slug:'avatar-seller'});assert.ok(page.items.every(v=>v.seller_avatar_url===null));assert.equal(page.items.length,2);
  });
 }
});

test('unmanaged valid HTTPS legacy avatar stays unchanged; invalid/oversized legacy avatar becomes null without dropping cards', async () => {
 for(const value of ["'https://images.invalid/ok.webp'","'https://images.invalid/'||repeat('a',2025)","'https://images.invalid/'||repeat('a',2026)","'data:image/png;base64,'||repeat('A',3000000)","'http://images.invalid/a.png'","'https://images.invalid/a'||chr(10)||'b'","'javascript:alert(1)'","NULL"]) {
  await scenario(`UPDATE public.identity_profiles SET avatar_url=${value} WHERE identity_id='${ids.avatar}'`,async query=>{
   const raw=(await db.query('SELECT avatar_url FROM public.identity_profiles WHERE identity_id=$1',[ids.avatar])).rows[0].avatar_url;
   const page=await query({slug:'avatar-seller'});
   assert.equal(page.total_count,'2');assert.equal(page.items.length,2);
   const expected=raw!==null&&Buffer.byteLength(raw)<=2048&&/^https:\/\//.test(raw)&&!/[\x00-\x1f\x7f]/.test(raw)?raw:null;
   assert.ok(page.items.every(v=>v.seller_avatar_url===expected));
  });
 }
});

test('unmanaged fallback sources match the existing profile header helper', async () => {
 await scenario(`INSERT INTO public.profiles(id,avatar_url) VALUES('${ids.owner}','https://images.invalid/user-profile.webp');
 UPDATE public.identities SET avatar_url='https://images.invalid/identity.webp' WHERE id='${ids.avatar}'`,async query=>{
  const page=await query({slug:'avatar-seller'});assert.ok(page.items.every(v=>v.seller_avatar_url==='https://images.invalid/user-profile.webp'));
 });
});

test('accepted media-load repair rejects unsafe selected legacy URLs without reviving a lower-priority image', async () => {
 const invalid=[
  'https://user:password@images.invalid/avatar.webp',
  'https://images.invalid/a\\b.webp',
  'https://images.invalid/a b.webp',
  'https://images.invalid/a\tb.webp',
  'https://images.invalid/'+ 'é'.repeat(1024),
  'https://',
 ];
 for(const raw of invalid)await scenario(`INSERT INTO public.profiles(id,avatar_url) VALUES('${ids.owner}','https://images.invalid/older.webp')`,async query=>{
  await db.query('UPDATE public.identity_profiles SET avatar_url=$1 WHERE identity_id=$2',[raw,ids.avatar]);
  const resolved=(await db.query('SELECT profile_media_private.slot_asset($1,$2) value',[ids.avatar,'avatar'])).rows[0].value;
  assert.equal(resolved,null);
  const page=await query({slug:'avatar-seller'});
  assert.equal(page.total_count,'2');assert.equal(page.items.length,2);
  assert.ok(page.items.every(v=>v.seller_avatar_url===null));
  assert.equal((await db.query('SELECT avatar_url FROM public.identity_profiles WHERE identity_id=$1',[ids.avatar])).rows[0].avatar_url,raw,
   'Read-only resolution must not rewrite the stored legacy value');
 });
});

test('regression: page limit runs before ordinary price/card hydration, and malformed requested data still fails visibly', async () => {
 const mutation="UPDATE public.listings SET price='fixture-unpaged-price-must-not-run' WHERE id=48";
 await assert.rejects(scenario(mutation,query=>query({limit:1,prior:true})),/fixture_unpaged_hydration/);
 await scenario(mutation,async query=>{
  const first=await query({limit:1});assert.equal(first.total_count,'53');assert.equal(first.items.length,1);
  assert.equal(first.items[0].content_id,horseId(1));assert.equal(first.has_more,true);assert.equal(first.next_offset,1);
 });
 await assert.rejects(scenario(mutation,query=>query({limit:1,offset:52})),/fixture_unpaged_hydration/);
});

test('native definition materializes the limited page before both image lookups and card projection', () => {
 const sql=read(candidatePath),page=sql.indexOf('page AS MATERIALIZED'),hydrate=sql.indexOf('hydrated AS');
 assert.ok(page>0&&hydrate>page);
 assert.ok(sql.slice(page,hydrate).includes('LIMIT p_result_limit OFFSET p_result_offset'));
 assert.ok(sql.indexOf('listing_price_read_model_v1(',hydrate)>hydrate);
 assert.ok(sql.indexOf('FROM public.listing_images',hydrate)>hydrate);
 assert.ok(sql.indexOf('FROM public.horse_offer_images',hydrate)>hydrate);
 assert.equal((sql.match(/profile_media_private\.slot_url\(/g)||[]).length,1);
});

test('security-definer settings and the public result shape remain restricted', async () => {
 const p=(await db.query('SELECT prosecdef,provolatile,proconfig FROM pg_proc WHERE oid=$1::regprocedure',[signature])).rows[0];
 assert.equal(p.prosecdef,true);assert.equal(p.provolatile,'s');
 assert.deepEqual(p.proconfig,['search_path=pg_catalog, public, auth, pg_temp','plan_cache_mode=force_custom_plan','TimeZone=UTC']);
 for(const role of ['anon','authenticated']) {
  const page=await result(db,{role,actor:role==='authenticated'?ids.viewer:null});
  assert.equal(page.profile_available,true);assert.equal(page.total_count,'53');
  const serialized=JSON.stringify(page);
  for(const secret of ['user_id','identity_id','object_name','asset_id','business_account_id'])assert.ok(!serialized.includes('"'+secret+'"'));
  await assert.rejects(asRole('SELECT * FROM public.identity_profiles',role),/permission denied/);
  await assert.rejects(asRole('SELECT * FROM public.listings',role),/permission denied/);
  await assert.rejects(asRole('SELECT * FROM profile_media_private.assets',role),/permission denied/);
  await assert.rejects(asRole(`SELECT profile_media_private.slot_url('${ids.avatar}','avatar')`,role),/permission denied/);
 }
});

test('invalid slug and pagination reject with the same SQLSTATE as before', async () => {
 for(const options of [{slug:null},{slug:''},{slug:' private-seller'},{slug:'x'.repeat(161)},{limit:0},{limit:61},{limit:null},{offset:-1},{offset:100001},{offset:null}]) {
  for(const prior of [true,false])await assert.rejects(result(db,{...options,prior}),error=>error.code==='22023');
 }
});

test('the existing strict client rejects malformed requested cards and does not silently remove them', async () => {
 const page=await result(db);
 const broken=structuredClone(page);broken.items[0].price.kind='unknown';
 assert.throws(()=>parse(broken,request()));
 const missing=structuredClone(page);missing.items.pop();
 assert.throws(()=>parse(missing,request()));
});
