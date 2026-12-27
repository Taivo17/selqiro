// Trusted test process. Drive the existing reviewer model with its bound
// transport. Only the tab storage and the provider response are simulated.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import helpers from '../../helpers/jobs-public-loader.cjs';
import {admin,ids} from '../../advertising-review-hardening/sql/fixture.mjs';
import fixture from '../../advertising-destination/lease-fixture.cjs';
import {resumeRedirectBudget} from '../gateway/redirectBudget.mjs';
import {elapse,policyVersion} from '../gateway/redirectRecoveryFixture.mjs';
import {lockTarget,targetHash} from '../gateway/redirectProvider.mjs';
import {confirmationConnection} from './confirmation-connection.mjs';

const load=helpers.loader();
const {createPairedReview}=load('src/features/advertising-observation/model/pairedRecovery.ts');
const outsider={user:ids.user,identity:ids.identity};

async function ageFixture(db,issuer,hop) {
  // Advancing the retry window alone must not bypass the longer warning.
  await elapse(db);
  const waiting=await issuer.reviewRedirectCase(admin);
  assert.equal(waiting.record.status.next,'wait');
  assert.equal(waiting.record.status.reason,'threat');
  assert.equal(waiting.action,null);
  const expired=await db.query(
    'UPDATE advertising_observation_private.destination_hold SET warning_until=1 WHERE case_hop=$1 AND warning_until=$2',
    [hop,waiting.record.status.retryAt]);
  assert.equal(expired.rowCount,1);
}

// Check both the durable rows and the same target lock used by admission.
// A released hold is not a navigation or publication grant.
async function inspect(db,source,hop,held) {
  const {rows}=await db.query(`
    SELECT reservations AS used,
      (SELECT sum(used)::int FROM advertising_observation_private.account_usage) AS attributed,
      (SELECT count(*)::int FROM advertising_observation_private.destination_hold
        WHERE case_source=$1 AND case_hop=$2 AND destination_sha256=$3 AND recovery IS NOT NULL) AS holds,
      (SELECT count(*)::int FROM advertising_observation_private.fixture_recheck
        WHERE destination_sha256=$3 AND state='clear') AS cleared,
      (SELECT count(*)::int FROM advertising_observation_private.confirmation_receipt) AS receipts,
      (SELECT count(*)::int FROM advertising_link_safety_private.jobs WHERE destination_sha256=$3) AS direct,
      (SELECT count(*)::int FROM advertising_link_safety_private.jobs j
        JOIN advertising_review_private.reviews r ON r.id=j.review_id AND r.draft_revision=j.draft_revision
        WHERE j.id=$1 AND r.status='approved' AND j.state='completed'
          AND j.result->>'verdict'='no_known_threats') AS approved
    FROM advertising_link_safety_private.lookup_budget WHERE singleton
  `,[source,hop,targetHash]);
  assert.deepEqual(rows,[{used:3,attributed:3,holds:+held,cleared:+held,receipts:+!held,direct:0,approved:1}]);
  const client=await db.connect();
  try {
    await client.query('BEGIN ISOLATION LEVEL READ COMMITTED');
    assert.equal(await lockTarget(client),!held);
  } finally {
    try {await client.query('ROLLBACK');} finally {await client.end();}
  }
}

function reviewer(source,hop,mode) {
  const calls=[],storage=new Map();
  const tab={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
  let lookups=0,dropped=0,operationId,caseKey,reference,matched=0;
  const provider={async check(request) {
    lookups++;
    const {checkId}=request;
    assert.ok(lookups===1 && checkId!==source && checkId!==hop &&
      isDeepStrictEqual(request,{checkId,fromCheckId:source,destinationUrl:fixture.next}));
    return {...request,policyVersion,result:fixture.clear(Date.now())};
  }};
  async function open(issuer) {
    const handles=await issuer.recoveryCases(()=>admin,provider);
    assert.equal(handles.length,1);
    const [item]=handles;
    caseKey??=item.caseKey;
    reference??=item.reference;
    assert.ok(caseKey===item.caseKey && reference===item.reference,'recovered another case');
    return createPairedReview({...item,
      read(signal) {calls.push('read');return item.read(signal);},
      async run(action,signal,id) {
        calls.push(action.kind);
        if (action.kind==='confirm') {
          const entry=JSON.parse(tab.getItem('selqiro:confirmation:v1:'+caseKey));
          assert.ok(!operationId && id && id===entry.operationId);
          assert.deepEqual(Object.keys(entry).sort(),['expiresAt','operationId']);
          operationId=id;
        }
        const reply=await item.run(action,signal,id);
        if (mode==='lost-response' && action.kind==='confirm') {
          assert.ok(reply?.value===true && reply.operationId===operationId && reply.caseKey===caseKey);
          dropped++;
          throw Error('fixture_response_lost');
        }
        return reply;
      },
      check(input,signal) {
        calls.push('receipt');
        assert.ok(operationId && isDeepStrictEqual(input,{operationId}));
        matched++;
        return item.check(input,signal);
      },
    },tab);
  }
  return {open,calls,verify(interrupted,held) {
    assert.ok(operationId && lookups===1);
    assert.equal(storage.size,+held);
    assert.equal(dropped,Number(mode==='lost-response'));
    assert.equal(matched,+interrupted);
    assert.deepEqual(calls,['read','recheck','read','confirm',...(interrupted?['receipt']:[])]);
    return {operationId,lookups,matched,dropped};
  }};
}

function ready(store,next) {
  const state=store.snapshot();
  assert.equal(state.kind,'ready');
  assert.equal(state.action,next);
  const status=state.snapshot.status;
  assert.equal(status.next,next);
  assert.ok(status.blocked && !status.canNavigate && !status.publishable);
}

async function submitOnce(store) {
  store.ask();
  const prompt=store.snapshot();
  assert.equal(prompt.kind,'prompt');
  await Promise.all([store.submit(prompt),store.submit(prompt)]);
}

async function recover(db,review,held) {
  // The issuer's shared query function must use a read-only session too.
  async function connect() {
    const client=await db.connect();
    try {
      await client.query('SET default_transaction_read_only=on');
      const flag=await client.query('SHOW transaction_read_only');
      assert.equal(flag.rows[0].transaction_read_only,'on');
      return client;
    } catch (error) {
      await client.end();
      throw error;
    }
  }
  const session=await connect();
  try {
    const transport=Object.hasOwn(db,'socketPath') ? {socketPath:db.socketPath} : {port:db.port};
    const issuer=await resumeRedirectBudget({...transport,connect,query:(...args)=>session.query(...args)});
    return await checkOnce(issuer,review,held);
  } finally {await session.end();}
}

async function checkOnce(issuer,review,held) {
  const fresh=await review.open(issuer);
  const close=fresh.mount();
  try {
    assert.deepEqual(review.calls,['read','recheck','read','confirm']);
    const pending=fresh.snapshot();
    assert.deepEqual(pending,{kind:'uncertain',canCheck:true});
    await Promise.all([fresh.checkResult(pending),fresh.checkResult(pending)]);
    const result=fresh.snapshot();
    if (held) assert.deepEqual(result,{kind:'unknown',canCheck:true});
    else {
      assert.equal(result.kind,'receipt');
      assert.equal(result.outcome,'removed');
    }
    return result.kind;
  } finally {close();}
}

export async function verifyConfirmation(db,{source,hop,mode}) {
  const boundary=confirmationConnection(db,mode);
  const issuer=await resumeRedirectBudget(boundary.database);
  await ageFixture(db,issuer,hop);
  const review=reviewer(source,hop,mode);
  const store=await review.open(issuer);
  const close=store.mount();
  const interrupted=mode!=='acknowledged',held=mode==='before-commit';
  let response;
  try {
    await store.refresh();
    ready(store,'recheck');
    const before=await issuer.reviewRedirectCase(admin);
    assert.equal(await issuer.confirmCase(admin,before.action),false);
    await submitOnce(store);
    ready(store,'confirm');
    await inspect(db,source,hop,true);

    // Cancel and replay the stale prompt. Try a valid action without rights.
    store.ask();
    const cancelled=store.snapshot();
    assert.equal(cancelled.kind,'prompt');
    store.cancel();
    await store.submit(cancelled);
    ready(store,'confirm');
    const pending=await issuer.reviewRedirectCase(admin);
    assert.equal(pending.action.kind,'confirm');
    assert.equal(await issuer.confirmCase(outsider,pending.action),false);
    // Revoke the very reviewer who obtained this action, then check again.
    const role='UPDATE public.admin_users SET is_active=$2 WHERE user_id=$1 AND is_active<>$2';
    assert.equal((await db.query(role,[admin.user,false])).rowCount,1);
    assert.equal(await issuer.confirmCase(admin,pending.action),false);
    assert.equal((await db.query(role,[admin.user,true])).rowCount,1);
    assert.deepEqual(review.calls,['read','recheck','read']);
    await inspect(db,source,hop,true);

    await submitOnce(store);
    response=store.snapshot().kind;
    if (interrupted) assert.deepEqual(store.snapshot(),{kind:'uncertain',canCheck:true});
    else assert.equal(response,'confirmed');
  } finally {close();}
  const transaction=boundary.verify();
  await inspect(db,source,hop,held);
  await db.restart();
  const restored=interrupted ? await recover(db,review,held) : null;
  const {operationId,lookups,matched,dropped}=review.verify(interrupted,held);

  // Independent readback, including wrong operation and foreign user.
  const reader=await resumeRedirectBudget(db);
  assert.equal(await reader.confirmationResult(outsider,{operationId}),null);
  assert.equal(await reader.confirmationResult(admin,{operationId:randomUUID()}),null);
  const receipt=await reader.confirmationResult(admin,{operationId});
  const active=await reader.reviewRedirectCase(admin);
  if (held) {
    assert.equal(receipt,null);
    assert.ok(active?.record.status.blocked && active.action?.kind==='confirm');
  } else {
    assert.ok(receipt?.operationId===operationId && receipt.outcome==='removed');
    assert.equal(active,null);
  }
  await inspect(db,source,hop,held);
  return {mode,transaction,response,restored,heldAfterClear:true,cancelPreserved:true,nonAdminDenied:true,revokedDenied:true,
    restarted:true,held,receipts:+!held,lookups,uiConfirmations:review.calls.filter(c=>c==='confirm').length,
    uiReceiptReads:matched,dropped,sourceApproved:true,budget:3};
}
