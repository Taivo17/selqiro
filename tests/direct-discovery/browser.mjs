// Chromium regression of the actual discovery routes, search parsers and result cards.
// Requires production CSS from this candidate; all service responses are local.
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {mkdir, readFile, writeFile, stat, readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {productionCssModule, featuredRailLocals} from '../helpers/production-css-module.mjs';

const require = createRequire(import.meta.url), root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const output = path.resolve(process.env.SELQIRO_DIRECT_DISCOVERY_OUTPUT || path.join(root, '../checks/direct-discovery-browser'));
const cssRoot = path.resolve(process.env.SELQIRO_DIRECT_DISCOVERY_CSS_ROOT || root);
assert.ok(!output.startsWith(path.join(root, '.next') + path.sep), 'Keep browser proof outside the application build.');
await mkdir(output, {recursive: true});
const fixture = path.join(root, 'tests/direct-discovery/fixture.jsx'), loader = path.join(output, 'typescript-loader.cjs');
await writeFile(loader, 'const ts=require(' + JSON.stringify(require.resolve('typescript')) + ');module.exports=function(source){return ts.transpileModule(source,{fileName:this.resourcePath,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;};');
const fromFixture = ' from ' + JSON.stringify(fixture) + ';';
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
const proof = {format: 'selqiro-direct-discovery-browser-v1', started_at: new Date().toISOString(),
  boundary: 'Actual products/services/jobs routes, shell, navigation, discovery hooks, HTTP/RPC response parsers, LocationResults and listing/service/job cards in React StrictMode/Chromium. Next router/link integration, signed-out account UI, locale and anonymous viewer boundaries are controlled. Only public RPC/category/location responses are synthetic. Detail route is a placeholder. No production query, database eligibility/ranking, authentication, deployment or true Next routing is verified here; native redirects are tested separately.',
  mocks: Object.keys(mockSources), production_header_module: {classes: headerClasses, rendered_html_sha256: sha(builtHtml)}, production_featured_module: {classes: featuredClasses},
  inputs: [], css: [], cases: [], failures: [], screenshots: [], page_errors: [], blocked_requests: []};
const dependencies = new Set([...stats.compilation.fileDependencies, fileURLToPath(import.meta.url), path.join(root, 'app/globals.css'),
  path.join(root, 'src/features/v2-shell/components/header.module.css'), path.join(root, 'src/shared/discovery/featuredOfferRail.module.css'),
  path.join(root, 'tests/helpers/production-css-module.mjs')]);
for (const file of [...dependencies].sort()) {
  if (file.startsWith(root + path.sep) && !file.includes(path.sep + 'node_modules' + path.sep) && (await stat(file)).isFile())
    proof.inputs.push({path: path.relative(root, file), sha256: sha(await readFile(file))});
}
for (const file of ['src/features/public-listing-search/components/ListingSearchPage.tsx',
  'src/shared/discovery/LocationResults.tsx', 'src/features/public-listing-search/components/SearchResultCard.tsx',
  'src/shared/discovery/locationSearchClient.ts', 'src/shared/discovery/locationSearchResponse.ts'])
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
const labels = {products: 'Kuulutused', services: 'Teenused', jobs: 'Töö'};
const counts = {products: 3, services: 2, jobs: 2};
const scope = tab => tab === 'products' ? 'marketplace' : tab;
const cards = () => page.locator('[data-discovery-id]');
const keyword = () => page.locator('main input[type="search"]');
const country = () => page.getByRole('combobox', {name: 'Riik', exact: true});
const place = () => page.getByRole('combobox', {name: 'Linn või piirkond', exact: true});
const desktopNav = () => page.getByRole('navigation', {name: 'Põhinavigatsioon', exact: true});
const types = () => page.getByRole('navigation', {name: 'Leia sisutüüp', exact: true});
const mobileNav = () => page.getByRole('navigation', {name: 'Mobiili põhimenüü', exact: true});
const results = () => page.getByRole('heading', {name: 'Tulemused', exact: true}).locator('..').locator('..');
const read = () => page.evaluate(() => ({requests: window.__directDiscovery.requests, navigations: window.__directDiscovery.navigations,
  forbidden: window.__directDiscovery.forbidden}));
const searchReads = state => state.requests.filter(row => row.kind === 'rpc' && row.name.startsWith('search_public_'));
async function loaded(tab) {
  await page.waitForURL(url => url.pathname === '/v2/' + tab);
  await page.waitForFunction(count => document.querySelectorAll('[data-discovery-id]').length === count
    && ![...document.querySelectorAll('section')].some(node => node.getAttribute('aria-busy') === 'true'), counts[tab]);
}
async function ready(tab = 'products', search = '', scenario = {}) {
  await page.goto(origin + '/fixture-setup');
  await page.evaluate(value => {sessionStorage.clear(); sessionStorage.setItem('direct-discovery-fixture', JSON.stringify(value));}, scenario);
  await page.goto(origin + '/v2/' + tab + (search ? '?' + search : ''));
  await page.locator('main h1').waitFor(); await page.waitForFunction(() => !!window.__directDiscovery);
}
function context(expected, tab = 'products') {
  const url = new URL(page.url()); assert.equal(url.pathname, '/v2/' + tab);
  for (const [key, value] of Object.entries(expected)) assert.deepEqual(url.searchParams.getAll(key), Array.isArray(value) ? value : value === null ? [] : [value], key);
  return url;
}
async function switchTo(tab) {
  await (await desktopNav().isVisible() ? desktopNav() : types()).getByRole('link', {name: labels[tab], exact: true}).click();
}
async function checkNav(width) {
  for (const label of Object.values(labels)) {
    let visible = 0;
    for (const link of await page.getByRole('link', {name: label, exact: true}).all()) if (await link.isVisible()) visible++;
    assert.equal(visible, 1, 'Exactly one visible domain choice: ' + label);
  }
  assert.equal(await desktopNav().isVisible(), width >= 768); assert.equal(await types().isVisible(), width < 768);
  assert.equal(await page.getByRole('link', {name: 'Avaleht', exact: true}).count(), 0);
  if (width < 768) {
    assert.equal(await types().getByRole('link').count(), 3); assert.equal(await mobileNav().getByRole('link').count(), 4);
    assert.equal(await mobileNav().getByRole('link', {name: 'Leia', exact: true}).getAttribute('aria-current'), 'page');
  }
}
async function record(name, details = {}) {
  const state = await read(); assert.deepEqual(state.forbidden, []);
  proof.cases.push({name, ...details, requests: state.requests, navigations: state.navigations}); console.log('PASS ' + name);
}
async function screenshot(name, fullPage = true) {
  const file = path.join(output, name); await page.screenshot({path: file, fullPage, animations: 'disabled'});
  proof.screenshots.push({file: name, sha256: sha(await readFile(file))});
}
try {
  browser = await chromium.launch({headless: true, executablePath, args: launchArgs}); proof.browser = browser.version();
  page = await browser.newPage({viewport: {width: 1280, height: 1000}, colorScheme: 'light'}); page.setDefaultTimeout(12000);
  page.on('pageerror', error => proof.page_errors.push(error.message));
  await page.route('**/*', route => {
    const url = new URL(route.request().url()); if (url.origin === origin) return route.continue();
    proof.blocked_requests.push(route.request().url()); return route.abort();
  });

  await ready(); await loaded('products'); await checkNav(1280);
  assert.equal(await keyword().inputValue(), '');
  assert.equal(await page.locator('[data-listing-card-id]').count(), 3);
  assert.equal(await cards().first().getByRole('heading', {name: 'Kontrollkuulutus: jalgratas', exact: true}).count(), 1);
  const initialReads = searchReads(await read()); assert.ok(initialReads.length > 0);
  assert.ok(initialReads.every(row => row.args.p_filters.query === '' && row.args.p_country_code === 'EE' && row.args.p_center_id === null));
  assert.equal((await read()).navigations.length, 0);
  await screenshot('direct-discovery-desktop-empty-query.png');
  await record('The actual listing page immediately renders three parsed result cards with an empty keyword and one desktop domain navigation.');

  await keyword().fill('Türi remont + õmblus');
  await page.waitForFunction(() => window.__directDiscovery.requests.some(row => row.name === 'search_public_marketplace_location_v1' && row.args.p_filters.query === 'Türi remont + õmblus'));
  await loaded('products'); context({q: 'Türi remont + õmblus', country: 'EE', center: null});
  assert.equal(await country().inputValue(), 'EE');
  await record('Typing a Unicode keyword updates the existing results read and URL without an intermediate landing page or submit action.');

  await ready('products', 'country=EE&center=' + paide + '&q=remont', {hold: ['resolve']});
  await page.getByText('Kontrollin valitud kohta…', {exact: true}).waitFor();
  assert.equal(await cards().count(), 0); assert.equal(searchReads(await read()).length, 0);
  await page.evaluate(() => window.__directDiscovery.release('resolve')); await loaded('products');
  await cards().first().getByText('Ligikaudu 0 km', {exact: true}).waitFor();
  for (const tab of ['services', 'jobs', 'products']) {
    await switchTo(tab); await loaded(tab); context({country: 'EE', center: paide, q: 'remont'}, tab);
    assert.equal(await place().inputValue(), 'Paide');
    const row = searchReads(await read()).filter(row => row.name === 'search_public_' + scope(tab) + '_location_v1').at(-1);
    assert.equal(row.args.p_country_code, 'EE'); assert.equal(row.args.p_center_id, paide); assert.equal(row.args.p_filters.query, 'remont');
  }
  await switchTo('services'); await loaded('services');
  await page.locator('[data-v2-header]').getByRole('link', {name: 'Selqiro', exact: true}).click(); await loaded('products');
  context({country: 'EE', center: paide, q: 'remont'});
  await record('A center resolves before any results request; all three real domains and the logo preserve keyword/country/confirmed center, with the logo opening listings.');

  await place().fill('Paide draft'); await page.waitForFunction(() => document.querySelectorAll('[data-discovery-id]').length === 0);
  const before = searchReads(await read()).length;
  await page.getByRole('button', {name: 'Vaata kõiki pakkumisi riigis Eesti', exact: true}).first().click(); await loaded('products');
  context({country: 'EE', center: null, q: 'remont'}); assert.ok(searchReads(await read()).length > before);
  await country().selectOption('FI'); await loaded('products');
  context({country: 'FI', center: null, q: 'remont'}); assert.equal(await place().inputValue(), '');
  assert.equal(searchReads(await read()).at(-1).args.p_country_code, 'FI');
  await record('Unconfirmed place text retires old cards; explicit whole-country recovery and country changes keep the keyword and remove stale centers.');

  for (const invalid of [
    {query: 'country=EE&country=FI&q=kept', expected: {country: ['EE', 'FI'], q: 'kept'}},
    {query: 'center=' + paide + '&q=kept', expected: {country: null, center: paide, q: 'kept'}},
    {query: 'country=EE&q=one&q=two', expected: {country: 'EE', q: ['one', 'two']}},
  ]) {
    await ready('products', invalid.query);
    if (invalid.expected.q instanceof Array) await results().getByRole('alert').waitFor();
    else await page.getByText('Seda otsingu asukohta ei saanud kinnitada. Vali riik ja koht uuesti.', {exact: true}).waitFor();
    for (const tab of ['products', 'services', 'jobs']) {
      if (tab !== 'products') await switchTo(tab);
      await page.waitForURL(url => url.pathname === '/v2/' + tab); await country().waitFor(); context(invalid.expected, tab);
      assert.equal(await cards().count(), 0); assert.equal(searchReads(await read()).length, 0);
    }
  }
  await record('Duplicate countries, a center missing its country, and duplicate keywords remain invalid across every domain; no default-country or broader result request is sent.');

  await ready('products', 'country=FI&q=kept', {failures: {marketplace: true}});
  await results().getByRole('alert').waitFor(); assert.equal(await cards().count(), 0); context({country: 'FI', q: 'kept'});
  await page.evaluate(() => {window.__directDiscovery.failures.marketplace = false;});
  await results().getByRole('button', {name: 'Proovi uuesti', exact: true}).click(); await loaded('products');
  context({country: 'FI', q: 'kept'}); await record('A failed initial results read is visible and retries in the same country/query without a landing form.');

  await ready('products', 'country=EE&center=' + paide + '&q=remont'); await loaded('products');
  const first = cards().first(); await first.scrollIntoViewIfNeeded(); const beforeCard = await first.boundingBox();
  await first.getByRole('link').click(); await page.locator('[data-fixture-detail="/v2/listing/101"]').waitFor();
  const saved = await page.evaluate(() => JSON.parse(sessionStorage.getItem('selqiro:location-search-return:v1')));
  assert.equal(saved.cardId, 'listing:101'); assert.equal(saved.tab, 'products'); assert.ok(saved.url.includes('q=remont'));
  await page.goBack(); await loaded('products');
  await page.waitForFunction(top => Math.abs(document.querySelector('[data-discovery-id="listing:101"]').getBoundingClientRect().top - top) < 3, beforeCard.y);
  context({country: 'EE', center: paide, q: 'remont'}); assert.equal(await keyword().inputValue(), 'remont');
  await record('An actual result-card click saves its return context; native browser Back restores the real listing results, common filters and clicked card position.', {saved_return: saved});

  for (const width of [390, 320]) {
    await page.setViewportSize({width, height: 844}); await ready(); await loaded('products'); await checkNav(width);
    const geometry = await page.evaluate(() => ({width: innerWidth, scrollWidth: document.documentElement.scrollWidth,
      choices: [...document.querySelectorAll('main nav a')].filter(node => node.getBoundingClientRect().width > 0).map(node => {
        const box = node.getBoundingClientRect(); return {text: node.textContent, left: box.left, right: box.right, height: box.height};
      })}));
    assert.equal(geometry.scrollWidth, width);
    for (const choice of geometry.choices) assert.ok(choice.left >= 0 && choice.right <= width && choice.height >= 44);
    assert.equal(await keyword().inputValue(), ''); assert.equal(await cards().count(), 3);
    await screenshot('direct-discovery-mobile-' + width + '-top.png', false);
    await cards().first().scrollIntoViewIfNeeded(); await screenshot('direct-discovery-mobile-' + width + '-results.png', false);
    const hit = await cards().first().getByRole('link').evaluate(node => {const box = node.getBoundingClientRect();
      const element = document.elementFromPoint(box.x + box.width / 2, Math.min(innerHeight - 110, box.y + box.height / 2));
      return node === element || node.contains(element);});
    assert.equal(hit, true, 'A result card remains reachable above the fixed mobile actions.');
    await page.evaluate(() => scrollTo(0, 0)); await switchTo('services'); await loaded('services'); await checkNav(width);
    await mobileNav().getByRole('link', {name: 'Leia', exact: true}).click(); await loaded('products');
    await record(width + 'px: initial empty-query cards, exactly three domain choices and four bottom actions fit; cards and domain/Find navigation remain usable.', {geometry});
  }
  assert.deepEqual(proof.page_errors, []); assert.deepEqual(proof.blocked_requests, []);
} catch (error) {
  proof.failures.push({message: error.message, stack: error.stack});
  if (page) {try {await screenshot('failure.png'); proof.failure_text = await page.locator('body').innerText(); proof.failure_state = await read();} catch {}}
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
