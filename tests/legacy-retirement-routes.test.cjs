'use strict';
// Actual route modules/Next redirect errors and React SSR with synthetic account
// state. No provider, database, Storage, or browser publication is contacted.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {loader, language, root} = require('./helpers/jobs-public-loader.cjs');
const {React, ReactDOM, renderToStaticMarkup} = require('./publication-followup-v1/client-render-runtime.cjs');
// Keep Next client contexts on the same React instance as the SSR renderer,
// including when a combined server catalogue uses --conditions=react-server.
const Module = require('node:module'), originalLoad = Module._load;
let AppRouterContext, SearchParamsContext, PathnameContext;
Module._load = function(spec, parent, ...args) {
  return spec === 'react' ? React : spec === 'react-dom' ? ReactDOM : originalLoad.call(this, spec, parent, ...args);
};
try {
  ({AppRouterContext} = require('next/dist/shared/lib/app-router-context.shared-runtime'));
  ({SearchParamsContext, PathnameContext} = require('next/dist/shared/lib/hooks-client-context.shared-runtime'));
  require('next/navigation');
} finally {Module._load = originalLoad;}
const routeLoad = loader();
const dynamic = [
  ['app/listing/[id]/page.tsx', 'id', '/v2/listing/42'],
  ['app/messages/[conversationId]/page.tsx', 'conversationId', '/v2/messages/42'],
  ['app/store/[slug]/page.tsx', 'slug', '/v2/profile/42'],
];
const redirects = [
  ['app/feed/page.tsx', '/v2'],
  ['app/messages/page.tsx', '/v2/messages'], ['app/my-page/page.tsx', '/v2/my-area'],
  ['app/sell/page.tsx', '/v2/sell'], ['app/profile/page.tsx', '/v2/my-area/profile'],
];
const adminPages = [
  'app/admin/page.tsx', 'app/admin/reports/page.tsx', 'app/admin/ai-corrections/page.tsx',
  'app/admin/identities/page.tsx', 'app/admin/identities/[identityId]/page.tsx',
];
const redirectTo = target => error => error.digest === `NEXT_REDIRECT;replace;${target};307;`;
const isNotFound = error => error.digest === 'NEXT_HTTP_ERROR_FALLBACK;404';

for (const [file, target] of redirects) test(`retired entry ${file} redirects without mounting legacy code`, () => {
  assert.throws(() => routeLoad(file).default(), redirectTo(target));
});
test('root entry awaits search parameters and opens current discovery without loading a legacy client', async () => {
  const entryLoad = loader(), Page = entryLoad('app/page.tsx').default;
  await assert.rejects(Page({searchParams: Promise.resolve({})}), redirectTo('/v2/products'));
  await assert.rejects(Page({searchParams: Promise.resolve({tab: 'services', country: 'EE', q: 'Türi'})}),
    redirectTo('/v2/services?country=EE&q=T%C3%BCri'));
  assert.deepEqual(new Set(entryLoad.inputs.keys()), new Set([
    'app/page.tsx', 'src/shared/discovery/discoveryEntry.ts', 'src/shared/discovery/discoveryLocation.ts',
    'src/entities/location/model/countries.ts', 'src/entities/location/model/countries.generated.ts',
    'src/entities/location/model/location.ts',
  ]));
});
for (const [file, key, target] of dynamic) test(`retired detail ${file} only transfers its validated identifier`, async () => {
  await assert.rejects(routeLoad(file).default({params: Promise.resolve({[key]: '42'}),
    searchParams: Promise.resolve({next: 'https://foreign.invalid', publish: 'yes'})}), redirectTo(target));
  for (const bad of ['', '..', '../auth', '//foreign.invalid', 'x\\y', 'x%2fy', 'x?next=/admin', 'x#fragment', '\u0000']) {
    await assert.rejects(routeLoad(file).default({params: Promise.resolve({[key]: bad})}), isNotFound, bad);
  }
});
for (const file of adminPages) test(`retired administration ${file} is unavailable`, () => {
  assert.throws(() => routeLoad(file).default(), isNotFound);
});
test('all old pages are explicitly retired except the shared authentication page', () => {
  const expected = new Set([...redirects, ...dynamic].map(([file]) => file).concat(adminPages, 'app/auth/page.tsx', 'app/page.tsx'));
  function pages(directory) {
    return fs.readdirSync(directory, {withFileTypes: true}).flatMap(entry => {
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) return entry.name === 'v2' ? [] : pages(file);
      return entry.name === 'page.tsx' ? [path.relative(root, file).split(path.sep).join('/')] : [];
    });
  }
  assert.deepEqual(new Set(pages(path.join(root, 'app'))), expected);
  for (const file of expected) {
    if (file === 'app/auth/page.tsx') continue;
    assert.doesNotMatch(fs.readFileSync(path.join(root, file), 'utf8'), /use client|supabase|useAuth|\.upload\(|\.insert\(/);
  }
  assert.ok([...routeLoad.inputs.keys()].every(file => expected.has(file) ||
    file === 'src/features/v2-shell/model/retiredV1Route.ts'));
});
test('retired detail identifiers cannot change host, route, or parse as a different bigint', () => {
  const {retiredV1DetailHref} = routeLoad('src/features/v2-shell/model/retiredV1Route.ts');
  for (const kind of ['listing', 'message']) {
    assert.equal(retiredV1DetailHref(kind, '9223372036854775807'), `/v2/${kind === 'listing' ? 'listing' : 'messages'}/9223372036854775807`);
    for (const bad of [0, null, '0', '-1', '+1', '01', '1e2', '1.0', '9223372036854775808', '9'.repeat(30)])
      assert.equal(retiredV1DetailHref(kind, bad), null, String(bad));
  }
  assert.equal(retiredV1DetailHref('profile', 'Türi-tall'), '/v2/profile/T%C3%BCri-tall');
  assert.equal(retiredV1DetailHref('profile', '\ud800'), null);
  assert.equal(retiredV1DetailHref('profile', 'a'.repeat(201)), null);
});
test('built legacy store routes accept one encoded Unicode segment without double encoding', async () => {
  const route = routeLoad('app/store/[slug]/page.tsx').default;
  for (const slug of ['Türi-tall', 'T%C3%BCri-tall']) {
    await assert.rejects(route({params: Promise.resolve({slug})}), redirectTo('/v2/profile/T%C3%BCri-tall'));
  }
});
test('legacy store routes reject encoded and double-encoded route separators', async () => {
  const route = routeLoad('app/store/[slug]/page.tsx').default;
  for (const slug of ['%2e%2e', 'a%2fb', 'a%5cb', 'a%3fb', 'a%23b', '%00', '%0a',
    'a%252fb', 'a%255cb', '%252e%252e', '%C3', '%zz', 'a'.repeat(1801)]) {
    await assert.rejects(route({params: Promise.resolve({slug})}), isNotFound, slug);
  }
});
const {v2PostLoginHref} = loader()('src/features/v2-shell/model/navigationContext.ts');
test('sign-in accepts V2 destinations and falls back safely for V1 or foreign return URLs', () => {
  for (const value of [undefined, null, '', '/', '/my-page', '/sell', '/messages/42', '/admin', '/auth',
    'https://foreign.invalid/v2', '//foreign.invalid/v2', '/\\foreign.invalid/v2', '/v20',
    '/v2/../../admin', '/v2/%2e%2e/admin', '/v2%2fmessages', '/v2/a%5cb', '/v2/a\u000a'])
    assert.equal(v2PostLoginHref(value), '/v2/my-area', String(value));
  for (const value of ['/v2', '/v2/my-area', '/v2/messages/42', '/v2/products?q=T%C3%BCri#listings'])
    assert.equal(v2PostLoginHref(value), value);
});
function context(element, pathname = '/auth', query = '') {
  const router = {push() {}, replace() {}, refresh() {}, back() {}, forward() {}, prefetch() {}};
  return React.createElement(AppRouterContext.Provider, {value: router},
    React.createElement(PathnameContext.Provider, {value: pathname},
      React.createElement(SearchParamsContext.Provider, {value: new URLSearchParams(query)}, element)));
}
const textLanguage = {...language('et'), __esModule: true, default: ({children}) => children};
const headerLoad = loader({
  'src/shared/i18n/V2LanguageProvider.tsx': textLanguage,
  'components/v2/layout/V2Header.tsx': {__esModule: true, default: ({authReturnHref}) =>
    React.createElement('header', {'data-v2-header': true, 'data-return': authReturnHref})},
});
test('shared authentication uses the V2 header, even without a V2 flag or next parameter', () => {
  const HeaderGate = headerLoad('app/components/site-header-gate.tsx').default;
  for (const [query, expected] of [['', '/v2/my-area'], ['next=%2Fmessages%2F42', '/v2/my-area'], ['next=%2Fv2%2Fmessages%2F42', '/v2/messages/42']]) {
    const html = renderToStaticMarkup(context(React.createElement(HeaderGate), '/auth', query));
    assert.ok(html.includes('data-v2-header="true"'));
    assert.ok(html.includes(`data-return="${expected}"`));
  }
  for (const pathname of ['/', '/sell', '/messages/42', '/admin', '/v2', '/v2/messages'])
    assert.equal(renderToStaticMarkup(context(React.createElement(HeaderGate), pathname)), '');
  assert.ok(!headerLoad.inputs.has('app/components/site-header.tsx'));
});
test('sign-in browse link cannot route back to a retired interface', () => {
  const auth = loader({'lib/supabase.ts': {supabase: {auth: {}}}})('app/auth/page.tsx').default;
  for (const query of ['', 'next=%2Fmy-page', 'next=https%3A%2F%2Fforeign.invalid', 'next=%2Fv2%2Fmy-area']) {
    const html = renderToStaticMarkup(context(React.createElement(auth), '/auth', query));
    assert.ok(html.includes('href="/v2"'));
    assert.doesNotMatch(html, /href="\/(?:my-page|messages|sell|admin|profile)(?:["/])/);
  }
});
for (const integrated of [false, true]) test(`V2 mobile and account navigation stays V2 with integration=${integrated}`, () => {
  const moduleLoad = loader({
    'src/shared/i18n/V2LanguageProvider.tsx': textLanguage,
    'src/shared/config/v2Integration.ts': {v2IntegrationEnabled: () => integrated},
    'lib/useAuth.ts': {useAuth: () => ({user: {id: 'synthetic'}, loading: false, error: null})},
    'src/shared/supabase/browserClient.ts': {supabaseBrowserClient: {auth: {}}},
    'src/features/v2-shell/components/V2IdentityBadge.tsx': {__esModule: true, default: () => null},
  });
  const Mobile = moduleLoad('src/features/v2-shell/components/V2MobileNavigation.tsx').default;
  for (const [pathname, destination] of [['/v2/products', '/v2/sell'], ['/v2/jobs', '/v2/my-area/jobs/new'], ['/v2/services', '/v2/services/new']]) {
    const html = renderToStaticMarkup(React.createElement(Mobile, {pathname}));
    assert.ok(html.includes(`href="${destination}"`));
    assert.ok(html.includes('href="/v2/messages"'));
    assert.doesNotMatch(html, /href="\/(?:sell|messages)(?:["/])/);
  }
  const Account = moduleLoad('src/features/v2-shell/components/V2AccountActions.tsx').default;
  const html = renderToStaticMarkup(context(React.createElement(Account), '/v2/products'));
  assert.ok(html.includes('href="/v2/messages"'));
  assert.doesNotMatch(html, /href="\/messages"/);
});

for (const integrated of [false, true]) test(`My Area stays inside V2 with integration=${integrated}`, () => {
  const empty = {__esModule: true, default: () => null};
  const moduleLoad = loader({
    'src/shared/i18n/V2LanguageProvider.tsx': textLanguage,
    'src/shared/config/v2Integration.ts': {v2IntegrationEnabled: () => integrated},
    'src/features/energy-wallet/model/useEnergySummary.ts': {useEnergySummary: () => ({wallet: null, loading: false, error: null})},
    'src/features/my-area/model/useMyAreaIdentity.ts': {useMyAreaIdentity: () => ({identity: null, actor: null, loading: false, anonymous: false, error: null})},
    'src/features/my-area/components/MyAreaListingsSection.tsx': empty,
    'src/features/service-editor/components/MyAreaServicesSection.tsx': empty,
    'src/features/product-showcase-management/components/ProductShowcaseManagementCard.tsx': empty,
    'src/features/store-category-management/components/StoreCategoryManagementCard.tsx': empty,
    'src/features/store-category-management/components/ManagedStoreCategorySection.tsx': empty,
    'src/features/viewer-provider-controls/components/ProviderManagementSection.tsx': empty,
    'src/features/jobs/components/MyJobsSection.tsx': empty,
  });
  const Page = moduleLoad('components/v2/my-area/V2MyAreaPage.tsx').default;
  const html = renderToStaticMarkup(React.createElement(Page));
  assert.ok(html.includes('href="/v2/messages"'));
  assert.doesNotMatch(html, /href="\/(?:messages|sell|my-page)(?:["/])/);
});
