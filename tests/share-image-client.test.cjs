'use strict';
// Exercise the real TypeScript helpers and server-rendered controls with synthetic public inputs.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const sharp = require('sharp');
const { loader, language, J, origin } = require('./helpers/jobs-public-loader.cjs');
const { React, renderToStaticMarkup } = require('./publication-followup-v1/client-render-runtime.cjs');

const load = loader();
const { publicShopUrl, publicShareUrl, shareImagePath } = load('src/shared/sharing/shareImageLink.ts');
const { shareOfferLink } = load('src/shared/sharing/shareOffer.ts');
const { readShareImage } = load('src/shared/sharing/readShareImage.ts');
const all = [['listing', '9007199254740993'], ['horse', J], ['job', J], ['service', J], ['shop', 'Arvo-1.Pood']];
const valid = { kind: 'shop', id: 'my-shop', title: 'My Shop' };
const png = bytes => new Response(bytes, { headers: { 'content-type': 'image/png' } });
const fresh = () => new AbortController().signal;

test('all share image paths are local and canonical links preserve the public destination', () => {
  for (const [kind, id] of all) {
    assert.equal(shareImagePath(kind, id), '/api/v2/share-image/' + kind + '/' + id);
    const route = kind === 'horse' ? 'horse-offer' : kind === 'shop' ? 'profile' : kind;
    assert.equal(publicShareUrl(kind, id), origin + '/v2/' + route + '/' + id + (kind === 'shop' ? '#store' : ''));
  }
  assert.equal(shareImagePath('listing', '-9223372036854775808'), '/api/v2/share-image/listing/-9223372036854775808');
  assert.equal(publicShopUrl('_' + 'a'.repeat(127)), origin + '/v2/profile/_' + 'a'.repeat(127) + '#store');
});

test('rejects invalid shop slugs, injected IDs and unsupported kinds before transport', async () => {
  for (const slug of [null, 27, '', '.', '..', '.hidden', 'a'.repeat(129), 'one/two', '//example.org', 'a?x',
    'a#store', 'a%2fb', 'a b', 'a\\b', 'a\n', 'x\u0000', 'x\u202e']) {
    assert.equal(publicShopUrl(slug), null);
    assert.equal(shareImagePath('shop', slug), null);
  }
  let calls = 0;
  for (const [kind, id] of [...all.map(([k, v]) => [k, v + '?next=private']), ['profile', 'shop'], ['listing', '01']]) {
    assert.equal(shareImagePath(kind, id), null);
    await assert.rejects(readShareImage(kind, id, fresh(), async () => { calls++; }));
  }
  assert.equal(calls, 0);
});

test('public shop link sharing has the same cancellation, clipboard and manual fallback as offers', async () => {
  const url = origin + '/v2/profile/my-shop#store';
  let copied = '';
  const copy = async link => { copied = link; };
  assert.equal(await shareOfferLink(valid, { share: async payload => {
    assert.deepEqual(payload, { title: valid.title, url });
    throw new DOMException('cancelled', 'AbortError');
  }, copy }), 'cancelled');
  assert.equal(copied, '');
  assert.equal(await shareOfferLink(valid, { copy }), 'copied');
  assert.equal(copied, url);
  assert.equal(await shareOfferLink(valid, {}), 'manual');
  await assert.rejects(shareOfferLink({ ...valid, id: 'wrong#store' }, { copy }));
});

test('explicit copy bypasses native sharing and writes only the canonical URL during the gesture', async () => {
  for (const [kind, id] of all) {
    const calls = [];
    const input = {kind, id, title: 'Private draft text must not be copied'};
    const transport = {
      share: async () => { calls.push('share'); },
      copy: async url => { calls.push(url); },
    };
    const result = shareOfferLink(input, transport, 'copy');
    assert.deepEqual(calls, [publicShareUrl(kind, id)]);
    assert.equal(await result, 'copied');
    assert.equal(await shareOfferLink(input, {share: transport.share}, 'copy'), 'manual');
    assert.equal(await shareOfferLink(input, {...transport, copy() { throw new Error('denied'); }}, 'copy'), 'manual');
    await assert.rejects(shareOfferLink({...input, id: id + '?secret=1'}, transport, 'copy'));
    assert.deepEqual(calls, [publicShareUrl(kind, id)]);
  }
});

test('server renders a translated share action before browser capabilities are known, with no photo actions or invalid IDs', () => {
  for (const lang of ['en', 'et']) {
    const ui = loader({ 'src/shared/i18n/V2LanguageProvider.tsx': language(lang) });
    const Control = ui('src/shared/sharing/ShareOfferButton.tsx').default;
    const render = input => renderToStaticMarkup(React.createElement(Control, input));
    for (const [kind, id] of all) {
      const html = render({ kind, id, title: 'Public' });
      const action = kind === 'shop' ? (lang === 'et' ? 'Jaga poodi' : 'Share shop') : (lang === 'et' ? 'Jaga' : 'Share');
      assert.equal((html.match(/<button\b/g) || []).length, 1);
      assert.ok(html.includes('>' + action + '</button>'));
      assert.doesNotMatch(html, /Jagamispilt|Share image|aria-expanded|<img|<a |blob:|share-image\//);
      assert.equal(render({ kind, id: id + '/private', title: 'Private' }), '');
    }
    assert.match(render(valid), lang === 'et' ? /Jaga poodi/ : /Share shop/);
  }
});

test('shop action requires visible results in the current public shop', () => {
  const view = { loading: false, results: { page: { totalCount: '1' } }, selectedCategoryId: null,
    categories: { categories: [] }, visibleItems: [{ id: '42', contentType: 'listing' }], items: [{}] };
  const page = loader({
    'src/shared/i18n/V2LanguageProvider.tsx': language('et'),
    'src/features/public-profile/model/usePublicProfileListingView.ts': {
      PROFILE_LISTING_PREVIEW_SIZE: 4, usePublicProfileListingView: () => view,
    },
    'src/features/public-profile/components/PublicProfileListingCard.tsx': { default: () => null, __esModule: true },
    'src/features/public-profile/components/PublicProfileStoreCategoryFilter.tsx': { default: () => null, __esModule: true },
  })('src/features/public-profile/components/PublicProfileListingsSection.tsx').default;
  const render = (slug = valid.id) => renderToStaticMarkup(React.createElement(page, {
    profile: { displayName: 'Shop', slug, identityId: J }, showAll: false, onShowAllChange() {},
  }));
  assert.match(render(), /Jaga poodi/);
  assert.doesNotMatch(render('private?key=secret'), /Jaga poodi/);
  view.loading = true;
  assert.doesNotMatch(render(), /Jaga poodi/);
  view.loading = false;
  view.results.error = true;
  assert.doesNotMatch(render(), /Jaga poodi/);
  view.results.error = false;
  view.visibleItems = [];
  view.results.page.totalCount = '0';
  assert.equal(render(), '');
});

test('download uses the requested public path and returns exactly the PNG bytes', async () => {
  const bytes = await sharp({ create: { width: 1200, height: 630, channels: 3, background: '#ffcb52' } }).png().toBuffer();
  const signal = fresh();
  const result = await readShareImage('shop', 'my-shop', signal, async (path, init) => {
    assert.equal(path, '/api/v2/share-image/shop/my-shop');
    assert.equal(init.signal, signal);
    assert.deepEqual(init.headers, { Accept: 'image/png' });
    assert.equal(init.mode, 'same-origin');
    assert.equal(init.cache, 'no-store');
    assert.equal(init.redirect, 'error');
    assert.equal(init.referrerPolicy, 'no-referrer');
    return png(bytes);
  });
  assert.equal(result.type, 'image/png');
  assert.deepEqual(Buffer.from(await result.arrayBuffer()), bytes);
});

test('an error response, login page, malformed bytes or unexpected dimensions cannot supply a preview', async () => {
  const small = await sharp({ create: { width: 200, height: 105, channels: 3, background: '#111111' } }).png().toBuffer();
  for (const response of [new Response(null, { status: 404 }), new Response('<html>login</html>'),
    new Response(small, { status: 403, headers: { 'content-type': 'image/png' } }),
    png(new Uint8Array(0)), png('not an image'), png(new Uint8Array(24)), png(small)]) {
    await assert.rejects(readShareImage('service', J, fresh(), async () => response));
  }
});

test('download enforces its byte limit on both declared and streamed length, and honours cancellation', async () => {
  const max = 4 * 1024 * 1024;
  const tooLarge = png('small');
  tooLarge.headers.set('content-length', String(max + 1));
  for (const response of [tooLarge, png(new Uint8Array(max + 1))]) {
    await assert.rejects(readShareImage('job', J, fresh(), async () => response), /share_image_unavailable/);
    assert.equal(response.body.locked, false);
  }
  const controller = new AbortController();
  await assert.rejects(readShareImage('job', J, controller.signal, async () => {
    controller.abort();
    return png(new Uint8Array(24));
  }), /share_image_unavailable/);
});

test('after feature detection a browser gets exactly one native share OR copy action', t => {
  let supported = true;
  t.mock.method(React, 'useSyncExternalStore', () => supported);
  for (const lang of ['en', 'et']) {
    const ui = loader({ 'src/shared/i18n/V2LanguageProvider.tsx': language(lang) });
    const Control = ui('src/shared/sharing/ShareOfferButton.tsx').default;
    for (const [kind, id] of all) for (supported of [true, false]) {
      const native = kind === 'shop' ? ['Share shop', 'Jaga poodi'] : ['Share', 'Jaga'];
      const label = (supported ? native : ['Copy link', 'Kopeeri link'])[lang === 'et' ? 1 : 0];
      const html = renderToStaticMarkup(React.createElement(Control, {kind, id, title: 'Public'}));
      assert.equal((html.match(/<button\b/g) || []).length, 1);
      assert.ok(html.includes('>' + label + '</button>'));
    }
  }
});
