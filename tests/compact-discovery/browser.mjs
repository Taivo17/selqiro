// Compact discovery interaction and layout checks using the existing controlled public fixture.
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
const output = path.resolve(process.env.SELQIRO_COMPACT_DISCOVERY_OUTPUT || path.join(root, '../checks/compact-discovery-browser'));
const cssRoot = path.resolve(process.env.SELQIRO_COMPACT_DISCOVERY_CSS_ROOT || root);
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
const proof = {format: 'selqiro-compact-discovery-browser-v1', started_at: new Date().toISOString(),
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
  'src/shared/discovery/LocationResults.tsx', 'src/shared/discovery/DiscoveryFilterSheet.tsx',
  'src/shared/discovery/DiscoverySearchBar.tsx', 'src/shared/discovery/DiscoveryLocationSummary.tsx', 'src/features/public-listing-search/components/SearchResultCard.tsx',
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
const rpc = tab => 'search_public_' + (tab === 'products' ? 'marketplace' : tab) + '_location_v1';
const cards = () => page.locator('[data-discovery-id]');
const keyword = () => page.locator('main input[type="search"]');
const filters = () => page.locator('main').getByRole('button', {name: /^Filtrid/});
const dialog = () => page.locator('dialog[open]');
const summary = () => page.locator('[data-discovery-location-summary]');
const country = () => dialog().getByRole('combobox', {name: 'Riik', exact: true});
const place = () => dialog().getByRole('combobox', {name: 'Linn või piirkond', exact: true});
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
function context(expected, tab) {
  const url = new URL(page.url()); assert.equal(url.pathname, '/v2/' + tab);
  for (const [key, value] of Object.entries(expected))
    assert.deepEqual(url.searchParams.getAll(key), Array.isArray(value) ? value : value === null ? [] : [value], key);
}
async function requestMatches(tab, values) {
  await page.waitForFunction(({name, values}) => window.__directDiscovery.requests.some(row => row.name === name
    && Object.entries(values).every(([key, value]) => row.args.p_filters[key] === value)), {name: rpc(tab), values});
}
async function openFilters() {await filters().click(); await dialog().waitFor();}
async function closeFilters() {await dialog().getByRole('button', {name: 'Sulge filtrid', exact: true}).click(); await dialog().waitFor({state: 'detached'});}
async function record(name, details = {}) {
  const state = await read(); assert.deepEqual(state.forbidden, []);
  proof.cases.push({name, ...details, requests: state.requests, navigations: state.navigations}); console.log('PASS ' + name);
}
async function screenshot(name, fullPage = false) {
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

  // All three real discovery pages must expose results on their initial screen.
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({width, height: width < 768 ? 844 : 1000});
    for (const tab of tabs) {
      await ready(tab); await loaded(tab);
      assert.equal(await dialog().count(), 0); assert.equal(await keyword().isVisible(), true);
      assert.match(await summary().innerText(), /Eesti/);
      assert.equal(await page.locator('main a[href$="/new"]').count(), 0, 'No publishing CTA above discovery results.');
      const geometry = await page.evaluate(() => {
        const box = document.querySelector('[data-discovery-id]').getBoundingClientRect();
        const heading = [...document.querySelectorAll('main h2')].find(node => node.textContent === 'Tulemused');
        return {width: innerWidth, height: innerHeight, scrollWidth: document.documentElement.scrollWidth,
          firstCard: {top: box.top, left: box.left, right: box.right}, resultsHeadingTop: heading?.getBoundingClientRect().top};
      });
      assert.equal(geometry.scrollWidth, width, 'Page must not scroll horizontally.');
      assert.ok(geometry.firstCard.top < 590, 'The first result must begin in the initial viewport, below compact controls.');
      assert.ok(geometry.firstCard.left >= 0 && geometry.firstCard.right <= width, 'Initial card remains within the viewport.');
      if (width < 768) {
        const mobileNav = page.getByRole('navigation', {name: 'Mobiili põhimenüü', exact: true});
        assert.equal(await mobileNav.isVisible(), true); assert.equal(await mobileNav.getByRole('link').count(), 5);
        assert.equal(await mobileNav.getByRole('link', {name: /^Lisa/}).isVisible(), true, 'Bottom publish shortcut remains available.');
      }
      if (width !== 320) await screenshot('compact-' + tab + '-' + width + '.png');
      await openFilters();
      const sheetGeometry = await dialog().evaluate(node => {const box = node.getBoundingClientRect(); return {left: box.left, right: box.right, height: box.height,
        focusInside: node.contains(document.activeElement), scrollLocked: document.documentElement.style.overflow === 'hidden'};});
      assert.ok(sheetGeometry.left >= 0 && sheetGeometry.right <= width); assert.equal(sheetGeometry.scrollLocked, true);
      assert.equal(sheetGeometry.focusInside, true);
      if (width === 390 && tab === 'jobs') await screenshot('compact-jobs-mobile-filters.png');
      for (let i = 0; i < 16; i++) {
        await page.keyboard.press('Tab');
        const focus = await dialog().evaluate(node => ({inside: node.contains(document.activeElement),
          browserBoundary: document.activeElement === document.body, tag: document.activeElement?.tagName}));
        // Chromium may place focus at the browser boundary once when tabbing past
        // a native dialog's last control. No interactive background node may receive it.
        assert.ok(focus.inside || focus.browserBoundary, 'Modal cannot focus an interactive background control: ' + JSON.stringify(focus));
      }
      await dialog().getByRole('button', {name: 'Sulge filtrid', exact: true}).focus();
      await page.keyboard.press('Escape'); await dialog().waitFor({state: 'detached'});
      assert.equal(await filters().evaluate(node => node === document.activeElement), true, 'Escape restores focus to the opener.');
      assert.notEqual(await page.evaluate(() => document.documentElement.style.overflow), 'hidden');
      await record(tab + ' at ' + width + 'px: compact initial results, no page overflow, modal keyboard/focus behavior and publishing navigation.', {geometry, sheetGeometry});
    }
  }

  await page.setViewportSize({width: 390, height: 844});
  for (const tab of tabs) {
    await ready(tab, 'country=EE&center=' + paide + '&q=remont'); await loaded(tab);
    assert.match(await summary().innerText(), /Paide/); await summary().click(); await dialog().waitFor();
    assert.equal(await country().inputValue(), 'EE'); assert.equal(await place().inputValue(), 'Paide');
    await place().fill('Paide draft'); await page.waitForFunction(() => document.querySelectorAll('[data-discovery-id]').length === 0);
    await page.keyboard.press('Escape'); assert.equal(await dialog().count(), 1, 'First Escape dismisses place suggestions.');
    await page.keyboard.press('Escape'); await dialog().waitFor({state: 'detached'});
    assert.equal(await summary().evaluate(node => node === document.activeElement), true, 'Second Escape closes sheet and returns focus to location summary.');
    await loaded(tab); context({country: 'EE', center: paide, q: 'remont'}, tab);
    assert.match(await summary().innerText(), /Paide/);
    assert.ok(searchReads(await read()).every(row => row.args.p_country_code === 'EE' && row.args.p_center_id === paide));
    await keyword().fill('uued tööd'); await requestMatches(tab, {query: 'uued tööd'}); await loaded(tab);
    await openFilters(); assert.equal(await place().inputValue(), 'Paide');
    await country().selectOption('FI'); await loaded(tab); context({country: 'FI', center: null, q: 'uued tööd'}, tab);
    assert.equal(await place().inputValue(), '');
    await dialog().getByRole('button', {name: 'Näita tulemusi', exact: true}).click(); await dialog().waitFor({state: 'detached'});
    assert.match(await summary().innerText(), /Soome/);
    await record(tab + ': cancelled place draft retains confirmed center, search resumes, keyword stays live, deliberate country change clears only the center.');
  }

  // A location confirmation completing after the sheet closes cannot change the URL.
  await ready('products', 'country=EE&q=kept', {hold: ['select']}); await loaded('products'); await openFilters();
  await place().fill('Pai'); await dialog().getByRole('option', {name: /Paide/}).click();
  await page.getByText('Kinnitan valitud kohta…', {exact: true}).waitFor();
  await closeFilters(); await loaded('products');
  await page.evaluate(() => window.__directDiscovery.release('select'));
  await page.waitForFunction(() => window.__directDiscovery.requests.some(row => row.action === 'select' && row.completed));
  context({country: 'EE', center: null, q: 'kept'}, 'products');
  assert.ok((await read()).requests.filter(row => row.action === 'select').every(row => row.aborted));
  assert.ok(searchReads(await read()).every(row => row.args.p_center_id === null));
  await record('Closing a pending place confirmation aborts that request and cannot replace the retained country context later.');

  for (const [tab, categoryLabel] of [['products', 'Kategooria'], ['services', 'Ülemrubriik'], ['jobs', 'Töö valdkond']]) {
    await ready(tab, 'country=EE&center=' + paide); await loaded(tab); await openFilters();
    const select = dialog().getByRole('combobox', {name: categoryLabel, exact: true});
    const code = await select.locator('option').evaluateAll(options => options.find(option => option.value)?.value);
    assert.ok(code); await select.selectOption(code); await requestMatches(tab, {category: code}); await loaded(tab);
    await closeFilters(); context({category: code, country: 'EE', center: paide}, tab);
    assert.match(await filters().innerText(), /[1-9]/, 'Applied filters have a visible count.');
    await openFilters(); assert.equal(await select.inputValue(), code);
    await dialog().getByRole('button', {name: 'Tühjenda filtrid', exact: true}).click(); await loaded(tab);
    context({category: null, country: 'EE', center: paide}, tab); await closeFilters();
    await record(tab + ': category changes reach the original RPC, stay selected after closing, and clear without dropping the confirmed location.');
  }

  await ready('jobs', 'country=EE&center=' + paide); await loaded('jobs'); await openFilters();
  await dialog().getByRole('combobox', {name: 'Mida soovid leida?', exact: true}).selectOption('employment');
  await dialog().getByRole('combobox', {name: 'Tööaeg', exact: true}).selectOption('full_time');
  await requestMatches('jobs', {employment_type: 'employment', working_time: 'full_time'});
  await dialog().getByRole('combobox', {name: 'Mida soovid leida?', exact: true}).selectOption('task');
  await requestMatches('jobs', {employment_type: 'task', working_time: null});
  await dialog().getByRole('combobox', {name: 'Töö tegemise viis', exact: true}).selectOption('remote');
  await requestMatches('jobs', {view: 'remote', workplace_type: 'remote', employment_type: 'task', working_time: null});
  await loaded('jobs'); await closeFilters(); context({country: 'EE', center: paide, employment: 'task', hours: null, view: 'remote'}, 'jobs');
  const remoteRead = searchReads(await read()).at(-1); assert.equal(remoteRead.args.p_center_id, null);
  assert.match(await summary().innerText(), /Eesti/); assert.match(await page.locator('main').innerText(), /Kaugtöö/);
  await record('Job purpose changes clear incompatible workload; remote work retains country and saved center in URL while querying without distance.');

  for (const tab of tabs) {
    await ready(tab, 'country=EE&country=FI');
    await summary().waitFor(); assert.equal(await cards().count(), 0); assert.equal(searchReads(await read()).length, 0);
    await summary().click(); await dialog().waitFor();
    await dialog().getByText('Seda otsingu asukohta ei saanud kinnitada. Vali riik ja koht uuesti.', {exact: true}).waitFor();
    await closeFilters(); context({country: ['EE', 'FI']}, tab);
    assert.equal(searchReads(await read()).length, 0);
    await record(tab + ': collapsed invalid location remains recoverable and never broadens into a default-country request.');
  }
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
