// Real Next production routing, shared header and browser history. Result reads
// are deliberately unavailable; every nonlocal browser HTTP request is blocked.
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {readFile, writeFile, mkdir, readdir, access} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createServer} from 'node:net';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const output = path.resolve(process.env.SELQIRO_HOME_NATIVE_OUTPUT || path.join(root, '../checks/home-search-native-next'));
assert.ok(!output.startsWith(root + path.sep), 'Keep the native navigation proof outside the repository.');
const sha = data => createHash('sha256').update(data).digest('hex');
await mkdir(output, {recursive: true});
const proof = {format: 'selqiro-home-search-native-next-v1', started_at: new Date().toISOString(),
  boundary: 'Actual Next 16 production server, built routes, React hydration, router.push, Next Link, browser Back, shared header/mobile navigation and production CSS. Fresh anonymous browser context uses English by default. Every nonlocal browser HTTP request receives a local synthetic failure; same-origin API requests are blocked too. No result rows, Supabase database, place/provider service, hosted deployment or real account behavior is verified.',
  cases: [], failures: [], page_errors: [], blocked_external_http: [], blocked_local_api: [], screenshots: [],
  source_sha256: {}, build_sha256: {}, cleanup: {browser_closed: false, server_group_stopped: false}};
const sources = ['tests/home-search/native-next-smoke.mjs', 'app/v2/page.tsx', 'app/v2/layout.tsx',
  'app/v2/services/page.tsx', 'app/v2/jobs/page.tsx', 'app/v2/products/page.tsx',
  'components/v2/home/V2HomePage.tsx', 'components/v2/layout/V2Shell.tsx', 'components/v2/layout/V2Header.tsx',
  'src/features/home-search/components/HomeSearch.tsx', 'src/features/home-search/model/useHomeSearch.ts',
  'src/features/home-search/model/homeSearchMessages.ts', 'src/features/v2-shell/components/V2MobileNavigation.tsx',
  'src/shared/discovery/DiscoveryNavigationLink.tsx', 'src/shared/discovery/discoveryLocation.ts',
  'src/shared/discovery/useDiscoveryUrl.ts', 'src/shared/discovery/useDiscoveryCenter.ts',
  'src/shared/discovery/DiscoveryLocationPicker.tsx', 'src/shared/i18n/V2LanguageProvider.tsx',
  'src/shared/config/v2Integration.ts', 'app/globals.css', 'package.json', 'package-lock.json', 'next.config.ts'];
for (const name of sources) proof.source_sha256[name] = sha(await readFile(path.join(root, name)));
proof.source_hash_scope = 'The named homepage, shell, navigation, URL, location and route inputs plus build configuration; not a claim to hash every dependency.';
proof.build_id = (await readFile(path.join(root, '.next/BUILD_ID'), 'utf8')).trim();
proof.next_version = JSON.parse(await readFile(path.join(root, 'node_modules/next/package.json'), 'utf8')).version;
assert.equal(proof.next_version, '16.4.6');
const manifestName = '.next/server/app-paths-manifest.json';
const routes = JSON.parse(await readFile(path.join(root, manifestName), 'utf8'));
const artifacts = ['.next/BUILD_ID', manifestName, ...['/v2/page', '/v2/services/page', '/v2/jobs/page', '/v2/products/page']
  .map(name => {assert.ok(routes[name]); return '.next/server/' + routes[name];})];
async function cssFiles(directory) {
  return (await Promise.all((await readdir(directory, {withFileTypes: true})).map(entry => entry.isDirectory()
    ? cssFiles(path.join(directory, entry.name)) : entry.name.endsWith('.css') ? [path.join(directory, entry.name)] : []))).flat();
}
const css = await cssFiles(path.join(root, '.next/static')); assert.ok(css.length);
artifacts.push(...css.map(name => path.relative(root, name)));
for (const name of artifacts) proof.build_sha256[name] = sha(await readFile(path.join(root, name)));
for (const name of ['.env', '.env.local', '.env.production', '.env.production.local']) {
  const exists = await access(path.join(root, name)).then(() => true, () => false);
  assert.equal(exists, false, 'Use only explicit synthetic server settings, without environment files.');
}

let server, browser, page, exitResult, exitPromise, stdout = '', stderr = '';
const capture = (previous, chunk) => (previous + chunk.toString('utf8')).slice(-1024 * 1024);
const record = (name, details = {}) => {proof.cases.push({name, ...details}); console.log('PASS ' + name);};
const screenshot = async name => {
  await page.screenshot({path: path.join(output, name), fullPage: true});
  proof.screenshots.push({file: name, sha256: sha(await readFile(path.join(output, name)))});
};
function groupExists() {
  if (!server?.pid) return false;
  try {process.kill(-server.pid, 0); return true;} catch (error) {if (error.code === 'ESRCH') return false; throw error;}
}
async function stopServer() {
  if (!server?.pid) {proof.cleanup.server_group_stopped = true; return;}
  if (groupExists()) process.kill(-server.pid, 'SIGTERM');
  for (let count = 0; count < 50 && groupExists(); count++) await delay(100);
  if (groupExists()) process.kill(-server.pid, 'SIGKILL');
  for (let count = 0; count < 30 && groupExists(); count++) await delay(100);
  proof.cleanup.server_group_stopped = !groupExists();
  if (exitResult === undefined) await Promise.race([exitPromise, delay(1000)]);
  proof.cleanup.server_exit = exitResult ?? {unconfirmed: true};
  assert.equal(proof.cleanup.server_group_stopped, true, 'The owned Next process group must be stopped.');
}

try {
  const reserve = createServer();
  await new Promise((resolve, reject) => {reserve.once('error', reject); reserve.listen(0, '127.0.0.1', resolve);});
  const port = reserve.address().port;
  await new Promise((resolve, reject) => reserve.close(error => error ? reject(error) : resolve()));
  const origin = 'http://127.0.0.1:' + port; proof.origin = origin;
  const serverEnv = {PATH: process.env.PATH, LANG: 'C.UTF-8', NODE_ENV: 'production', NEXT_TELEMETRY_DISABLED: '1',
    NEXT_PUBLIC_SUPABASE_URL: 'https://selqiro-build.invalid', NEXT_PUBLIC_SUPABASE_ANON_KEY: 'synthetic-home-build',
    NEXT_PUBLIC_SELQIRO_V2_LOCAL_INTEGRATION: 'v1'};
  server = spawn(process.execPath, [path.join(root, 'node_modules/next/dist/bin/next'), 'start', '--hostname', '127.0.0.1', '--port', String(port)],
    {cwd: root, env: serverEnv, detached: true, stdio: ['ignore', 'pipe', 'pipe']});
  server.stdout.on('data', chunk => {stdout = capture(stdout, chunk);});
  server.stderr.on('data', chunk => {stderr = capture(stderr, chunk);});
  exitPromise = new Promise(resolve => {
    server.once('exit', (code, signal) => {exitResult = {code, signal}; resolve(exitResult);});
    server.once('error', error => {exitResult = {error: error.message}; resolve(exitResult);});
  });
  let ready = false;
  for (let count = 0; count < 100; count++) {
    assert.equal(exitResult, undefined, 'Next must remain running during startup.');
    try {const response = await fetch(origin + '/v2', {signal: AbortSignal.timeout(700)}); await response.arrayBuffer(); ready = response.status === 200;}
    catch { /* The owned local server may still be starting. */ }
    if (ready) break;
    await delay(150);
  }
  assert.equal(ready, true, 'The built Next homepage must become ready.');
  const moduleRoot = process.env.SELQIRO_HOME_NATIVE_BROWSER_MODULES || process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;
  const {chromium} = moduleRoot ? require(path.join(moduleRoot, 'playwright')) : require('playwright');
  const helperPath = process.env.SELQIRO_HOME_NATIVE_BROWSER_HELPER || path.join(root, '../ui-test-tools/node_modules/@sparticuz/chromium/build/index.js');
  const imported = await import(pathToFileURL(helperPath).href), helper = imported.default || imported;
  browser = await chromium.launch({headless: true, executablePath: await helper.executablePath(), args: helper.args});
  proof.browser = browser.version();
  const context = await browser.newContext({viewport: {width: 1280, height: 900}, serviceWorkers: 'block'});
  await context.route('**/*', route => {
    const request = route.request(), url = new URL(request.url());
    if (url.origin === origin && !url.pathname.startsWith('/api/')) return route.continue();
    const record = {method: request.method(), origin: url.origin, path: url.pathname, resource_type: request.resourceType()};
    (url.origin === origin ? proof.blocked_local_api : proof.blocked_external_http).push(record);
    return route.fulfill({status: 503, contentType: 'application/json',
      body: JSON.stringify({code: 'SYNTHETIC_OFFLINE', message: 'Service reads are unavailable in the local navigation smoke.'})});
  });
  page = await context.newPage(); page.setDefaultTimeout(12_000); page.setDefaultNavigationTimeout(15_000);
  page.on('pageerror', error => proof.page_errors.push(error.message));
  const form = () => page.getByRole('search', {name: 'Search Selqiro', exact: true});
  const keyword = () => form().getByRole('searchbox', {name: 'Keyword', exact: true});
  const country = () => form().getByRole('combobox', {name: 'Country', exact: true});
  const radio = tab => form().getByRole('radio', {name: {products: 'Listings', services: 'Services', jobs: 'Jobs'}[tab], exact: true});
  const header = () => page.locator('[data-v2-header]');
  const desktopNav = () => header().getByRole('navigation', {name: 'Main navigation', exact: true});
  const checked = async (tab, query = 'repair', countryCode = 'FI') => {
    await form().waitFor(); await page.waitForFunction(() => document.documentElement.lang === 'en');
    assert.equal(await keyword().inputValue(), query); assert.equal(await country().inputValue(), countryCode);
    assert.equal(await radio(tab).isChecked(), true);
    assert.equal(await form().locator('button[type="submit"]').isEnabled(), true);
  };
  const at = (pathname, query = 'repair', countryCode = 'FI', tab) => {
    const url = new URL(page.url()); assert.equal(url.pathname, pathname);
    assert.equal(url.searchParams.get('q'), query); assert.equal(url.searchParams.get('country'), countryCode);
    assert.equal(url.searchParams.get('center'), null);
    if (tab !== undefined) assert.equal(url.searchParams.get('tab'), tab);
    else assert.equal(url.searchParams.has('tab'), false);
    return url.pathname + url.search;
  };
  const routeReady = async pathname => {
    await page.waitForURL(url => url.pathname === pathname);
    await page.locator('main h1').waitFor();
    if (pathname !== '/v2') await form().waitFor({state: 'detached'});
  };
  const sameDocument = async () => assert.equal(await page.evaluate(() => window.__selqiroNativeDocument), 'native-next-home-search');
  const fits = async () => {
    const geometry = await page.evaluate(() => ({viewport: innerWidth, document: document.documentElement.scrollWidth}));
    assert.ok(geometry.document <= geometry.viewport, JSON.stringify(geometry)); return geometry;
  };

  await page.goto(origin + '/v2?country=FI&q=repair&tab=services');
  await checked('services');
  await header().getByRole('link', {name: /^Sign in(?: \/ Create account)?$/}).waitFor();
  await page.evaluate(() => {window.__selqiroNativeDocument = 'native-next-home-search';});
  await screenshot('native-home-desktop.png');
  record('Fresh signed-out native homepage hydrates in English with services, repair and Finland selected', {url: at('/v2', 'repair', 'FI', 'services')});

  await form().getByRole('button', {name: 'Search services', exact: true}).click();
  await routeReady('/v2/services'); await sameDocument();
  const services = at('/v2/services');
  await page.goBack(); await routeReady('/v2'); await checked('services'); await sameDocument();
  record('Real router.push opens services with the common search; browser Back restores homepage radio and keyword',
    {destination: services, returned: at('/v2', 'repair', 'FI', 'services')});

  await desktopNav().getByRole('link', {name: 'Jobs', exact: true}).click();
  await routeReady('/v2/jobs'); at('/v2/jobs'); await sameDocument();
  await desktopNav().getByRole('link', {name: 'Home', exact: true}).click();
  await routeReady('/v2'); await checked('jobs'); await sameDocument();
  record('Actual header Jobs then Home links restore the jobs choice with the same query and country', {url: at('/v2', 'repair', 'FI', 'jobs')});

  await desktopNav().getByRole('link', {name: 'Services', exact: true}).click();
  await routeReady('/v2/services'); at('/v2/services');
  await header().getByRole('link', {name: 'Selqiro', exact: true}).click();
  await routeReady('/v2'); await checked('services'); await sameDocument();
  record('Actual header logo returns from services to the service choice and preserves common search', {url: at('/v2', 'repair', 'FI', 'services')});

  await page.setViewportSize({width: 390, height: 844});
  await keyword().fill('Türi remont + transport');
  await country().selectOption('LV');
  await checked('services', 'Türi remont + transport', 'LV');
  const mobileGeometry = await fits();
  const find = page.getByRole('navigation', {name: 'Mobile main navigation', exact: true}).getByRole('link', {name: 'Find', exact: true});
  const findUrl = new URL(await find.getAttribute('href'), origin);
  assert.equal(findUrl.searchParams.get('q'), 'Türi remont + transport'); assert.equal(findUrl.searchParams.get('country'), 'LV');
  await screenshot('native-home-mobile.png');
  await find.click(); await routeReady('/v2/products'); await sameDocument();
  const products = at('/v2/products', 'Türi remont + transport', 'LV'); const resultGeometry = await fits();
  await page.goBack(); await routeReady('/v2'); await checked('services', 'Türi remont + transport', 'LV'); await sameDocument();
  record('Mobile Find uses the live edited Unicode query and country; Back restores homepage controls without overflow',
    {destination: products, returned: at('/v2', 'Türi remont + transport', 'LV', 'services'), home_geometry: mobileGeometry, result_geometry: resultGeometry});

  assert.deepEqual(proof.page_errors, []);
  assert.deepEqual(proof.blocked_local_api, [], 'Whole-country navigation should need no local location/API route.');
  assert.ok(proof.blocked_external_http.every(row => row.origin === 'https://selqiro-build.invalid'), 'The build must use only the synthetic remote origin.');
  for (const [name, digest] of Object.entries(proof.source_sha256)) assert.equal(sha(await readFile(path.join(root, name))), digest, 'Source changed: ' + name);
  for (const [name, digest] of Object.entries(proof.build_sha256)) assert.equal(sha(await readFile(path.join(root, name))), digest, 'Build changed: ' + name);
  proof.source_and_build_unchanged = true;
  record('No JavaScript page errors, no place/API requests, and every external read was blocked locally');
} catch (error) {
  proof.failures.push({message: error.message, stack: error.stack});
  if (page) {try {await screenshot('native-next-failure.png');} catch { /* Keep the original error. */ }}
} finally {
  if (browser) {try {await browser.close(); proof.cleanup.browser_closed = true;} catch (error) {proof.failures.push({cleanup: 'browser', message: error.message});}}
  try {await stopServer();} catch (error) {proof.failures.push({cleanup: 'server', message: error.message});}
  proof.server_log_sha256 = {stdout: sha(stdout), stderr: sha(stderr)};
  await writeFile(path.join(output, 'server.stdout.log'), stdout);
  await writeFile(path.join(output, 'server.stderr.log'), stderr);
  proof.status = proof.failures.length ? 'FAIL' : 'PASS'; proof.finished_at = new Date().toISOString();
  await writeFile(path.join(output, 'report.json'), JSON.stringify(proof, null, 2) + '\n');
}
console.log(JSON.stringify({status: proof.status, cases: proof.cases.length, failures: proof.failures.map(value => value.message),
  build_id: proof.build_id, cleanup: proof.cleanup, output}));
if (proof.failures.length) process.exitCode = 1;
