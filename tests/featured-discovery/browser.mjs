// Featured discovery interaction and layout checks against actual source and candidate production CSS.
// Requires candidate production CSS; no account or hosted service is accessed.
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {mkdir, readFile, writeFile, stat, readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {productionCssModule, featuredRailLocals} from '../helpers/production-css-module.mjs';

const require = createRequire(import.meta.url), root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const output = path.resolve(process.env.SELQIRO_FEATURED_DISCOVERY_OUTPUT || path.join(root, '../checks/featured-discovery-browser'));
const cssRoot = path.resolve(process.env.SELQIRO_FEATURED_DISCOVERY_CSS_ROOT || root);
assert.ok(!output.startsWith(path.join(root, '.next') + path.sep), 'Keep browser proof outside the application build.');
await mkdir(output, {recursive: true});
const fixture = path.join(root, 'tests/direct-discovery/fixture.jsx'), loader = path.join(output, 'typescript-loader.cjs');
await writeFile(loader, 'const ts=require(' + JSON.stringify(require.resolve('typescript')) + ');module.exports=function(source){return ts.transpileModule(source,{fileName:this.resourcePath,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;};');
const fromFixture = ' from ' + JSON.stringify(fixture) + ';';
// Match the exact CSS-module classes emitted by this candidate, without a style shim.
const builtHtml = await readFile(path.join(cssRoot, '.next/server/app/v2/products.html'), 'utf8');
const headerClass = builtHtml.match(/<header\b[^>]*data-v2-header="true"[^>]*class="([^"]+)"/)?.[1];
const surfaceClass = builtHtml.match(/<div\b[^>]*data-v2-header-surface="true"[^>]*class="([^"]+)"/)?.[1];
assert.match(headerClass || '', /^[\w-]+_header$/); assert.match(surfaceClass || '', /^[\w-]+_surface$/);
const headerClasses = {header: headerClass, surface: surfaceClass};
const featuredClasses = await productionCssModule(cssRoot, 'featuredOfferRail', featuredRailLocals);
const mockSources = {
  'next/navigation': 'export {useFixtureSearchParams as useSearchParams,useFixturePathname as usePathname,useFixtureRouter as useRouter}' + fromFixture,
  'next/link': 'export {FixtureLink as default}' + fromFixture,
  'src/shared/i18n/V2LanguageProvider.tsx': 'export {useFixtureLanguage as useV2Language,useFixtureTranslation as useV2Translation}' + fromFixture,
  'src/features/v2-shell/components/V2AccountActions.tsx': 'export {FixtureAccountActions as default}' + fromFixture,
  'src/shared/provider-controls/useViewerReadScope.ts': 'export {useFixtureViewerReadScope as useViewerReadScope}' + fromFixture,
  'src/shared/supabase/browserClient.ts': 'import {fixture}' + fromFixture + 'export const supabaseBrowserClient=new Proxy({}, {get:(_target,key)=>fixture.supabase[key]});',
  'lib/supabase.ts': 'import {fixture}' + fromFixture + 'export const supabase=new Proxy({}, {get:(_target,key)=>fixture.supabase[key]});',
  'src/features/v2-shell/components/header.module.css': 'export default ' + JSON.stringify(headerClasses) + ';',
  'src/shared/discovery/featuredOfferRail.module.css': 'export default ' + JSON.stringify(featuredClasses) + ';',
};
const mocks = new Map();
for (const [index, [name, content]] of Object.entries(mockSources).entries()) {
  const file = path.join(output, 'mock-' + index + '.jsx'); await writeFile(file, content); mocks.set(name, file);
}
const webpack = require('next/dist/compiled/webpack/webpack').webpack;
const compiler = webpack({mode: 'development', devtool: false, target: 'web', context: root, entry: fixture,
  output: {path: output, filename: 'app.js'}, optimization: {minimize: false},
  resolve: {alias: {'@': root}, extensions: ['.tsx', '.ts', '.jsx', '.js'], modules: [path.join(root, 'node_modules'), 'node_modules']},
  module: {rules: [{test: /\.(?:tsx?|jsx)$/, exclude: /node_modules/, use: [{loader}]}]},
  plugins: [new webpack.NormalModuleReplacementPlugin(/.*/, resource => {
    if (mocks.has(resource.request)) {resource.request = mocks.get(resource.request); return;}
    const candidate = resource.request.startsWith('@/') ? path.join(root, resource.request.slice(2))
      : resource.request.startsWith('.') ? path.resolve(resource.context, resource.request) : resource.request;
    for (const suffix of ['', '.ts', '.tsx']) {
      const relative = path.relative(root, candidate + suffix).split(path.sep).join('/');
      if (mocks.has(relative)) {resource.request = mocks.get(relative); return;}
    }
  })],
});
const stats = await new Promise((resolve, reject) => compiler.run((error, result) => error ? reject(error) : resolve(result)));
await new Promise((resolve, reject) => compiler.close(error => error ? reject(error) : resolve()));
if (stats.hasErrors()) throw Error(stats.toString({all: false, errors: true}));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const proof = {format: 'selqiro-featured-discovery-browser-v1', started_at: new Date().toISOString(),
  mode: process.env.SELQIRO_FEATURED_PROOF_MODE || 'iteration', boundary: 'Actual products/services/jobs routes, shell, featured rail/grid, navigation return helpers, detail Back controls, discovery hooks and response parsers, compact/ordinary cards, impression observer, identity boundary and provider event protocol in React StrictMode/Chromium with candidate production CSS. Next router/link, account actor/UI and locale are controlled; featured/ordinary/category/location transport responses are synthetic. Detail bodies are placeholders. Synthetic fixtures do not enforce database eligibility, privacy or ranking and do not verify hosted services, authentication, billing, production deployment or real Next history integration.',
  mocks: Object.keys(mockSources), production_header_module: {classes: headerClasses, rendered_html_sha256: sha(builtHtml)}, production_featured_module: {classes: featuredClasses},
  impression_geometry: 'IntersectionObserver measures clipped geometric visibility; opening the filter dialog explicitly disables dwell. Overlapping fixed header/mobile-navigation pixels are not subtracted. These checks do not establish human attention or billable monetary amounts.',
  inputs: [], css: [], cases: [], failures: [], screenshots: [], page_errors: [], blocked_requests: []};
const dependencies = new Set([...stats.compilation.fileDependencies, fileURLToPath(import.meta.url), path.join(root, 'app/globals.css'),
  path.join(root, 'src/features/v2-shell/components/header.module.css'), path.join(root, 'src/shared/discovery/featuredOfferRail.module.css'),
  path.join(root, 'tests/helpers/production-css-module.mjs')]);
for (const file of [...dependencies].sort()) {
  if (file.startsWith(root + path.sep) && !file.includes(path.sep + 'node_modules' + path.sep) && (await stat(file)).isFile())
    proof.inputs.push({path: path.relative(root, file), sha256: sha(await readFile(file))});
}
for (const file of ['src/features/public-listing-search/components/ListingSearchPage.tsx',
  'src/shared/discovery/LocationResults.tsx', 'src/shared/discovery/DiscoveryFilterSheet.tsx',
  'src/shared/discovery/DiscoverySearchBar.tsx', 'src/shared/discovery/DiscoveryLocationSummary.tsx', 'src/features/public-listing-search/components/SearchResultCard.tsx',
  'src/shared/discovery/locationSearchClient.ts', 'src/shared/discovery/locationSearchResponse.ts',
  'src/shared/discovery/FeaturedOfferRail.tsx', 'src/shared/discovery/FeaturedDiscovery.tsx',
  'src/shared/discovery/featuredDiscoveryReturn.ts', 'src/shared/discovery/useFeaturedPosition.ts',
  'src/shared/discovery/useFeaturedImpressions.ts', 'src/shared/discovery/useFeaturedReadScope.ts',
  'src/features/v2-shell/model/identityEvents.ts'])
  assert.ok(proof.inputs.some(input => input.path === file), 'Actual source must be bundled: ' + file);
async function cssFiles(directory) {
  return (await Promise.all((await readdir(directory, {withFileTypes: true})).map(entry => entry.isDirectory()
    ? cssFiles(path.join(directory, entry.name)) : entry.name.endsWith('.css') ? [path.join(directory, entry.name)] : []))).flat();
}
const cssPaths = (await cssFiles(path.join(cssRoot, '.next/static'))).sort();
assert.ok(cssPaths.length, 'Build the candidate before testing: production CSS is required.');
const cssParts = await Promise.all(cssPaths.map(file => readFile(file)));
proof.css = cssPaths.map((file, index) => ({path: path.relative(cssRoot, file), sha256: sha(cssParts[index])}));
proof.build_id = (await readFile(path.join(cssRoot, '.next/BUILD_ID'), 'utf8')).trim();
const js = await readFile(path.join(output, 'app.js')), css = Buffer.concat(cssParts); proof.bundle_sha256 = sha(js);
for (const name of Object.values(headerClasses)) assert.ok(css.includes(Buffer.from('.' + name)), 'Production CSS contains the bound header module: ' + name);
const html = '<!doctype html><html lang="et"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/app.css"></head><body><div id="root"></div><script src="/app.js"></script></body></html>';
const server = createServer(async (request, response) => {
  const url = new URL(request.url, 'http://localhost');
  if (url.pathname === '/app.js') {response.setHeader('content-type', 'application/javascript'); response.end(js);}
  else if (url.pathname === '/app.css') {response.setHeader('content-type', 'text/css'); response.end(css);}
  else if (url.pathname === '/fixture-setup') {response.setHeader('content-type', 'text/html'); response.end('<!doctype html><title>Fixture setup</title>');}
  else if (url.pathname.startsWith('/_next/static/')) {
    const file = path.resolve(cssRoot, '.next', url.pathname.slice('/_next/'.length));
    if (!file.startsWith(path.join(cssRoot, '.next/static') + path.sep)) {response.statusCode = 404; response.end(); return;}
    try {response.end(await readFile(file));} catch {response.statusCode = 404; response.end();}
  } else if (url.pathname === '/v2' || url.pathname.startsWith('/v2/')) {
    response.setHeader('content-type', 'text/html; charset=utf-8'); response.end(html);
  } else {response.statusCode = 404; response.end();}
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = 'http://127.0.0.1:' + server.address().port;
const moduleRoot = process.env.SELQIRO_BROWSER_MODULES || process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;
const {chromium} = moduleRoot ? require(path.join(moduleRoot, 'playwright')) : require('playwright');
let executablePath = process.env.SELQIRO_BROWSER_EXECUTABLE || undefined, launchArgs = ['--no-sandbox', '--disable-dev-shm-usage'];
if (process.env.SELQIRO_BROWSER_HELPER) {
  const imported = require(path.resolve(process.env.SELQIRO_BROWSER_HELPER)), helper = imported.default || imported;
  executablePath ||= await helper.executablePath(); launchArgs = helper.args;
}
let browser, page;
const paide = '98000000-0000-4000-8000-000000000001';
const tabs = ['products', 'services', 'jobs'], counts = {products: 3, services: 2, jobs: 2};
const scopeFor = tab => tab === 'products' ? 'marketplace' : tab;
const featuredRpc = 'search_public_featured_discovery_v1';
const cards = () => page.locator('[data-discovery-id]');
const rail = () => page.locator('[data-featured-rail]');
const featuredCards = () => page.locator('[data-featured-offer-id]');
const grid = () => page.locator('[data-featured-grid]');
const section = () => page.locator('[data-featured-section]');
const filters = () => page.locator('main').getByRole('button', {name: /^Filtrid/});
const dialog = () => page.locator('dialog[open]');
const read = () => page.evaluate(() => ({requests: window.__directDiscovery.requests, navigations: window.__directDiscovery.navigations,
  forbidden: window.__directDiscovery.forbidden, impressions: window.__directDiscovery.impressions}));
const featuredReads = state => state.requests.filter(row => row.name === featuredRpc);
const latestFeatured = async () => featuredReads(await read()).at(-1);
async function loaded(tab, count = 15, all = false) {
  await page.waitForURL(url => url.pathname === '/v2/' + tab);
  await page.waitForFunction(({organic, count}) => document.querySelectorAll('[data-discovery-id]').length === organic
    && document.querySelectorAll('[data-featured-offer-id]').length === count
    && ![...document.querySelectorAll('section')].some(node => node.getAttribute('aria-busy') === 'true'), {organic: all ? 0 : counts[tab], count});
}
async function ready(tab = 'products', search = '', scenario = {featuredCount: 35}) {
  await page.goto(origin + '/fixture-setup');
  await page.evaluate(value => {sessionStorage.clear(); localStorage.clear(); sessionStorage.setItem('direct-discovery-fixture', JSON.stringify(value));}, scenario);
  await page.goto(origin + '/v2/' + tab + (search ? '?' + search : ''));
  await page.locator('main h1').waitFor(); await page.waitForFunction(() => !!window.__directDiscovery);
}
function urlHas(expected, tab) {
  const url = new URL(page.url()); assert.equal(url.pathname, '/v2/' + tab);
  for (const [key, value] of Object.entries(expected))
    assert.deepEqual(url.searchParams.getAll(key), Array.isArray(value) ? value : value === null ? [] : [value], key);
  assert.ok(![...url.searchParams.keys()].some(key => /seed/i.test(key)), 'Visit seed stays out of the public URL.');
}
async function record(name, details = {}) {
  const state = await read(); assert.deepEqual(state.forbidden, []);
  proof.cases.push({name, ...details, requests: state.requests, navigations: state.navigations, impressions: state.impressions}); console.log('PASS ' + name);
}
async function screenshot(name, fullPage = false) {
  const file = path.join(output, name); await page.screenshot({path: file, fullPage, animations: 'disabled'});
  proof.screenshots.push({file: name, sha256: sha(await readFile(file))});
}
async function geometry() {
  return rail().evaluate(node => {
    const viewport = node.getBoundingClientRect(), boxes = [...node.children].map(card => {const box = card.getBoundingClientRect();
      return {id: card.dataset.featuredOfferId, left: box.left, right: box.right, top: box.top, bottom: box.bottom, width: box.width, height: box.height};});
    return {width: innerWidth, height: innerHeight, scrollWidth: document.documentElement.scrollWidth, scrollY,
      rail: {left: viewport.left, right: viewport.right, top: viewport.top, bottom: viewport.bottom, width: viewport.width,
        scrollLeft: node.scrollLeft, scrollWidth: node.scrollWidth, clientWidth: node.clientWidth}, boxes,
      complete: boxes.filter(box => box.left >= viewport.left - 1 && box.right <= viewport.right + 1).length,
      partial: boxes.filter(box => box.left < viewport.right && box.right > viewport.right + 2).length};
  });
}
async function alignRail() {
  await rail().evaluate(node => window.scrollTo({top: window.scrollY + node.getBoundingClientRect().top - 180, behavior: 'instant'}));
  await page.waitForTimeout(80);
}
async function scrollRailTo(value) {
  await rail().evaluate((node, left) => {node.scrollLeft = left;}, value); await page.waitForTimeout(60);
}
async function detailReady() {await page.locator('[data-fixture-detail]').waitFor();
  await page.getByText('Tagasi pakkumiste juurde', {exact: true}).waitFor();}
async function anchor() {
  return rail().evaluate(node => ({left: node.scrollLeft, scrollY,
    boxes: [...node.children].map(card => ({id: card.dataset.featuredOfferId, top: card.getBoundingClientRect().top}))}));
}
async function restored(tab, expected, targetId) {
  await loaded(tab); await page.waitForFunction(({left, top, targetId}) => {
    const rail = document.querySelector('[data-featured-rail]'), card = [...document.querySelectorAll('[data-featured-offer-id]')]
      .find(node => node.dataset.featuredOfferId === targetId);
    return rail && card && Math.abs(rail.scrollLeft - left) <= 2 && Math.abs(card.getBoundingClientRect().top - top) <= 4;
  }, {left: expected.left, top: expected.boxes.find(value => value.id === targetId).top, targetId});
  await page.waitForTimeout(400); assert.equal(await page.evaluate(() => history.scrollRestoration), 'auto');
}
try {
  browser = await chromium.launch({headless: true, executablePath, args: launchArgs}); proof.browser = browser.version();
  page = await browser.newPage({viewport: {width: 1280, height: 1000}, colorScheme: 'light'}); page.setDefaultTimeout(12000);
  page.on('pageerror', error => proof.page_errors.push(error.message));
  await page.route('**/*', route => {
    const url = new URL(route.request().url()); if (url.origin === origin) return route.continue();
    proof.blocked_requests.push(route.request().url()); return route.abort();
  });

  for (const width of [320, 390, 1280, 1600]) {
    await page.setViewportSize({width, height: width < 768 ? 844 : 1000});
    for (const tab of tabs) {
      await ready(tab); await loaded(tab);
      const initial = await geometry();
      assert.equal(initial.scrollWidth, width, 'Only the featured rail scrolls horizontally.');
      assert.ok(initial.rail.left >= 0 && initial.rail.right <= width);
      assert.equal(initial.boxes.length, 15, 'The preview is bounded to 15 selected offers.');
      assert.ok(initial.rail.scrollWidth > initial.rail.clientWidth);
      assert.equal(initial.partial, 1, 'The next card edge advertises native horizontal scrolling.');
      if (width < 768) {
        assert.equal(initial.complete, 1); assert.ok(initial.boxes[0].height <= 330, 'Featured cards stay compact on phones.');
        assert.equal(await section().getByRole('button', {name: 'Järgmised esiletõstetud pakkumised'}).isVisible(), false);
      } else {
        assert.ok(initial.complete >= 3 && initial.complete <= 4, 'Desktop shows three or four complete cards and the next edge.');
        const previous = section().getByRole('button', {name: 'Eelmised esiletõstetud pakkumised'}), next = section().getByRole('button', {name: 'Järgmised esiletõstetud pakkumised'});
        assert.equal(await previous.isDisabled(), true); assert.equal(await next.isEnabled(), true);
        await next.click(); await page.waitForFunction(() => document.querySelector('[data-featured-rail]').scrollLeft > 100);
        await scrollRailTo(initial.rail.scrollWidth); await page.waitForFunction(() => document.querySelector('[aria-label="Järgmised esiletõstetud pakkumised"]').disabled);
        assert.equal(await previous.isEnabled(), true);
        await page.emulateMedia({reducedMotion: 'reduce'}); await previous.click(); await page.waitForTimeout(40);
        assert.ok((await geometry()).rail.scrollLeft < initial.rail.scrollWidth - initial.rail.clientWidth - 10);
        await page.emulateMedia({reducedMotion: 'no-preference'}); await scrollRailTo(0);
      }
      assert.equal(await section().getByRole('link', {name: 'Vaata kõiki (35)', exact: true}).isVisible(), true);
      await alignRail(); await scrollRailTo(0);
      let before = await geometry();
      await page.mouse.move((before.rail.left + before.rail.right) / 2, before.rail.top + 40);
      await page.mouse.wheel(230, 0); await page.waitForFunction(() => document.querySelector('[data-featured-rail]').scrollLeft > 20);
      let after = await geometry(); assert.ok(Math.abs(after.scrollY - before.scrollY) <= 2, 'Native horizontal delta does not move the document vertically.');
      const left = after.rail.scrollLeft;
      // Short job pages can fit entirely at desktop height. Give the document
      // a real scroll range and start at its top before testing wheel ownership.
      const originalViewport = page.viewportSize();
      if (await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 100))
        await page.setViewportSize({...originalViewport, height: 700});
      await page.evaluate(() => window.scrollTo(0, 0)); before = await geometry();
      await page.mouse.move((before.rail.left + before.rail.right) / 2, before.rail.top + 40);
      await page.mouse.wheel(0, 220); await page.waitForFunction(() => window.scrollY > 20);
      after = await geometry(); assert.ok(Math.abs(after.rail.scrollLeft - left) <= 2, 'Vertical wheel remains ordinary page scrolling.');
      await page.setViewportSize(originalViewport);
      await alignRail(); await scrollRailTo(0);
      await featuredCards().nth(10).locator('a[href]').first().focus();
      const focused = await geometry(), target = focused.boxes[10];
      assert.ok(target.left >= focused.rail.left - 2 && target.right <= focused.rail.right + 2, 'Keyboard focus exposes an off-screen offer.');
      assert.equal(focused.scrollWidth, width);
      const stable = focused.rail.scrollLeft; await page.waitForTimeout(1100);
      assert.ok(Math.abs((await geometry()).rail.scrollLeft - stable) <= 2, 'There is no automatic card rotation.');
      await scrollRailTo(0); await page.evaluate(() => window.scrollTo(0, 0));
      if (width === 390 || width === 1280) await screenshot('featured-' + tab + '-' + width + '.png');
      await record(tab + ' ' + width + 'px: bounded native rail, next edge, optional arrows, keyboard reveal and unchanged vertical scrolling.', {initial});
    }
  }

  await page.setViewportSize({width: 1280, height: 1000});
  const filtersFor = {products: {q: 'jalgratas', condition: 'used'}, services: {q: 'remont', category: 'vehicle_machinery'},
    jobs: {q: 'insener', category: 'engineering', employment: 'employment'}};
  for (const tab of tabs) {
    const expected = {country: 'EE', center: paide, ...filtersFor[tab]}, query = new URLSearchParams(expected).toString();
    await ready(tab, query); await loaded(tab);
    const first = await featuredCards().evaluateAll(nodes => nodes.map(node => node.dataset.featuredOfferId)), seed = (await latestFeatured()).args.p_visit_seed;
    await section().getByRole('link', {name: 'Vaata kõiki (35)', exact: true}).click(); await loaded(tab, 30, true);
    urlHas({...expected, featured: 'all'}, tab); assert.equal((await latestFeatured()).args.p_visit_seed, seed);
    assert.deepEqual((await featuredCards().evaluateAll(nodes => nodes.map(node => node.dataset.featuredOfferId))).slice(0, 15), first);
    await grid().getByRole('button', {name: 'Näita rohkem', exact: true}).click(); await loaded(tab, 35, true);
    assert.equal(new Set(await featuredCards().evaluateAll(nodes => nodes.map(node => node.dataset.featuredOfferId))).size, 35);
    assert.equal((await latestFeatured()).args.p_cursor.offset, 30); assert.equal((await latestFeatured()).args.p_visit_seed, seed);
    await filters().click(); await dialog().getByRole('button', {name: 'Tühjenda filtrid', exact: true}).click(); await loaded(tab, 30, true);
    urlHas({country: 'EE', center: paide, featured: 'all', q: null, category: null, condition: null, employment: null}, tab);
    await dialog().getByRole('button', {name: 'Sulge filtrid', exact: true}).click();
    await grid().getByRole('link', {name: 'Tagasi pakkumiste juurde', exact: true}).click(); await loaded(tab);
    assert.equal((await latestFeatured()).args.p_visit_seed, seed); urlHas({featured: null, country: 'EE', center: paide}, tab);
    await record(tab + ': View all retains filters and seed without a seed URL; 30+5 pagination; clearing filters preserves all mode and confirmed location.');
  }

  for (const tab of tabs) {
    await ready(tab, '', {featuredCount: 35, featuredOrderStart: 3}); await loaded(tab);
    await page.waitForFunction(count => document.querySelectorAll('[data-discovery-id] [data-featured-badge]').length === count, counts[tab]);
    const selected = new Set(await featuredCards().evaluateAll(nodes => nodes.map(node => node.dataset.featuredOfferId)));
    const ordinary = await cards().evaluateAll(nodes => nodes.map(node => node.dataset.discoveryId));
    assert.ok(ordinary.every(id => !selected.has(id)), 'This fixture intentionally selects other offers for the preview.');
    await record(tab + ': active featured badges are independently resolved for ordinary offers outside the selected 15.');
  }

  for (const tab of tabs) {
    await ready(tab, '', {featuredCount: 35, featuredOrderStart: 0}); await loaded(tab); await alignRail(); await scrollRailTo(180);
    const target = featuredCards().nth(1), targetId = await target.getAttribute('data-featured-offer-id');
    assert.equal(await cards().filter({has: page.locator('[data-featured-badge]')}).count(), counts[tab]);
    const before = await anchor(); await target.locator('a[href]').first().click(); await detailReady();
    await page.getByText('Tagasi pakkumiste juurde', {exact: true}).click(); await restored(tab, before, targetId);
    const nav = (await read()).navigations.at(-1); assert.equal(nav.scroll, false);
    const second = await anchor(); await featuredCards().nth(1).locator('a[href]').first().click(); await detailReady();
    await page.goBack(); await restored(tab, second, targetId);
    await page.goForward(); await detailReady(); await page.goBack(); await restored(tab, second, targetId);
    await record(tab + ': actual detail Back and repeated native Back/Forward restore the featured duplicate, its horizontal position and exact vertical anchor.', {before, second, targetId});
  }

  // Resume only the bounded page that contained the selected all-mode offer.
  await ready('products', 'featured=all', {featuredCount: 35, featuredOrderStart: 0}); await loaded('products', 30, true);
  const allSeed = (await latestFeatured()).args.p_visit_seed;
  await grid().getByRole('button', {name: 'Näita rohkem', exact: true}).click(); await loaded('products', 35, true);
  const allTarget = featuredCards().nth(31), allTargetId = await allTarget.getAttribute('data-featured-offer-id');
  await allTarget.evaluate(node => window.scrollTo({top: window.scrollY + node.getBoundingClientRect().top - 180, behavior: 'instant'}));
  const allTop = await allTarget.evaluate(node => node.getBoundingClientRect().top);
  await allTarget.locator('a[href]').first().click(); await page.locator('[data-fixture-detail]').waitFor();
  await page.getByText('Tagasi esiletõstetud pakkumiste juurde', {exact: true}).click(); await loaded('products', 5, true);
  assert.equal((await latestFeatured()).args.p_cursor.offset, 30); assert.equal((await latestFeatured()).args.p_visit_seed, allSeed);
  await page.waitForFunction(({id, top}) => {const node = [...document.querySelectorAll('[data-featured-offer-id]')]
    .find(node => node.dataset.featuredOfferId === id); return node && Math.abs(node.getBoundingClientRect().top - top) <= 4;}, {id: allTargetId, top: allTop});
  await grid().getByRole('button', {name: 'Näita algusest', exact: true}).click(); await loaded('products', 30, true);
  await record('All-mode detail return resumes its bounded cursor page and anchor; Show from beginning restores the first 30.');

  // User input while either asynchronous layout is pending owns the position.
  await ready('products', '', {featuredCount: 35, featuredOrderStart: 0}); await loaded('products'); await alignRail();
  await featuredCards().nth(1).locator('a[href]').first().click(); await detailReady();
  await page.evaluate(() => window.__directDiscovery.hold('marketplace'));
  await page.getByText('Tagasi pakkumiste juurde', {exact: true}).click();
  await page.waitForFunction(() => document.querySelectorAll('[data-featured-offer-id]').length === 15
    && window.__directDiscovery.requests.some(row => row.name === 'search_public_marketplace_location_v1' && !row.completed));
  await page.keyboard.press('Home'); await page.evaluate(() => window.__directDiscovery.release('marketplace'));
  await loaded('products'); await page.waitForTimeout(500);
  assert.equal(await page.evaluate(() => scrollY), 0); assert.equal(await page.evaluate(() => history.scrollRestoration), 'auto');
  await record('Manual input cancels a featured anchor while the ordinary layout is still pending and releases scroll-restoration ownership.');
  await ready('products', '', {featuredCount: 35, featuredOrderStart: 0}); await loaded('products');
  await cards().first().evaluate(node => window.scrollTo({top: window.scrollY + node.getBoundingClientRect().top - 160, behavior: 'instant'}));
  await cards().first().locator('a[href]').first().click(); await page.locator('[data-fixture-detail]').waitFor();
  await page.evaluate(() => window.__directDiscovery.hold('featured')); await page.goBack();
  await page.waitForFunction(() => document.querySelectorAll('[data-discovery-id]').length === 3
    && window.__directDiscovery.requests.some(row => row.name === 'search_public_featured_discovery_v1' && !row.completed));
  await page.keyboard.press('Home'); await page.evaluate(() => window.__directDiscovery.release('featured'));
  await loaded('products'); await page.waitForTimeout(500);
  assert.equal(await page.evaluate(() => scrollY), 0); assert.equal(await page.evaluate(() => history.scrollRestoration), 'auto');
  await record('Manual input cancels an ordinary anchor before a delayed featured strip settles, preventing a later unwanted jump.');

  for (const tab of tabs) {
    await ready(tab, '', {featuredCount: 0}); await loaded(tab, 0); assert.equal(await section().count(), 0);
    await record(tab + ': an empty featured set leaves ordinary results immediately usable without an empty frame.');
    await ready(tab, '', {featuredCount: 35, failures: {featured: true, featuredStatus: true}}); await loaded(tab, 0);
    assert.equal(await section().count(), 0); assert.equal(await cards().count(), counts[tab]);
    await record(tab + ': unavailable featured endpoints leave ordinary search/results usable.');
  }
  await ready('products', 'featured=all', {featuredCount: 35, failures: {featured: true}});
  await grid().getByRole('alert').waitFor(); assert.equal(await cards().count(), 0);
  await page.evaluate(() => {window.__directDiscovery.failures.featured = false;});
  await grid().getByRole('button', {name: 'Proovi uuesti', exact: true}).click(); await loaded('products', 30, true);
  await record('A failed all-featured page offers a working bounded retry.');
  await ready('products', 'featured=all', {featuredCount: 0}); await loaded('products', 0, true);
  assert.equal(await grid().getByText('Valitud otsingule vastavaid esiletõstetud pakkumisi ei ole.', {exact: true}).isVisible(), true);
  await record('An empty all-featured page explains the absence without mixing in ordinary results.');

  await ready('products', '', {featuredCount: 3, featuredOrderStart: 0, featuredExpiresInMs: 4500}); await loaded('products', 3);
  await page.waitForFunction(() => document.querySelectorAll('[data-discovery-id] [data-featured-badge]').length === 3);
  await page.waitForFunction(() => document.querySelectorAll('[data-featured-offer-id]').length === 0
    && document.querySelectorAll('[data-discovery-id] [data-featured-badge]').length === 0, null, {timeout: 7000});
  assert.equal(await cards().count(), 3); await record('Expiry removes featured placement and badges while ordinary offers remain available.');

  await page.setViewportSize({width: 390, height: 844});
  await ready('products', '', {featuredCount: 35, featuredOrderStart: 0}); await loaded('products'); await alignRail();
  const touchBefore = await geometry(), cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled', {enabled: true, maxTouchPoints: 1});
  const touchX = touchBefore.rail.right - 30, touchY = touchBefore.rail.top + 55;
  await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x: touchX, y: touchY}]});
  for (let step = 1; step <= 6; step++) {
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x: touchX - step * 36, y: touchY}]});
    await page.waitForTimeout(35);
  }
  await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
  await page.waitForFunction(() => document.querySelector('[data-featured-rail]').scrollLeft > 20);
  const touchAfter = await geometry(); assert.ok(Math.abs(touchAfter.scrollY - touchBefore.scrollY) <= 2);
  await cdp.send('Emulation.setTouchEmulationEnabled', {enabled: false}); await cdp.detach();
  await record('A real Chromium touch swipe scrolls the phone strip natively without moving the document vertically.', {touchBefore, touchAfter});

  await ready('products', '', {featuredCount: 35, featuredOrderStart: 0, hold: ['featured']});
  await page.waitForFunction(() => window.__directDiscovery.requests.some(row => row.name === 'search_public_featured_discovery_v1'));
  await page.evaluate(() => window.__directDiscovery.release('featured')); await loaded('products'); await alignRail();
  await page.waitForTimeout(300); assert.equal((await read()).impressions.length, 0, 'No impression before a full continuous second.');
  await page.waitForFunction(() => window.__directDiscovery.impressions.length >= 1);
  const shown = await geometry(), observed = (await read()).impressions;
  assert.equal(observed.length, 1, 'One fully visible phone card qualifies; its small next-card edge does not.');
  assert.equal(observed[0].id, '101');
  const stride = shown.boxes[1].left - shown.boxes[0].left;
  await scrollRailTo(stride); await page.waitForTimeout(250); await scrollRailTo(stride * 2); await page.waitForTimeout(250); await scrollRailTo(stride * 3);
  await page.waitForFunction(() => window.__directDiscovery.impressions.some(item => item.id === '104'));
  const finalImpressions = (await read()).impressions;
  assert.deepEqual(finalImpressions.map(item => item.id), ['101', '104'], 'Fast traversal and all unviewed selected offers are not billable impressions.');
  await scrollRailTo(stride * 4); await filters().click(); const countBefore = finalImpressions.length;
  await page.waitForTimeout(1200); assert.equal((await read()).impressions.length, countBefore, 'A modal obscures the feed for impression accounting.');
  await dialog().getByRole('button', {name: 'Sulge filtrid', exact: true}).click();
  await alignRail(); await page.waitForFunction(() => window.__directDiscovery.impressions.some(item => item.id === '105'));
  await record('The real IntersectionObserver records only ≥50% visibility for a continuous second; fast/hidden cards and a covering filter dialog do not count.', {finalImpressions});

  await page.setViewportSize({width: 1280, height: 1000});
  await ready('products', '', {featuredCount: 35, signedIn: true}); await loaded('products');
  const seedBefore = (await latestFeatured()).args.p_visit_seed, readCount = featuredReads(await read()).length;
  await page.evaluate(() => window.__directDiscovery.providerControlsChanged());
  await page.waitForFunction(count => window.__directDiscovery.requests.filter(row => row.name === 'search_public_featured_discovery_v1').length > count, readCount);
  await loaded('products'); assert.equal((await latestFeatured()).args.p_visit_seed, seedBefore, 'Provider privacy refresh keeps the visit ordering seed.');
  await page.evaluate(() => {window.__directDiscovery.hold('featured'); window.__directDiscovery.providerControlsChanged();});
  await page.waitForFunction(() => window.__directDiscovery.requests.some(row => row.name === 'search_public_featured_discovery_v1' && !row.completed));
  await page.evaluate(() => window.__directDiscovery.beginIdentityChange());
  await page.waitForFunction(() => document.querySelectorAll('[data-featured-offer-id]').length === 0);
  const requestsDuring = featuredReads(await read()).length; await page.waitForTimeout(400);
  assert.equal(featuredReads(await read()).length, requestsDuring, 'No request crosses a pending active-profile write.');
  assert.ok(featuredReads(await read()).filter(row => !row.completed).every(row => row.aborted));
  await page.evaluate(() => {window.__directDiscovery.release('featured'); window.__directDiscovery.finishIdentityChange();});
  await loaded('products'); const newSeed = (await latestFeatured()).args.p_visit_seed;
  assert.notEqual(newSeed, seedBefore); assert.equal((await latestFeatured()).args.p_cursor, null);
  const crossTabCount = featuredReads(await read()).length;
  await page.evaluate(() => window.__directDiscovery.identityChangedElsewhere());
  await page.waitForFunction(count => window.__directDiscovery.requests.filter(row => row.name === 'search_public_featured_discovery_v1').length > count, crossTabCount);
  await loaded('products'); assert.notEqual((await latestFeatured()).args.p_visit_seed, newSeed);
  await record('Actual profile-change protocol retires old data, aborts held reads and rotates seed/cursor; provider-only refresh preserves seed; cross-tab change rotates again.');

  assert.deepEqual(proof.page_errors, []); assert.deepEqual(proof.blocked_requests, []);
} catch (error) {
  proof.failures.push({message: error.message, stack: error.stack});
  if (page) {try {await screenshot('failure.png', true); proof.failure_text = await page.locator('body').innerText(); proof.failure_state = await read();} catch {}}
} finally {
  proof.input_drift = [];
  for (const input of proof.inputs) if (sha(await readFile(path.join(root, input.path))) !== input.sha256) proof.input_drift.push(input.path);
  if (proof.input_drift.length) proof.failures.push({message: 'Source changed during the run.', paths: proof.input_drift});
  proof.finished_at = new Date().toISOString(); proof.passed = proof.failures.length === 0;
  await writeFile(path.join(output, 'report.json'), JSON.stringify(proof, null, 2) + '\n');
  await browser?.close(); await new Promise(resolve => server.close(resolve));
}
console.log(JSON.stringify({passed: proof.passed, cases: proof.cases.length, failures: proof.failures.map(value => value.message), output}));
if (!proof.passed) process.exitCode = 1;
