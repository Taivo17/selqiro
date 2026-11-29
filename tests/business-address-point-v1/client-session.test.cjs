'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const {domain, lookup, deferred, canFindBusinessAddress, actor, address, locality, point, choice, coarseChoice, snapshot, context,
  fixture, selectAddress, OTHER, NEXT} = require('./client-fixtures.cjs');

test('owner v3 snapshot is closed and binds point to business, address text and coarse country', () => {
  for (const visibility of ['exact', 'city', 'hidden']) {
    const value = snapshot({location_visibility: visibility}, locality(), point());
    assert.deepEqual(domain.parseProfileLocationSnapshot(value, actor), value);
  }
  for (const value of [{...snapshot(), extra: true}, {profile: snapshot().profile, location: locality()},
    snapshot({identity_type: 'private', address_text: '', location_visibility: 'city'}, locality(), point()),
    snapshot({}, null, point()), snapshot({}, locality(), point({country_code: 'FI'})),
    snapshot({}, locality(), point({address_text: 'Another address'})), snapshot({}, locality(), {...point(), accuracy: 'exact'}),
    snapshot({}, locality(), point({latitude: NaN}))]) assert.throws(() => domain.parseProfileLocationSnapshot(value, actor));
});
test('address suggestions are closed, bounded, original-text matched and accept a 32768-byte proof', () => {
  const good = choice({proof: 'a'.repeat(32768)});
  assert.equal(lookup.parseBusinessAddressSuggestions({suggestions: [good]}, 'EE', address)[0].point.address_text, address);
  for (const value of [{suggestions: [choice()], extra: 1}, {suggestions: [choice(), choice()]},
    {suggestions: [choice({point: point({country_code: 'FI'})})]}, {suggestions: [choice({point: point({address_text: 'provider rename'})})]},
    {suggestions: [choice({proof: 'a'.repeat(32769)})]}, {suggestions: [choice({expires_at: 0})]},
    {suggestions: [choice({point: point({source_kind: 'city'})})]},
    {suggestions: Array.from({length: 6}, (_, n) => choice({proof: `proof.${n}`, point: point({source_id: `id-${n}`})}))}])
    assert.throws(() => lookup.parseBusinessAddressSuggestions(value, 'EE', address));
});
test('Find is explicit, preview is not a selection, Use point joins the single profile Save', async () => {
  const f = fixture();
  assert.equal(f.lookups.length, 0); assert.equal(f.session.getSnapshot().dirty, false);
  await f.session.findAddress('et'); assert.equal(f.lookups.length, 1); assert.equal(f.session.getSnapshot().addressLookup.status, 'results');
  assert.equal(f.session.getSnapshot().addressDraft.mode, 'keep'); assert.equal(f.session.getSnapshot().dirty, false);
  f.session.previewAddress(choice().proof); assert.equal(f.session.getSnapshot().addressLookup.candidate.point.latitude, point().latitude);
  assert.equal(f.session.getSnapshot().dirty, false); assert.equal(f.writes.length, 0);
  f.session.selectAddress(); assert.equal(f.session.getSnapshot().addressDraft.mode, 'select'); assert.equal(f.session.getSnapshot().dirty, true);
  assert.equal(f.writes.length, 0); assert.equal(f.session.getSnapshot().draft.address_text, address);
  await f.session.save(); assert.equal(f.writes.length, 1);
  assert.deepEqual(f.writes[0].save.addressCommand, {action: 'select', proof: choice().proof});
  assert.deepEqual(f.writes[0].save.command, {action: 'keep'}); assert.equal(f.writes[0].save.profile.address_text, address);
  assert.deepEqual(f.session.getSnapshot().savedAddress, point()); assert.equal(f.session.getSnapshot().dirty, false);
});
test('double Find dispatches once; a preview outside the returned choices cannot become a point', async () => {
  const late = deferred(), f = fixture({suggestAddress: () => late.promise});
  const first = f.session.findAddress('et'); await f.session.findAddress('et'); assert.equal(f.lookups.length, 1);
  late.resolve([choice()]); await first; f.session.previewAddress('forged.proof'); f.session.selectAddress();
  assert.equal(f.session.getSnapshot().addressDraft.mode, 'keep');
});
test('editing the address clears its old point and proof without rewriting provider spelling', async () => {
  const f = fixture({initial: snapshot({}, locality(), point())});
  f.session.edit('bio', 'Keep this text'); f.session.edit('address_text', 'Pärnu mnt 36 Paide');
  assert.equal(f.session.getSnapshot().addressDraft.mode, 'clear'); assert.equal(f.session.getSnapshot().addressLookup.candidate, null);
  await f.session.save(); assert.deepEqual(f.writes[0].save.addressCommand, {action: 'clear'});
  assert.equal(f.writes[0].save.profile.address_text, 'Pärnu mnt 36 Paide'); assert.equal(f.session.getSnapshot().savedAddress, null);
  assert.equal(f.writes[0].save.profile.bio, 'Keep this text');
});
test('full coarse point changes invalidate address points even if city text and provider identity stay the same', async () => {
  const f = fixture({initial: snapshot({}, locality(), point())});
  f.session.selectLocation(coarseChoice({location: locality({latitude: 58.9})}));
  assert.equal(f.session.getSnapshot().draft.address_text, address); assert.equal(f.session.getSnapshot().addressDraft.mode, 'clear');
  await f.session.save(); assert.equal(f.writes[0].save.expectedAddress, null);
});
test('country/place typing invalidates point immediately, and restore recovers it plus visibility without losing bio', () => {
  const f = fixture({initial: snapshot({}, locality(), point())});
  f.session.edit('bio', 'Unrelated draft'); f.session.inputPlace('Another city');
  assert.equal(f.session.getSnapshot().addressDraft.mode, 'clear'); f.session.restoreLocation();
  assert.equal(f.session.getSnapshot().addressDraft.mode, 'keep'); assert.deepEqual(f.session.getSnapshot().savedAddress, point());
  assert.equal(f.session.getSnapshot().draft.address_text, address); assert.equal(f.session.getSnapshot().draft.bio, 'Unrelated draft');
  f.session.inputCountry('Soome'); assert.equal(f.session.getSnapshot().addressDraft.mode, 'clear');
  f.session.restoreLocation(); assert.equal(f.session.getSnapshot().draft.location_visibility, 'exact');
});
test('saved point survives hiding or city visibility, while neither setting can find or select a new point', async () => {
  for (const visibility of ['hidden', 'city']) {
    const f = fixture({initial: snapshot({}, locality(), point())}); f.session.edit('location_visibility', visibility);
    assert.equal(canFindBusinessAddress(f.session.getSnapshot()), false); await f.session.findAddress('et'); assert.equal(f.lookups.length, 0);
    await f.session.save(); assert.deepEqual(f.writes[0].save.addressCommand, {action: 'keep'}); assert.deepEqual(f.writes[0].save.expectedAddress, point());
    assert.equal(f.session.getSnapshot().saved.location_visibility, visibility);
  }
});
test('hiding after selecting an unsaved replacement discards that replacement and retains a matching saved point', async () => {
  const old = point({source_id: 'older', longitude: 25.551}), f = fixture({initial: snapshot({}, locality(), old)});
  await selectAddress(f); f.session.edit('location_visibility', 'hidden');
  assert.equal(f.session.getSnapshot().addressDraft.mode, 'keep'); await f.session.save();
  assert.deepEqual(f.writes[0].save.expectedAddress, old); assert.equal(f.writes[0].save.profile.location_visibility, 'hidden');
});
test('individual profiles and unconfirmed localities never dispatch address lookup', async () => {
  const f = fixture({initial: snapshot({identity_type: 'private', address_text: '', location_visibility: 'city'})});
  await f.session.findAddress('et'); f.session.previewAddress(choice().proof); f.session.selectAddress(); assert.equal(f.lookups.length, 0);
  const business = fixture(); business.session.inputPlace('Pa'); await business.session.findAddress('et'); assert.equal(business.lookups.length, 0);
});
test('empty lookup creates no imaginary marker or write and allows the existing address to save with a bio', async () => {
  const f = fixture({suggestAddress: async () => []}); await f.session.findAddress('et');
  assert.equal(f.session.getSnapshot().addressLookup.status, 'empty'); assert.equal(f.session.getSnapshot().addressDraft.selection, null);
  assert.equal(f.writes.length, 0); f.session.edit('bio', 'Saved without a point'); await f.session.save();
  assert.equal(f.writes[0].save.expectedAddress, null); assert.equal(f.writes[0].save.profile.address_text, address);
});
test('late address results are dropped after address, full locality, visibility, revision, actor or suspension changes', async () => {
  const changes = [
    f => f.session.edit('address_text', 'Changed 2'),
    f => f.session.selectLocation(coarseChoice({location: locality({longitude: 25.6})})),
    f => f.session.edit('location_visibility', 'hidden'),
    f => {f.session.edit('bio', 'Unsaved'); f.session.revalidate(snapshot({revision: NEXT}));},
    f => f.setContext(context({identityId: OTHER})),
    f => f.session.suspend(),
  ];
  for (const change of changes) {
    const late = deferred(), f = fixture({suggestAddress: () => late.promise});
    const pending = f.session.findAddress('et'); change(f); late.resolve([choice()]); await pending;
    assert.equal(f.session.getSnapshot().addressLookup.suggestions.length, 0); assert.equal(f.session.getSnapshot().addressDraft.selection, null);
  }
});
test('lost Save acknowledgement requires matching address point, not only matching text/locality, and never retries', async () => {
  for (const matches of [true, false]) {
    const f = fixture({save: async () => {throw new domain.ProfileLocationError('unknown');}}); await selectAddress(f);
    await f.session.save(); await f.session.save(); assert.equal(f.writes.length, 1);
    f.setSaved(snapshot({revision: NEXT}, locality(), matches ? point() : point({longitude: 25.55})));
    await f.session.check(); assert.equal(f.reads.length, 1); assert.equal(f.writes.length, 1);
    assert.equal(f.session.getSnapshot().notice, matches ? 'checked' : 'conflict');
  }
});
test('same revision with a changed point cannot classify an uncertain Save as unapplied', async () => {
  const f = fixture({initial: snapshot({}, locality(), point()), save: async () => {throw new domain.ProfileLocationError('unknown');}});
  f.session.edit('bio', 'Edited'); await f.session.save();
  f.setSaved(snapshot({}, locality(), point({longitude: 25.55}))); await f.session.check();
  assert.equal(f.session.getSnapshot().notice, 'conflict'); assert.equal(f.writes.length, 1);
});
test('expired address selection cannot be used and lookup failure does not auto retry', async () => {
  const f = fixture({suggestAddress: async () => [choice({expires_at: 1})]});
  await f.session.findAddress('et'); f.session.previewAddress(choice().proof); f.session.selectAddress();
  assert.equal(f.session.getSnapshot().addressDraft.mode, 'keep'); assert.equal(f.session.getSnapshot().addressLookup.error, 'selectionExpired');
  const error = fixture({suggestAddress: async () => {throw new domain.ProfileLocationError('rateLimited');}});
  await error.session.findAddress('et'); assert.equal(error.lookups.length, 1); assert.equal(error.session.getSnapshot().addressLookup.error, 'rateLimited');
  assert.equal(error.writes.length, 0);
});
test('server expiry of address selection preserves a saved locality and all other entered details', async () => {
  const f = fixture({save: async () => {throw new domain.ProfileLocationError('selectionExpired');}}); await selectAddress(f);
  f.session.edit('bio', 'Unsaved detail'); await f.session.save();
  assert.equal(f.session.getSnapshot().locationDraft.mode, 'keep'); assert.equal(f.session.getSnapshot().draft.bio, 'Unsaved detail');
  assert.equal(f.session.getSnapshot().addressDraft.selection, null); assert.equal(f.writes.length, 1);
});
test('lookup account or revision rejection requires the editor refresh/conflict path before further work', async () => {
  for (const kind of ['authChanged', 'actorChanged', 'forbidden', 'conflict']) {
    const f = fixture({suggestAddress: async () => {throw new domain.ProfileLocationError(kind);}});
    f.session.edit('bio', 'Preserve my draft'); await f.session.findAddress('et');
    assert.equal(f.session.getSnapshot().notice, kind); assert.equal(f.session.getSnapshot().draft.bio, 'Preserve my draft');
    if (kind === 'conflict') assert.equal(f.session.getSnapshot().phase, 'conflict');
    else assert.equal(f.session.getSnapshot().available, false);
    await f.session.findAddress('et'); await f.session.save(); assert.equal(f.lookups.length, 1); assert.equal(f.writes.length, 0);
  }
});
