// Source-bound browser checks: actual featured management UI/client/controller,
// synthetic account and HTTP responses, and the candidate's production CSS.
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {mkdir, readFile, writeFile, readdir, stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';

const require = createRequire(import.meta.url), root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const output = path.resolve(process.env.SELQIRO_FEATURED_MANAGEMENT_OUTPUT || path.join(root, '../checks/featured-management-browser'));
assert.ok(!output.startsWith(root + path.sep), 'Keep generated browser proof outside source and build.');
await mkdir(output, {recursive: true});
const fixture = path.join(root, 'tests/featured-management-browser/fixture.jsx'), loader = path.join(output, 'typescript-loader.cjs');
await writeFile(loader, 'const ts=require(' + JSON.stringify(require.resolve('typescript')) + ');module.exports=function(source){return ts.transpileModule(source,{fileName:this.resourcePath,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;};');
const mocks = new Map(), mockSources = {
  'src/shared/i18n/V2LanguageProvider.tsx': 'export {useFixtureTranslation as useV2Translation} from ' + JSON.stringify(fixture) + ';',
  'src/features/listing-conversation/model/useConversationActor.ts': 'export function useConversationActor(){throw new Error("Synthetic View must not access the real account hook");}',
};
for (const [index, [name, content]] of Object.entries(mockSources).entries()) {
  const file = path.join(output, 'mock-' + index + '.jsx'); await writeFile(file, content); mocks.set(name, file);
}
const webpack = require('next/dist/compiled/webpack/webpack').webpack;
const compiler = webpack({mode: 'development', devtool: false, target: 'web', context: root, entry: fixture,
  output: {path: output, filename: 'app.js'}, optimization: {minimize: false},
  resolve: {alias: {'@': root}, extensions: ['.tsx', '.ts', '.jsx', '.js'], modules: [path.join(root, 'node_modules'), 'node_modules']},
  module: {rules: [{test: /\.(?:tsx?|jsx)$/, exclude: /node_modules/, use: [{loader}]}]},
  plugins: [new webpack.NormalModuleReplacementPlugin(/.*/, resource => {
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
if (stats.hasErrors()) throw new Error(stats.toString({all: false, errors: true}));
const sha = value => createHash('sha256').update(value).digest('hex');
const proof = {format: 'selqiro-featured-management-browser-v1', startedAt: new Date().toISOString(),
  boundary: 'Actual FeaturedManagementView, FeaturedOfferAction, dialog, session, bounded HTTP helper, strict response parsers and sessionStorage journal in React StrictMode/Chromium using candidate production CSS. Fixture offer wrappers replace the wider My Area lists. The authenticated actor, profile switch and server responses are synthetic. Does not verify hosted admin membership, Supabase deployment, real paid entitlements, the complete Next router or real account sign-in.',
  mocks: Object.keys(mockSources), inputs: [], css: [], cases: [], screenshots: [], pageErrors: [], blockedRequests: [], failures: []};
for (const file of [...new Set([...stats.compilation.fileDependencies, fileURLToPath(import.meta.url), path.join(root, 'app/globals.css')])].sort()) {
  if (file.startsWith(root + path.sep) && !file.includes('/node_modules/') && (await stat(file)).isFile())
    proof.inputs.push({path: path.relative(root, file), sha256: sha(await readFile(file))});
}
for (const relative of ['components/FeaturedManagementProvider.tsx', 'components/FeaturedManagementDialog.tsx',
  'model/featuredManagementSession.ts', 'model/featuredManagementClient.ts', 'model/featuredPendingJournal.ts'])
  assert.ok(proof.inputs.some(input => input.path === 'src/features/featured-management/' + relative), 'Actual management source must be bundled: ' + relative);
async function cssFiles(directory) {
  return (await Promise.all((await readdir(directory, {withFileTypes: true})).map(entry => entry.isDirectory()
    ? cssFiles(path.join(directory, entry.name)) : entry.name.endsWith('.css') ? [path.join(directory, entry.name)] : []))).flat();
}
const cssPaths = (await cssFiles(path.join(root, '.next/static'))).sort(); assert.ok(cssPaths.length, 'Build the candidate first.');
const cssParts = await Promise.all(cssPaths.map(file => readFile(file))), css = Buffer.concat(cssParts), js = await readFile(path.join(output, 'app.js'));
proof.css = cssPaths.map((file, index) => ({path: path.relative(root, file), sha256: sha(cssParts[index])}));
proof.buildId = (await readFile(path.join(root, '.next/BUILD_ID'), 'utf8')).trim(); proof.bundleSha256 = sha(js);
const html = '<!doctype html><html lang="et"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/app.css"></head><body><div id="root"></div><script src="/app.js"></script></body></html>';
const server = createServer((request, response) => {
  if (request.url === '/app.js') {response.setHeader('content-type', 'application/javascript'); response.end(js);}
  else if (request.url === '/app.css') {response.setHeader('content-type', 'text/css'); response.end(css);}
  else if (request.url === '/setup') {response.setHeader('content-type', 'text/html'); response.end('<!doctype html><title>Fixture setup</title>');}
  else if (request.url === '/v2/my-area') {response.setHeader('content-type', 'text/html; charset=utf-8'); response.end(html);}
  else {response.statusCode = 404; response.end();}
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve)); const origin = 'http://127.0.0.1:' + server.address().port;
const moduleRoot = process.env.SELQIRO_BROWSER_MODULES || process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;
const {chromium} = moduleRoot ? require(path.join(moduleRoot, 'playwright')) : require('playwright');
let executablePath = process.env.SELQIRO_BROWSER_EXECUTABLE || undefined, args = ['--no-sandbox', '--disable-dev-shm-usage'];
if (process.env.SELQIRO_BROWSER_HELPER) {const imported = require(path.resolve(process.env.SELQIRO_BROWSER_HELPER)), helper = imported.default || imported;
  executablePath ||= await helper.executablePath(); args = helper.args;}
let browser, page;
const dialog = () => page.locator('dialog[open]');
const offer = kind => page.locator('[data-management-offer="' + kind + '"]');
const snap = () => page.evaluate(() => window.__featuredManagement.snapshot());
async function ready(scenario = {}, width = 1280) {
  await page.setViewportSize({width, height: width < 768 ? 844 : 1000}); await page.goto(origin + '/setup');
  await page.evaluate(value => {sessionStorage.clear(); sessionStorage.setItem('featured-management-fixture', JSON.stringify(value));}, scenario);
  await page.goto(origin + '/v2/my-area'); await loaded();
}
async function loaded() {await page.waitForFunction(() => window.__featuredManagement?.snapshot().state.canManage !== null
  && !window.__featuredManagement.snapshot().state.loading);}
async function open(kind = 'listing') {await offer(kind).getByRole('button', {name: 'Esiletõsta', exact: true}).click(); await dialog().waitFor();}
async function choose(days = '3 päeva') {await dialog().getByRole('radio', {name: days, exact: true}).check();}
async function success(text = 'Pakkumine on esile tõstetud.') {await dialog().getByText(text, {exact: true}).waitFor();}
async function record(name, details = {}) {
  const state = await snap(); assert.deepEqual(state.forbidden, []); proof.cases.push({name, ...details}); console.log('PASS ' + name);
}
async function screenshot(name) {const file = path.join(output, name); await page.screenshot({path: file, animations: 'disabled'});
  proof.screenshots.push({file: name, sha256: sha(await readFile(file))});}
async function fits() {
  const geometry = await dialog().evaluate(node => {
    const box = node.getBoundingClientRect(), footer = node.querySelector('footer').getBoundingClientRect();
    return {viewport: [innerWidth, innerHeight], box: {left: box.left, right: box.right, top: box.top, bottom: box.bottom},
      footer: {top: footer.top, bottom: footer.bottom}, contentWidth: node.scrollWidth, clientWidth: node.clientWidth,
      documentWidth: document.documentElement.scrollWidth};
  });
  assert.ok(geometry.box.left >= 0 && geometry.box.right <= geometry.viewport[0] + 1);
  assert.ok(geometry.box.top >= 0 && geometry.box.bottom <= geometry.viewport[1] + 1);
  assert.ok(geometry.footer.bottom <= geometry.viewport[1] && geometry.footer.top > geometry.box.top);
  assert.ok(geometry.contentWidth <= geometry.clientWidth + 1 && geometry.documentWidth <= geometry.viewport[0] + 1);
  return geometry;
}
try {
  browser = await chromium.launch({headless: true, executablePath, args}); proof.browser = browser.version();
  page = await browser.newPage({viewport: {width: 1280, height: 1000}, timezoneId: 'Europe/Tallinn', colorScheme: 'light', reducedMotion: 'reduce'});
  page.setDefaultTimeout(12000); page.on('pageerror', error => proof.pageErrors.push(error.message));
  await page.route('**/*', route => {const url = new URL(route.request().url()); if (url.origin === origin) return route.continue();
    proof.blockedRequests.push(url.origin); return route.abort();});
  await ready();
  assert.equal((await snap()).requests.filter(value => value.action === 'status').length, 1, 'Rows share one bounded status batch.');
  assert.equal(await offer('draft').getByRole('button').count(), 0);
  await open(); assert.equal(await dialog().getByRole('radio', {checked: true}).count(), 0);
  assert.equal(await dialog().getByRole('button', {name: 'Esiletõsta tasuta'}).isDisabled(), true);
  assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Loobu');
  await choose(); await dialog().getByText(/Kellaajad ajavööndis Europe\/Tallinn/).waitFor();
  assert.match(await dialog().locator('[data-featured-period]').innerText(), /Algab kohe:[\s\S]+Lõpeb:/);
  for (let index = 0; index < 9; index++) {await page.keyboard.press('Tab'); assert.equal(await page.evaluate(() => !!document.activeElement?.closest('dialog[open]')), true);}
  await page.keyboard.press('Escape'); assert.equal(await dialog().count(), 0);
  assert.equal(await page.evaluate(() => document.activeElement?.closest('[data-management-offer]')?.getAttribute('data-management-offer')), 'listing');
  assert.equal((await snap()).requests.filter(value => ['grant', 'revoke'].includes(value.action)).length, 0);
  await record('Explicit duration, exact local-time summary, keyboard focus containment and cancel without mutation');
  for (const kind of ['listing', 'horse_offer', 'service', 'job']) {
    await open(kind); await choose(); const before = (await snap()).requests.filter(value => value.action === 'grant').length;
    await dialog().getByRole('button', {name: 'Esiletõsta tasuta'}).evaluate(node => {node.click(); node.click();}); await success();
    assert.equal((await snap()).requests.filter(value => value.action === 'grant').length, before + 1);
    assert.equal((await snap()).pending.length, 0); await dialog().getByRole('button', {name: 'Sulge', exact: true}).click();
    assert.equal(await page.evaluate(() => document.activeElement?.closest('[data-featured-control]')?.closest('[data-management-offer]')?.getAttribute('data-management-offer')), kind);
    await offer(kind).getByText(/^Esiletõstetud kuni /).waitFor(); await loaded();
    await offer(kind).getByRole('button', {name: 'Lõpeta esiletõstmine', exact: true}).click();
    await dialog().getByRole('button', {name: 'Loobu'}).click(); assert.equal(await offer(kind).locator('[data-featured-state="active"]').count(), 1);
    await offer(kind).getByRole('button', {name: 'Lõpeta esiletõstmine', exact: true}).click();
    await dialog().getByRole('button', {name: 'Lõpeta esiletõstmine', exact: true}).click(); await success('Esiletõstmine on lõpetatud.');
    await dialog().getByRole('button', {name: 'Sulge', exact: true}).click(); await loaded();
    assert.equal(await offer(kind).getByRole('button', {name: 'Esiletõsta', exact: true}).count(), 1);
    await record(kind + ': grant once, status, cancel end, confirmed end and restored action');
  }
  for (const width of [320, 390, 1280]) {
    await ready({}, width); await open(); await choose('7 päeva'); const geometry = await fits();
    if (width !== 320) await screenshot(width < 768 ? 'featured-management-phone.png' : 'featured-management-desktop.png');
    await record('Readable dialog and visible confirmation at ' + width + 'px', {geometry});
  }
  await ready({admin: false}, 390); assert.equal(await page.getByRole('button', {name: 'Esiletõsta', exact: true}).count(), 0);
  await page.getByText('Sellel kontol ei ole esiletõstmine veel saadaval.', {exact: true}).waitFor();
  await record('Non-admin account is clearly unavailable and has no activation action');
  await ready({existing: true, ineligible: true}); await offer('listing').getByRole('button', {name: 'Lõpeta esiletõstmine'}).click();
  await dialog().getByRole('button', {name: 'Lõpeta esiletõstmine'}).click(); await success('Esiletõstmine on lõpetatud.');
  await dialog().getByRole('button', {name: 'Sulge', exact: true}).click(); await loaded();
  assert.equal(await offer('listing').getByRole('button', {name: 'Esiletõsta', exact: true}).count(), 0);
  await record('Existing entitlement can end after offer loses publication eligibility');
  await ready({mode: 'lost'}); await open(); await choose('1 päev'); await dialog().getByRole('button', {name: 'Esiletõsta tasuta'}).click(); await success();
  let state = await snap(); assert.equal(state.requests.filter(value => value.action === 'grant').length, 1);
  assert.equal(state.requests.filter(value => value.action === 'operation').length, 1);
  await record('Lost write response reconciles by one read without replaying grant');
  await ready({mode: 'lost', failOperation: true}, 390); await open(); await choose(); await dialog().getByRole('button', {name: 'Esiletõsta tasuta'}).click();
  await dialog().getByRole('button', {name: 'Kontrolli tulemust', exact: true}).waitFor();
  await dialog().getByRole('button', {name: 'Kontrolli tulemust', exact: true}).click();
  await page.waitForFunction(() => window.__featuredManagement.snapshot().state.dialog?.phase === 'unknown');
  assert.equal((await snap()).requests.filter(value => value.action === 'grant').length, 1);
  await page.reload(); await loaded(); await page.getByRole('button', {name: 'Kontrolli tulemust', exact: true}).first().click();
  await page.evaluate(() => {window.__featuredManagement.failOperation = false;});
  await dialog().getByRole('button', {name: 'Kontrolli tulemust', exact: true}).click(); await success();
  state = await snap(); assert.equal(state.requests.filter(value => value.action === 'grant').length, 1); assert.equal(state.pending.length, 0);
  await record('Pending operation survives reload and explicit retries remain read-only');
  await ready({mode: 'hold'}); await open(); await choose(); await dialog().getByRole('button', {name: 'Esiletõsta tasuta'}).click();
  await page.waitForFunction(() => window.__featuredManagement.snapshot().state.dialog?.phase === 'saving');
  await page.evaluate(() => {window.__featuredManagement.switchIdentity(); window.__featuredManagement.release();}); await loaded();
  assert.equal(await dialog().count(), 0); assert.equal(await page.locator('[data-featured-state="active"]').count(), 0);
  state = await snap(); assert.equal(state.requests.filter(value => value.action === 'grant').length, 1);
  assert.equal(state.pending.length, 1); assert.equal(state.state.pending, null);
  await record('Profile switch retires old mutation UI and retains only its original profile journal');
  assert.deepEqual(proof.pageErrors, []); assert.deepEqual(proof.blockedRequests, []); proof.ok = true;
} catch (error) {
  proof.ok = false; proof.failures.push({message: error.message, stack: error.stack});
  if (page) {try {await screenshot('failure.png'); proof.lastState = await snap();} catch {}}
  process.exitCode = 1;
} finally {
  proof.finishedAt = new Date().toISOString(); await writeFile(path.join(output, 'proof.json'), JSON.stringify(proof, null, 2) + '\n');
  if (browser) await browser.close(); await new Promise(resolve => server.close(resolve));
  console.log(JSON.stringify({ok: proof.ok, cases: proof.cases.length, failures: proof.failures.map(value => value.message), output}));
}
