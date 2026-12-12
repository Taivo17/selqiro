'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const {loader, load, deferred, config, jsonResponse, domain, U, I, T, OTHER, R, NEXT, actor, state, wire} = require('./client-fixtures.cjs');
const {createProfileFollowingClient} = load('src/features/profile-following/api/profileFollowingClient.ts');
const parser = load('src/features/profile-following/model/parsers.ts');

test('closed read schema binds account, active identity and target; unavailable is redacted', () => {
  assert.equal(parser.parseProfileFollowRead(wire(), actor(), T).following, false);
  assert.equal(parser.parseProfileFollowRead(wire({available: false, can_follow: false, outcome: 'unavailable'}), actor(), T).available, false);
  for (const bad of [null, [], {...wire(), extra: true}, wire({actor_user_id: OTHER}), wire({actor_identity_id: OTHER}),
    wire({target_identity_id: OTHER}), wire({contract: 'legacy'}), wire({is_following: 'false'}),
    wire({is_following: true}), wire({revision: 'not-a-revision'}), wire({outcome: 'applied'}),
    wire({available: false}), wire({available: false, can_follow: false, is_following: true, revision: R, outcome: 'unavailable'}),
    wire({outcome: 'unavailable'})]) assert.throws(() => parser.parseProfileFollowRead(bad, actor(), T));
});
test('successful write receipt requires the attempt revision and desired boolean, including unchanged and replayed', () => {
  for (const outcome of ['applied', 'unchanged', 'replayed']) {
    assert.equal(parser.parseProfileFollowReceipt(wire({is_following: true, revision: NEXT, outcome}), actor(), state(), true, NEXT).revision, NEXT);
    for (const bad of [wire({is_following: true, revision: R, outcome}), wire({revision: NEXT, outcome})])
      assert.throws(() => parser.parseProfileFollowReceipt(bad, actor(), state(), true, NEXT));
  }
  assert.equal(parser.parseProfileFollowReceipt(wire({revision: R, outcome: 'conflict'}), actor(), state(), true, NEXT).outcome, 'conflict');
});
test('transport uses captured bearer, expected account and identity and desired-state CAS, without mutable global auth', async () => {
  const calls = [], late = deferred(), supplied = actor();
  const client = createProfileFollowingClient({...config, fetcher: async (url, init) => {calls.push({url, init});return late.promise;}});
  const reading = client.read(supplied, T); supplied.accessToken = 'changed.token'; supplied.expectedIdentityId = OTHER;
  late.resolve(jsonResponse(wire())); await reading;
  assert.equal(calls.length, 1); assert.ok(calls[0].url.endsWith('/get_my_profile_follow_v2'));
  assert.equal(calls[0].init.headers.get('authorization'), 'Bearer synthetic.captured.bearer');
  assert.deepEqual(JSON.parse(calls[0].init.body), {p_expected_user_id: U, p_expected_identity_id: I, p_target_identity_id: T});
  assert.equal(calls[0].init.cache, 'no-store'); assert.equal(calls[0].init.credentials, 'omit'); assert.equal(calls[0].init.redirect, 'error');
  const setting = createProfileFollowingClient({...config, fetcher: async (url, init) => {
    calls.push({url, init}); return jsonResponse(wire({is_following: false, revision: NEXT, outcome: 'applied'}));
  }});
  await setting.set(actor(), state({following: true, revision: R}), false, NEXT);
  assert.ok(calls[1].url.endsWith('/set_my_profile_follow_v2'));
  assert.deepEqual(JSON.parse(calls[1].init.body), {p_expected_user_id: U, p_expected_identity_id: I, p_target_identity_id: T,
    p_is_following: false, p_expected_revision: R, p_next_revision: NEXT});
});
test('configuration, invalid actor/target/desired revision and own active profile fail before network', async () => {
  const calls = [], client = createProfileFollowingClient({...config, fetcher: async (...args) => {calls.push(args);return jsonResponse(wire());}});
  for (const action of [() => client.read(actor({accessToken: ''}), T), () => client.read(actor(), 'bad-target'),
    () => client.set(actor(), state({actorIdentityId: OTHER}), true, NEXT),
    () => client.set(actor(), state({targetIdentityId: I}), true, NEXT), () => client.set(actor(), state(), 'true', NEXT),
    () => client.set(actor(), state({revision: R}), true, R)]) await assert.rejects(action);
  const aborted = new AbortController(); aborted.abort(); await assert.rejects(() => client.read(actor({signal: aborted.signal}), T));
  assert.equal(calls.length, 0);
});
test('missing release is unavailable while safe authority errors are classified without remote error text', async () => {
  for (const [status, code, message, expected] of [
    [404, 'PGRST202', 'function name unavailable', 'release_unavailable'],
    [400, '42883', 'undefined function', 'release_unavailable'],
    [403, '42501', 'PROFILE_FOLLOW_AUTH_CHANGED', 'unauthorized'],
    [403, '42501', 'PROFILE_FOLLOW_ACTOR_CHANGED', 'context_changed'],
    [403, '42501', 'PROFILE_FOLLOW_UNAVAILABLE', 'refused'],
    [400, '22023', 'PROFILE_FOLLOW_INPUT_INVALID', 'input'],
  ]) {
    let calls = 0;
    const client = createProfileFollowingClient({...config, fetcher: async () => {calls++;return jsonResponse({code, message, details: 'private value'}, status);}});
    await assert.rejects(() => client.read(actor(), T), error => error.code === expected && error.message === expected);
    assert.equal(calls, 1);
  }
});
test('network loss, timeout, malformed/oversize acknowledgement and server timeout remain unknown, with no retry', async () => {
  for (const fetcher of [async () => {throw Error('private network details');}, async () => new Promise(() => {}),
    async () => jsonResponse({...wire({is_following: true, revision: NEXT, outcome: 'applied'}), extra: 'private'}),
    async () => jsonResponse(wire({is_following: true, revision: NEXT, outcome: 'applied', padding: 'x'.repeat(17000)})),
    async () => jsonResponse({code: '57014', message: 'statement timeout'}, 500),
    async () => jsonResponse({code: '55P03', message: 'lock timeout'}, 500)]) {
    let calls = 0;
    const client = createProfileFollowingClient({...config, timeoutMs: 8, fetcher: async (...args) => {calls++;return fetcher(...args);}});
    await assert.rejects(() => client.set(actor(), state(), true, NEXT), error => error.code === 'outcome_unknown');
    assert.equal(calls, 1);
  }
});
test('actor abort interrupts a bounded write wait and cannot prove rollback or cause a retry', async () => {
  let signal, calls = 0; const abort = new AbortController();
  const client = createProfileFollowingClient({...config, fetcher: async (_url, init) => {calls++;signal = init.signal;return new Promise(() => {});}});
  const write = client.set(actor({signal: abort.signal}), state(), true, NEXT); abort.abort();
  await assert.rejects(write, error => error.code === 'outcome_unknown'); assert.equal(signal.aborted, true); assert.equal(calls, 1);
});
test('control hides anonymous/unavailable/initial state and renders calm explicit labels with recovery instead of a toggle', () => {
  const {React, renderToStaticMarkup} = require('../publication-followup-v1/client-render-runtime.cjs');
  const uiLoad = loader({
    'src/shared/i18n/V2LanguageProvider.tsx': {useV2Translation: catalog => ({t: key => catalog.et[key]})},
    'src/features/profile-following/model/useProfileFollowing.ts': {useProfileFollowing: () => ({})},
  });
  const {ProfileFollowControl} = uiLoad('src/features/profile-following/components/ProfileFollowButton.tsx');
  const render = view => renderToStaticMarkup(React.createElement(ProfileFollowControl, {view, check() {}, setFollowing() {}}));
  for (const phase of ['idle', 'unavailable', 'loading']) assert.equal(render({phase, state: null, message: null}), '');
  assert.match(render({phase: 'ready', state: state(), message: null}), />Jälgi<\/button>/);
  assert.match(render({phase: 'ready', state: state({following: true, revision: R}), message: null}), />Lõpeta jälgimine<\/button>/);
  const uncertain = render({phase: 'uncertain', state: state(), message: 'unknown'});
  assert.match(uncertain, /Kontrolli salvestatud seisu/); assert.doesNotMatch(uncertain, />Jälgi<\/button>/);
  assert.match(uncertain, /role="status"/); assert.doesNotMatch(uncertain, /followers|Energy|jälgijat|uudisvoog/i);
});
