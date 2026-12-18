'use strict';
const {test} = require('node:test'), assert = require('node:assert/strict');
const {createFeaturedQuotePreview, getProductionFeaturedPricingCatalog, preview, catalog, context, selection, policy,
  query, KINDS, START, NEXT, USER, IDENTITY, OTHER} = require('./fixtures.cjs');

test('preview binds the captured server actor, active identity, offer country and exact version terms', () => {
  const result = preview({context: context('FI')});
  assert.equal(result.status, 'preview'); assert.equal(result.purpose, 'non_purchasable_preview'); assert.equal(result.purchasable, false);
  assert.equal(result.actorUserId, USER); assert.equal(result.activeIdentityId, IDENTITY);
  assert.deepEqual(result.offer, {kind: 'listing', offerId: '9223372036854775807', identityId: IDENTITY, countryCode: 'FI'});
  assert.deepEqual(result.terms, {product: 'featured', offerKind: 'listing', countryCode: 'FI', durationId: 'fixture-short',
    durationSeconds: 123, priceVersionId: 'fixture-first-listing-short', priceEffectiveFrom: START, priceSource: 'base', energyCost: 113});
  assert.equal(result.issuedAt, START); assert.equal(result.expiresAt, '2040-02-01T12:00:41.000Z');
  assert.ok(!Object.hasOwn(result, 'startsAt')); assert.ok(!Object.hasOwn(result, 'endsAt'));
});

test('switching server offer country selects its market; selection cannot override that country or price', () => {
  assert.equal(preview({context: context('EE')}).terms.energyCost, 167);
  assert.equal(preview({context: context('FI')}).terms.energyCost, 113);
  assert.equal(preview({context: context('SE')}).reason, 'market_unavailable');
  for (const extra of [{countryCode: 'FI'}, {energyCost: 1}, {price: 1}, {priceVersionId: 'fixture-first-listing-short'},
    {actorUserId: OTHER}, {activeIdentityId: OTHER}, {offerKind: 'job'}, {validForSeconds: 999}, {purchasable: true}, {provider: 'test'}])
    assert.throws(() => preview({selection: {...selection(), ...extra}}), error => error.code === 'invalid_selection');
});

test('owner and active identity mismatch is refused rather than silently switching wallets', () => {
  for (const edit of [c => {c.activeIdentityId = OTHER;}, c => {c.offer.identityId = OTHER;}]) {
    const value = context(); edit(value);
    assert.throws(() => preview({context: value}), error => error.code === 'context_mismatch');
  }
  const one = preview(), switched = context(); switched.actorUserId = OTHER;
  assert.equal(preview({context: switched}).actorUserId, OTHER); assert.equal(one.actorUserId, USER);
});

test('all four offer references follow the existing exact reference contract without numeric rounding', () => {
  for (const kind of KINDS) assert.equal(preview({context: context('EE', kind)}).offer.kind, kind);
  for (const offerId of ['9223372036854775808', '9007199254740993.0', '01', '-1', '1e3', 1]) {
    const value = context(); value.offer.offerId = offerId;
    assert.throws(() => preview({context: value}), error => error.code === 'invalid_context');
  }
  const zero = context('EE', 'service'); zero.offer.offerId = '00000000-0000-0000-0000-000000000000';
  assert.throws(() => preview({context: zero}), error => error.code === 'invalid_context');
  const large = context(); large.offer.offerId = '9007199254740993';
  assert.equal(preview({context: large}).offer.offerId, '9007199254740993');
});

test('malformed context and known ineligible offers never produce a preview', () => {
  for (const edit of [c => {c.actorUserId = 'invalid';}, c => {c.activeIdentityId = null;},
    c => {c.offer.countryCode = 'ZZ';}, c => {delete c.offer.eligible;}, c => {c.offer.eligible = 'true';},
    c => {c.offer.kind = 'profile';}, c => {c.paymentConfirmed = true;}]) {
    const value = context(); edit(value);
    assert.throws(() => preview({context: value}), error => error.code === 'invalid_context');
  }
  const ineligible = context(); ineligible.offer.eligible = false;
  assert.deepEqual(preview({context: ineligible}), {status: 'unavailable', reason: 'offer_unavailable'});
});

test('preview lifetime is explicit policy and never the featured package duration', () => {
  const result = preview({at: '2040-02-01T12:00:00.250Z', policy: {validForSeconds: 17}});
  assert.equal(result.expiresAt, '2040-02-01T12:00:17.250Z'); assert.equal(result.terms.durationSeconds, 123);
  for (const value of [undefined, null, {}, {validForSeconds: 0}, {validForSeconds: -1}, {validForSeconds: '41'},
    {validForSeconds: 0.1}, {validForSeconds: Infinity}, {validForSeconds: Number.MAX_SAFE_INTEGER},
    {validForSeconds: 41, startsAt: START}])
    assert.throws(() => createFeaturedQuotePreview(catalog(), context(), selection(), value, START), error => error.code === 'invalid_policy');
  assert.throws(() => preview({at: '9999-12-31T23:59:30.000Z'}), error => error.code === 'invalid_policy');
  for (const at of [undefined, 'now', '2040-02-30T12:00:00Z', new Date(START)])
    assert.throws(() => createFeaturedQuotePreview(catalog(), context(), selection(), policy(), at), error => error.code === 'invalid_time');
});

test('a preview retains its issued terms through the next effective price; this does not authorize checkout', () => {
  const prices = catalog(), issuedAt = '2040-02-01T12:04:59.999Z';
  const original = preview({catalog: prices, at: issuedAt});
  const serialized = JSON.stringify(original);
  assert.equal(original.terms.priceVersionId, 'fixture-first-listing-short');
  assert.equal(original.expiresAt, '2040-02-01T12:05:40.999Z');
  assert.equal(prices.resolve(query({at: NEXT})).terms.priceVersionId, 'fixture-next-listing');
  assert.equal(preview({catalog: prices, at: NEXT}).terms.energyCost, 307);
  assert.equal(JSON.stringify(original), serialized); assert.equal(original.purchasable, false);
});

test('preview is deterministic and deeply immutable while source context changes remain separate', () => {
  const source = context(), result = preview({context: source});
  assert.deepEqual(preview({context: source}), result);
  source.actorUserId = OTHER; source.offer.countryCode = 'FI'; source.offer.offerId = '2';
  assert.equal(result.actorUserId, USER); assert.equal(result.offer.countryCode, 'EE');
  assert.equal(result.offer.offerId, '9223372036854775807');
  for (const value of [result, result.offer, result.terms]) assert.ok(Object.isFrozen(value));
  assert.throws(() => {result.purchasable = true;}, TypeError);
  assert.throws(() => {result.offer.countryCode = 'FI';}, TypeError);
  assert.throws(() => {result.terms.energyCost = 0;}, TypeError);
  const unsignedCopy = JSON.parse(JSON.stringify(result)); unsignedCopy.terms.energyCost = 1;
  assert.equal(result.terms.energyCost, 167); assert.equal(unsignedCopy.purchasable, false);
});

test('production cannot issue a preview even with a valid synthetic server context and policy', () => {
  assert.deepEqual(preview({catalog: getProductionFeaturedPricingCatalog()}), {status: 'unavailable', reason: 'sales_closed'});
  assert.throws(() => createFeaturedQuotePreview({resolve: () => ({status: 'resolved', terms: {energyCost: 1}})},
    context(), selection(), policy(), START), error => error.code === 'invalid_catalog');
});
