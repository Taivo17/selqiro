'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const React = require('react'), {renderToStaticMarkup} = require('react-dom/server');
const {createClient} = require('@supabase/supabase-js');
const {loader, U, I, R, NEXT, address, locality, point, choice, patch, snapshot, context, response, fixture} = require('./client-fixtures.cjs');
function apiFixture(readValue = snapshot()) {
  const requests = [];
  const supabase = createClient('https://syntheticproject.supabase.co', 'synthetic-public-key', {
    accessToken: async () => 'synthetic.different.session',
    global: {fetch: async (url, init) => {requests.push({url: String(url), headers: new Headers(init.headers), body: JSON.parse(init.body)}); return response(readValue);}},
  });
  const api = loader({'src/shared/supabase/browserClient.ts': {supabaseBrowserClient: supabase}})('src/features/profile-editor-v2/api/profileLocationClient.ts');
  return {api, requests};
}
const save = extra => ({profile: patch(), command: {action: 'keep'}, expectedLocation: locality(),
  addressCommand: {action: 'select', proof: choice().proof}, expectedAddress: point(), ...extra});
const request = extra => ({expectedRevision: R, addressText: address, location: {action: 'keep'}, expectedLocation: locality(),
  language: 'et', signal: new AbortController().signal, ...extra});

test('owner read uses v3 and the captured bearer token, including a saved hidden business point', async () => {
  const f = apiFixture(snapshot({location_visibility: 'hidden'}, locality(), point()));
  const value = await f.api.readProfileLocation(context()); assert.deepEqual(value.address_point, point());
  assert.match(f.requests[0].url, /\/get_my_profile_editor_v3$/);
  assert.equal(f.requests[0].headers.get('authorization'), 'Bearer synthetic.captured.user');
  assert.deepEqual(f.requests[0].body, {p_expected_user_id: U, p_expected_identity_id: I});
});
test('address suggest sends closed original-text/actor/revision/locality-proof fields and no coordinates', async () => {
  const original = global.fetch, f = apiFixture(), requests = [];
  global.fetch = async (url, init) => {requests.push({url, init, body: JSON.parse(init.body)}); return response({suggestions: [choice()]});};
  try {
    const location = {action: 'select', proof: 'synthetic.locality.proof'};
    const values = await f.api.suggestBusinessAddress(context(), request({addressText: `  ${address}  `, location}));
    assert.equal(values[0].point.address_text, address); assert.equal(requests.length, 1);
    assert.equal(requests[0].url, '/api/v2/profile-location/address-suggest');
    assert.deepEqual(requests[0].body, {user_id: U, identity_id: I, expected_revision: R, address_text: address, location, language: 'et'});
    assert.equal(requests[0].init.headers.Authorization, 'Bearer synthetic.captured.user');
    assert.equal(requests[0].init.redirect, 'error'); assert.equal(requests[0].init.cache, 'no-store');
  } finally {global.fetch = original;}
});
test('Save-v3 transmits only opaque proofs and accepts the full point receipt as one mutation', async () => {
  const original = global.fetch, f = apiFixture(), requests = [];
  global.fetch = async (url, init) => {requests.push({url, init, body: JSON.parse(init.body)}); return response(snapshot({revision: NEXT}, locality(), point()));};
  try {
    const value = await f.api.saveProfileLocation(context(), R, save(), 'business');
    assert.equal(value.profile.revision, NEXT); assert.deepEqual(value.address_point, point()); assert.equal(requests.length, 1);
    assert.equal(requests[0].url, '/api/v2/profile-location/save-v3');
    assert.deepEqual(requests[0].body, {user_id: U, identity_id: I, expected_revision: R, patch: patch(), location: {action: 'keep'},
      address_point: {action: 'select', proof: choice().proof}});
    assert.equal('latitude' in requests[0].body.address_point, false);
  } finally {global.fetch = original;}
});
test('an acknowledgement with a wrong/missing address point or a v2 envelope stays uncertain', async () => {
  const original = global.fetch, f = apiFixture();
  try {
    const v2 = snapshot({revision: NEXT}, locality(), point()); delete v2.address_point;
    for (const value of [snapshot({revision: NEXT}), snapshot({revision: NEXT}, locality(), point({longitude: 25.9})), v2]) {
      let calls = 0; global.fetch = async () => {++calls; return response(value);};
      await assert.rejects(f.api.saveProfileLocation(context(), R, save(), 'business'), error => error.kind === 'unknown');
      assert.equal(calls, 1);
    }
  } finally {global.fetch = original;}
});
test('lookup rejects provider renaming, wrong countries and extra response detail without retry or data leakage', async () => {
  const original = global.fetch, f = apiFixture();
  try {
    for (const value of [{suggestions: [choice({point: point({address_text: 'Pärnu maantee 35'})})]},
      {suggestions: [choice({point: point({country_code: 'FI'})})]}, {error: 'forbidden', detail: 'private provider response'}]) {
      let calls = 0; global.fetch = async () => {++calls; return response(value, value.error ? 403 : 200);};
      await assert.rejects(f.api.suggestBusinessAddress(context(), request()), error => error.kind === 'unknown' && !error.message.includes('private'));
      assert.equal(calls, 1);
    }
  } finally {global.fetch = original;}
});
test('aborted or refreshed address requests cannot return late choices', async () => {
  const original = global.fetch, f = apiFixture(), controller = new AbortController();
  global.fetch = async () => {controller.abort(); return response({suggestions: [choice()]});};
  try {await assert.rejects(f.api.suggestBusinessAddress(context(), request({signal: controller.signal})), error => error.kind === 'unknown');}
  finally {global.fetch = original;}
});

function render(f, language = 'et') {
  const viewLoader = loader({'src/shared/i18n/V2LanguageProvider.tsx': {useV2Translation: catalog => ({language, t: key => catalog[language][key]})}});
  const Picker = viewLoader('src/features/profile-editor-v2/components/BusinessAddressPicker.tsx').default;
  return renderToStaticMarkup(React.createElement(Picker, {view: f.session.getSnapshot(), session: f.session, disabled: false}));
}
test('individual editor never renders an exact-address control or map', () => {
  const f = fixture({initial: snapshot({identity_type: 'private', address_text: '', location_visibility: 'city'})});
  assert.equal(render(f), '');
});
test('hidden/city business visibility retains point without iframe, coordinates, provider request or Use action', () => {
  for (const visibility of ['hidden', 'city']) {
    const f = fixture({initial: snapshot({location_visibility: visibility}, locality(), point())}), html = render(f);
    assert.match(html, /Salvestatud aadressipunkt jääb alles/); assert.doesNotMatch(html, /iframe|58\.882|25\.553|Kasuta seda punkti|geoapify\.com/);
    assert.equal(f.lookups.length, 0);
  }
});
test('empty or untouched picker has no marker and a lookup button never submits the main form', async () => {
  const f = fixture({suggestAddress: async () => []});
  let html = render(f); assert.match(html, /Leia aadress kaardil/); assert.doesNotMatch(html, /<iframe|marker=/);
  assert.doesNotMatch(html, /type="submit"/); await f.session.findAddress('et'); html = render(f);
  assert.match(html, /täpset aadressi ei leitud/); assert.doesNotMatch(html, /<iframe|marker=/);
});
test('selected candidate shows its precise marker and requires a distinct Use action before Save', async () => {
  const f = fixture(); await f.session.findAddress('et');
  assert.doesNotMatch(render(f), /<iframe/); f.session.previewAddress(choice().proof); const html = render(f);
  assert.match(html, /Kasuta seda punkti/); assert.match(html, /<iframe/); assert.match(html, /marker=58\.882(?:%2C|,)25\.553/);
  assert.match(html, /referrerPolicy="no-referrer"/); assert.match(html, /Otsingutulemus aitab kaardipunkti kontrollida/);
  assert.equal(f.session.getSnapshot().dirty, false); assert.equal(f.writes.length, 0);
});
test('saved point and selected but unsaved point have distinct English status text', async () => {
  assert.match(render(fixture({initial: snapshot({}, locality(), point())}), 'en'), /This address point is saved on your profile/);
  const f = fixture(); await f.session.findAddress('en'); f.session.previewAddress(choice().proof); f.session.selectAddress();
  assert.match(render(f, 'en'), /Map point selected, but not saved yet\. Select “Save changes” at the bottom of the page\./); assert.equal(f.writes.length, 0);
});
