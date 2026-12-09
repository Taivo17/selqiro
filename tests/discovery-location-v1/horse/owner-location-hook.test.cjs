'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const {hookHarness} = require('../../discovery-scroll-v1/hook-harness.cjs');
const {U, I, J, P, deferred} = require('../../helpers/jobs-public-loader.cjs');
const point = (extra = {}) => ({country_code: 'EE', country_name: 'Eesti', place_name: 'Türi', region_name: 'Järvamaa',
  latitude: 58.808, longitude: 25.429, precision: 'locality', source: 'geoapify', source_id: 'synthetic-turi', source_kind: 'city', ...extra});
const paide = point({place_name: 'Paide', latitude: 58.884, longitude: 25.557, source_id: 'synthetic-paide'});
const snapshot = (location = point(), identityId = I) => ({detail: {offerId: J, identityId,
  city: location.place_name, region: location.region_name}});

/** Execute the actual hook and location draft model. RPC and unrelated owner
 * form hydration are controlled here; this is a deterministic hook test. */
function fixture(rpc = async () => ({location: point()})) {
  const calls = [];
  const props = {actor: {userId: U, identityId: I}, snapshot: snapshot(), active: true, allowed: true};
  const h = hookHarness({
    'src/entities/horse-offer/api/horsePublicationClient.ts': {horsePublicationRequest: async (...args) => {calls.push(args); return rpc(...args);}},
    'src/features/horse-offer-edit/model/ownerHorseDraftForm.ts': {prepareOwnerHorseDraftForm: detail => ({offerType: 'sale',
      locationFields: {specific: {countryCode: 'EE', cityOrMunicipality: detail.city, region: detail.region}}})},
  });
  const {useOwnerHorseLocation} = h.load('src/features/horse-offer-edit/model/useOwnerHorseLocation.ts');
  const {selectOfferLocation} = h.load('src/entities/location/model/offerLocation.ts');
  const canAct = () => props.allowed;
  h.mount(() => useOwnerHorseLocation(props.actor, props.snapshot, props.active, canAct));
  return {h, props, calls, choose(location = paide) {
    h.current.change(selectOfferLocation(h.current.draft, {location, proof: 'synthetic.proof', expires_at: 4102444800}));
  }};
}

test('focus refresh with an equivalent actor object preserves an unsaved horse locality without another read', async () => {
  const f = fixture();
  try {
    await f.h.flush(); f.choose(); await f.h.flush();
    const edited = f.h.current.draft;
    f.props.actor = {...f.props.actor}; f.h.rerender(); await f.h.flush();
    assert.equal(f.h.current.draft, edited); assert.equal(f.h.current.draft.mode, 'select');
    assert.equal(f.h.current.draft.placeQuery, 'Paide'); assert.equal(f.calls.length, 1);
  } finally {f.h.close();}
});

test('same-owner readiness suspension hides the draft then restores local edits without hydrating over them', async () => {
  const f = fixture();
  try {
    await f.h.flush(); f.choose(); await f.h.flush(); const edited = f.h.current.draft;
    f.props.active = false; f.props.allowed = false; f.h.rerender();
    assert.equal(f.h.current.ready, false); assert.equal(f.h.current.draft, null);
    f.props.actor = {...f.props.actor}; f.props.active = true; f.props.allowed = true;
    f.h.rerender(); await f.h.flush();
    assert.equal(f.h.current.draft, edited); assert.equal(f.calls.length, 1);
  } finally {f.h.close();}
});

test('a newly adopted immutable owner snapshot loads its location and replaces the previous snapshot draft', async () => {
  let saved = point(); const f = fixture(async () => ({location: saved}));
  try {
    await f.h.flush(); f.choose(); await f.h.flush();
    saved = point({place_name: 'Tallinn', region_name: 'Harjumaa', source_id: 'synthetic-tallinn'});
    f.props.snapshot = snapshot(saved); f.h.rerender();
    assert.equal(f.h.current.ready, false);
    await f.h.flush(); assert.equal(f.h.current.draft.mode, 'keep');
    assert.equal(f.h.current.draft.placeQuery, 'Tallinn'); assert.equal(f.calls.length, 2);
  } finally {f.h.close();}
});

test('an actor identity change cannot render the previous owner draft while the replacement read is pending', async () => {
  const pending = deferred(); let hold = false;
  const f = fixture(async () => hold ? pending.promise : {location: point()});
  try {
    await f.h.flush(); f.choose(); await f.h.flush(); hold = true;
    f.props.actor = {userId: U, identityId: P}; f.props.snapshot = snapshot(paide, P); f.h.rerender();
    assert.equal(f.h.current.draft, null); assert.equal(f.h.current.ready, false);
    await f.h.flush(); pending.resolve({location: paide}); await f.h.flush();
    assert.equal(f.h.current.draft.mode, 'keep'); assert.equal(f.h.current.draft.placeQuery, 'Paide');
    assert.equal(f.calls.at(-1)[0].identityId, P);
  } finally {f.h.close();}
});

test('late completion from an aborted owner/snapshot read cannot overwrite its successor location', async () => {
  const first = deferred(), second = deferred(); let n = 0;
  const f = fixture(async () => ++n === 1 ? first.promise : second.promise);
  try {
    await f.h.flush(); assert.equal(f.calls.length, 1);
    f.props.actor = {userId: U, identityId: P}; f.props.snapshot = snapshot(paide, P); f.h.rerender(); await f.h.flush();
    assert.equal(f.calls[0][3].aborted, true);
    second.resolve({location: paide}); await f.h.flush(); const current = f.h.current.draft;
    first.resolve({location: point()}); await f.h.flush(); assert.equal(f.h.current.draft, current);
    assert.equal(f.h.current.draft.placeQuery, 'Paide'); assert.equal(f.calls.length, 2);
  } finally {f.h.close();}
});

test('a mismatched saved location stays blocked and an explicit retry can load the same snapshot safely', async () => {
  let saved = paide; const f = fixture(async () => ({location: saved}));
  try {
    await f.h.flush(); assert.equal(f.h.current.error, true); assert.equal(f.h.current.ready, false);
    saved = point(); f.h.current.retry(); await f.h.flush();
    assert.equal(f.h.current.error, false); assert.equal(f.h.current.ready, true);
    assert.equal(f.h.current.draft.mode, 'keep'); assert.equal(f.calls.length, 2);
  } finally {f.h.close();}
});
