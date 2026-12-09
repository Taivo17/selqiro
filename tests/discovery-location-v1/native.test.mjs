import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {createDatabase,setup,listing,service,job,bind,place,center,search,rpc,role,ids,uid,provenance,source} from './fixture.mjs';

const values=page=>page.items.map(x=>x.card.content_id);
const error=(message)=>e=>e.message===message;
const sourceHash=crypto.createHash('sha256').update(fs.readFileSync(new URL(import.meta.url))).digest('hex');

test('native PostgreSQL discovery location, visibility and indexed paging contract',async t=>{
 const db=await createDatabase();let passed=0;const plans=[];
 try{
  await setup(db);
  async function clean(){await db.exec(`DELETE FROM offer_location_private.listing_locations;DELETE FROM offer_location_private.horse_locations;
   DELETE FROM offer_location_private.service_locations;DELETE FROM offer_location_private.job_locations;
   DELETE FROM public.listing_images;DELETE FROM listing_terms_private.listing_terms;DELETE FROM public.listings;DELETE FROM public.horse_offers;
   DELETE FROM service_publication_private.activity;DELETE FROM service_publication_private.heads;DELETE FROM public.services;DELETE FROM public.jobs;
   DELETE FROM offer_location_private.command_locations;DELETE FROM public.user_blocks;DELETE FROM provider_controls_private.hidden_providers;
   UPDATE account_lifecycle_private.fixture_accounts SET available=true;
   UPDATE public.identities SET status='active';
   UPDATE profile_location_private.lookup_budget SET attempts=ARRAY[]::timestamptz[];
   UPDATE discovery_private.lookup_admission SET attempts=ARRAY[]::timestamptz[],provider_attempts=ARRAY[]::timestamptz[];
   DELETE FROM discovery_private.lookup_cache;SELECT set_config('fixture.actor','',false);`);}
  async function check(name,run){await t.test(name,async()=>{await clean();await run();passed++;});}

  await check('browser roles can only read public centers/search and cannot create or enumerate private data',async()=>{
   const c=await center(db);
   assert.deepEqual((await rpc(db,'get_public_discovery_center_v1',[c.id,'EE'])).center,c);
   assert.equal(await rpc(db,'get_public_discovery_center_v1',[c.id,'LV']),null);
   for(const name of ['anon','authenticated']){
    await assert.rejects(rpc(db,'select_discovery_location_center_v1',[place()],name),e=>e.code==='42501');
    await assert.rejects(role(db,name,'SELECT * FROM discovery_private.centers'),e=>e.code==='42501');
    await assert.rejects(role(db,name,"SELECT discovery_private.refresh('listing','1')"),e=>e.code==='42501');
   }
   await assert.rejects(role(db,'service_role','SELECT * FROM discovery_private.centers'),e=>e.code==='42501');
   const facts=(await db.query(`SELECT n.nspname,c.relname,c.relrowsecurity,
    has_table_privilege('anon',c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN') anon,
    has_table_privilege('authenticated',c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN') authenticated,
    has_table_privilege('service_role',c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN') service
    FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='discovery_private' AND c.relkind='r'`)).rows;
   assert.ok(facts.length>=6);for(const r of facts){assert.equal(r.relrowsecurity,true);assert.equal(r.anon,false);assert.equal(r.authenticated,false);assert.equal(r.service,false);}
  });
  await check('centers are exact immutable idempotent ten-field choices including localized labels',async()=>{
   const p=place({name:'Center idempotency'}),a=await center(db,p),b=await center(db,p);assert.deepEqual(a,b);
   const changed=await center(db,{...p,place_name:'Another label'});assert.notEqual(changed.id,a.id);
   assert.deepEqual((await rpc(db,'get_public_discovery_center_v1',[a.id,'EE'])).center.location,p);
   for(const invalid of [{...p,latitude:NaN},{...p,longitude:181},{...p,country_code:'XX'},{...p,street:'Secret'},{...p,country_name:'Latvia'}])
    await assert.rejects(center(db,invalid),error('DISCOVERY_LOCATION_INVALID'));
   // Maximum multibyte source IDs remain inside the signed-selection SQL cap.
   const unicode={...p,source_id:'🌍'.repeat(2048)};assert.deepEqual((await center(db,unicode)).location,unicode);
  });
  await check('cache hits do not consume provider quota and completion is country/lease bounded',async()=>{
   const h='a'.repeat(64),claimed=await rpc(db,'reserve_discovery_location_lookup_v1',['EE','et',h],'service_role');
   assert.equal(claimed.state,'claimed');
   const blocked=await rpc(db,'reserve_discovery_location_lookup_v1',['EE','et',h],'service_role');assert.equal(blocked.state,'limited');
   await assert.rejects(rpc(db,'complete_discovery_location_lookup_v1',[claimed.lease_id,[place({country:'LV'})]],'service_role'),error('DISCOVERY_LOCATION_INVALID'));
   assert.deepEqual(await rpc(db,'complete_discovery_location_lookup_v1',[claimed.lease_id,[place()]],'service_role'),{stored:true});
   assert.deepEqual(await rpc(db,'reserve_discovery_location_lookup_v1',['EE','et',h],'service_role'),{state:'cached',locations:[place()]});
   assert.equal((await db.query('SELECT cardinality(attempts) n FROM profile_location_private.lookup_budget')).rows[0].n,1);
   await assert.rejects(rpc(db,'complete_discovery_location_lookup_v1',[claimed.lease_id,[]],'service_role'),error('DISCOVERY_LOCATION_INVALID'));
   await db.exec(`UPDATE profile_location_private.lookup_budget SET attempts=ARRAY[]::timestamptz[]`);
   const expired=await rpc(db,'reserve_discovery_location_lookup_v1',['EE','et','b'.repeat(64)],'service_role');
   await db.query(`UPDATE discovery_private.lookup_cache SET lease_until=clock_timestamp()-interval '1 second' WHERE lease_id=$1`,[expired.lease_id]);
   await assert.rejects(rpc(db,'complete_discovery_location_lookup_v1',[expired.lease_id,[]],'service_role'),error('DISCOVERY_LOCATION_INVALID'));
  });
  await check('public provider/admission caps preserve the shared profile budget and never call through a limit',async()=>{
   await db.exec(`UPDATE discovery_private.lookup_admission SET provider_attempts=ARRAY(SELECT clock_timestamp()-interval '2 seconds' FROM generate_series(1,1000));`);
   assert.equal((await rpc(db,'reserve_discovery_location_lookup_v1',['EE','et','c'.repeat(64)],'service_role')).state,'limited');
   assert.equal((await db.query('SELECT cardinality(attempts)n FROM profile_location_private.lookup_budget')).rows[0].n,0);
   await db.exec(`UPDATE discovery_private.lookup_admission SET attempts=ARRAY(SELECT clock_timestamp() FROM generate_series(1,120));`);
   assert.equal((await rpc(db,'reserve_discovery_location_lookup_v1',['EE','et','d'.repeat(64)],'service_role')).state,'limited');
   await assert.rejects(center(db,place({name:'Rate rejected'})),error('DISCOVERY_LOCATION_RATE_LIMITED'));
  });
  await check('Valga center is nearest first inside Estonia and never crosses into nearby Latvia',async()=>{
   const c=await center(db,place({name:'Valga',lat:57.777,lng:26.047}));
   await listing(db,100,{location:place({name:'Tartu',lat:58.378,lng:26.729})});
   await listing(db,101,{location:place({name:'Tallinn',lat:59.437,lng:24.753})});
   await listing(db,102,{country:'Läti',location:place({country:'LV',name:'Valka',lat:57.775,lng:26.010})});
   const page=await search(db,'marketplace',{center:c.id});assert.deepEqual(values(page),['100','101']);
   assert.ok(page.items[0].distance_m<page.items[1].distance_m);assert.ok(page.items[0].distance_m>60000);
   assert.deepEqual(values(await search(db,'marketplace',{country:'LV'})),['102']);
   await assert.rejects(search(db,'marketplace',{country:'LV',center:c.id}),error('DISCOVERY_CENTER_NOT_FOUND'));
  });
  await check('same-country antimeridian and polar neighbors keep correct global distance order',async()=>{
   const c=await center(db,place({country:'US',name:'Date line center',lat:51,lng:179.8}));
   await listing(db,200,{country:'US',location:place({country:'US',name:'Across line',lat:51,lng:-179.9})});
   await listing(db,201,{country:'US',location:place({country:'US',name:'Same sign farther',lat:51,lng:170})});
   await listing(db,202,{country:'RU',location:place({country:'RU',name:'Other country closer',lat:51,lng:179.81})});
   const p=await search(db,'marketplace',{country:'US',center:c.id});assert.deepEqual(values(p),['200','201']);assert.ok(p.items[0].distance_m<30000);
   await clean();const pole=await center(db,place({country:'RU',name:'Polar center',lat:89.9,lng:0}));
   await listing(db,203,{country:'RU',location:place({country:'RU',name:'Opposite longitude',lat:89.8,lng:179})});
   await listing(db,204,{country:'RU',location:place({country:'RU',name:'Lower latitude',lat:88,lng:0})});
   assert.deepEqual(values(await search(db,'marketplace',{country:'RU',center:pole.id})),['203','204']);
   const extreme=(await db.query(`SELECT discovery_private.metres(2.0000000000000004) m`)).rows[0].m;assert.ok(Number.isFinite(extreme));assert.ok(extreme>20000000&&extreme<20100000);
  });
  await check('country newest retains truthful unknown-point legacy entries without reading private coordinates',async()=>{
   const c=await center(db);await listing(db,300);await listing(db,301,{country:'Estonia'});await listing(db,302,{country:'EE'});
   await listing(db,303,{country:'not a country'});await listing(db,304,{country:'Türi'});
   const p=await search(db);assert.deepEqual(values(p),['300','301','302']);assert.ok(p.items.every(x=>x.distance_m===null&&x.location_precision===null));
   assert.deepEqual(values(await search(db,'marketplace',{center:c.id})),[]);
  });
  await check('stable nearest and newest cursors page equal-point records without duplicates or missing ties',async()=>{
   const c=await center(db);for(let n=400;n<445;n++)await listing(db,n,{location:place(),sort:n%2?'2026-01-02T00:00:00Z':'2026-01-01T00:00:00Z'});
   for(const selectedCenter of [c.id,null]){
    let cursor=null;const seen=[];for(let pageIndex=0;pageIndex<10;pageIndex++){
     const p=await search(db,'marketplace',{center:selectedCenter,limit:7,cursor});seen.push(...values(p));
     if(!p.has_more){assert.equal(p.next_cursor,null);break;}assert.ok(p.next_cursor);cursor=p.next_cursor;
    }
    assert.equal(seen.length,45);assert.equal(new Set(seen).size,45);assert.deepEqual([...seen].sort(),Array.from({length:45},(_,i)=>String(400+i)).sort());
   }
  });
  await check('cursor rejects changed country, center, filters, actor, limit and malformed ordering fields',async()=>{
   const c=await center(db);await listing(db,500,{location:place()});await listing(db,501,{location:place()});
   const p=await search(db,'marketplace',{center:c.id,limit:1}),cursor=p.next_cursor;assert.ok(cursor);
   for(const option of [{country:'US'},{center:null},{filters:{query:'different'}},{limit:2}])
    await assert.rejects(search(db,'marketplace',{center:c.id,limit:1,cursor,...option}),e=>['DISCOVERY_CURSOR_INVALID','DISCOVERY_CENTER_NOT_FOUND'].includes(e.message));
   for(const bad of [{...cursor,extra:1},{...cursor,chord:'NaN'},{...cursor,chord:-1},{...cursor,sort_at:'infinity'},{...cursor,id:'../unsafe'},{}])
    await assert.rejects(search(db,'marketplace',{center:c.id,limit:1,cursor:bad}),error('DISCOVERY_CURSOR_INVALID'));
   await db.query("SELECT set_config('fixture.actor',$1,false)",[ids.viewer]);
   await assert.rejects(search(db,'marketplace',{center:c.id,limit:1,cursor,as:'authenticated'}),error('DISCOVERY_CURSOR_INVALID'));
  });
  await check('live account, bidirectional block, hidden-provider and publication eligibility govern nearest reads',async()=>{
   const c=await center(db);await listing(db,600,{location:place()});await listing(db,601,{status:'draft',location:place()});
   assert.deepEqual(values(await search(db,'marketplace',{center:c.id})),['600']);
   await db.query("UPDATE account_lifecycle_private.fixture_accounts SET available=false WHERE id=$1",[ids.owner]);assert.deepEqual(values(await search(db,'marketplace',{center:c.id})),[]);
   await db.exec('UPDATE account_lifecycle_private.fixture_accounts SET available=true');await db.query("SELECT set_config('fixture.actor',$1,false)",[ids.viewer]);
   for(const pair of [[ids.viewer,ids.owner],[ids.owner,ids.viewer]]){
    await db.query('INSERT INTO public.user_blocks VALUES($1,$2)',pair);assert.deepEqual(values(await search(db,'marketplace',{center:c.id,as:'authenticated'})),[]);await db.exec('DELETE FROM public.user_blocks');
   }
   await db.query(`INSERT INTO provider_controls_private.hidden_providers VALUES($1,$2,'2099-01-01')`,[ids.viewer,ids.private]);
   assert.deepEqual(values(await search(db,'marketplace',{center:c.id,as:'authenticated'})),[]);
  });
  await check('services preserve finality/expiry/account/block predicates and hydrate only the requested page',async()=>{
   const c=await center(db);const a=await service(db,700,{location:place()}),b=await service(db,701,{location:place(),status:'draft'});
   assert.deepEqual(values(await search(db,'services',{center:c.id})),[a]);
   await db.query(`UPDATE service_publication_private.activity SET active_until='2000-01-01' WHERE service_id=$1`,[a]);assert.deepEqual(values(await search(db,'services',{center:c.id})),[]);
   await db.query(`UPDATE service_publication_private.activity SET active_until='2099-01-01' WHERE service_id=$1`,[a]);
   await db.query('INSERT INTO service_publication_private.heads VALUES($1)',[a]);assert.deepEqual(values(await search(db,'services',{center:c.id})),[]);
   await db.query('DELETE FROM service_publication_private.heads WHERE service_id=$1',[a]);
   await db.query("UPDATE account_lifecycle_private.fixture_accounts SET available=false WHERE id=$1",[ids.owner]);assert.deepEqual(values(await search(db,'services',{center:c.id})),[]);
   assert.equal(b,uid(701));
  });
  await check('remote work is a separate country newest view and never receives a physical distance',async()=>{
   const c=await center(db),local=await job(db,800,{location:place()}),hybrid=await job(db,801,{location:place(),workplace:'hybrid'}),remote=await job(db,802,{location:place(),workplace:'remote'});
   await job(db,803,{country:'LV',location:place({country:'LV'}),workplace:'remote'});
   assert.deepEqual(values(await search(db,'jobs',{center:c.id})),[local,hybrid]);
   const p=await search(db,'jobs',{filters:{view:'remote',workplace_type:'remote'}});assert.deepEqual(values(p),[remote]);assert.equal(p.sort,'newest');assert.equal(p.items[0].distance_m,null);
   await assert.rejects(search(db,'jobs',{center:c.id,filters:{view:'remote'}}),error('DISCOVERY_SEARCH_INVALID'));
   await db.query(`UPDATE public.jobs SET active_until='2000-01-01' WHERE id=$1`,[remote]);assert.deepEqual(values(await search(db,'jobs',{filters:{view:'remote'}})),[]);
  });
  await check('current binding removal immediately removes distance, never falling back to historical commands',async()=>{
   const c=await center(db);await listing(db,900,{location:place()});const old=(await db.query('SELECT binding_id FROM offer_location_private.listing_locations WHERE listing_id=900')).rows[0].binding_id;
   await db.exec('DELETE FROM offer_location_private.listing_locations WHERE listing_id=900');assert.deepEqual(values(await search(db,'marketplace',{center:c.id})),[]);
   assert.deepEqual(values(await search(db)),['900']);assert.equal((await db.query('SELECT count(*)::int n FROM offer_location_private.command_locations WHERE binding_id=$1',[old])).rows[0].n,1);
   await bind(db,'listing','900',place({name:'New choice',lat:59,lng:25}));assert.deepEqual(values(await search(db,'marketplace',{center:c.id})),['900']);
   await db.query('UPDATE public.listings SET identity_id=$1,user_id=$2 WHERE id=900',[ids.other,ids.otherOwner]);assert.deepEqual(values(await search(db,'marketplace',{center:c.id})),[]);
   await db.exec('DELETE FROM public.listings WHERE id=900');assert.equal((await db.query("SELECT count(*)::int n FROM discovery_private.offers WHERE offer_id='900'")).rows[0].n,0);
  });
  await check('unpaged card hydration cannot fail an otherwise valid limited page',async()=>{
   const c=await center(db);await listing(db,1000,{location:place()});await listing(db,1001,{location:place({lat:60,lng:25})});
   await db.exec("UPDATE public.listings SET price='fixture-unpaged-price-must-not-run' WHERE id=1001");
   const p=await search(db,'marketplace',{center:c.id,limit:1});assert.deepEqual(values(p),['1000']);assert.equal(p.has_more,true);
   await assert.rejects(search(db,'marketplace',{center:c.id,limit:1,cursor:p.next_cursor}),error('fixture_unpaged_hydration'));
  });
  await check('actual nearest selection uses GiST ordered access and a bounded prefix rather than sorting the country',async()=>{
   // Synthetic spatial-plan fixture, separate from the binding-authority tests:
   // create 5001 real source rows, then controlled owner-only index coordinates.
   await db.exec(`INSERT INTO public.listings(id,identity_id,user_id,created_at,status,active_until,title,description,price_kind,price_amount,currency,price_revision,category,subcategory,details,condition,country,city)
    SELECT n,'${ids.private}','${ids.owner}','2026-01-01','active','2099-01-01','Plan','Description','fixed',2,'EUR',1,'vehicles','cars','{}','used','Eesti','Türi' FROM generate_series(10000,15000)n;
    INSERT INTO offer_location_private.command_locations VALUES('${uid(99001)}','${ids.owner}','${ids.private}','listing','${uid(99002)}',null);
    UPDATE discovery_private.offers SET binding_id='${uid(99001)}',precision='locality',
     point=discovery_private.sphere_point('EE','marketplace',58.8+(offer_id::int-10000)/20000.0,25.4);
    ANALYZE discovery_private.offers;`);
   const sql=source('supabase/releases/discovery-location-v1/05_search.sql');
   let selection=sql.split("IF v_sort='nearest' THEN\n")[1].split('WITH selected AS MATERIALIZED (')[1].split('  ), page AS MATERIALIZED')[0];
   const constants={v_point:"discovery_private.sphere_point('EE','marketplace',58.8,25.4)",v_box:"discovery_private.country_box('EE','marketplace')",
    p_country_code:"'EE'",p_scope:"'marketplace'",v_has_cursor:'false',v_chord:'NULL::float8',v_time:'NULL::timestamptz',v_kind:"'listing'",v_id:"'0'",
    f:"'{\"query\":\"\",\"category\":null,\"subcategory\":null,\"detail_category\":null,\"condition\":null,\"transaction_kind\":null}'::jsonb",actor:'NULL::uuid',p_result_limit:'30'};
   for(const [key,value]of Object.entries(constants))selection=selection.replaceAll(new RegExp('\\b'+key+'\\b','g'),value);
   assert.ok((await db.query("SELECT proconfig FROM pg_proc WHERE oid='discovery_private.search(text,text,uuid,jsonb,integer,jsonb)'::regprocedure")).rows[0].proconfig.includes('enable_bitmapscan=off'));
   await db.exec('BEGIN;SET LOCAL enable_bitmapscan=off');
   const plan=(await db.query('EXPLAIN(ANALYZE,FORMAT JSON) '+selection)).rows[0]['QUERY PLAN'][0];await db.exec('ROLLBACK');
   const nodes=[];function visit(n){nodes.push(n);for(const p of n.Plans||[])visit(p);}visit(plan.Plan);
   const access=nodes.find(n=>n['Index Name']==='discovery_offers_point_gist'&&n['Order By']);assert.ok(access,JSON.stringify(plan));
   assert.ok(access['Index Cond'].includes('<@'));assert.ok(access['Filter'].includes("country_code = 'EE'"));
   assert.ok(access['Actual Rows']<=64);assert.ok(!nodes.some(n=>n['Node Type']==='Bitmap Heap Scan'||n['Node Type']==='Seq Scan'));
   assert.equal(plan.Plan['Actual Rows'],31);plans.push({synthetic_rows:5001,returned:31,ordered_index_rows:access['Actual Rows'],plan});
   assert.equal((await db.query('SHOW enable_bitmapscan')).rows[0].enable_bitmapscan,'on');
  });

  if(process.env.SELQIRO_DISCOVERY_PROOF){
   const version=(await db.query('SELECT version() version')).rows[0].version;
   fs.writeFileSync(process.env.SELQIRO_DISCOVERY_PROOF,JSON.stringify({format:'selqiro-discovery-native-v1',status:'passed',passed_subtests:passed,engine:version,
    pglite:'0.3.14',extension:'cube 1.5',source_test_sha256:sourceHash,provenance,plans,
    limits:['Synthetic fixtures, not a production load test','Existing account/publication/media internals are retained boundary witnesses where stated in fixture','No hosted database calls or application-row migration']},null,2)+'\n');
  }
 } finally {await db.close();}
});
