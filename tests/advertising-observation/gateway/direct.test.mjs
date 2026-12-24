import test from 'node:test';
import assert from 'node:assert/strict';
import helpers from '../../helpers/jobs-public-loader.cjs';
import fixture from '../../advertising-destination/lease-fixture.cjs';

const dir = 'src/server/advertising-destination/';
const {id,lease} = fixture;
const binding = {reviewId:id(1),reviewVersion:id(2),draftRevision:id(3),checkId:id(4)};
const result = reason => ({reason,redirectCount:0,publishable:false,canNavigate:false});

function local(assessment) {
  const events = [];
  const plan = lease();
  const load = helpers.loader({
    [dir+'network.ts']:{resolvePublicAddress:async () => {events.push('resolve');return {};}},
    [dir+'exchange.ts']:{
      exchangePinnedPage:() => {events.push('inline');throw Error('inline forbidden');},
      async exchangeForAnalyzer(target,pin,signal,dispatch) {
        events.push('https');
        const reason = await dispatch(Buffer.from('<html></html>'),signal);
        return reason ? {kind:'page',assessment:reason} : {kind:'rejected'};
      },
    },
  });
  const {createDirectGateway} = load(dir+'observe.ts');
  const run = createDirectGateway(binding,{
    async take() {events.push('take');return plan;},
    async read() {events.push('read');return plan;},
  },assessment);
  return {run,events};
}

test('one gateway instance is spent before its first await even with a permissive issuer', async () => {
  const {run,events} = local(async () => 'manual_review_required');
  const replies = await Promise.all(Array.from({length:12}, () => run()));
  assert.deepEqual(replies[0],result('manual_review_required'));
  for (const other of replies.slice(1)) assert.deepEqual(other,result('reservation_required'));
  assert.deepEqual(await run(),result('reservation_required'));
  assert.deepEqual(events,['take','read','resolve','read','https','read','read']);
});

test('missing analyzer cannot spend a grant, a failed handoff cannot cause inline analysis or retry', async () => {
  const missing = local();
  assert.deepEqual(await missing.run(),result('reservation_required'));
  assert.deepEqual(missing.events,[]);
  const failed = local(async () => null);
  assert.deepEqual(await failed.run(),result('response_rejected'));
  assert.deepEqual(await failed.run(),result('reservation_required'));
  assert.deepEqual(failed.events,['take','read','resolve','read','https','read','read']);
});
