// Chromium regression of the actual homepage/shell and search/location hooks.
// Requires production CSS from this candidate; all service responses are local.
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {mkdir, readFile, writeFile, stat, readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';

const require = createRequire(import.meta.url), root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const output = path.resolve(process.env.SELQIRO_HOME_SEARCH_OUTPUT || path.join(root, '../checks/home-search-browser'));
const cssRoot = path.resolve(process.env.SELQIRO_HOME_SEARCH_CSS_ROOT || root);
assert.ok(!output.startsWith(path.join(root, '.next') + path.sep), 'Keep browser proof outside the application build.');
await mkdir(output, {recursive: true});
const fixture = path.join(root, 'tests/home-search/fixture.jsx'), loader = path.join(output, 'typescript-loader.cjs');
await writeFile(loader, 'const ts=require(' + JSON.stringify(require.resolve('typescript')) + ');module.exports=function(source){return ts.transpileModule(source,{fileName:this.resourcePath,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;};');
const fromFixture = ' from ' + JSON.stringify(fixture) + ';';
const mockSources = {
  'next/navigation': 'export {useFixtureSearchParams as useSearchParams,useFixturePathname as usePathname,useFixtureRouter as useRouter}' + fromFixture,
  'next/link': 'export {FixtureLink as default}' + fromFixture,
  'src/shared/i18n/V2LanguageProvider.tsx': 'export {useFixtureLanguage as useV2Language,useFixtureTranslation as useV2Translation}' + fromFixture,
  'src/features/v2-shell/components/V2AccountActions.tsx': 'export {FixtureAccountActions as default}' + fromFixture,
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
const proof = {format: 'selqiro-home-search-browser-v1', started_at: new Date().toISOString(),
  boundary: 'Actual V2Page, V2HomePage, V2Shell/header/mobile navigation, language select, HomeSearch/useHomeSearch, discovery URL/center hooks, location client and picker in React StrictMode/Chromium. Only Next router/link integration, signed-out account UI, locale preference and location HTTP responses are synthetic. Result routes are placeholders. Real production CSS is required; this is not live Next navigation, account, provider, database or production verification.',
  mocks: Object.keys(mockSources), inputs: [], css: [], cases: [], failures: [], screenshots: [], page_errors: [], blocked_requests: []};
const dependencies = new Set([...stats.compilation.fileDependencies, fileURLToPath(import.meta.url), path.join(root, 'app/globals.css')]);
for (const file of [...dependencies].sort()) {
  if (file.startsWith(root + path.sep) && !file.includes(path.sep + 'node_modules' + path.sep) && (await stat(file)).isFile())
    proof.inputs.push({path: path.relative(root, file), sha256: sha(await readFile(file))});
}
for (const file of ['components/v2/home/V2HomePage.tsx', 'src/features/home-search/components/HomeSearch.tsx',
  'src/features/home-search/model/useHomeSearch.ts', 'src/shared/discovery/DiscoveryLocationPicker.tsx'])
  assert.ok(proof.inputs.some(input => input.path === file), 'Actual source must be bundled: ' + file);
assert.equal(proof.inputs.some(input => /supabase\/browserClient|lib\/useAuth/.test(input.path)), false,
  'The anonymous homepage fixture must not load a profile/auth/database client.');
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
const paide = '99000000-0000-4000-8000-000000000001', helsinki = '99000000-0000-4000-8000-000000000003';
const form = () => page.getByRole('search', {name: /^(Otsi Selqirost|Search Selqiro)$/});
const keyword = () => form().getByLabel(/^(Märksõna|Keyword)$/, {exact: true});
const place = () => form().getByRole('combobox', {name: /^(Linn või piirkond|Town or region)$/});
const country = () => form().getByRole('combobox', {name: /^(Riik|Country)$/});
const submit = () => form().locator('button[type="submit"]');
const radio = tab => form().getByRole('radio', {name: {products: /^(Kuulutused|Listings)$/, services: /^(Teenused|Services)$/, jobs: /^(Töö|Jobs)$/}[tab]});
const selectTab = tab => radio(tab).locator('..').click();
const wholeCountry = () => form().getByRole('button', {name: /^(Vaata kõiki pakkumisi riigis|View all offers in)/});
const retry = () => form().getByRole('button', {name: /^(Proovi uuesti|Try again)$/});
const read = () => page.evaluate(() => ({requests: window.__homeSearch.requests, navigations: window.__homeSearch.navigations,
  forbidden: window.__homeSearch.forbiddenRequests}));
const enabled = value => page.waitForFunction(value => document.querySelector('form button[type="submit"]')?.disabled === !value, value);
const settle = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
async function ready(search = '', scenario = {}) {
  await page.goto(origin + '/fixture-setup');
  await page.evaluate(value => sessionStorage.setItem('home-search-fixture', JSON.stringify(value)), scenario);
  await page.goto(origin + '/v2' + (search ? '?' + search : '')); await form().waitFor();
  await page.waitForFunction(() => !!window.__homeSearch);
}
function context(expected, pathname = '/v2') {
  const url = new URL(page.url()); assert.equal(url.pathname, pathname);
  for (const [key, value] of Object.entries(expected)) assert.equal(url.searchParams.get(key), value, 'URL field ' + key);
  return url;
}
async function destination(tab, expected, before) {
  await page.waitForURL(url => url.pathname === '/v2/' + tab);
  await page.locator('[data-fixture-result-route]').waitFor();
  const url = context(expected, '/v2/' + tab);
  assert.ok([...url.searchParams.keys()].every(key => ['q', 'country', 'center'].includes(key)), 'Only common search context reaches discovery.');
  assert.equal((await read()).navigations.length, before + 1, 'Submit navigates exactly once.');
}
async function back() {await page.goBack(); await form().waitFor(); await enabled(true);}
async function record(name, details = {}) {
  const state = await read(); assert.deepEqual(state.forbidden, []);
  assert.ok(state.requests.every(request => request.path.startsWith('/api/discovery/locations') && request.credentials === 'same-origin'));
  proof.cases.push({name, ...details, requests: state.requests, navigations: state.navigations}); console.log('PASS ' + name);
}
async function screenshot(name) {
  const file = path.join(output, name); await page.screenshot({path: file, fullPage: true, animations: 'disabled'});
  proof.screenshots.push({file: name, sha256: sha(await readFile(file))});
}
async function choose(name) {
  await place().fill(name); await page.getByRole('option', {name: new RegExp('^' + name)}).waitFor();
  await place().press('ArrowDown'); await place().press('Enter');
}
try {
  browser = await chromium.launch({headless: true, executablePath, args: launchArgs}); proof.browser = browser.version();
  page = await browser.newPage({viewport: {width: 1280, height: 1000}, colorScheme: 'light'}); page.setDefaultTimeout(10000);
  page.on('pageerror', error => proof.page_errors.push(error.message));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin === origin) return route.continue();
    proof.blocked_requests.push(route.request().url()); return route.abort();
  });

  await ready(); await enabled(true);
  assert.equal(await radio('products').isChecked(), true); assert.equal(await country().inputValue(), 'EE');
  assert.equal(await keyword().inputValue(), ''); assert.equal(await place().inputValue(), '');
  assert.equal((await read()).requests.length, 0);
  assert.equal(await page.getByText('Männi Talu', {exact: true}).count(), 0);
  await screenshot('home-desktop-default.png');
  await keyword().fill('niiduk & tarvikud'); await country().selectOption('FI');
  for (const tab of ['services', 'jobs', 'products']) {
    await selectTab(tab); assert.equal(await radio(tab).isChecked(), true);
    assert.equal(await keyword().inputValue(), 'niiduk & tarvikud'); assert.equal(await country().inputValue(), 'FI');
    context({tab, q: 'niiduk & tarvikud', country: 'FI', center: null});
  }
  assert.equal((await read()).requests.length, 0); assert.equal((await read()).navigations.length, 0);
  await record('The initial homepage is a usable anonymous search; switching all domains preserves keyword/country without fetching offers.');

  await ready('q=niiduk&country=EE', {hold: ['select', 'resolve']});
  await place().fill('Paide'); await enabled(false); await place().press('Enter');
  await keyword().press('Enter'); assert.equal((await read()).navigations.length, 0);
  await place().focus(); await page.getByRole('option', {name: /^Paide/}).waitFor();
  await place().press('ArrowDown'); await place().press('Enter');
  await page.waitForFunction(() => window.__homeSearch.requests.some(request => request.action === 'select'));
  await form().getByText('Kinnitan valitud kohta…', {exact: true}).waitFor(); await enabled(false);
  context({q: 'niiduk', country: 'EE', center: null});
  await page.evaluate(() => window.__homeSearch.release('select'));
  await form().getByText('Kontrollin valitud kohta…', {exact: true}).waitFor(); await enabled(false);
  context({q: 'niiduk', country: 'EE', center: paide});
  await page.evaluate(() => window.__homeSearch.release('resolve')); await enabled(true);
  assert.equal(await place().inputValue(), 'Paide'); await screenshot('home-desktop-confirmed.png');
  let before = (await read()).navigations.length; await submit().click();
  await destination('products', {q: 'niiduk', country: 'EE', center: paide}, before);
  await back(); assert.equal(await keyword().inputValue(), 'niiduk'); assert.equal(await place().inputValue(), 'Paide');
  before = (await read()).navigations.length; await keyword().press('Enter');
  await destination('products', {q: 'niiduk', country: 'EE', center: paide}, before);
  await back();
  before = (await read()).navigations.length; await place().press('Enter');
  await destination('products', {q: 'niiduk', country: 'EE', center: paide}, before); await back();
  await record('Typed place/selection/center resolution each block submit; explicit selection unlocks keyword or confirmed-place Enter, and browser Back restores the confirmed search.');

  for (const tab of ['services', 'jobs']) {
    await selectTab(tab); assert.equal(await keyword().inputValue(), 'niiduk'); assert.equal(await place().inputValue(), 'Paide');
    context({tab, q: 'niiduk', country: 'EE', center: paide});
    before = (await read()).navigations.length; await submit().click();
    await destination(tab, {q: 'niiduk', country: 'EE', center: paide}, before); await back();
    assert.equal(await radio(tab).isChecked(), true);
  }
  await record('Services and jobs retain the confirmed country/center/keyword, submit to the correct discovery route, and restore their domain on Back.');

  await country().selectOption('FI'); await enabled(true);
  context({q: 'niiduk', country: 'FI', center: null}); assert.equal(await place().inputValue(), '');
  await choose('Helsinki'); await enabled(true); context({country: 'FI', center: helsinki, q: 'niiduk'});
  await place().fill('Unconfirmed place'); await enabled(false); await wholeCountry().click(); await enabled(true);
  context({country: 'FI', center: null, q: 'niiduk'}); assert.equal(await place().inputValue(), '');
  await record('Changing country drops the old center but retains the keyword; selecting a Finnish place works, and an explicit whole-country choice clears unfinished text.');

  await ready('q=labidas&country=EE', {hold: ['select']}); await choose('Paide');
  await page.waitForFunction(() => window.__homeSearch.requests.some(request => request.action === 'select'));
  await country().selectOption('FI'); await page.evaluate(() => window.__homeSearch.release('select'));
  await page.waitForFunction(() => window.__homeSearch.requests.some(request => request.action === 'select' && request.completed));
  await settle(); await enabled(true); context({q: 'labidas', country: 'FI', center: null});
  assert.equal(await place().inputValue(), ''); assert.equal((await read()).requests.find(request => request.action === 'select').aborted, true);
  await record('A deliberately late selection response cannot restore an Estonian center after the user changes to Finland.');

  for (const invalid of ['country=EE&center=not-a-center', 'country=EE&lat=58.8', 'country=EE&city=Paide']) {
    await ready('q=hoitud&' + invalid); await enabled(false);
    assert.equal((await read()).requests.length, 0); await keyword().press('Enter');
    assert.equal((await read()).navigations.length, 0); await wholeCountry().click(); await enabled(true);
    context({q: 'hoitud', country: 'EE', center: null, lat: null, city: null});
  }
  await record('Malformed center, raw coordinate and unconfirmed legacy-place URLs stay blocked until an explicit whole-country choice; the keyword survives recovery.');

  await ready('country=EE&q=one&q=two'); await enabled(false); await form().getByRole('alert').waitFor();
  await keyword().fill('parandatud'); await enabled(true); context({country: 'EE', q: 'parandatud'});
  assert.equal(new URL(page.url()).searchParams.getAll('q').length, 1);
  await keyword().dispatchEvent('compositionstart'); await enabled(false);
  const consumed = await keyword().evaluate(node => !node.dispatchEvent(new KeyboardEvent('keydown',
    {key: 'Enter', code: 'Enter', bubbles: true, cancelable: true, isComposing: true})));
  assert.equal(consumed, true, 'An IME Enter must be consumed by the keyword input.');
  assert.equal((await read()).navigations.length, 0);
  await keyword().dispatchEvent('compositionend'); await enabled(true);
  before = (await read()).navigations.length; await keyword().press('Enter');
  await destination('products', {country: 'EE', q: 'parandatud', center: null}, before);
  await record('Duplicate keyword parameters block submit until editing repairs them; a composing Enter is consumed, and the next completed keyword Enter submits once.');

  await ready('q=hoitud&country=EE&center=' + paide, {failures: {resolve: 503}});
  await retry().waitFor(); await enabled(false); context({center: paide, q: 'hoitud', country: 'EE'});
  await form().getByText('Seda otsingu asukohta ei saanud kinnitada. Vali riik ja koht uuesti.', {exact: true}).waitFor();
  await screenshot('home-center-error-retry.png');
  await page.evaluate(() => {window.__homeSearch.failures.resolve = null;}); await retry().click(); await enabled(true);
  assert.equal(await place().inputValue(), 'Paide'); context({center: paide, q: 'hoitud', country: 'EE'});
  await record('A failed center request is visible and blocks navigation without widening the search; explicit retry restores the same location.');

  for (const action of ['suggest', 'select']) {
    await ready('q=hoitud&country=EE', {failures: {[action]: 503}});
    if (action === 'suggest') await place().fill('Paide'); else await choose('Paide');
    await retry().waitFor(); await enabled(false);
    await form().getByText('Kohti ei saanud laadida. Valitud riik ei ole muutunud.', {exact: true}).waitFor();
    context({q: 'hoitud', country: 'EE', center: null});
    if (action === 'suggest') {
      await place().press('Tab'); await retry().waitFor(); await page.keyboard.press('Tab');
      assert.equal(await retry().evaluate(node => document.activeElement === node), true, 'Retry stays reachable when tabbing away from the place field.');
      await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Shift+Tab');
      assert.equal(await place().evaluate(node => document.activeElement === node), true);
    }
    await page.evaluate(action => {window.__homeSearch.failures[action] = null;}, action); await retry().click();
    await page.getByRole('option', {name: /^Paide/}).waitFor(); await place().press('ArrowDown'); await place().press('Enter');
    await enabled(true); context({q: 'hoitud', country: 'EE', center: paide});
    await record('A failed ' + action + ' request remains visible and blocked; retry plus explicit place selection recovers without profile writes.');
  }

  await ready('tab=services&q=lapio&country=FI&center=' + helsinki); await enabled(true);
  const desktopNav = page.getByRole('navigation', {name: 'Põhinavigatsioon', exact: true});
  await desktopNav.getByRole('link', {name: 'Töö', exact: true}).click();
  await page.locator('[data-fixture-result-route="/v2/jobs"]').waitFor(); context({q: 'lapio', country: 'FI', center: helsinki}, '/v2/jobs');
  await page.locator('[data-v2-header]').getByRole('link', {name: 'Selqiro', exact: true}).click();
  await form().waitFor(); await enabled(true); assert.equal(await radio('jobs').isChecked(), true);
  context({tab: 'jobs', q: 'lapio', country: 'FI', center: helsinki});
  await page.getByRole('combobox', {name: 'Keel', exact: true}).selectOption('en');
  await page.getByRole('search', {name: 'Search Selqiro', exact: true}).waitFor();
  assert.equal(await keyword().inputValue(), 'lapio'); assert.equal(await country().inputValue(), 'FI');
  assert.equal(await place().inputValue(), 'Helsinki'); assert.equal(await radio('jobs').isChecked(), true);
  await record('The real desktop header carries search context to jobs and the logo returns it to home; changing interface language preserves search state.');

  for (const width of [390, 320]) {
    await page.setViewportSize({width, height: 844});
    await ready('tab=services&q=aiatöö&country=EE&center=' + paide); await enabled(true);
    const geometry = await form().evaluate(node => ({innerWidth, scrollWidth: document.documentElement.scrollWidth,
      controls: [...node.querySelectorAll('input:not([type="radio"]),select,button[type="submit"]')].map(control => {
        const box = control.getBoundingClientRect(); return {tag: control.tagName, left: box.left, right: box.right, height: box.height};
      })}));
    assert.ok(geometry.scrollWidth <= width + 1, 'The ' + width + 'px page must not overflow horizontally.');
    for (const control of geometry.controls) {
      assert.ok(control.left >= -1 && control.right <= width + 1, 'A search control is outside the viewport: ' + JSON.stringify(control));
      assert.ok(control.height >= 44, 'Search controls retain a usable touch target.');
    }
    await submit().scrollIntoViewIfNeeded();
    assert.equal(await submit().evaluate(node => {const box = node.getBoundingClientRect(); const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2); return node === hit || node.contains(hit);}), true,
      'The mobile navigation must not cover the search button.');
    await page.evaluate(() => scrollTo(0, 0)); await screenshot('home-mobile-' + width + '.png');
    const mobileNav = page.getByRole('navigation', {name: 'Mobiili põhimenüü', exact: true});
    await mobileNav.getByRole('link', {name: 'Leia', exact: true}).click();
    await page.locator('[data-fixture-result-route="/v2/products"]').waitFor(); context({q: 'aiatöö', country: 'EE', center: paide}, '/v2/products');
    await mobileNav.getByRole('link', {name: 'Avaleht', exact: true}).click(); await form().waitFor(); await enabled(true);
    assert.equal(await radio('products').isChecked(), true); context({q: 'aiatöö', country: 'EE', center: paide});
    before = (await read()).navigations.length; await submit().click();
    await destination('products', {q: 'aiatöö', country: 'EE', center: paide}, before);
    await record(width + 'px: real header/mobile navigation and form fit, controls remain reachable, and mobile navigation/submit preserve context.', {geometry});
  }
  assert.deepEqual(proof.page_errors, [], 'Browser JavaScript errors'); assert.deepEqual(proof.blocked_requests, [], 'Unexpected external requests');
} catch (error) {
  proof.failures.push({message: error.message, stack: error.stack});
  if (page) {
    try {await screenshot('failure.png'); proof.failure_text = await page.locator('body').innerText(); proof.failure_state = await read();} catch {}
  }
} finally {
  proof.input_drift = [];
  for (const input of proof.inputs) if (sha(await readFile(path.join(root, input.path))) !== input.sha256) proof.input_drift.push(input.path);
  if (proof.input_drift.length) proof.failures.push({message: 'Candidate source changed during this run.', paths: proof.input_drift});
  proof.finished_at = new Date().toISOString(); proof.passed = proof.failures.length === 0;
  await writeFile(path.join(output, 'report.json'), JSON.stringify(proof, null, 2) + '\n');
  await browser?.close(); await new Promise(resolve => server.close(resolve));
}
console.log(JSON.stringify({passed: proof.passed, cases: proof.cases.length, failures: proof.failures.map(value => value.message), output}));
if (!proof.passed) process.exitCode = 1;
