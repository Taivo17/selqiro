// Disposable PostgreSQL and a real loopback TLS origin. Each invocation gets
// a separate SQL session. The analyzer never receives a database connection.
import assert from 'node:assert/strict';
import test from 'node:test';
import {admin, invoke} from '../../advertising-review-hardening/sql/fixture.mjs';
import {approvedObservation, observationDatabase} from '../sql/fixture.mjs';
import {openFixtureGateway} from './gateway.mjs';

const outcome = (reason, redirectCount = 0) => ({reason, redirectCount, publishable:false, canNavigate:false});

function scenario(name, requests, exercise) {
  test(name, {timeout:30000}, async t => {
    const db = await observationDatabase();
    t.after(() => db.close());
    const gateway = await openFixtureGateway();
    t.after(() => gateway.close());
    const args = await approvedObservation(db,'https://shop.example.com/offer');
    const [, , reviewId, reviewVersion, draftRevision, checkId] = args;
    const binding = {reviewId, reviewVersion, draftRevision, checkId};
    const claims = [];
    async function observe({beforeTake, loseReply, beforeRead} = {}) {
      const client = await db.connect();
      return gateway.observe(binding, {
        async take() {
          await beforeTake?.();
          const grant = await invoke(db, 'observation_take', args, {client});
          claims.push(Boolean(grant));
          if (loseReply) throw new Error('test_reply_lost_after_commit');
          return grant;
        },
        async read(key) {
          await beforeRead?.();
          return invoke(db, 'observation_read', [...args,key], {client});
        },
      });
    }
    await exercise({observe, gateway, db, claims});
    assert.equal(gateway.connections, requests);
    assert.deepEqual(gateway.received.map(r => [r.method,r.url]), requests ? [['GET','/offer']] : []);
    const {rows} = await db.query(`SELECT reservations AS charges,
      (SELECT count(*)::int FROM advertising_link_safety_private.jobs) AS jobs,
      (SELECT count(*)::int FROM advertising_observation_private.reservations) AS grants
      FROM advertising_link_safety_private.lookup_budget`);
    assert.deepEqual(rows,[{charges:1,jobs:1,grants:1}]);
  });
}

scenario('two simultaneous SQL claims and a later replay produce one HTTPS request', 1,
  async ({observe, claims}) => {
    const barrier = Promise.withResolvers();
    let waiting = 0;
    function beforeTake() {
      if (++waiting === 2) barrier.resolve();
      return barrier.promise;
    }
    const pair = await Promise.all([observe({beforeTake}), observe({beforeTake})]);
    assert.deepEqual(pair.sort((a,b) => a.reason.localeCompare(b.reason)),
      [outcome('manual_review_required'),outcome('reservation_required')]);
    assert.deepEqual(await observe(), outcome('reservation_required'));
    assert.equal(claims.length, 3);
    assert.equal(claims.filter(Boolean).length, 1);
  });

scenario('lost grant acknowledgement consumes the claim but opens no connection', 0,
  async ({observe, claims}) => {
    assert.deepEqual(await observe({loseReply:true}), outcome('reservation_required'));
    assert.deepEqual(await observe(), outcome('reservation_required'));
    assert.deepEqual(claims, [true,false]);
  });

scenario('an approved direct lease stops at a same-origin redirect', 1,
  async ({observe, gateway}) => {
    gateway.serve('sameOrigin');
    assert.deepEqual(await observe(), outcome('redirect_checks_required',1));
  });

scenario('revoking the administrator after HTTPS starts invalidates the response', 1,
  async ({observe, gateway, db}) => {
    let revoked = false;
    const result = await observe({async beforeRead() {
      if (!revoked && gateway.received.length) {
        const change = await db.query('UPDATE public.admin_users SET is_active=false WHERE user_id=$1',[admin.user]);
        revoked = change.rowCount === 1;
      }
    }});
    assert.equal(revoked,true);
    assert.deepEqual(result, outcome('authority_changed'));
  });
