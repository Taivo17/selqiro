'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const {renderToStaticMarkup} = require('react-dom/server');
const {loader, language} = require('../helpers/jobs-public-loader.cjs');
const imageModule = 'src/shared/media/usePublicImage.ts';
const variantModule = 'src/shared/media/publicMediaVariant.ts';
const A = '11000000-0000-4000-8000-000000000001';
const serviceSource = `/api/v2/service-media/${A}/0`;
const listingSource = `/api/v2/listing-media/${A}/0`;

test('fixed public sizes keep the same attempt, ordinal and media kind', () => {
  const {publicMediaVariant} = loader()(variantModule);
  for (const kind of ['service', 'listing', 'horse']) for (const ordinal of [0, 9]) {
    const source = `/api/v2/${kind}-media/${A}/${ordinal}`;
    for (const variant of ['thumbnail', 'card']) {
      assert.equal(publicMediaVariant(source, variant), source + '?variant=' + variant);
    }
  }
});

test('sizing does not rewrite owner, signed, external, legacy or already sized sources', () => {
  const {publicMediaVariant} = loader()(variantModule);
  const exactSources = [undefined, null, '', '/legacy/photo.webp', `//other.test${serviceSource}`,
    `https://other.test${serviceSource}`, `/api/v2/service-owner-media/${A}/0`,
    serviceSource + '?token=private', serviceSource + '?variant=card', serviceSource + '#fragment',
    serviceSource + '\n', serviceSource + '\r', `/api/v2/service-media/${A}/10`,
    `/api/v2/service-media/${A}/00`, `/api/v2/service-media/${A}/0/other`, '/api/v2/service-media/not-uuid/0'];
  for (const source of exactSources) assert.equal(publicMediaVariant(source, 'thumbnail'), source);
  assert.equal(publicMediaVariant(serviceSource, 'arbitrary-transform'), serviceSource);
});

const cases = [
  {name: 'service discovery', module: 'src/features/service-detail/components/ServiceDiscoveryCard.tsx', source: serviceSource,
    props: {service: {id: 'service-id', title: 'Transport', description: 'Delivery', sellerName: 'Seller',
      images: [{url: serviceSource}], priceType: 'contact', priceAmount: null, currency: 'EUR', country: 'Eesti', city: 'Paide'},
      categoryLabel: 'Transport', onRemember() {}}},
  {name: 'listing search', module: 'src/features/public-listing-search/components/SearchResultCard.tsx', source: listingSource,
    props: {item: {id: 'listing-id', title: 'Car', imageUrl: listingSource, price: null, priceAmount: null}}},
  {name: 'profile listing', module: 'src/features/public-profile/components/PublicProfileListingCard.tsx', source: listingSource,
    props: {item: {id: 'listing-id', title: 'Car', imageUrl: listingSource, price: null, priceAmount: null}, expanded: true, onOpen() {}}},
  {name: 'profile service', module: 'src/features/public-profile/components/PublicProfileServiceCard.tsx', source: serviceSource,
    props: {service: {id: 'service-id', title: 'Transport', description: 'Delivery',
      images: [{originalUrl: `/api/v2/service-media/${A}/1`, isPrimary: false}, {originalUrl: serviceSource, isPrimary: true}],
      priceType: 'contact', priceAmount: null, currency: 'EUR', country: 'Eesti', city: 'Paide'},
      expanded: false, categoryLabelByCode: new Map(), onOpen() {}}},
];

for (const item of cases) test(item.name + ': compact deferred source and accessible independent retry', () => {
  for (const locale of ['et', 'en']) {
    const calls = [];
    const load = loader({[imageModule]: {usePublicImage: (source, defer) => {
      calls.push({source, defer});
      return {ref: {current: null}, key: source, src: source, failed: true, loading: false,
        onLoad() {}, onError() {}, retry() {}};
    }}, 'src/shared/i18n/V2LanguageProvider.tsx': {...language(locale), useV2Language: () => ({language: locale})}});
    const Component = load(item.module).default;
    const html = renderToStaticMarkup(React.createElement(Component, item.props));
    assert.deepEqual(calls, [{source: item.source + '?variant=card', defer: true}]);
    assert.ok(html.includes('src="' + item.source + '?variant=card"'));
    assert.equal((html.match(/<button\b/g) ?? []).length, 1);
    for (const link of html.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/g)) assert.doesNotMatch(link[1], /<button\b/);
    assert.ok(html.includes(locale === 'et' ? 'Lae pilt uuesti' : 'Retry image'));
    assert.ok(html.includes(locale === 'et' ? 'Pilti ei õnnestunud laadida.' : 'Could not load this image.'));
  }
});

test('legacy listing cards keep their existing public image URL', () => {
  const source = 'https://legacy.example.test/image.webp', calls = [];
  const load = loader({[imageModule]: {usePublicImage: (value, defer) => {
    calls.push({source: value, defer}); return {ref: {current: null}, key: value, src: value,
      failed: false, loading: false, onLoad() {}, onError() {}, retry() {}};
  }}, 'src/shared/i18n/V2LanguageProvider.tsx': {...language('et'), useV2Language: () => ({language: 'et'})}});
  const Component = load(cases[1].module).default;
  renderToStaticMarkup(React.createElement(Component, {item: {...cases[1].props.item, imageUrl: source}}));
  assert.deepEqual(calls, [{source, defer: true}]);
});
