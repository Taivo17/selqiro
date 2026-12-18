import test from 'node:test';
import assert from 'node:assert/strict';
import {createDatabase,setup,listing,service,job,bind,place,center,search,role,rpc,ids,uid,grant,featured,status} from './database-fixture.mjs';

const values=page=>page.items.map(item=>String(item.card.content_id??item.card.id));
const refs=values=>values.map(id=>({kind:'listing',id:String(id)}));
const rejected=fn=>assert.rejects(fn,error=>error.code==='22023');

test('featured discovery uses current entitlements and retained public discovery authority',async t=>{
 const db=await createDatabase();
 try{
  await setup(db);
  async function clean(){
   if(db.realImpressions)await db.exec('DELETE FROM featured_discovery_private.impression_daily;DELETE FROM featured_discovery_private.impression_receipts;');
   await db.exec(`DELETE FROM featured_discovery_private.entitlements;
   DELETE FROM offer_location_private.listing_locations;DELETE FROM offer_location_private.horse_locations;
   DELETE FROM offer_location_private.service_locations;DELETE FROM offer_location_private.job_locations;
   DELETE FROM public.listing_images;DELETE FROM listing_terms_private.listing_terms;DELETE FROM public.listings;DELETE FROM public.horse_offers;
   DELETE FROM service_publication_private.activity;DELETE FROM service_publication_private.heads;DELETE FROM public.services;DELETE FROM public.jobs;
   DELETE FROM offer_location_private.command_locations;DELETE FROM public.user_blocks;DELETE FROM provider_controls_private.hidden_providers;
   UPDATE account_lifecycle_private.fixture_accounts SET available=true;UPDATE public.identities SET status='active';
   UPDATE public.profiles SET active_identity_id=NULL;SELECT set_config('fixture.actor','',false);`);}
  const check=(name,fn)=>t.test(name,async()=>{await clean();await fn();});

  await check('empty installation does not trust legacy flags and never changes ordinary ranking',async()=>{
   await listing(db,100);await listing(db,101,{sort:'2026-02-01'});
   await db.exec("UPDATE public.listings SET is_featured=true,featured_until='2099-01-01'");
   const before=await search(db);assert.equal((await featured(db)).total_count,0);
   assert.deepEqual((await status(db,refs([100,101]))).items,[]);
   await grant(db,'listing',100);assert.deepEqual(values(await featured(db)),['100']);
   assert.deepEqual(values(await search(db)),values(before));
  });
  await check('private grants and helpers are inaccessible to browser/service roles',async()=>{
   for(const name of ['anon','authenticated','service_role']){
    await assert.rejects(role(db,name,'SELECT * FROM featured_discovery_private.entitlements'),error=>error.code==='42501');
    await assert.rejects(role(db,name,"SELECT featured_discovery_private.eligible_offer('listing','1',NULL,'EE')"),error=>error.code==='42501');
    await assert.rejects(role(db,name,"INSERT INTO featured_discovery_private.entitlements DEFAULT VALUES"),error=>error.code==='42501');
   }
   const row=(await db.query(`SELECT relrowsecurity FROM pg_class WHERE oid='featured_discovery_private.entitlements'::regclass`)).rows[0];
   assert.equal(row.relrowsecurity,true);
  });
  await check('seeded bounded rail and keyset pages expose all eligible items once',async()=>{
   for(let id=1;id<=23;id++){await listing(db,id);await grant(db,'listing',id);}
   await grant(db,'listing',1,{ends:'2099-02-01'});
   const first=await featured(db);assert.equal(first.items.length,15);assert.equal(first.total_count,23);assert.equal(first.has_more,true);
   assert.deepEqual(Object.keys(first).sort(),['schema_version','scope','country_code','center_id','view','visit_seed','result_limit','total_count','items','has_more','next_cursor','read_at'].sort());
   assert.deepEqual(values(first),values(await featured(db)));
   assert.notDeepEqual(values(first),values(await featured(db,{seed:'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'})));
   const second=await featured(db,{cursor:first.next_cursor});assert.equal(second.items.length,8);assert.equal(second.has_more,false);assert.equal(second.next_cursor,null);
   assert.equal(new Set([...values(first),...values(second)]).size,23);
   assert.deepEqual(Object.keys(first.items[0]).sort(),['card','distance_m','location_precision','featured_until','impression_token'].sort());
   assert.match(first.items[0].impression_token,db.realImpressions?/^fi1\./:/^reader-fixture\./);
   const badges=await status(db,refs(Array.from({length:23},(_,index)=>index+1)));
   assert.equal(badges.items.length,23,'natural badges include eligible content outside the selected 15');
  });
  await check('only selected cards are hydrated after live entitlement selection',async()=>{
   for(let id=1;id<=20;id++){await listing(db,id);await grant(db,'listing',id);}
   const first=await featured(db),later=Array.from({length:20},(_,i)=>String(i+1)).find(id=>!values(first).includes(id));
   await db.query("UPDATE public.listings SET price='fixture-unpaged-price-must-not-run' WHERE id=$1",[later]);
   assert.deepEqual(values(await featured(db)),values(first));
  });
  await check('cursor is bound to seed filters country center limit viewer and active profile',async()=>{
   for(let id=1;id<=3;id++){await listing(db,id,{location:place()});await grant(db,'listing',id);}
   const page=await featured(db,{limit:1}),cursor=page.next_cursor,c=await center(db);
   for(const changed of [{seed:uid(50)},{filters:{category:'vehicles'}},{country:'LV'},{center:c.id},{limit:2}])
    await rejected(()=>featured(db,{limit:1,cursor,...changed}));
   for(const broken of [{...cursor,extra:true},{...cursor,rank:'a'.repeat(64)},{...cursor,id:'0'},{...cursor,kind:'service'}])
    await rejected(()=>featured(db,{limit:1,cursor:broken}));
   await db.query("SELECT set_config('fixture.actor',$1,false)",[ids.owner]);
   await rejected(()=>featured(db,{limit:1,cursor,as:'authenticated'}));
   const signed=await featured(db,{limit:1,as:'authenticated'});
   await db.query('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[ids.private,ids.owner]);
   await rejected(()=>featured(db,{limit:1,cursor:signed.next_cursor,as:'authenticated'}));
  });
  await check('expired future revoked and reassigned grants cannot confer a badge or exposure',async()=>{
   for(let id=1;id<=6;id++)await listing(db,id);
   await grant(db,'listing',1,{ends:'2001-01-01'});await grant(db,'listing',2,{starts:'2100-01-01',ends:'2101-01-01'});
   await grant(db,'listing',3,{revoked:true});await grant(db,'listing',4,{identity:ids.other});
   await grant(db,'listing',5,{country:'LV'});await grant(db,'listing',6);
   assert.deepEqual(values(await featured(db)),['6']);assert.deepEqual((await status(db,refs([1,2,3,4,5,6]))).items.map(x=>x.id),['6']);
   await db.query('UPDATE public.listings SET identity_id=$1 WHERE id=6',[ids.other]);
   assert.deepEqual(values(await featured(db)),[]);
  });
  await check('publication expiry inactive profiles unavailable accounts and both block directions stay authoritative',async()=>{
   await listing(db,1);await grant(db,'listing',1);
   for(const [change,restore] of [
    ["UPDATE public.listings SET status='draft'","UPDATE public.listings SET status='active'"],
    ["UPDATE public.listings SET active_until='2001-01-01'","UPDATE public.listings SET active_until='2099-01-01'"],
    ["UPDATE public.identities SET status='inactive'","UPDATE public.identities SET status='active'"],
    ["UPDATE account_lifecycle_private.fixture_accounts SET available=false","UPDATE account_lifecycle_private.fixture_accounts SET available=true"]
   ]){await db.exec(change);assert.equal((await featured(db)).total_count,0);assert.deepEqual((await status(db,refs([1]))).items,[]);await db.exec(restore);}
   await db.query("SELECT set_config('fixture.actor',$1,false)",[ids.viewer]);
   for(const [a,b] of [[ids.viewer,ids.owner],[ids.owner,ids.viewer]]){
    await db.query('INSERT INTO public.user_blocks VALUES($1,$2)',[a,b]);
    assert.equal((await featured(db,{as:'authenticated'})).total_count,0);await db.exec('DELETE FROM public.user_blocks');
   }
   await db.query("INSERT INTO provider_controls_private.hidden_providers VALUES($1,$2,'2099-01-01')",[ids.viewer,ids.private]);
   assert.equal((await featured(db,{as:'authenticated'})).total_count,0);
   assert.deepEqual((await status(db,refs([1]),{as:'authenticated'})).items,[]);
  });
  await check('country and verified center rules retain unknown-point and cross-country exclusions',async()=>{
   const c=await center(db);await listing(db,1);await listing(db,2,{location:place()});
   await listing(db,3,{country:'LV',location:place({country:'LV',lat:57.7,lng:26})});
   await grant(db,'listing',1);await grant(db,'listing',2);await grant(db,'listing',3,{country:'LV'});
   assert.deepEqual(new Set(values(await featured(db))),new Set(['1','2']));
   const local=await featured(db,{center:c.id});assert.deepEqual(values(local),['2']);assert.equal(local.items[0].distance_m,0);
   assert.deepEqual((await status(db,refs([1,2]),{center:c.id})).items.map(x=>x.id),['2']);
   await rejected(()=>featured(db,{country:'LV',center:c.id}));
   await bind(db,'listing','2',place({country:'LV',lat:57.7,lng:26}));
   assert.deepEqual(values(await featured(db,{center:c.id})),[],'current country binding invalidates old entitlement');
  });
  await check('all marketplace filters and canonical horse offers share existing matching',async()=>{
   await listing(db,1,{title:'Blue transport'});await listing(db,2,{title:'Blue equipment'});
   await db.exec("UPDATE public.listings SET condition='new',details='{\"detailCategory\":\"passenger_cars\"}' WHERE id=1");
   await grant(db,'listing',1);await grant(db,'listing',2);
   const filters={query:'Blue',category:'vehicles',subcategory:'cars',detail_category:'passenger_cars',condition:'new',transaction_kind:'sale'};
   assert.deepEqual(values(await featured(db,{filters})),['1']);assert.deepEqual((await status(db,refs([1,2]),{filters})).items.map(x=>x.id),['1']);
   const horse=uid(90);await db.query(`INSERT INTO public.horse_offers(id,identity_id,created_by_user_id,created_at,published_at,title,description,
    offer_type,details,city,fixture_public,fixture_price) VALUES($1,$2,$3,'2026-01-01','2026-01-01','Blue horse','Horse','sale','{}','Türi',true,'{"kind":"fixed","amount":"100","currency":"EUR","period":null}')`,[horse,ids.private,ids.owner]);
   await grant(db,'horse_offer',horse);assert.deepEqual(values(await featured(db,{filters:{category:'horses'}})),[horse]);
  });
  await check('services and local/remote jobs use live domain publication and exact filters',async()=>{
   const svc=await service(db,101),local=await job(db,102),remote=await job(db,103,{workplace:'remote'});
   await grant(db,'service',svc);await grant(db,'job',local);await grant(db,'job',remote);
   assert.equal((await featured(db,{scope:'services',filters:{category:'transport',subcategory:'help',query:'Synthetic'}})).total_count,1);
   assert.equal((await featured(db,{scope:'services',filters:{subcategory:'elsewhere'}})).total_count,0);
   assert.deepEqual(values(await featured(db,{scope:'jobs'})),[local]);
   assert.deepEqual(values(await featured(db,{scope:'jobs',filters:{view:'remote',workplace_type:'remote'}})),[remote]);
   assert.equal((await featured(db,{scope:'jobs',filters:{employment_type:'employment'}})).total_count,0);
   const c=await center(db);await rejected(()=>featured(db,{scope:'jobs',center:c.id,filters:{view:'remote'}}));
   await db.exec("UPDATE public.jobs SET active_until='2001-01-01';UPDATE service_publication_private.activity SET active_until='2001-01-01'");
   assert.equal((await featured(db,{scope:'jobs'})).total_count,0);assert.equal((await featured(db,{scope:'services'})).total_count,0);
  });
  await check('status boundaries reject duplicate malformed and cross-scope references',async()=>{
   await rejected(()=>status(db,refs(Array.from({length:61},(_,i)=>i+1))));
   await rejected(()=>status(db,[{kind:'listing',id:'1'},{kind:'listing',id:'1'}]));
   for(const invalid of [[{kind:'listing',id:'01'}],[{kind:'listing',id:'9223372036854775808'}],
    [{kind:'job',id:uid(1)}],[{kind:'listing',id:'1',paid:true}],{},null])await rejected(()=>status(db,invalid));
   assert.deepEqual((await status(db,[])).items,[]);
  });
  await check('grants cannot be repurposed or reactivated by later body edits',async()=>{
   await listing(db,1);const id=await grant(db,'listing',1);
   await assert.rejects(db.query("UPDATE featured_discovery_private.entitlements SET ends_at='2100-01-01' WHERE id=$1",[id]),e=>e.code==='42501');
   await db.query("UPDATE featured_discovery_private.entitlements SET revoked_at=statement_timestamp(),revoked_by_user_id=$2,revoked_reason='Explicit revoke' WHERE id=$1",[id,ids.owner]);
   await assert.rejects(db.query('UPDATE featured_discovery_private.entitlements SET revoked_at=NULL,revoked_by_user_id=NULL,revoked_reason=NULL WHERE id=$1',[id]),e=>e.code==='42501');
   assert.equal((await featured(db)).total_count,0);
  });
  if(db.realImpressions)await check('actual signed impressions recheck retained filters visibility and entitlement before counting',async()=>{
   await listing(db,1,{title:'Blue transport',location:place()});await grant(db,'listing',1);
   const c=await center(db),options={center:c.id,filters:{query:'Blue',condition:'used'}};
   const first=await featured(db,options),token=first.items[0].impression_token;
   assert.equal(Number((await db.query('SELECT count(*) n FROM featured_discovery_private.impression_daily')).rows[0].n),0,'read alone does not count');
   assert.equal((await rpc(db,'record_featured_impression_v1',[token])).outcome,'recorded');
   assert.equal((await rpc(db,'record_featured_impression_v1',[token])).outcome,'duplicate');
   const pending=(await featured(db,{...options,seed:uid(350)})).items[0].impression_token;
   await db.exec("UPDATE public.listings SET condition='new'");
   assert.equal((await rpc(db,'record_featured_impression_v1',[pending])).outcome,'ignored','current source no longer matches signed filter');
   await db.exec("UPDATE public.listings SET condition='used'");
   await db.query("SELECT set_config('fixture.actor',$1,false)",[ids.viewer]);
   const viewer=(await featured(db,{...options,seed:uid(351),as:'authenticated'})).items[0].impression_token;
   await db.query("INSERT INTO provider_controls_private.hidden_providers VALUES($1,$2,'2099-01-01')",[ids.viewer,ids.private]);
   assert.equal((await rpc(db,'record_featured_impression_v1',[viewer],'authenticated')).outcome,'ignored');
   await db.exec("DELETE FROM provider_controls_private.hidden_providers;SELECT set_config('fixture.actor','',false)");
   const beforeRevoke=(await featured(db,{...options,seed:uid(352)})).items[0].impression_token;
   await db.query("UPDATE featured_discovery_private.entitlements SET revoked_at=statement_timestamp(),revoked_by_user_id=$1,revoked_reason='Fixture revoke'",[ids.owner]);
   assert.equal((await rpc(db,'record_featured_impression_v1',[beforeRevoke])).outcome,'ignored');
   assert.equal(Number((await db.query('SELECT sum(visible_count) n FROM featured_discovery_private.impression_daily')).rows[0].n),1);
  });
 }finally{await db.close();}
});
