import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {
  createDatabase, setupOrderFixture, horse, clean, listing, service, job,
  bind, place, center, search, role, ids, uid, cardIds, cardKeys, applyRepair,
  rowSnapshots, projectionRows, unchangedCatalog, assertHorseTime, source,
  provenance, repairDirectory,
} from './fixture.mjs';

const hash = data => crypto.createHash('sha256').update(data).digest('hex');
const old = '2026-01-01T10:00:00Z', recent = '2026-12-09T10:00:00Z', newest = '2026-12-10T10:00:00Z';
const rejectedCursor = e => e.message === 'DISCOVERY_CURSOR_INVALID';
const proof = {format:'selqiro-discovery-publication-order-functional-v1',passed:false,cases:[],plans:[],
  boundaries:[
    'Local separately pinned PGlite 0.3.14 PostgreSQL engine; no hosted queries, uploads or production changes.',
    'Exact retained discovery projection, search, card and eligibility SQL are used, then exact repair changes.sql and backfill.sql.',
    'Retained horse lifecycle expiry/status predicates are real; fixture_public supplies only a synthetic content/media-finality witness.',
    'Publication, edit and renewal timestamp states are fixture inputs. Full production publication writers are unchanged and are not executed here.',
    'The query plan is a synthetic 5001-row bounded-access check, not a concurrency or production latency benchmark.',
  ]};

test('public first-publication ordering with existing source, cursor and access contracts', async t => {
  const db = await createDatabase();
  let allPassed = true;
  try {
    await setupOrderFixture(db);
    proof.postgres = (await db.query('SHOW server_version')).rows[0].server_version;
    async function check(name, run, reset = true) {
      await t.test(name, async () => {
        try {
          if (reset) await clean(db);
          await run(); proof.cases.push({name,passed:true});
        } catch (error) {
          allPassed = false; proof.cases.push({name,passed:false,error:error.message}); throw error;
        }
      });
    }

    await check('old draft baseline is misordered; exact repair fixes it and preserves all source/location data', async () => {
      // The focused fixture installs module bodies rather than the old release
      // wrapper. Seed a labelled synthetic receipt so preservation is tested
      // against a real existing row, not merely an empty installation table.
      await db.exec(`INSERT INTO discovery_private.installation(singleton,release_fingerprint,
        authority_fingerprint,target_fingerprint) VALUES(true,repeat('a',64),repeat('b',64),repeat('c',64))`);
      const historicalReceipt = (await db.query(`SELECT to_jsonb(i) row,xmin::text row_version
        FROM discovery_private.installation i`)).rows;
      const a = await horse(db, 100, {created:old,published:newest,location:place()});
      const b = await horse(db, 101, {created:recent,published:recent,location:place({name:'Other',lat:59,lng:25})});
      await listing(db, 1, {sort:'2026-12-08T10:00:00Z',location:place()});
      await service(db, 201, {location:place()}); await service(db, 202, {location:place()});
      await job(db, 301, {location:place()}); await job(db, 302, {location:place()});
      assert.deepEqual(cardIds(await search(db)), [b,'1',a]);
      const oldMarket = await search(db,'marketplace',{limit:1});
      const oldServices = await search(db,'services',{limit:1});
      const oldJobs = await search(db,'jobs',{limit:1});
      assert.ok(oldMarket.next_cursor && oldServices.next_cursor && oldJobs.next_cursor);
      const selectedCenter = await center(db);
      const oldMarketNearest = await search(db,'marketplace',{limit:1,center:selectedCenter.id});
      const oldServicesNearest = await search(db,'services',{limit:1,center:selectedCenter.id});
      const oldJobsNearest = await search(db,'jobs',{limit:1,center:selectedCenter.id});
      assert.ok(oldMarketNearest.next_cursor && oldServicesNearest.next_cursor && oldJobsNearest.next_cursor);
      const rows = await rowSnapshots(db), stableProjection = await projectionRows(db,{omitSort:true});
      const catalog = await unchangedCatalog(db);
      const nonHorseBefore = (await projectionRows(db)).filter(x => x.row.kind !== 'horse_offer');
      await applyRepair(db);
      assert.deepEqual(cardIds(await search(db)), [a,b,'1']);
      await assertHorseTime(db, a, newest); await assertHorseTime(db, b, recent);
      assert.deepEqual(await rowSnapshots(db), rows);
      assert.deepEqual(await projectionRows(db,{omitSort:true}), stableProjection);
      assert.deepEqual((await projectionRows(db)).filter(x => x.row.kind !== 'horse_offer'), nonHorseBefore);
      assert.deepEqual(await unchangedCatalog(db), catalog);
      assert.deepEqual((await db.query(`SELECT to_jsonb(i) row,xmin::text row_version
        FROM discovery_private.installation i`)).rows,historicalReceipt);
      await assert.rejects(search(db,'marketplace',{limit:1,cursor:oldMarket.next_cursor}), rejectedCursor);
      await assert.rejects(search(db,'marketplace',{limit:1,center:selectedCenter.id,cursor:oldMarketNearest.next_cursor}), rejectedCursor);
      assert.deepEqual(cardIds(await search(db,'services',{limit:1,cursor:oldServices.next_cursor})), [uid(202)]);
      assert.deepEqual(cardIds(await search(db,'jobs',{limit:1,cursor:oldJobs.next_cursor})), [uid(302)]);
      assert.deepEqual(cardIds(await search(db,'services',{limit:1,center:selectedCenter.id,cursor:oldServicesNearest.next_cursor})), [uid(202)]);
      assert.deepEqual(cardIds(await search(db,'jobs',{limit:1,center:selectedCenter.id,cursor:oldJobsNearest.next_cursor})), [uid(302)]);
      proof.baseline = {observed_order:[b,'1',a],corrected_order:[a,b,'1'],
        source_snapshot_sha256:hash(JSON.stringify(rows)),preserved_non_sort_projection_sha256:hash(JSON.stringify(stableProjection)),
        unrelated_service_and_job_cursors_preserved:true,old_marketplace_cursor_rejected:true,
        historical_installation_receipt_unchanged:true,receipt_values:'synthetic valid fingerprint fixture'};
    });

    await check('second backfill is a physical no-op and needs no source rewrite', async () => {
      const a = await horse(db, 110, {published:newest,location:place()});
      const rows = await rowSnapshots(db), indexed = await projectionRows(db,{includeXmin:true});
      await db.exec(source(repairDirectory + 'backfill.sql'));
      await db.exec(source(repairDirectory + 'backfill.sql'));
      assert.deepEqual(await rowSnapshots(db), rows);
      assert.deepEqual(await projectionRows(db,{includeXmin:true}), indexed);
      await assertHorseTime(db,a,newest);
    });

    await check('first publication updates an existing draft through the retained source trigger', async () => {
      const publicationTime = (await db.query(`SELECT greatest(statement_timestamp(),$1::timestamptz) at`,[newest])).rows[0].at;
      const a = await horse(db, 120, {created:old,published:null,activeUntil:null,status:'draft'});
      const b = await horse(db, 121, {created:recent,published:recent});
      assert.deepEqual(cardIds(await search(db)),[b]);
      await assertHorseTime(db,a,old);
      await db.query(`UPDATE public.horse_offers SET status='published',published_at=$2,
        active_until=$2::timestamptz+interval '2160 hours',updated_at=$2 WHERE id=$1`,[a,publicationTime]);
      assert.deepEqual(cardIds(await search(db)),[a,b]);
      await assertHorseTime(db,a,publicationTime);
      const row = (await db.query(`SELECT created_at=$2::timestamptz original_creation,
        active_until=published_at+interval '2160 hours' full_period FROM public.horse_offers WHERE id=$1`,[a,old])).rows[0];
      assert.deepEqual(row,{original_creation:true,full_period:true});
    });

    await check('editing photos or text and explicit renewal do not bump original publication rank', async () => {
      const a = await horse(db, 130, {created:old,published:recent});
      const b = await horse(db, 131, {created:old,published:newest});
      await db.query(`UPDATE public.horse_offers SET title='Edited title',updated_at='2026-12-11',
        edit_revision=edit_revision+1,active_until='2099-06-01' WHERE id=$1`,[a]);
      await db.query(`INSERT INTO public.horse_offer_images VALUES($1,$2,'/synthetic/new-photo',true,0,'2026-12-11')`,[uid(9130),a]);
      await db.query(`UPDATE public.horse_offers SET description='Edited after photo' WHERE id=$1`,[a]);
      assert.deepEqual(cardIds(await search(db)),[b,a]);
      await assertHorseTime(db,a,recent);
      assert.equal((await db.query(`SELECT active_until='2099-06-01'::timestamptz renewed FROM public.horse_offers WHERE id=$1`,[a])).rows[0].renewed,true);
    });

    await check('draft paused closed expired and nonfinal content remain hidden; reactivation retains first time', async () => {
      const visible = await horse(db, 140, {published:recent});
      await horse(db, 141, {published:null,status:'draft',activeUntil:null});
      const paused = await horse(db, 142, {published:old,status:'paused'});
      await horse(db, 143, {status:'closed'});
      await horse(db, 144, {activeUntil:'2000-01-01'});
      await horse(db, 145, {final:false});
      assert.deepEqual(cardIds(await search(db)),[visible]);
      await db.query(`UPDATE public.horse_offers SET status='published',updated_at=$2 WHERE id=$1`,[paused,newest]);
      assert.deepEqual(cardIds(await search(db)),[visible,paused]);
      await assertHorseTime(db,paused,old);
    });

    await check('first-publication ranking preserves exact country boundary and unknown point behavior', async () => {
      const a = await horse(db, 150, {published:newest});
      const b = await horse(db, 151, {published:recent,location:place()});
      await listing(db, 152, {country:'Läti',sort:'2026-12-11',location:place({country:'LV',name:'Valka'})});
      const c = await center(db);
      assert.deepEqual(cardIds(await search(db)),[a,b]);
      assert.deepEqual(cardIds(await search(db,'marketplace',{center:c.id})),[b]);
      assert.deepEqual(cardIds(await search(db,'marketplace',{country:'LV'})),['152']);
      const page = await search(db);assert.equal(page.items[0].distance_m,null);assert.equal(page.items[0].location_precision,null);
    });

    await check('hidden provider unavailable account and both block directions still filter first', async () => {
      const a = await horse(db, 160, {published:newest});
      assert.deepEqual(cardIds(await search(db)),[a]);
      await db.query(`SELECT set_config('fixture.actor',$1,false)`,[ids.viewer]);
      await db.query(`INSERT INTO provider_controls_private.hidden_providers VALUES($1,$2,'2099-01-01')`,[ids.viewer,ids.private]);
      assert.deepEqual(cardIds(await search(db,'marketplace',{as:'authenticated'})),[]);
      await db.exec('DELETE FROM provider_controls_private.hidden_providers');
      for (const pair of [[ids.viewer,ids.owner],[ids.owner,ids.viewer]]) {
        await db.query('INSERT INTO public.user_blocks VALUES($1,$2)',pair);
        assert.deepEqual(cardIds(await search(db,'marketplace',{as:'authenticated'})),[]);
        await db.exec('DELETE FROM public.user_blocks');
      }
      await db.query('UPDATE account_lifecycle_private.fixture_accounts SET available=false WHERE id=$1',[ids.owner]);
      assert.deepEqual(cardIds(await search(db)),[]);
    });

    await check('fresh mixed marketplace cursors traverse tied first-publication times without gaps or duplicates', async () => {
      for (let i=0;i<18;i++) {
        await horse(db,200+i,{created:old,published:i%2?newest:recent});
        await listing(db,300+i,{sort:i%2?newest:recent});
      }
      const expected = (await db.query(`SELECT kind||':'||offer_id key FROM discovery_private.offers
        WHERE scope='marketplace' ORDER BY sort_at DESC,kind,offer_id`)).rows.map(x=>x.key);
      const actual=[];let cursor=null;
      for(let page=0;page<20;page++) {
        const p=await search(db,'marketplace',{limit:5,cursor});actual.push(...cardKeys(p));
        assert.equal(p.schema_version,1);
        if(!p.has_more){assert.equal(p.next_cursor,null);break;}
        assert.equal(p.next_cursor.version,1);cursor=p.next_cursor;
      }
      assert.equal(actual.length,36);assert.equal(new Set(actual).size,36);assert.deepEqual(actual,expected);
    });

    await check('nearest remains distance first and uses first publication only for equal-distance ties', async () => {
      const c=await center(db);
      const a=await horse(db,400,{created:old,published:recent,location:place()});
      const b=await horse(db,401,{created:old,published:newest,location:place()});
      const far=await horse(db,402,{created:old,published:'2026-12-11',location:place({name:'Tallinn',lat:59.437,lng:24.753})});
      assert.deepEqual(cardIds(await search(db,'marketplace',{center:c.id})),[b,a,far]);
      const seen=[];let cursor=null;
      for(let page=0;page<4;page++) {
        const p=await search(db,'marketplace',{center:c.id,limit:1,cursor});seen.push(...cardIds(p));
        if(!p.has_more)break;cursor=p.next_cursor;
      }
      assert.deepEqual(seen,[b,a,far]);
    });

    await check('unknown first-publication time uses creation fallback without inventing publication or access', async () => {
      const a=await horse(db,500,{published:null,status:'draft',activeUntil:null});
      const before=await rowSnapshots(db);
      await db.exec(source(repairDirectory+'backfill.sql'));
      await assertHorseTime(db,a,old);
      assert.deepEqual(await rowSnapshots(db),before);assert.deepEqual(cardIds(await search(db)),[]);
      for(const name of ['anon','authenticated','service_role']) {
        await assert.rejects(role(db,name,"SELECT discovery_private.refresh('horse_offer',$1)",[a]),e=>e.code==='42501');
        await assert.rejects(role(db,name,'SELECT * FROM discovery_private.offers'),e=>e.code==='42501');
      }
    });

    await check('actual newest query keeps bounded country-index access after corrected timestamps', async () => {
      await db.exec(`INSERT INTO public.horse_offers(id,identity_id,created_by_user_id,created_at,title,description,
        offer_type,details,city,fixture_public,fixture_price,status,published_at,active_until)
        SELECT ('01234567-89ab-4cde-8fab-'||lpad(n::text,12,'0'))::uuid,'${ids.private}','${ids.owner}',
        '2026-01-01','Plan','Description','sale','{}','Türi',true,
        '{"kind":"fixed","amount":"100","currency":"EUR","period":null}','published',
        '2026-12-01'::timestamptz+n*interval '1 second','2099-01-01'
        FROM generate_series(10000,15000)n;
        ANALYZE discovery_private.offers;`);
      const sql=source('supabase/releases/discovery-location-v1/05_search.sql');
      const marker='\n ELSE\n  WITH selected AS MATERIALIZED (\n';
      assert.equal(sql.split(marker).length,2);
      let selection=sql.split(marker)[1].split('\n  ), page AS MATERIALIZED')[0];
      const constants={p_country_code:"'EE'",p_scope:"'marketplace'",v_has_cursor:'false',v_time:'NULL::timestamptz',
        v_kind:"'horse_offer'",v_id:"'0'",f:"'{\"query\":\"\",\"category\":null,\"subcategory\":null,\"detail_category\":null,\"condition\":null,\"transaction_kind\":null}'::jsonb",actor:'NULL::uuid',p_result_limit:'30'};
      for(const [key,value] of Object.entries(constants))selection=selection.replaceAll(new RegExp('\\b'+key+'\\b','g'),value);
      const plan=(await db.query('EXPLAIN(ANALYZE,FORMAT JSON) '+selection)).rows[0]['QUERY PLAN'][0];
      const nodes=[];function visit(n){nodes.push(n);for(const child of n.Plans||[])visit(child);}visit(plan.Plan);
      const access=nodes.find(n=>n['Index Name']==='discovery_offers_country_newest');
      assert.ok(access,JSON.stringify(plan));assert.ok(access['Index Cond'].includes("country_code = 'EE'"));
      assert.ok(access['Actual Rows']<=31);assert.equal(plan.Plan['Actual Rows'],31);
      assert.ok(!nodes.some(n=>['Seq Scan','Sort','Bitmap Heap Scan'].includes(n['Node Type'])));
      proof.plans.push({synthetic_rows:5001,returned:31,ordered_index_rows:access['Actual Rows'],plan});
    });
    proof.passed=allPassed;
  } finally {
    proof.inputs=[...new Map(provenance.map(x=>[x.path,x])).values()];
    proof.test_sha256=hash(fs.readFileSync(new URL(import.meta.url)));
    proof.fixture_sha256=hash(fs.readFileSync(new URL('./fixture.mjs',import.meta.url)));
    await db.close();
    if(process.env.SELQIRO_ORDER_PROOF)fs.writeFileSync(process.env.SELQIRO_ORDER_PROOF,JSON.stringify(proof,null,2)+'\n');
  }
});
