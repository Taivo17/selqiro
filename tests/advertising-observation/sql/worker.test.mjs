// Real private SQL, fresh transactions, genuine adapter and worker. DNS and
// HTTPS are substituted before module loading. No ad website is contacted.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {
  fields, readyDraft, submitV2, decideV2,
  claimLink, finishLink, noMatch, match, admin, ids, invoke,
} from '../../advertising-review-hardening/sql/fixture.mjs';
import {approvedObservation, observationDatabase} from './fixture.mjs';

const {loader} = createRequire(import.meta.url)('../../helpers/jobs-public-loader.cjs');
const dir = 'src/server/advertising-destination/';
const url = 'https://shop.example.com/offer?type=first';
const one = async (db,sql,args=[]) => (await db.query(sql,args)).rows[0];
const activity = db => one(db,`SELECT reservations AS charges,
  (SELECT count(*)::int FROM advertising_link_safety_private.jobs) AS jobs,
  (SELECT count(*)::int FROM advertising_observation_private.reservations) AS grants
  FROM advertising_link_safety_private.lookup_budget`);

function scenario(name, run) {
  test(name, {timeout:30000}, async () => {
    const db = await observationDatabase();
    try {
      // A genuine owner lookup before the admin decision. The version changes
      // at approval. Identical reviewed content must not cost a new lookup.
      const draft = await readyDraft(db,{creative:fields({destinationUrl:url})});
      const pending = (await submitV2(db,draft)).review;
      const job = (await claimLink(db,pending)).job;
      await finishLink(db,pending,job,{result:noMatch()});
      const review = (await decideV2(db,pending)).review;
      assert.notEqual(review.version,pending.version);
      const binding = {reviewId:review.id,reviewVersion:review.version,draftRevision:review.draftRevision,checkId:job.id};
      const args = [admin.user,admin.identity,review.id,review.version,review.draftRevision,job.id];
      const events = [];
      const worker = async ({dns,get,loseReply=false}={}) => {
        const client = await db.connect();
        const load = loader({
          [dir+'network.ts']:{resolvePublicAddress:async host=>{
            events.push(['dns',host]);
            await dns?.();
            return {address:'192.0.2.1',family:4};
          }},
          [dir+'exchange.ts']:{exchangePinnedPage:async target=>{
            events.push(['get',target]);
            return get ? get() : {kind:'page',assessment:'manual_review_required'};
          }},
        });
        const {directObservationAuthority} = load(dir+'directAuthority.ts');
        const {inspectReservedDestination} = load(dir+'observe.ts');
        const authority = directObservationAuthority(binding,{
          async take() {
            const response = await invoke(db,'observation_take',args,{client});
            if (loseReply) throw new Error('test delivery interrupted after commit');
            return response;
          },
          read:key=>invoke(db,'observation_read',[...args,key],{client}),
        });
        return () => inspectReservedDestination(authority);
      };
      await run({db,worker,events,args,review,job});
    } finally {await db.close();}
  });
}
const direct = [['dns','shop.example.com'],['get',url]];
const outcome = (reason,redirectCount=0) => ({reason,redirectCount,publishable:false,canNavigate:false});

scenario('separate workers compete for pre-approval evidence and only one observes the saved URL',
 async ({db,worker,events})=>{
   const workers = await Promise.all([worker(),worker()]);
   const answers = await Promise.all(workers.map(run=>run()));
   assert.deepEqual(answers.sort((a,b)=>a.reason.localeCompare(b.reason)),
     [outcome('manual_review_required'),outcome('reservation_required')]);
   assert.deepEqual(await (await worker())(),outcome('reservation_required'));
   assert.deepEqual(events,direct);
   assert.deepEqual(await activity(db),{charges:1,jobs:1,grants:1});
 });

scenario('an unchecked Location stops before another DNS call or lookup', async ({db,worker,events})=>{
  const run = await worker({get:()=>({kind:'redirect',status:302,location:'/new?type=second'})});
  assert.deepEqual(await run(),outcome('redirect_checks_required',1));
  assert.deepEqual(events,direct);
  assert.deepEqual(await activity(db),{charges:1,jobs:1,grants:1});
});

scenario('revoking the admin during DNS stops the network step', async ({db,worker,events})=>{
  const run = await worker({dns:()=>db.query('UPDATE public.admin_users SET is_active=false WHERE user_id=$1',[admin.user])});
  assert.deepEqual(await run(),outcome('authority_changed'));
  assert.deepEqual(events,direct.slice(0,1));
  assert.deepEqual(await activity(db),{charges:1,jobs:1,grants:1});
});

scenario('losing a committed reply does not authorize recovery or repeat dispatch', async ({db,worker,events})=>{
  const run = await worker({loseReply:true});
  for (const attempt of [run,run,await worker()]) assert.deepEqual(await attempt(),outcome('reservation_required'));
  assert.deepEqual(events,[]);
  assert.deepEqual(await activity(db),{charges:1,jobs:1,grants:1});
});

scenario('disabling the lookup service bars new grants and invalidates reads', async ({db,args})=>{
  await db.exec("SET fixture.lookup_enabled='off'");
  assert.equal(await invoke(db,'observation_take',args),null);
  assert.deepEqual(await activity(db),{charges:1,jobs:1,grants:0});
  await db.exec("SET fixture.lookup_enabled='on'");
  const grant = await invoke(db,'observation_take',args);
  await db.exec("SET fixture.lookup_enabled='off'");
  assert.equal(await invoke(db,'observation_read',[...args,grant.reservationId]),null);
  assert.deepEqual(await activity(db),{charges:1,jobs:1,grants:1});
});

scenario('an active warning on another review of the URL invalidates the response', async ({db,worker,events,job})=>{
  const other = await readyDraft(db,{user:ids.businessUser,identity:ids.businessIdentity,
    creative:fields({destinationUrl:url})});
  const pending = (await submitV2(db,other)).review;
  // Simulate elapsed cooldown on the first job without delaying the test.
  const earlier = noMatch(Date.now()-120000);
  await db.query('UPDATE advertising_link_safety_private.jobs SET created_at=$2,finished_at=$2,result=$3 WHERE id=$1',
    [job.id,earlier.checkedAt,earlier]);
  const run = await worker({get:async()=>{
    const second = await claimLink(db,pending,{mode:'admin'});
    assert.equal(second.outcome,'claimed');
    await finishLink(db,pending,second.job,{mode:'admin',result:match()});
    return {kind:'page',assessment:'manual_review_required'};
  }});
  assert.deepEqual(await run(),outcome('authority_changed'));
  assert.deepEqual(events,direct);
  assert.deepEqual(await activity(db),{charges:2,jobs:2,grants:1});
});

scenario('a different job has used the host slot, so the worker cannot perform even a DNS lookup',
 async ({db,worker,events})=>{
   const args = await approvedObservation(db,'https://SHOP.example.com:443/elsewhere',
     {user:ids.businessUser,identity:ids.businessIdentity});
   assert.ok(await invoke(db,'observation_take',args));
   const run = await worker();
   assert.deepEqual(await run(),outcome('reservation_required'));
   assert.deepEqual(events,[]);
   assert.deepEqual(await activity(db),{charges:2,jobs:2,grants:1});
   const usage = await one(db,'SELECT count(*)::int AS n FROM advertising_observation_private.usage_events');
   assert.equal(usage.n,1);
 });
