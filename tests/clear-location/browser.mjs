// Chromium regression: clearing a search place returns to the selected country.
// Requires production CSS from this candidate; all service responses are local.
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {mkdir, readFile, writeFile, stat, readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';

const require = createRequire(import.meta.url), root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const output = path.resolve(process.env.SELQIRO_CLEAR_LOCATION_OUTPUT || path.join(root, '../checks/clear-location-browser'));
const cssRoot = path.resolve(process.env.SELQIRO_CLEAR_LOCATION_CSS_ROOT || root);
assert.ok(!output.startsWith(path.join(root, '.next') + path.sep), 'Keep browser proof outside the application build.');
await mkdir(output, {recursive: true});
const fixture = path.join(root, 'tests/direct-discovery/fixture.jsx'), loader = path.join(output, 'typescript-loader.cjs');
await writeFile(loader, 'const ts=require(' + JSON.stringify(require.resolve('typescript')) + ');module.exports=function(source){return ts.transpileModule(source,{fileName:this.resourcePath,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;};');
const fromFixture = ' from ' + JSON.stringify(fixture) + ';';
const mockSources = {
  'next/navigation': 'export {useFixtureSearchParams as useSearchParams,useFixturePathname as usePathname,useFixtureRouter as useRouter}' + fromFixture,
  'next/link': 'export {FixtureLink as default}' + fromFixture,
  'src/shared/i18n/V2LanguageProvider.tsx': 'export {useFixtureLanguage as useV2Language,useFixtureTranslation as useV2Translation}' + fromFixture,
  'src/features/v2-shell/components/V2AccountActions.tsx': 'export {FixtureAccountActions as default}' + fromFixture,
  'src/shared/provider-controls/useViewerReadScope.ts': 'export const useViewerReadScope=()=>({ready:true,error:false,key:"synthetic-anonymous",refresh:()=>{}});',
  'src/shared/supabase/browserClient.ts': 'import {fixture}' + fromFixture + 'export const supabaseBrowserClient=new Proxy({}, {get:(_target,key)=>fixture.supabase[key]});',
  'lib/supabase.ts': 'import {fixture}' + fromFixture + 'export const supabase=new Proxy({}, {get:(_target,key)=>fixture.supabase[key]});',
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
const proof = {format: 'selqiro-clear-location-browser-v1', started_at: new Date().toISOString(),
  boundary: 'Actual products/services/jobs routes, shell, navigation, discovery hooks, HTTP/RPC response parsers, LocationResults and listing/service/job cards in React StrictMode/Chromium. Next router/link integration, signed-out account UI, locale and anonymous viewer boundaries are controlled. Only public RPC/category/location responses are synthetic. Shared input is real. Detail route is a placeholder. No production query, database eligibility/ranking, authentication, deployment or true Next routing is verified here; native redirects are tested separately.',
  mocks: Object.keys(mockSources), inputs: [], css: [], cases: [], failures: [], screenshots: [], page_errors: [], blocked_requests: []};
const dependencies = new Set([...stats.compilation.fileDependencies, fileURLToPath(import.meta.url), path.join(root, 'app/globals.css')]);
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
const paide = '98000000-0000-4000-8000-000000000001', helsinki = '98000000-0000-4000-8000-000000000002';
const counts = {products: 3, services: 2, jobs: 2};
const scope = tab => tab === 'products' ? 'marketplace' : tab;
const cards = () => page.locator('[data-discovery-id]');
const country = () => page.getByRole('combobox', {name: 'Riik', exact: true});
const place = () => page.getByRole('combobox', {name: 'Linn või piirkond', exact: true});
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
async function record(name, details = {}) {
  const state = await read(); assert.deepEqual(state.forbidden, []);
  proof.cases.push({name, ...details, requests: state.requests, navigations: state.navigations}); console.log('PASS ' + name);
}
async function screenshot(name, fullPage = true) {
  const file = path.join(output, name); await page.screenshot({path: file, fullPage, animations: 'disabled'});
  proof.screenshots.push({file: name, sha256: sha(await readFile(file))});
}
async function countryResults(tab, code, expectedFilters = {}) {
  await loaded(tab);
  assert.equal(await place().inputValue(), '');
  assert.equal(await country().inputValue(), code);
  await results().getByText('Uuemad enne', {exact: true}).waitFor();
  assert.equal(await results().getByText('Lähimad enne', {exact: true}).count(), 0);
  assert.equal(await page.getByText('Sisesta vähemalt kaks tähemärki.', {exact: true}).count(), 0);
  assert.equal(await cards().getByText(/^Ligikaudu /).count(), 0);
  const request = searchReads(await read()).filter(row => row.name === 'search_public_' + scope(tab) + '_location_v1').at(-1);
  assert.ok(request); assert.equal(request.args.p_country_code, code); assert.equal(request.args.p_center_id, null);
  assert.equal(request.args.p_cursor, null);
  for (const [key, value] of Object.entries(expectedFilters)) assert.equal(request.args.p_filters[key], value, key);
  return request;
}
try {
  browser = await chromium.launch({headless: true, executablePath, args: launchArgs}); proof.browser = browser.version();
  page = await browser.newPage({viewport: {width: 1280, height: 1000}, colorScheme: 'light'}); page.setDefaultTimeout(12000);
  page.on('pageerror', error => proof.page_errors.push(error.message));
  await page.route('**/*', route => {
    const url = new URL(route.request().url()); if (url.origin === origin) return route.continue();
    proof.blocked_requests.push(route.request().url()); return route.abort();
  });

  const domains = [
    {tab: 'products', code: 'EE', center: paide, filters: {condition: 'used'}, expected: {condition: 'used'}},
    {tab: 'services', code: 'FI', center: helsinki, filters: {category: 'vehicle_machinery'}, expected: {category: 'vehicle_machinery'}},
    {tab: 'jobs', code: 'EE', center: paide, filters: {category: 'engineering', employment: 'employment', hours: 'full_time', view: 'local'},
      expected: {category: 'engineering', employment_type: 'employment', working_time: 'full_time', view: 'local'}},
  ];
  for (const item of domains) {
    const {tab, code, center, filters, expected} = item;
    await ready(tab, new URLSearchParams({country: code, center, q: 'Türi remont', sort: 'newest', ...filters}).toString());
    await loaded(tab); await results().getByText('Lähimad enne', {exact: true}).waitFor();
    assert.equal(await place().inputValue(), code === 'EE' ? 'Paide' : 'Helsinki');
    const before = searchReads(await read()).length;
    await place().fill('X');
    await page.waitForFunction(() => document.querySelectorAll('[data-discovery-id]').length === 0);
    context({country: code, center, q: 'Türi remont', ...filters}, tab);
    assert.equal(searchReads(await read()).length, before, 'Partial input must not run a broader search.');
    await place().fill('');
    await countryResults(tab, code, {query: 'Türi remont', ...expected});
    context({country: code, center: null, q: 'Türi remont', sort: null, ...filters}, tab);
    assert.ok(searchReads(await read()).length > before);
    assert.equal(await page.getByRole('button', {name: /^Vaata kõiki pakkumisi riigis /}).count(), 0);
    if (tab === 'products') await screenshot('clear-location-country-results.png');
    await record(tab + ': fully empty input automatically restores whole-country results, keeps country/keyword/domain filters and shows newest first; partial input stays blocked.');
  }

  await ready('products', 'country=EE&center=' + paide + '&q=remont', {hold: ['marketplace']});
  await page.waitForFunction(() => window.__directDiscovery.requests.some(row => row.name === 'search_public_marketplace_location_v1'));
  assert.equal(await place().inputValue(), 'Paide');
  await place().fill('');
  await page.waitForFunction(() => window.__directDiscovery.requests.some(row => row.name === 'search_public_marketplace_location_v1' && row.args.p_center_id === null));
  const waiting = searchReads(await read());
  assert.ok(waiting.some(row => row.args.p_center_id === paide && row.aborted));
  await page.evaluate(() => window.__directDiscovery.release('marketplace'));
  await countryResults('products', 'EE', {query: 'remont'}); context({country: 'EE', center: null, q: 'remont'});
  assert.equal(await cards().count(), 3);
  await record('Clearing while the old nearest-results request is pending aborts it; its deliberately late transport completion cannot restore old cards or distances.');

  await ready('products', 'country=FI&center=' + helsinki + '&q=kept&condition=used&sort=nearest&cursor=stale&offset=60');
  await results().getByRole('alert').waitFor();
  await page.waitForFunction(() => document.querySelector('input[role="combobox"]').value === 'Helsinki');
  assert.equal(searchReads(await read()).length, 0); assert.equal(await cards().count(), 0);
  await place().fill('   ');
  await countryResults('products', 'FI', {query: 'kept', condition: 'used'});
  context({country: 'FI', center: null, q: 'kept', condition: 'used', sort: null, cursor: null, offset: null});
  await record('Whitespace-only explicit clearing recovers from a stale location sort/cursor/offset and starts at the first page without dropping country/keyword/condition.');

  for (const query of ['country=EE&country=FI&q=kept', 'center=' + paide + '&q=kept']) {
    await ready('products', query);
    await page.getByText('Seda otsingu asukohta ei saanud kinnitada. Vali riik ja koht uuesti.', {exact: true}).waitFor();
    await place().focus();
    assert.equal(await place().inputValue(), '');
    assert.equal(searchReads(await read()).length, 0); assert.equal(await cards().count(), 0);
    assert.equal(new URL(page.url()).search, '?' + query);
  }
  await record('An already-empty input on an invalid shared URL remains blocked on mount and focus; no silent country default or broad search is introduced.');

  for (const width of [390, 320]) {
    await page.setViewportSize({width, height: 844});
    await ready('products', 'country=FI&center=' + helsinki + '&q=kept&condition=used'); await loaded('products');
    await place().fill(''); await countryResults('products', 'FI', {query: 'kept', condition: 'used'});
    context({country: 'FI', center: null, q: 'kept', condition: 'used'});
    const geometry = await page.evaluate(() => ({width: innerWidth, scrollWidth: document.documentElement.scrollWidth}));
    assert.equal(geometry.scrollWidth, width);
    await place().scrollIntoViewIfNeeded(); await screenshot('clear-location-mobile-' + width + '.png', false);
    await cards().first().scrollIntoViewIfNeeded();
    assert.equal(await cards().first().isVisible(), true);
    await record(width + 'px: clearing the selected city returns country results with keyword/filter preserved and no horizontal overflow.', {geometry});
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
