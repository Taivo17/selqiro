import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
// Real panel rendering with an injected read model. Simulate only expansion,
// since the browser-only toggle event cannot run during static rendering.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loader, I, U } = require('../helpers/jobs-public-loader.cjs');
const { React, renderToStaticMarkup } = require('../publication-followup-v1/client-render-runtime.cjs');

const actor = { userId: U, identityId: I };
const item = {
  listing: { id: '206', title: 'Car & trailer', priceLabel: '8 900 €', images: [], href: '/v2/listing/206' },
  expiresAt: '2027-01-30T06:30:00.000Z',
};

function setup(lang) {
  let page;
  const reads = [];
  const { getCatalogTranslation } = loader()('lib/i18n/useTranslation.ts');
  const components = loader({
    'src/shared/i18n/V2LanguageProvider.tsx': {
      useV2Language: () => ({language: lang}),
      useV2Translation: catalog => ({ language: lang,
        t: (key, params) => getCatalogTranslation(lang, catalog, key, params) }),
    },
    'src/shared/provider-controls/useViewerReadScope.ts': { useProviderControlRevision: () => 1 },
    'src/features/saved-listings/model/useSavedListings.ts': {
      useSavedListings: current => { reads.push(current); return page; },
    },
  })('src/features/saved-listings/components/SavedListingsPanel.tsx');
  function panel(t, state = {}, props = {}, expanded = true) {
    page = { items: [], number: 1, ...state };
    const original = React.useState;
    const mock = t.mock.method(React, 'useState', initial => original(initial));
    let firstBoolean = true;
    mock.mock.mockImplementation(initial => {
      if (initial !== false || !firstBoolean) return original(initial);
      firstBoolean = false;
      return original(expanded);
    });
    try {
      return renderToStaticMarkup(React.createElement(components.default, {actor, loading: false, ...props}));
    } finally { mock.mock.restore(); }
  }
  return { reads, panel, anchor: renderToStaticMarkup(React.createElement(components.SavedListingsLink, {})) };
}

test('the private list is not rendered while collapsed, loading or missing an actor', t => {
  const { panel, reads, anchor } = setup('et');
  assert.match(anchor, /href="#my-area-saved">Salvestatud<\/a>/);
  assert.match(panel(t, {}, {}, false), /<details id="my-area-saved"/);
  assert.match(panel(t, {}, {loading: true}), /Laadin salvestatud/);
  assert.match(panel(t, {}, {actor: null}), /role="alert"/);
  assert.deepEqual(reads, []);
});

test('verified actor opens a localized entry with a link, price, deadline and separate removal button', t => {
  const { panel, reads } = setup('et');
  const html = panel(t, {items: [item]});
  assert.deepEqual(reads, [actor]);
  assert.match(html, /href="\/v2\/listing\/206"/);
  assert.match(html, /Car &amp; trailer/);
  assert.match(html, /8 900 €/);
  assert.match(html, /Salvestatud kuni [^<]+/);
  assert.match(html, /<\/a>.*<button.*aria-label="Eemalda „Car &amp; trailer“ salvestatud kuulutustest"/);
  assert.doesNotMatch(html, new RegExp(U + '|' + I));
});

test('empty first page permits browsing, empty intermediate page still offers both directions', t => {
  const { panel, anchor } = setup('en');
  assert.match(anchor, />Saved<\/a>/);
  assert.match(panel(t), /href="\/v2\/products"/);
  const html = panel(t, {number: 2, next: () => {}, previous: () => {}});
  assert.match(html, /Previous page.*Page 2.*Next page/);
  assert.doesNotMatch(html, /Browse listings/);
});

test('uncertain removal presents a read check instead of the original action', t => {
  const { panel } = setup('et');
  const html = panel(t, {message: 'removeError', items: [item]});
  assert.match(html, /role="alert".*Kontrolli nimekirja/);
  assert.doesNotMatch(html, /Eemalda „|Car &amp; trailer/);
});
