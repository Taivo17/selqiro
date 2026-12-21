/* Actual client, panel, auth-context lease and expiry clock in Chromium.
 * API/auth are synthetic. All external requests are blocked and fail the run. */
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs/promises');
const {createHash} = require('node:crypto');
const {createServer} = require('node:http');
const root = path.resolve(__dirname, '../..');
const output = path.resolve(process.env.SELQIRO_AD_LINK_BROWSER_OUTPUT || path.join(root, '../evidence/link-safety-browser'));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const proof = {format: 'selqiro-advertising-link-safety-browser-v1', startedAt: new Date().toISOString(), status: 'NOT_RUN',
  boundary: 'Actual link-safety client, session, React panel, expiry clock, manual review status and owner lease in Chromium. Synthetic API responses/authentication; no live provider call, destination visit, database, account, publication or payment action.',
  cases: [], failures: [], screenshots: [], inputs: [], externalRequests: [], pageErrors: []};
async function files(dir) {
  return (await Promise.all((await fs.readdir(dir, {withFileTypes: true})).map(entry => entry.isDirectory()
    ? files(path.join(dir, entry.name)) : path.join(dir, entry.name)))).flat();
}
async function bundle() {
  await fs.mkdir(output, {recursive: true});
  const fixture = path.join(__dirname, 'browser-fixture.tsx'), loader = path.join(output, 'link-safety-typescript-loader.cjs');
  await fs.writeFile(loader, `const ts=require(${JSON.stringify(require.resolve('typescript'))});module.exports=function(source){return ts.transpileModule(source,{fileName:this.resourcePath,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;};`);
  const mockPath = path.join(output, 'link-safety-language-mock.jsx');
  await fs.writeFile(mockPath, `export {useFixtureTranslation as useV2Translation} from ${JSON.stringify(fixture)};`);
  proof.mocks = ['src/shared/i18n/V2LanguageProvider.tsx'];
  const wrapper = require('next/dist/compiled/webpack/webpack'); if (wrapper.init) wrapper.init(); const webpack = wrapper.webpack;
  const compiler = webpack({mode: 'production', target: 'web', context: root, entry: fixture,
    output: {path: output, filename: 'link-safety-app.js'}, optimization: {minimize: false},
    resolve: {extensions: ['.tsx', '.ts', '.jsx', '.js'], modules: [path.join(root, 'node_modules'), 'node_modules']},
    module: {rules: [{test: /\.(?:tsx?|jsx)$/, exclude: /node_modules/, use: [{loader}]}]},
    plugins: [new webpack.NormalModuleReplacementPlugin(/.*/, resource => {
      if (!resource.request.startsWith('.')) return;
      const candidate = path.resolve(resource.context, resource.request);
      if ([candidate, candidate + '.ts', candidate + '.tsx'].includes(path.join(root, 'src/shared/i18n/V2LanguageProvider.tsx'))) resource.request = mockPath;
    })]});
  const stats = await new Promise((resolve, reject) => compiler.run((error, result) => error ? reject(error) : resolve(result)));
  await new Promise((resolve, reject) => compiler.close(error => error ? reject(error) : resolve()));
  if (stats.hasErrors()) throw new Error(stats.toString({all: false, errors: true}));
  for (const file of stats.compilation.fileDependencies) {
    if (file.startsWith(root + path.sep) && !file.includes(`${path.sep}node_modules${path.sep}`) && (await fs.stat(file)).isFile())
      proof.inputs.push({path: path.relative(root, file), sha256: sha(await fs.readFile(file))});
  }
  const cssFiles = (await files(path.join(root, '.next/static'))).filter(file => file.endsWith('.css'));
  assert.ok(cssFiles.length, 'Fresh Next build CSS is required; this smoke test does not start a build.');
  const cssParts = await Promise.all(cssFiles.map(file => fs.readFile(file)));
  proof.css = cssFiles.map((file, index) => ({path: path.relative(root, file), sha256: sha(cssParts[index])}));
  return {js: await fs.readFile(path.join(output, 'link-safety-app.js')), css: Buffer.concat(cssParts)};
}
const stats = page => page.evaluate(() => window.__linkSafetyFixture.stats());
const refresh = page => page.getByRole('button', {name: 'Värskenda tulemust', exact: true}).click();
const notice = (page, text) => page.getByRole('status').filter({hasText: text}).waitFor();
async function geometry(page, label) {
  const data = await page.evaluate(() => ({width: innerWidth, scrollWidth: document.documentElement.scrollWidth,
    buttons: [...document.querySelectorAll('button')].map(button => ({text: button.textContent, width: button.getBoundingClientRect().width, height: button.getBoundingClientRect().height}))}));
  assert.ok(data.scrollWidth <= data.width + 1, `${label} horizontal overflow`);
  assert.ok(data.buttons.every(button => button.height >= 44), `${label} touch targets`);
  proof.cases.push({name: label, geometry: data});
}
async function screen(page, filename) {
  const file = path.join(output, filename); await page.screenshot({path: file, fullPage: true});
  proof.screenshots.push({file: filename, sha256: sha(await fs.readFile(file))});
}
(async () => {
  let browser, server;
  try {
    proof.bundleStatus = 'BUILDING'; const {js, css} = await bundle(); proof.bundleStatus = 'PASS';
    const html = '<!doctype html><html lang="et"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/app.css"></head><body><div id="root"></div><script src="/app.js"></script></body></html>';
    server = createServer((request, response) => {
      const pathname = new URL(request.url, 'http://localhost').pathname;
      if (pathname === '/app.js') {response.setHeader('content-type', 'application/javascript'); response.end(js);}
      else if (pathname === '/app.css') {response.setHeader('content-type', 'text/css'); response.end(css);}
      else if (pathname === '/') {response.setHeader('content-type', 'text/html'); response.end(html);}
      else {response.statusCode = 404; response.end();}
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const origin = `http://127.0.0.1:${server.address().port}/`;
    const playwrightPath = process.env.SELQIRO_PLAYWRIGHT_PATH || '/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright';
    const {chromium} = require(playwrightPath);
    browser = await chromium.launch({headless: true, executablePath: process.env.SELQIRO_BROWSER_EXECUTABLE || undefined, args: ['--disable-dev-shm-usage']});
    proof.browser = browser.version();
    const context = await browser.newContext({viewport: {width: 1440, height: 1100}, colorScheme: 'light'});
    await context.route('**/*', route => {
      const url = route.request().url();
      if (new URL(url).origin === new URL(origin).origin) return route.continue();
      proof.externalRequests.push(url); return route.abort();
    });
    context.on('page', page => page.on('pageerror', error => proof.pageErrors.push(error.message)));
    const page = await context.newPage(); await page.goto(origin); await notice(page, 'Sihtlink on veel kontrollimata');
    const initial = await stats(page); assert.equal(initial.reads, 1); assert.equal(initial.checks, 0);
    await refresh(page); await notice(page, 'Sihtlink on veel kontrollimata'); assert.equal((await stats(page)).checks, 0);
    proof.cases.push({name: 'Mount and refresh read saved results without starting a provider check'});
    await page.getByRole('button', {name: 'Kontrolli sihtlinki', exact: true}).click(); await notice(page, 'Teadaolevaid ohte ei leitud');
    assert.equal((await stats(page)).checks, 1);
    await geometry(page, '1440px Estonian desktop: no overflow, 44px touch targets'); await screen(page, 'link-safety-desktop.png');

    await page.evaluate(() => window.__linkSafetyFixture.seed('threat', 60000)); await refresh(page); await notice(page, 'Sihtlingil võib olla turvarisk');
    assert.equal(await page.getByRole('link', {name: 'Advisory provided by Google', exact: true}).count(), 1);
    assert.equal(await page.getByRole('link', {name: 'Lisateave selle hoiatuse kohta', exact: true}).count(), 3);
    await page.setViewportSize({width: 390, height: 844}); await geometry(page, '390px Estonian phone warning: no overflow'); await screen(page, 'link-safety-phone-warning.png');
    await page.setViewportSize({width: 360, height: 800}); await geometry(page, '360px Estonian phone warning: no overflow');
    await page.evaluate(() => window.__linkSafetyFixture.language('en'));
    await notice(page, 'The destination may contain a security threat'); await geometry(page, '360px English phone warning: no overflow'); await screen(page, 'link-safety-phone-english.png');
    await page.evaluate(() => window.__linkSafetyFixture.language('et'));
    await page.evaluate(() => window.__linkSafetyFixture.seed('threat', 1200)); await refresh(page); await notice(page, 'Sihtlingil võib olla turvarisk');
    const beforeExpiry = await stats(page); await notice(page, 'Sihtlink vajab uut kontrolli');
    assert.deepEqual(await stats(page), beforeExpiry); assert.equal(page.url(), origin);
    assert.equal(await page.getByRole('link', {name: 'Advisory provided by Google', exact: true}).count(), 0);
    assert.equal(await page.getByText('Võimalik pahavara.', {exact: false}).count(), 0);
    proof.cases.push({name: 'Real Chromium expiry timer removes threat accusation, help links and Google attribution without reload or any API request'});

    await page.clock.install();
    await page.evaluate(() => {window.__linkSafetyFixture.seed('empty'); window.__linkSafetyFixture.loseNextCheck();});
    await refresh(page); await notice(page, 'Sihtlink on veel kontrollimata');
    const beforeLost = await stats(page); await page.getByRole('button', {name: 'Kontrolli sihtlinki', exact: true}).click();
    await notice(page, 'Kontrolli tulemust ei õnnestunud kinnitada');
    const lost = await stats(page); assert.equal(lost.checks, beforeLost.checks + 1); assert.equal(lost.reads, beforeLost.reads + 1);
    assert.equal(await page.getByRole('button', {name: /^Kontrolli (sihtlinki|uuesti)$/}).count(), 0);
    await page.clock.fastForward(61000);
    assert.equal((await stats(page)).checks, lost.checks); assert.equal(await page.getByRole('button', {name: /^Kontrolli (sihtlinki|uuesti)$/}).count(), 0);
    await refresh(page); await notice(page, 'Sihtlink on veel kontrollimata');
    await page.getByRole('button', {name: 'Kontrolli sihtlinki', exact: true}).click(); await notice(page, 'Teadaolevaid ohte ei leitud');
    const retried = await stats(page); assert.equal(retried.checks, lost.checks + 1);
    assert.notEqual(retried.checkIds.at(-1), retried.checkIds.at(-2));
    proof.cases.push({name: 'Lost check reply performs one readback; 60 seconds alone cannot retry; explicit successful refresh permits a deliberate check with a new UUID'});

    await page.evaluate(() => window.__linkSafetyFixture.seed('invalid_url')); await refresh(page); await notice(page, 'Kasuta avalikku HTTPS-linki');
    assert.equal(await page.getByRole('button', {name: /^Kontrolli (sihtlinki|uuesti)$/}).count(), 0);
    await page.evaluate(() => {window.__linkSafetyFixture.seed('empty'); window.__linkSafetyFixture.configured(false);}); await refresh(page); await notice(page, 'Sihtlingi turvakontroll pole praegu saadaval');
    assert.equal(await page.getByRole('button', {name: /^Kontrolli (sihtlinki|uuesti)$/}).count(), 0);
    proof.cases.push({name: 'Invalid URL and unavailable configuration expose accurate guidance and cannot start another lookup'});

    await page.evaluate(() => {window.__linkSafetyFixture.configured(true); window.__linkSafetyFixture.seed('threat', 3600000); window.__linkSafetyFixture.mode('admin');});
    await notice(page, 'Sihtlingil võib olla turvarisk');
    assert.ok((await stats(page)).paths.includes('/api/v2/advertising-link-safety/admin-read'));
    await page.evaluate(() => window.__linkSafetyFixture.approve());
    await page.getByText('Sisu heaks kiidetud', {exact: true}).waitFor(); await notice(page, 'Sihtlingil võib olla turvarisk');
    await page.getByRole('button', {name: 'Kontrolli uuesti', exact: true}).click(); await notice(page, 'Teadaolevaid ohte ei leitud');
    assert.ok((await stats(page)).paths.includes('/api/v2/advertising-link-safety/admin-check'));
    proof.cases.push({name: 'Admin uses its own private endpoints; manual content approval remains separate from the destination verdict'});

    await page.evaluate(() => {window.__linkSafetyFixture.seed('threat', 3600000); window.__linkSafetyFixture.deferNextRead();});
    await refresh(page); await notice(page, 'Laadin sihtlingi kontrolli');
    await page.evaluate(() => window.__linkSafetyFixture.login('B'));
    await notice(page, 'Sihtlink on veel kontrollimata'); await page.evaluate(() => window.__linkSafetyFixture.releaseRead());
    assert.equal(await page.getByRole('link', {name: 'Advisory provided by Google', exact: true}).count(), 0);
    await page.evaluate(() => window.__linkSafetyFixture.login('A')); await notice(page, 'Sihtlingil võib olla turvarisk');
    await page.evaluate(() => window.__linkSafetyFixture.logout()); await notice(page, 'Välja logitud');
    assert.equal(await page.getByRole('heading', {name: 'Sihtlingi turvakontroll', exact: true}).count(), 0);
    assert.equal(await page.getByRole('link', {name: 'Advisory provided by Google', exact: true}).count(), 0);
    proof.cases.push({name: 'Actor switch discards late private read; separate context has no prior result; logout removes the result panel'});

    const finalStats = await stats(page);
    for (const request of finalStats.requests) assert.deepEqual(Object.keys(request).sort(),
      ('requestId' in request ? ['expectedUserId', 'expectedIdentityId', 'reviewId', 'expectedVersion', 'requestId']
        : ['expectedUserId', 'expectedIdentityId', 'reviewId', 'expectedVersion']).sort());
    proof.syntheticRequests = {reads: finalStats.reads, checks: finalStats.checks, paths: [...new Set(finalStats.paths)]};
    assert.deepEqual(proof.externalRequests, []); assert.deepEqual(proof.pageErrors, []);
    proof.status = 'PASS'; await context.close();
  } catch (error) {
    proof.status = proof.bundleStatus !== 'PASS' ? 'BUNDLE_FAILED' : browser ? 'FAIL' : 'BROWSER_NOT_EXECUTED';
    proof.failures.push({message: error.message, stack: error.stack}); process.exitCode = 1;
  } finally {
    proof.inputDrift = [];
    for (const input of proof.inputs) if (sha(await fs.readFile(path.join(root, input.path))) !== input.sha256) proof.inputDrift.push(input.path);
    if (proof.inputDrift.length) {proof.status = 'FAIL'; process.exitCode = 1;}
    proof.finishedAt = new Date().toISOString();
    await fs.mkdir(output, {recursive: true}); await fs.writeFile(path.join(output, 'link-safety-browser-result.json'), JSON.stringify(proof, null, 2));
    await browser?.close(); if (server) await new Promise(resolve => server.close(resolve));
    console.log(`${proof.status}: ${proof.cases.length} cases; ${path.join(output, 'link-safety-browser-result.json')}`);
  }
})();
