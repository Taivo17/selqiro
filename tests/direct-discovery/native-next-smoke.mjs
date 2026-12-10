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
const output = path.resolve(process.env.SELQIRO_DIRECT_NATIVE_OUTPUT || path.join(root, '../checks/direct-discovery-native-next'));
assert.ok(!output.startsWith(root + path.sep), 'Keep the native navigation proof outside the repository.');
const sha = data => createHash('sha256').update(data).digest('hex');
await mkdir(output, {recursive: true});
const proof = {format: 'selqiro-direct-discovery-native-next-v1', started_at: new Date().toISOString(),
  boundary: 'Actual Next 16 production server, root and /v2 redirects, built discovery routes, React hydration, Next Link, browser Back, header/mobile navigation and production CSS. Fresh anonymous browser context uses English by default. Every nonlocal browser HTTP request receives a local synthetic failure; same-origin API requests are blocked too. No result rows, Supabase database, place/provider service, hosted deployment or real account behavior is verified.',
  cases: [], failures: [], page_errors: [], blocked_external_http: [], blocked_local_api: [], screenshots: [],
  source_sha256: {}, build_sha256: {}, cleanup: {browser_closed: false, server_group_stopped: false}};
const sources = ['tests/direct-discovery/native-next-smoke.mjs', 'app/page.tsx', 'app/v2/page.tsx', 'app/v2/layout.tsx',
  'app/v2/services/page.tsx', 'app/v2/jobs/page.tsx', 'app/v2/products/page.tsx', 'src/shared/discovery/discoveryEntry.ts',
  'components/v2/layout/V2Shell.tsx', 'components/v2/layout/V2Header.tsx', 'src/features/v2-shell/components/V2MobileNavigation.tsx',
  'src/features/v2-shell/components/V2DiscoveryTypeSwitcher.tsx', 'src/features/public-listing-search/components/ListingSearchPage.tsx',
  'src/shared/discovery/LocationResults.tsx', 'src/shared/discovery/locationSearchClient.ts', 'src/shared/discovery/useLocationResults.ts',
  'src/shared/discovery/DiscoveryNavigationLink.tsx', 'src/shared/discovery/discoveryLocation.ts', 'src/shared/discovery/useDiscoveryUrl.ts',
  'src/shared/discovery/useDiscoveryCenter.ts', 'src/shared/discovery/DiscoveryLocationPicker.tsx', 'src/shared/i18n/V2LanguageProvider.tsx',
  'src/shared/config/v2Integration.ts', 'app/globals.css', 'package.json', 'package-lock.json', 'next.config.ts'];
for (const name of sources) proof.source_sha256[name] = sha(await readFile(path.join(root, name)));
proof.source_hash_scope = 'The named entry, discovery, shell, navigation, location and route inputs plus build configuration; not a claim to hash every dependency.';
proof.build_id = (await readFile(path.join(root, '.next/BUILD_ID'), 'utf8')).trim();
proof.next_version = JSON.parse(await readFile(path.join(root, 'node_modules/next/package.json'), 'utf8')).version;
assert.equal(proof.next_version, '16.4.6');
const manifestName = '.next/server/app-paths-manifest.json';
const routes = JSON.parse(await readFile(path.join(root, manifestName), 'utf8'));
const artifacts = ['.next/BUILD_ID', manifestName, ...['/page', '/v2/page', '/v2/services/page', '/v2/jobs/page', '/v2/products/page']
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
  assert.equal(ready, true, 'The built Next discovery route must become ready.');
  const moduleRoot = process.env.SELQIRO_DIRECT_NATIVE_BROWSER_MODULES || process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;
  const {chromium} = moduleRoot ? require(path.join(moduleRoot, 'playwright')) : require('playwright');
  const helperPath = process.env.SELQIRO_DIRECT_NATIVE_BROWSER_HELPER || path.join(root, '../ui-test-tools/node_modules/@sparticuz/chromium/build/index.js');
  const imported = await import(pathToFileURL(helperPath).href), helper = imported.default || imported;
  browser = await chromium.launch({headless: true, executablePath: await helper.executablePath(), args: helper.args});
  proof.browser = browser.version();
  const context = await browser.newContext({viewport: {width: 1280, height: 900}, serviceWorkers: 'block'});
  await context.route('**/*', route => {
    const request = route.request(), url = new URL(request.url());
    if (url.origin === origin && !url.pathname.startsWith('/api/')) return route.continue();
    let args = null; try {args = request.postDataJSON();} catch {}
    const record = {method: request.method(), origin: url.origin, path: url.pathname, resource_type: request.resourceType(),
      query: args?.p_filters?.query, country: args?.p_country_code, center: args?.p_center_id};
    (url.origin === origin ? proof.blocked_local_api : proof.blocked_external_http).push(record);
    return route.fulfill({status: 503, contentType: 'application/json',
      body: JSON.stringify({code: 'SYNTHETIC_OFFLINE', message: 'Service reads are unavailable in the local navigation smoke.'})});
  });
  page = await context.newPage(); page.setDefaultTimeout(12_000); page.setDefaultNavigationTimeout(15_000);
  page.on('pageerror', error => proof.page_errors.push(error.message));
  const center = '98000000-0000-4000-8000-000000000001';
  const redirects = [
    ['/', '/v2/products'], ['/v2', '/v2/products'],
    ['/?country=FI&q=%C3%95mblus+remont&category=tools', '/v2/products'],
    ['/v2?tab=services&country=FI&q=repair&category=tools', '/v2/services'],
    ['/?tab=jobs&country=EE&q=driver', '/v2/jobs'],
    ['/v2?tab=products', '/v2/products'],
    ['/v2?tab=jobs&tab=services&q=one&q=two&center=' + center, '/v2/products'],
    ['/?country=EE&country=FI&center=' + center, '/v2/products'],
    ['/v2?center=' + center + '&q=kept', '/v2/products'],
  ];
  const redirectProof = [];
  for (const [source, target] of redirects) {
    const response = await fetch(origin + source, {redirect: 'manual', signal: AbortSignal.timeout(10000)});
    await response.arrayBuffer(); assert.equal(response.status, 307, 'Native entry redirect: ' + source);
    const destination = new URL(response.headers.get('location'), origin), original = new URL(source, origin);
    assert.equal(destination.origin, origin); assert.equal(destination.pathname, target);
    original.searchParams.delete('tab');
    assert.deepEqual([...new Set(destination.searchParams.keys())].sort(), [...new Set(original.searchParams.keys())].sort());
    for (const key of original.searchParams.keys()) assert.deepEqual(destination.searchParams.getAll(key), original.searchParams.getAll(key), source + ':' + key);
    redirectProof.push({source, status: response.status, destination: destination.pathname + destination.search});
  }
  record('Real HTTP root and /v2 entry redirects open canonical discovery; a single legacy tab is honored and every other query value/duplicate is preserved.', {redirects: redirectProof});

  const header = () => page.locator('[data-v2-header]');
  const desktopNav = () => header().getByRole('navigation', {name: 'Main navigation', exact: true});
  const types = () => page.getByRole('navigation', {name: 'Choose content type', exact: true});
  const mobile = () => page.getByRole('navigation', {name: 'Mobile main navigation', exact: true});
  const keyword = () => page.locator('main input[type="search"]');
  const country = () => page.getByRole('combobox', {name: 'Country', exact: true});
  const readyRoute = async pathname => {await page.waitForURL(url => url.pathname === pathname); await page.locator('main h1').waitFor(); await country().waitFor();};
  const at = (pathname, expected = {}) => {
    const url = new URL(page.url()); assert.equal(url.pathname, pathname);
    for (const [key, value] of Object.entries(expected)) assert.deepEqual(url.searchParams.getAll(key), Array.isArray(value) ? value : value === null ? [] : [value]);
    return url.pathname + url.search;
  };
  const sameDocument = async () => assert.equal(await page.evaluate(() => window.__selqiroDirectDocument), 'actual-next-discovery');
  const domainNav = async width => {
    assert.equal(await desktopNav().isVisible(), width >= 768); assert.equal(await types().isVisible(), width < 768);
    for (const name of ['Listings', 'Services', 'Jobs']) {
      let visible = 0;
      for (const link of await page.getByRole('link', {name, exact: true}).all()) if (await link.isVisible()) visible++;
      assert.equal(visible, 1, 'One visible domain choice: ' + name);
    }
    assert.equal(await page.getByRole('link', {name: 'Home', exact: true}).count(), 0);
    if (width < 768) {assert.equal(await types().getByRole('link').count(), 3); assert.equal(await mobile().getByRole('link').count(), 4);}
  };

  await page.goto(origin + '/'); await readyRoute('/v2/products');
  await page.waitForFunction(() => document.documentElement.lang === 'en');
  await header().getByRole('link', {name: /^Sign in(?: \/ Create account)?$/}).waitFor(); await domainNav(1280);
  assert.equal(await keyword().inputValue(), '');
  assert.equal(await page.getByRole('search', {name: 'Search Selqiro', exact: true}).count(), 0);
  await page.getByText('Offers could not be loaded. Try again.', {exact: true}).waitFor();
  assert.ok(proof.blocked_external_http.some(row => row.path.endsWith('/search_public_marketplace_location_v1') && row.query === '' && row.country === 'EE' && row.center === null));
  await screenshot('native-direct-desktop.png');
  record('A fresh real Next root visit hydrates listings directly, starts its empty-keyword public read and has no separate home form; the controlled offline read is visible.');

  await page.goto(origin + '/v2?tab=services&country=FI&q=repair'); await readyRoute('/v2/services');
  assert.equal(await keyword().inputValue(), 'repair'); assert.equal(await country().inputValue(), 'FI');
  await page.evaluate(() => {window.__selqiroDirectDocument = 'actual-next-discovery';});
  await desktopNav().getByRole('link', {name: 'Jobs', exact: true}).click(); await readyRoute('/v2/jobs'); await sameDocument();
  at('/v2/jobs', {country: 'FI', q: 'repair', tab: null});
  await header().getByRole('link', {name: 'Selqiro', exact: true}).click(); await readyRoute('/v2/products'); await sameDocument();
  at('/v2/products', {country: 'FI', q: 'repair', tab: null});
  await page.goBack(); await readyRoute('/v2/jobs'); await sameDocument(); at('/v2/jobs', {country: 'FI', q: 'repair'});
  record('Actual Next domain links and the Selqiro logo retain country/query; the logo opens products and browser Back returns to jobs in the same document.');

  for (const query of ['country=EE&country=FI&q=kept', 'center=' + center + '&q=kept']) {
    const start = proof.blocked_external_http.length;
    await page.goto(origin + '/v2?' + query); await readyRoute('/v2/products');
    await page.getByText('This search location could not be verified. Choose a country and place again.', {exact: true}).waitFor();
    const expected = new URLSearchParams(query);
    for (const key of ['country', 'center', 'q']) assert.deepEqual(new URL(page.url()).searchParams.getAll(key), expected.getAll(key));
    await desktopNav().getByRole('link', {name: 'Services', exact: true}).click(); await readyRoute('/v2/services');
    await page.getByText('This search location could not be verified. Choose a country and place again.', {exact: true}).waitFor();
    for (const key of ['country', 'center', 'q']) assert.deepEqual(new URL(page.url()).searchParams.getAll(key), expected.getAll(key));
    assert.equal(proof.blocked_external_http.slice(start).some(row => /\/search_public_.*_location_v1$/.test(row.path)), false);
  }
  record('Hydrated canonical routes retain duplicate-country and missing-country center errors through real links and never issue a broader search read.');

  for (const width of [390, 320]) {
    await page.setViewportSize({width, height: 844}); await page.goto(origin + '/?country=FI&q=repair');
    await readyRoute('/v2/products'); await domainNav(width);
    const geometry = await page.evaluate(() => ({width: innerWidth, scrollWidth: document.documentElement.scrollWidth}));
    assert.equal(geometry.scrollWidth, width);
    await types().getByRole('link', {name: 'Services', exact: true}).click(); await readyRoute('/v2/services');
    at('/v2/services', {country: 'FI', q: 'repair'});
    await mobile().getByRole('link', {name: 'Find', exact: true}).click(); await readyRoute('/v2/products');
    at('/v2/products', {country: 'FI', q: 'repair'}); await domainNav(width);
    await screenshot('native-direct-mobile-' + width + '.png');
    record(width + 'px: real Next entry, three visible domain choices and four bottom actions work without overflow or a home route.', {geometry});
  }
  assert.deepEqual(proof.page_errors, []);
  assert.ok(proof.blocked_external_http.every(row => row.origin === 'https://selqiro-build.invalid'), 'The build must use only the synthetic remote origin.');
  assert.ok(proof.blocked_local_api.every(row => row.path === '/api/discovery/locations'));
  for (const [name, digest] of Object.entries(proof.source_sha256)) assert.equal(sha(await readFile(path.join(root, name))), digest, 'Source changed: ' + name);
  for (const [name, digest] of Object.entries(proof.build_sha256)) assert.equal(sha(await readFile(path.join(root, name))), digest, 'Build changed: ' + name);
  proof.source_and_build_unchanged = true;
  record('Source/build hashes are stable; all service requests were intercepted locally and no browser JavaScript error occurred.');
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
