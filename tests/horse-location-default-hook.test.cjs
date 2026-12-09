'use strict';
// Actual optional-default hook, actor draft entry and horse session. Only the
// read-only profile boundary and React scheduling are controlled here.
const {test} = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename, compilerOptions: {target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, esModuleInterop: true},
}).outputText, filename);
const {clientHookHarness} = require('./helpers/horse-publication-timing-hook-harness.cjs');
const {fixture, actor, id, deferred} = require('./helpers/horse-publication-timing-fixture.cjs');
const {HorsePublicationSession} = require('../src/entities/horse-offer/model/horsePublicationSession.ts');
const hint = name => ({location: {country_code: 'EE', country_name: 'Eesti', place_name: name || 'Paide',
  region_name: 'Järvamaa', latitude: 58.886, longitude: 25.557, precision: 'locality', source: 'geoapify',
  source_id: 'synthetic-place', source_kind: 'city'}, proof: 'synthetic.proof', expires_at: 4102444800});

async function hookFixture(work, options = {}) {
  const f = fixture(0), reads = [], rejected = [], h = clientHookHarness({
    'src/shared/location/offerLocationClient.ts': {readOfferLocationDefault: (expected, kind, signal) => {
      const gate = deferred(); reads.push({actor: expected, signal, ...gate}); return gate.promise;
    }},
  });
  const {ListingCreateDrafts} = h.load('src/features/listing-create/model/listingCreateDrafts.ts');
  const {useHorseOfferLocationDefault} = h.load('src/features/listing-create/model/useHorseOfferLocationDefault.ts');
  const {OfferLocationError} = h.load('src/entities/location/model/offerLocation.ts');
  const drafts = new ListingCreateDrafts(actor.userId, {actor: async () => actor,
    create: async () => {throw Error('unexpected write');}, update: async () => {throw Error('unexpected write');}});
  const entry = drafts.forActor(actor);
  entry.change(0, 'contentType', options.contentType || 'horse_offer'); entry.change(0, 'horseOfferType', 'sale');
  const props = {entry, session: f.session, horseMode: options.horseMode ?? true};
  let allowed = true, currentActor = actor;
  const publication = {contextReady: options.ready ?? true, epoch: {current: 0},
    canAct: expected => allowed && expected.userId === currentActor.userId && expected.identityId === currentActor.identityId,
    rejectContext: expected => {rejected.push(expected); allowed = false;}};
  const render = () => useHorseOfferLocationDefault(props.entry, publication,
    {session: props.session, view: props.session.getSnapshot()}, props.horseMode);
  if (options.journal) f.journal = {};
  if (options.owner) props.session = new HorsePublicationSession({...f.deps, offerId: id(3)});
  if (options.published) {
    await f.session.start(f.input); f.session.invalidate();
    props.session = new HorsePublicationSession(f.deps); await props.session.inspect();
  }
  try {
    h.mount(render); await h.flush();
    await work({f, h, reads, rejected, drafts, entry, props, publication, render, OfferLocationError,
      get allowed() {return allowed;}, set allowed(value) {allowed = value;},
      set currentActor(value) {currentActor = value;}});
  } finally {h.close(); props.session.invalidate(); f.session.invalidate(); drafts.close();}
}
const city = (entry, branch = 'specific') => entry.getSnapshot().value.horseOfferLocationFields[branch].cityOrMunicipality;

test('fresh create hook applies one coarse profile hint and leaves publication and profile data untouched', async () => {
  await hookFixture(async x => {
    assert.equal(x.reads.length, 1); assert.deepEqual(x.reads[0].actor, actor);
    x.reads[0].resolve(hint()); await x.h.flush(); x.h.rerender(); await x.h.flush();
    assert.equal(city(x.entry), 'Paide'); assert.equal(city(x.entry, 'wanted'), '');
    assert.equal(x.reads.length, 1); assert.deepEqual(x.f.calls, []); assert.deepEqual(x.f.writes, []);
    assert.equal(x.f.session.getSnapshot().phase, 'editing'); assert.equal(x.f.session.getTimingSnapshot(), null);
  });
});

for (const [label, options] of [['ordinary form', {contentType: 'listing', horseMode: false}],
  ['owner edit', {owner: true}], ['recovered journal', {journal: true}], ['unready actor', {ready: false}]])
test('horse profile hint never starts for ' + label, async () => {
  await hookFixture(async x => {assert.deepEqual(x.reads, []); assert.deepEqual(x.f.calls, []); assert.equal(city(x.entry), '');}, options);
});

test('a later ready actor starts the default without blocking manual entry on optional null/error', async () => {
  for (const kind of ['missing', 'unavailable']) await hookFixture(async x => {
    x.publication.contextReady = true; x.h.rerender(); assert.equal(x.reads.length, 1);
    if (kind === 'missing') x.reads[0].resolve(null); else x.reads[0].reject(new x.OfferLocationError('unavailable'));
    await x.h.flush(); x.h.rerender(); await x.h.flush();
    assert.equal(x.reads.length, 1); assert.equal(city(x.entry), ''); assert.deepEqual(x.rejected, []);
    x.entry.change(0, 'horseOfferLocationFields', fields => ({...fields, specific: {...fields.specific, cityOrMunicipality: 'Tartu'}}));
    assert.equal(city(x.entry), 'Tartu'); assert.equal(x.f.session.getSnapshot().phase, 'editing');
  }, {ready: false});
});

test('a typed current actor refusal invalidates only its matching publication context', async () => {
  for (const kind of ['authChanged', 'actorChanged', 'forbidden']) await hookFixture(async x => {
    x.reads[0].reject(new x.OfferLocationError(kind)); await x.h.flush();
    assert.deepEqual(x.rejected, [actor]); assert.equal(x.allowed, false); assert.equal(city(x.entry), '');
    assert.deepEqual(x.f.calls, []);
  });
});

test('manual editing or an explicit empty clear wins even before React cleans up a pending default', async () => {
  for (const value of ['Tartu', '']) await hookFixture(async x => {
    x.entry.change(0, 'horseOfferLocationFields', fields => ({...fields, specific: {...fields.specific, cityOrMunicipality: value}}));
    x.reads[0].resolve(hint()); await x.h.flush();
    assert.equal(city(x.entry), value); assert.equal(x.entry.getSnapshot().value.horseOfferLocationFields.specific.region, '');
    x.h.rerender(); assert.equal(x.reads.length, 1);
  });
});

test('specific and wanted branches get independent fresh reads and preserve previous choices when switching back', async () => {
  await hookFixture(async x => {
    x.reads[0].resolve(hint()); await x.h.flush();
    x.entry.change(0, 'horseOfferType', 'wanted'); x.h.rerender(); assert.equal(x.reads.length, 2);
    x.reads[1].resolve(hint('Tartu')); await x.h.flush();
    x.entry.change(0, 'horseOfferType', 'lease'); x.h.rerender();
    assert.equal(city(x.entry), 'Paide'); assert.equal(city(x.entry, 'wanted'), 'Tartu'); assert.equal(x.reads.length, 2);
  });
});

for (const transition of ['actor', 'session', 'branch', 'mode', 'branch ABA', 'mode ABA'])
test('late default is discarded on ' + transition + ' render before effect cleanup', async () => {
  await hookFixture(async x => {
    const old = x.reads[0];
    if (transition === 'actor') {
      const other = {...actor, identityId: id(40)}; x.props.entry = x.drafts.forActor(other);
      x.props.entry.change(0, 'contentType', 'horse_offer'); x.props.entry.change(0, 'horseOfferType', 'sale'); x.currentActor = other;
    } else if (transition === 'session') x.props.session = new HorsePublicationSession(x.f.deps);
    else if (transition.startsWith('branch')) x.entry.change(0, 'horseOfferType', 'wanted');
    else x.props.horseMode = false;
    x.h.renderWithoutEffects(x.render);
    if (transition === 'branch ABA') {x.entry.change(0, 'horseOfferType', 'sale'); x.h.renderWithoutEffects(x.render);}
    if (transition === 'mode ABA') {x.props.horseMode = true; x.h.renderWithoutEffects(x.render);}
    assert.equal(old.signal.aborted, false, 'the original effect has deliberately not cleaned up');
    old.resolve(hint()); await Promise.resolve(); await Promise.resolve();
    assert.equal(city(x.entry), ''); assert.equal(city(x.props.entry), ''); assert.equal(city(x.entry, 'wanted'), '');
  });
});

test('epoch changes, synchronously revoked actor, new stored journal and session invalidation fence a late default without a render', async () => {
  for (const transition of ['epoch', 'actor', 'journal', 'session']) await hookFixture(async x => {
    if (transition === 'epoch') x.publication.epoch.current++;
    else if (transition === 'actor') x.allowed = false;
    else if (transition === 'journal') x.f.journal = {};
    else x.f.session.invalidate();
    x.reads[0].resolve(hint()); await x.h.flush();
    assert.equal(city(x.entry), ''); assert.deepEqual(x.f.calls, []); assert.deepEqual(x.rejected, []);
  });
});

test('completed submitted generation cannot receive an older hint, while the fresh generation can', async () => {
  await hookFixture(async x => {
    const old = x.reads[0]; x.entry.captureSubmission()('published'); x.entry.finishHorse('published', true);
    old.resolve(hint('Old')); await x.h.flush(); assert.equal(city(x.entry), '');
    x.h.rerender(); assert.equal(x.reads.length, 2); assert.equal(old.signal.aborted, true);
    x.reads[1].resolve(hint('Tartu')); await x.h.flush(); assert.equal(city(x.entry), 'Tartu');
  });
});

test('unmount aborts a pending default and ignores its late value or context error', async () => {
  for (const kind of ['result', 'error']) await hookFixture(async x => {
    x.h.close(); assert.equal(x.reads[0].signal.aborted, true);
    if (kind === 'result') x.reads[0].resolve(hint()); else x.reads[0].reject(new x.OfferLocationError('actorChanged'));
    await Promise.resolve(); await Promise.resolve();
    assert.equal(city(x.entry), ''); assert.deepEqual(x.rejected, []);
  });
});

test('a restored confirmed publication retains its locality until explicit reset starts the next fresh form', async () => {
  await hookFixture(async x => {
    assert.equal(x.props.session.getSnapshot().phase, 'published'); assert.equal(x.reads.length, 0);
    assert.equal(x.props.session.getSnapshot().confirmed.detail.city, 'Paide');
    await x.props.session.reset(); x.h.rerender();
    assert.equal(x.props.session.getSnapshot().phase, 'editing'); assert.equal(x.reads.length, 1);
    x.reads[0].resolve(hint('Tartu')); await x.h.flush();
    assert.equal(city(x.entry), 'Tartu'); assert.equal(x.f.calls.filter(call => call.action === 'publish').length, 1);
    assert.equal(x.f.stored.city, 'Paide', 'the optional default never mutates the saved horse');
  }, {published: true});
});

test('the actual session permits only a new create location and reopens it after verified explicit reset', async () => {
  const f = fixture(0), owner = new HorsePublicationSession({...f.deps, offerId: id(3)});
  try {
    assert.equal(f.session.canPrefillLocation(), true); assert.equal(owner.canPrefillLocation(), false);
    f.allowed = false; assert.equal(f.session.canPrefillLocation(), false); f.allowed = true;
    f.journal = {}; assert.equal(f.session.canPrefillLocation(), false); f.journal = null;
    await f.session.start(f.input); assert.equal(f.session.getSnapshot().phase, 'published');
    assert.equal(f.session.canPrefillLocation(), false);
    await f.session.reset(); assert.equal(f.session.getSnapshot().phase, 'editing');
    assert.equal(f.session.canPrefillLocation(), true); assert.equal(f.calls.filter(call => call.action === 'publish').length, 1);
    f.session.invalidate(); assert.equal(f.session.canPrefillLocation(), false);
  } finally {owner.invalidate(); f.session.invalidate();}
});
