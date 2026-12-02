'use strict';
// Actual result component with React SSR; no layout or browser claim.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const React = require('react'), {renderToStaticMarkup} = require('react-dom/server');
const {loader, language} = require('../helpers/jobs-public-loader.cjs');
const page = {items: Array.from({length: 30}, (_, i) => ({id: String(i + 1), title: 'Car ' + (i + 1), description: null,
  price: null, priceAmount: null, imageUrl: null, category: null, subcategory: null, detailCategory: null, condition: null,
  country: 'Eesti', city: 'Paide', sellerName: 'Seller', createdAt: '2026-11-30T12:00:00Z'})), totalCount: '90', offset: 0,
  hasMore: true, nextOffset: 30, windowLimitReached: false};
for (const locale of ['en', 'et']) for (const phase of ['append-loading', 'append-error']) test(`${locale} actual listing result grid retains all cards during ${phase}`, () => {
  const load = loader({'src/shared/i18n/V2LanguageProvider.tsx': {...language(locale), useV2Language: () => ({language: locale})}});
  const Component = load('src/features/public-listing-search/components/SearchResults.tsx').default;
  const html = renderToStaticMarkup(React.createElement(Component, {page, loading: false, loadingMore: phase === 'append-loading',
    error: phase === 'append-error' ? 'synthetic read failure' : null, offset: 0, onPage() {}, onLoadMore() {}, onRetry() {}, onReset() {}}));
  assert.equal((html.match(/data-listing-card-id=/g) ?? []).length, 30);
  assert.equal((html.match(/href="\/v2\/listing\//g) ?? []).length, 30);
  assert.equal(html.includes('role="alert"'), phase === 'append-error');
  assert.ok(html.includes(phase === 'append-loading' ? locale === 'en' ? 'Loading more' : 'Laen juurde' : locale === 'en' ? 'Try again' : 'Proovi uuesti'));
  assert.equal(html.includes('aria-busy="true"'), phase === 'append-loading');
});
