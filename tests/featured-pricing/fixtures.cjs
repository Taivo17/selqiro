'use strict';
const {loader} = require('../helpers/jobs-public-loader.cjs');
const load = loader();
const {FeaturedPricingCatalog} = load('src/server/featured-pricing/catalog.ts');
const {createFeaturedQuotePreview} = load('src/server/featured-pricing/preview.ts');
const {getProductionFeaturedPricingCatalog} = load('src/server/featured-pricing/production.ts');

// Every amount, duration and preview lifetime below is synthetic test policy.
// No fixture is imported into application source or the production accessor.
const KINDS = ['listing', 'horse_offer', 'service', 'job'];
const START = '2040-02-01T12:00:00.000Z', NEXT = '2040-02-01T12:05:00.000Z';
const USER = '11111111-1111-4111-8111-111111111111';
const IDENTITY = '22222222-2222-4222-8222-222222222222';
const OTHER = '33333333-3333-4333-8333-333333333333';
const OFFER = '44444444-4444-4444-8444-444444444444';
function configuration() {
  return {schemaVersion: 1, product: 'featured', enabled: true, offerKinds: [...KINDS],
    durations: [{id: 'fixture-short', seconds: 123, enabled: true}, {id: 'fixture-long', seconds: 456, enabled: true}],
    markets: ['EE', 'FI', 'SE'].map(countryCode => ({countryCode, enabled: countryCode !== 'SE',
      offerKinds: [...KINDS], durationIds: ['fixture-short', 'fixture-long']})),
    priceVersions: [
      {versionId: 'fixture-next-listing', offerKind: 'listing', durationId: 'fixture-short', effectiveFrom: NEXT,
        baseEnergyCost: 223, countryOverrides: [{countryCode: 'EE', energyCost: 307}]},
      ...KINDS.flatMap(offerKind => ['short', 'long'].map(duration => ({versionId: 'fixture-first-' + offerKind + '-' + duration,
        offerKind, durationId: 'fixture-' + duration, effectiveFrom: START, baseEnergyCost: 113,
        countryOverrides: [{countryCode: 'EE', energyCost: 167}]}))),
    ]};
}
const query = (extra = {}) => ({product: 'featured', offerKind: 'listing', countryCode: 'EE', durationId: 'fixture-short', at: START, ...extra});
const context = (countryCode = 'EE', kind = 'listing') => ({actorUserId: USER, activeIdentityId: IDENTITY,
  offer: {kind, offerId: kind === 'listing' ? '9223372036854775807' : OFFER, identityId: IDENTITY, countryCode, eligible: true}});
const selection = () => ({product: 'featured', durationId: 'fixture-short'});
const policy = () => ({validForSeconds: 41});
const catalog = (modify = () => {}) => {const value = configuration(); modify(value); return new FeaturedPricingCatalog(value);};
const preview = (options = {}) => createFeaturedQuotePreview(options.catalog ?? catalog(), options.context ?? context(),
  options.selection ?? selection(), options.policy ?? policy(), options.at ?? START);
module.exports = {load, FeaturedPricingCatalog, createFeaturedQuotePreview, getProductionFeaturedPricingCatalog,
  KINDS, START, NEXT, USER, IDENTITY, OTHER, OFFER, configuration, query, context, selection, policy, catalog, preview};
