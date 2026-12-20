'use strict';
const {test} = require('node:test'), assert = require('node:assert/strict');
const {FeaturedPricingCatalog, getProductionFeaturedPricingCatalog, configuration, catalog, query, KINDS, START, NEXT} = require('./fixtures.cjs');
const invalid = callback => assert.throws(callback, error => error.code === 'invalid_catalog');

test('country override and base fallback use the selected explicitly enabled market', () => {
  const prices = catalog();
  const ee = prices.resolve(query()), fi = prices.resolve(query({countryCode: 'FI'}));
  assert.equal(ee.status, 'resolved'); assert.equal(ee.terms.energyCost, 167); assert.equal(ee.terms.priceSource, 'country_override');
  assert.equal(fi.status, 'resolved'); assert.equal(fi.terms.energyCost, 113); assert.equal(fi.terms.priceSource, 'base');
  assert.equal(fi.terms.countryCode, 'FI');
  for (const countryCode of ['SE', 'DE', 'US']) assert.deepEqual(prices.resolve(query({countryCode})),
    {status: 'unavailable', reason: 'market_unavailable'});
});

test('market, product, kind and duration availability are independent gates', () => {
  assert.equal(catalog(c => {c.enabled = false;}).resolve(query()).reason, 'sales_closed');
  assert.equal(catalog(c => {c.markets[0].enabled = false;}).resolve(query()).reason, 'market_unavailable');
  assert.equal(catalog(c => {c.markets[0].offerKinds = ['service'];}).resolve(query()).reason, 'offer_kind_unavailable');
  assert.equal(catalog(c => {c.durations[0].enabled = false;}).resolve(query()).reason, 'duration_unavailable');
  assert.equal(catalog(c => {c.markets[0].durationIds = ['fixture-long'];}).resolve(query()).reason, 'duration_unavailable');
  assert.equal(catalog().resolve(query({durationId: 'not-configured'})).reason, 'duration_unavailable');
  const listingsOnly = catalog(c => {
    c.offerKinds = ['listing']; c.markets.forEach(m => {m.offerKinds = ['listing'];});
    c.priceVersions = c.priceVersions.filter(v => v.offerKind === 'listing');
  });
  assert.equal(listingsOnly.resolve(query({offerKind: 'job'})).reason, 'offer_kind_unavailable');
});

test('each offer kind needs its own configured price; another kind never supplies a fallback', () => {
  const prices = catalog(c => {c.priceVersions = c.priceVersions.filter(v => v.offerKind !== 'service');});
  assert.equal(prices.resolve(query({offerKind: 'service'})).reason, 'price_unavailable');
  for (const offerKind of KINDS.filter(k => k !== 'service')) assert.equal(prices.resolve(query({offerKind})).terms.offerKind, offerKind);
});

test('price version selection is order independent and switches exactly at the effective millisecond', () => {
  const a = catalog(), b = catalog(c => {c.priceVersions.reverse();});
  assert.equal(a.resolve(query({at: '2040-02-01T11:59:59.999Z'})).reason, 'price_unavailable');
  for (const [at, versionId, amount] of [[START, 'fixture-first-listing-short', 167],
    ['2040-02-01T12:04:59.999Z', 'fixture-first-listing-short', 167], [NEXT, 'fixture-next-listing', 307]]) {
    const result = a.resolve(query({at})); assert.deepEqual(result, b.resolve(query({at})));
    assert.equal(result.terms.priceVersionId, versionId); assert.equal(result.terms.energyCost, amount);
  }
  assert.equal(a.resolve(query({at: '2040-02-01T12:05:00Z'})).terms.priceVersionId, 'fixture-next-listing');
});

test('missing configuration, accidental aliases and duplicate authority records are refused', () => {
  for (const change of [
    c => {delete c.enabled;}, c => {c.currency = 'EUR';}, c => {c.product = 'top_ad';}, c => {c.enabled = 'true';},
    c => {c.offerKinds.push('listing');}, c => {c.offerKinds.push('profile');},
    c => {c.durations.push({...c.durations[0]});}, c => {delete c.durations[0].enabled;},
    c => {c.markets.push({...c.markets[0]});}, c => {c.markets[0].countryCode = 'ee';},
    c => {c.markets[0].countryCode = 'UK';}, c => {c.markets[0].countryCode = 'ZZ';},
    c => {c.markets[0].durationIds.push('missing');}, c => {c.markets[0].offerKinds.push('profile');},
    c => {c.priceVersions[0].durationId = 'missing';}, c => {c.priceVersions[0].countryOverrides[0].countryCode = 'US';},
    c => {c.priceVersions[0].countryOverrides.push({...c.priceVersions[0].countryOverrides[0]});},
    c => {c.priceVersions[1].versionId = c.priceVersions[0].versionId;},
    c => {c.priceVersions.push({...c.priceVersions[1], versionId: 'fixture-collision', effectiveFrom: '2040-02-01T12:00:00Z'});},
    c => {c.priceVersions = [];}, c => {c.markets = [];}, c => {c.durations = [];},
  ]) invalid(() => catalog(change));
});

test('Energy costs accept only exact positive safe integers including overrides', () => {
  for (const amount of [0, -1, 0.5, '113', null, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    invalid(() => catalog(c => {c.priceVersions[0].baseEnergyCost = amount;}));
    invalid(() => catalog(c => {c.priceVersions[0].countryOverrides[0].energyCost = amount;}));
  }
  const value = catalog(c => {c.priceVersions[1].baseEnergyCost = Number.MAX_SAFE_INTEGER;});
  assert.equal(value.resolve(query({countryCode: 'FI'})).terms.energyCost, Number.MAX_SAFE_INTEGER);
  for (const duration of [0, -1, 1.5, '123', Infinity, Number.MAX_SAFE_INTEGER])
    invalid(() => catalog(c => {c.durations[0].seconds = duration;}));
});

test('version timestamps reject impossible dates, implicit time zones and lost precision', () => {
  for (const at of ['2040-02-30T12:00:00Z', '2039-02-29T12:00:00Z', '2040-02-01T24:00:00Z',
    '2040-02-01T12:00:00+02:00', '2040-02-01', '2040-02-01T12:00:00.0001Z', '0000-01-01T00:00:00Z', 'infinity'])
    invalid(() => catalog(c => {c.priceVersions[0].effectiveFrom = at;}));
  assert.equal(catalog(c => {c.priceVersions[0].effectiveFrom = '2040-02-29T12:00:00Z';})
    .resolve(query({at: '2040-02-29T12:00:00Z'})).terms.priceVersionId, 'fixture-next-listing');
});

test('catalog owns a frozen deep copy; mutable source and returned terms cannot change prices', () => {
  const input = configuration(), prices = new FeaturedPricingCatalog(input), before = prices.resolve(query());
  input.enabled = false; input.durations[0].seconds = 999; input.markets[0].enabled = false;
  input.priceVersions[1].countryOverrides[0].energyCost = 1; input.priceVersions.splice(0);
  assert.deepEqual(prices.resolve(query()), before);
  assert.ok(Object.isFrozen(prices)); assert.ok(Object.isFrozen(before)); assert.ok(Object.isFrozen(before.terms));
  assert.throws(() => {before.terms.energyCost = 1;}, TypeError);
});

test('closed production cannot receive caller-supplied catalog configuration', () => {
  const closed = getProductionFeaturedPricingCatalog(configuration());
  assert.equal(closed, getProductionFeaturedPricingCatalog());
  for (const countryCode of ['EE', 'FI', 'US']) for (const offerKind of KINDS)
    assert.deepEqual(closed.resolve(query({countryCode, offerKind})), {status: 'unavailable', reason: 'sales_closed'});
});

test('a selection cannot supply trusted price, billing country or alternate clock fields', () => {
  const prices = catalog();
  for (const extra of [{energyCost: 1}, {priceVersionId: 'fixture-next-listing'}, {billingCountry: 'FI'},
    {ipCountry: 'FI'}, {countryCode: 'ee'}, {product: 'top_ad'}, {durationId: 123}, {now: NEXT}])
    assert.throws(() => prices.resolve(query(extra)), error => error.code === 'invalid_selection');
  assert.throws(() => prices.resolve(query({at: 'tomorrow'})), error => error.code === 'invalid_time');
});

test('sparse arrays, inherited configuration and getters cannot become trusted catalog fields', () => {
  invalid(() => catalog(c => {c.priceVersions = Array(1);}));
  invalid(() => new FeaturedPricingCatalog(Object.create(configuration())));
  let invoked = false;
  const input = configuration(); Object.defineProperty(input, 'enabled', {enumerable: true, get() {invoked = true; return true;}});
  invalid(() => new FeaturedPricingCatalog(input)); assert.equal(invoked, false);
});
