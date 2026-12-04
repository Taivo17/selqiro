'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const {renderToStaticMarkup} = require('react-dom/server');
const {hookHarness} = require('./discovery-scroll-v1/hook-harness.cjs');
const {loader, language} = require('./helpers/jobs-public-loader.cjs');
const imageModule = 'src/shared/media/usePublicImage.ts';

test('public card image waits for the nearby viewport and disconnects its observer once requested', async () => {
  const previous = global.IntersectionObserver, observers = [];
  global.IntersectionObserver = class {
    constructor(callback, options) {this.callback = callback; this.options = options; observers.push(this);}
    observe(target) {this.target = target;} disconnect() {this.closed = true;}
  };
  const h = hookHarness(), element = {complete: false};
  try {
    const hook = h.load(imageModule).usePublicImage;
    h.mount(() => {const result = hook('/api/v2/service-media/a/0', true); result.ref.current = element; return result;});
    assert.equal(h.current.src, undefined); assert.equal(observers.length, 1);
    assert.equal(observers[0].target, element); assert.equal(observers[0].options.rootMargin, '250px');
    observers[0].callback([{isIntersecting: false}]); await h.flush(); assert.equal(h.current.src, undefined);
    observers[0].callback([{isIntersecting: true}]); await h.flush();
    assert.equal(h.current.src, '/api/v2/service-media/a/0'); assert.equal(observers[0].closed, true);
    h.current.onLoad(); await h.flush(); assert.equal(h.current.loading, false); assert.equal(h.current.failed, false);
  } finally {h.close(); if (previous === undefined) delete global.IntersectionObserver; else global.IntersectionObserver = previous;}
});

test('public image has a manual retry, never auto-retries, and keeps the original authorized URL', async () => {
  const h = hookHarness(), element = {complete: false}, source = '/api/v2/listing-media/a/0';
  const hook = h.load(imageModule).usePublicImage;
  h.mount(() => {const result = hook(source); result.ref.current = element; return result;});
  const firstKey = h.current.key; h.current.onError(); await h.flush();
  assert.equal(h.current.failed, true); assert.equal(h.current.loading, false);
  h.fireTimers(); await h.flush(); assert.equal(h.current.key, firstKey); assert.equal(h.current.failed, true);
  h.current.retry(); await h.flush();
  assert.notEqual(h.current.key, firstKey); assert.equal(h.current.src, source); assert.equal(h.current.failed, false);
  h.current.onLoad(); await h.flush(); assert.equal(h.current.loading, false); h.close();
});

test('a late image event cannot replace the state of a different current image or retry', async () => {
  const h = hookHarness(), element = {complete: false}; let source = '/old';
  const hook = h.load(imageModule).usePublicImage;
  h.mount(() => {const result = hook(source); result.ref.current = element; return result;});
  const oldError = h.current.onError; source = '/current'; h.rerender();
  h.current.onLoad(); await h.flush(); oldError(); await h.flush();
  assert.equal(h.current.failed, false); assert.equal(h.current.src, '/current');
  const oldLoad = h.current.onLoad; h.current.onError(); await h.flush(); h.current.retry(); await h.flush();
  h.current.onError(); await h.flush(); oldLoad(); await h.flush(); assert.equal(h.current.failed, true); h.close();
});

test('public image works without IntersectionObserver and recognizes a cached image after hydration', async () => {
  const previous = global.IntersectionObserver; delete global.IntersectionObserver;
  const h = hookHarness(), element = {complete: true, currentSrc: 'https://example.test/photo', naturalWidth: 640};
  try {
    const hook = h.load(imageModule).usePublicImage;
    h.mount(() => {const result = hook('/photo', true); result.ref.current = element; return result;});
    await h.flush(); assert.equal(h.current.src, '/photo'); assert.equal(h.current.loading, false); assert.equal(h.current.failed, false);
  } finally {h.close(); if (previous !== undefined) global.IntersectionObserver = previous;}
});

test('closing a deferred public image prevents a late observer callback from starting it', async () => {
  const previous = global.IntersectionObserver; let observer;
  global.IntersectionObserver = class {constructor(callback) {this.callback = callback; observer = this;} observe() {} disconnect() {this.closed = true;}};
  const h = hookHarness();
  try {
    const hook = h.load(imageModule).usePublicImage;
    h.mount(() => {const result = hook('/photo', true); result.ref.current = {complete: false}; return result;});
    h.close(); observer.callback([{isIntersecting: true}]); await h.flush();
    assert.equal(observer.closed, true); assert.equal(h.current.src, undefined);
  } finally {h.close(); if (previous === undefined) delete global.IntersectionObserver; else global.IntersectionObserver = previous;}
});

test('reopening a viewer starts a fresh loading state after either success or failure', async () => {
  for (const failed of [false, true]) {
    const h = hookHarness(); let source = '/photo';
    const hook = h.load(imageModule).usePublicImage;
    h.mount(() => {const result = hook(source); result.ref.current = {complete: false}; return result;});
    if (failed) h.current.onError(); else h.current.onLoad();
    await h.flush(); assert.equal(h.current.loading, false);
    source = null; h.rerender(); await h.flush();
    source = '/photo'; h.rerender(); await h.flush();
    assert.equal(h.current.loading, true); assert.equal(h.current.failed, false);
    h.current.onLoad(); await h.flush(); assert.equal(h.current.loading, false); h.close();
  }
});

const failedImage = source => ({ref: {current: null}, key: source, src: source, failed: true, loading: false,
  onLoad() {}, onError() {}, retry() {}});
for (const locale of ['en', 'et']) for (const kind of ['service', 'listing']) {
  test(`${locale} ${kind} card retry is outside its one destination link and identifies a failed image`, () => {
    const load = loader({[imageModule]: {usePublicImage: failedImage},
      'src/shared/i18n/V2LanguageProvider.tsx': {...language(locale), useV2Language: () => ({language: locale})}});
    const Component = load(kind === 'service' ? 'src/features/service-detail/components/ServiceDiscoveryCard.tsx'
      : 'src/features/public-listing-search/components/SearchResultCard.tsx').default;
    const props = kind === 'service' ? {service: {id: 'service-id', title: 'Transport', description: 'Delivery', sellerName: 'Seller',
      images: [{url: '/api/v2/service-media/a/0'}], priceType: 'contact', priceAmount: null, currency: 'EUR', country: 'Eesti', city: 'Paide'}, categoryLabel: 'Transport', onRemember() {}}
      : {item: {id: '123', title: 'Car', imageUrl: '/api/v2/listing-media/a/0', price: null, priceAmount: null}};
    const html = renderToStaticMarkup(React.createElement(Component, props));
    const links = [...html.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/g)];
    assert.equal(links.length, 1); assert.doesNotMatch(links[0][1], /<button\b/);
    assert.equal((html.match(/<button\b/g) ?? []).length, 1);
    assert.ok(html.includes(locale === 'et' ? 'Lae pilt uuesti' : 'Retry image'));
    assert.ok(html.includes(locale === 'et' ? 'Pilti ei õnnestunud laadida.' : 'Could not load this image.'));
  });
}
