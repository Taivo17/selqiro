/* eslint-disable @typescript-eslint/no-require-imports */
/* Actual administrator page, private image hook, transports and sessions in
 * Chromium. Synthetic API/auth only; every external network request fails. */
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs/promises');
const {createHash} = require('node:crypto');
const {createServer} = require('node:http');
const {pathToFileURL} = require('node:url');
const root = path.resolve(__dirname, '../..');
const output = path.resolve(process.env.SELQIRO_AD_REVIEW_BROWSER_OUTPUT || path.join(root, '../evidence/review-hardening-browser'));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const proof = {format: 'selqiro-advertising-review-hardening-browser-v1', startedAt: new Date().toISOString(), status: 'NOT_RUN',
  boundary: 'Actual administrator page, detail, sessions, private transports, image decoding and blob lifecycle in Chromium. Synthetic authentication/API/media only. No live database, storage, AI, Web Risk, account or publication action.',
  cases: [], failures: [], inputs: [], externalRequests: [], pageErrors: [], screenshots: []};
async function files(dir) {
  return (await Promise.all((await fs.readdir(dir, {withFileTypes: true})).map(entry => entry.isDirectory()
    ? files(path.join(dir, entry.name)) : path.join(dir, entry.name)))).flat();
}
async function bundle() {
  await fs.mkdir(output, {recursive: true});
  const fixture = path.join(__dirname, 'browser-fixture.tsx'), loader = path.join(output, 'review-typescript-loader.cjs');
  await fs.writeFile(loader, `const ts=require(${JSON.stringify(require.resolve('typescript'))});module.exports=function(source){return ts.transpileModule(source,{fileName:this.resourcePath,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;};`);
  const languageMock = path.join(output, 'review-language-mock.jsx'), ownerMock = path.join(output, 'review-owner-mock.jsx');
  const linkMock = path.join(output, 'review-navigation-mock.jsx');
  await fs.writeFile(languageMock, `export {useFixtureTranslation as useV2Translation} from ${JSON.stringify(fixture)};`);
  await fs.writeFile(ownerMock, `export {useFixtureOwner as useAdvertisingOwner} from ${JSON.stringify(fixture)};`);
  await fs.writeFile(linkMock, 'import React from "react";export default function Link(props){return <a {...props}/>;}');
  proof.mocks = ['src/shared/i18n/V2LanguageProvider.tsx', 'src/features/advertising-draft/model/useAdvertisingOwner.ts', 'next/link'];
  const wrapper = require('next/dist/compiled/webpack/webpack'); if (wrapper.init) wrapper.init(); const webpack = wrapper.webpack;
  const replacements = new Map([
    [path.join(root, 'src/shared/i18n/V2LanguageProvider.tsx'), languageMock],
    [path.join(root, 'src/features/advertising-draft/model/useAdvertisingOwner.ts'), ownerMock],
  ]);
  const compiler = webpack({mode: 'production', target: 'web', context: root, entry: fixture,
    output: {path: output, filename: 'review-app.js'}, optimization: {minimize: false},
    resolve: {extensions: ['.tsx', '.ts', '.jsx', '.js'], modules: [path.join(root, 'node_modules'), 'node_modules']},
    module: {rules: [{test: /\.(?:tsx?|jsx)$/, exclude: /node_modules/, use: [{loader}]}]},
    plugins: [new webpack.NormalModuleReplacementPlugin(/.*/, resource => {
      if (resource.request === 'next/link') {resource.request = linkMock; return;}
      if (!resource.request.startsWith('.')) return;
      const candidate = path.resolve(resource.context, resource.request);
      for (const resolved of [candidate, candidate + '.ts', candidate + '.tsx']) {
        if (replacements.has(resolved)) {resource.request = replacements.get(resolved); return;}
      }
    })]});
  const stats = await new Promise((resolve, reject) => compiler.run((error, result) => error ? reject(error) : resolve(result)));
  await new Promise((resolve, reject) => compiler.close(error => error ? reject(error) : resolve()));
  if (stats.hasErrors()) throw new Error(stats.toString({all: false, errors: true}));
  for (const file of stats.compilation.fileDependencies) {
    if (file.startsWith(root + path.sep) && !file.includes(`${path.sep}node_modules${path.sep}`) && (await fs.stat(file)).isFile())
      proof.inputs.push({path: path.relative(root, file), sha256: sha(await fs.readFile(file))});
  }
  const cssFiles = (await files(path.join(root, '.next/static'))).filter(file => file.endsWith('.css'));
  assert.ok(cssFiles.length, 'A fresh Next build is required before this browser gate.');
  const cssParts = await Promise.all(cssFiles.map(file => fs.readFile(file)));
  proof.css = cssFiles.map((file, index) => ({path: path.relative(root, file), sha256: sha(cssParts[index])}));
  const sharp = require('sharp'), media = {};
  for (const [role, width, height, background] of [['main', 20, 10, '#21895d'], ['mobile', 10, 20, '#3655a5']]) {
    const bytes = await sharp({create: {width, height, channels: 3, background}}).webp().toBuffer();
    media[role] = {base64: bytes.toString('base64'), byteLength: bytes.length, width, height, sha256: sha(bytes)};
  }
  return {js: await fs.readFile(path.join(output, 'review-app.js')), css: Buffer.concat(cssParts), media};
}
const stats = page => page.evaluate(() => window.__reviewHardeningFixture.stats());
const button = (page, name) => page.getByRole('button', {name, exact: true});
async function reset(page, options = {}) {
  await page.evaluate(value => window.__reviewHardeningFixture.reset(value), options);
  await page.waitForFunction(() => window.__reviewHardeningFixture.stats().list === 1);
  await button(page, 'Review advertisement').waitFor();
}
async function open(page) {await button(page, 'Review advertisement').click();}
async function imagesReady(page) {
  await page.waitForFunction(() => window.__reviewHardeningFixture.stats().liveUrls === 2
    && [...document.querySelectorAll('button')].some(item => item.textContent === 'Approve content' && !item.disabled));
}
async function removed(page) {
  await page.waitForFunction(() => window.__reviewHardeningFixture.stats().liveUrls === 0);
  for (const name of ['Submitted version', 'AI assistance for review', 'Content decision', 'Destination safety check'])
    assert.equal(await page.getByRole('heading', {name, exact: true}).count(), 0, `${name} must be removed`);
  assert.equal(await page.locator('img[src^="blob:"]').count(), 0);
  assert.equal(await button(page, 'Load image again').count(), 0, 'a retired version must not offer photo retries');
}
async function changed(page) {
  await page.getByText('This submitted version, its images or its review have changed or been removed.', {exact: false}).waitFor();
  await removed(page);
}
async function revalidate(page) {
  await page.evaluate(() => window.__reviewHardeningFixture.suspend());
  await page.waitForFunction(() => document.querySelector('main')?.getAttribute('data-fixture-ready') === 'false');
  await page.evaluate(() => window.__reviewHardeningFixture.revalidate());
  await page.waitForFunction(() => document.querySelector('main')?.getAttribute('data-fixture-ready') === 'true');
}
async function visualEvidence(page, state) {
  for (const width of [1280, 390]) {
    await page.setViewportSize({width, height: width === 390 ? 844 : 1000});
    const geometry = await page.evaluate(() => ({width: innerWidth, scrollWidth: document.documentElement.scrollWidth,
      controls: [...document.querySelectorAll('button, select, textarea')].filter(item => item.getBoundingClientRect().height > 0)
        .map(item => ({tag: item.tagName, text: (item.textContent || item.getAttribute('aria-label') || '').trim().slice(0, 100),
          width: item.getBoundingClientRect().width, height: item.getBoundingClientRect().height}))}));
    assert.ok(geometry.scrollWidth <= width + 1, `${state} ${width}px horizontal overflow`);
    assert.ok(geometry.controls.every(item => item.height >= 44), `${state} ${width}px control height below 44px`);
    const filename = `review-${state}-${width}.png`, file = path.join(output, filename);
    await page.screenshot({path: file, fullPage: true});
    proof.screenshots.push({file: filename, sha256: sha(await fs.readFile(file)), geometry});
  }
  await page.setViewportSize({width: 1280, height: 1000});
}
(async () => {
  let browser, server;
  try {
    proof.bundleStatus = 'BUILDING'; const {js, css, media} = await bundle(); proof.bundleStatus = 'PASS';
    const html = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/app.css"></head><body><div id="root"></div><script>window.__reviewHardeningMedia=' + JSON.stringify(media) + ';</script><script src="/app.js"></script></body></html>';
    server = createServer((request, response) => {
      const pathname = new URL(request.url, 'http://localhost').pathname;
      if (pathname === '/app.js') {response.setHeader('content-type', 'application/javascript'); response.end(js);}
      else if (pathname === '/app.css') {response.setHeader('content-type', 'text/css'); response.end(css);}
      else if (pathname === '/') {response.setHeader('content-type', 'text/html'); response.end(html);}
      else {response.statusCode = 404; response.end();}
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const origin = `http://127.0.0.1:${server.address().port}/`;
    const {chromium} = require(process.env.SELQIRO_PLAYWRIGHT_PATH || '/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
    const runtime = process.env.SELQIRO_BROWSER_RUNTIME_MODULE
      ? (await import(pathToFileURL(process.env.SELQIRO_BROWSER_RUNTIME_MODULE).href)).default : null;
    browser = await chromium.launch({headless: true,
      executablePath: process.env.SELQIRO_BROWSER_EXECUTABLE || (runtime ? await runtime.executablePath() : undefined),
      args: runtime?.args || ['--disable-dev-shm-usage']});
    proof.browser = browser.version();
    const context = await browser.newContext({viewport: {width: 1280, height: 1000}, colorScheme: 'light'});
    await context.route('**/*', route => {
      const url = route.request().url();
      if (new URL(url).origin === new URL(origin).origin) return route.continue();
      proof.externalRequests.push(url); return route.abort();
    });
    context.on('page', page => page.on('pageerror', error => proof.pageErrors.push(error.message)));
    const page = await context.newPage(); await page.goto(origin);
    await page.waitForFunction(() => !!window.__reviewHardeningFixture);
    await page.clock.install();

    await reset(page, {main: 'conflict', mobile: 'defer'}); await open(page); await changed(page);
    await visualEvidence(page, 'stale');
    let before = await stats(page); assert.equal(before.photoRequests.length, 2);
    assert.ok(before.photoRequests.find(item => item.role === 'mobile').aborted, 'sibling read is canceled');
    await page.evaluate(() => window.__reviewHardeningFixture.releasePhoto('mobile'));
    await page.clock.fastForward(120000); await removed(page);
    assert.equal((await stats(page)).photoRequests.length, before.photoRequests.length);
    await revalidate(page); await changed(page);
    assert.equal((await stats(page)).list, before.list); assert.equal((await stats(page)).detail, before.detail);
    assert.equal((await stats(page)).photoRequests.length, before.photoRequests.length);
    proof.cases.push({name: 'Main image conflict retires both photos and all helper/decision panels; late sibling bytes, elapsed time and same-owner auth revalidation cannot retry the obsolete version'});

    const retiredVersion = before.version;
    await page.evaluate(() => {window.__reviewHardeningFixture.fresh(); window.__reviewHardeningFixture.photoMode('main', 'success'); window.__reviewHardeningFixture.photoMode('mobile', 'success');});
    await button(page, 'Refresh status').click(); await open(page); await imagesReady(page);
    const refreshed = await stats(page); assert.notEqual(refreshed.version, retiredVersion);
    assert.equal(refreshed.photoRequests.length, 4);
    assert.ok(refreshed.photoRequests.slice(-2).every(item => item.version === refreshed.version));
    await visualEvidence(page, 'fresh');
    proof.cases.push({name: 'Explicit list refresh and selection fetch both images of the new saved review, then permit approval'});

    await page.evaluate(() => {window.__reviewHardeningFixture.photoMode('main', 'defer');
      window.__reviewHardeningFixture.photoMode('mobile', 'defer'); window.__reviewHardeningFixture.ready(false);});
    await page.waitForFunction(() => window.__reviewHardeningFixture.stats().liveUrls === 0);
    before = await stats(page);
    await page.evaluate(() => window.__reviewHardeningFixture.ready(true));
    await page.waitForFunction(prior => window.__reviewHardeningFixture.stats().photoRequests.length === prior + 2, before.photoRequests.length);
    assert.ok(await button(page, 'Approve content').isDisabled(), 'revoked URLs cannot qualify the same actor/version for approval');
    assert.equal(await page.locator('img[src^="blob:"]').count(), 0);
    assert.equal((await stats(page)).liveUrls, 0);
    await page.evaluate(() => {window.__reviewHardeningFixture.releasePhoto('main'); window.__reviewHardeningFixture.releasePhoto('mobile');});
    await imagesReady(page);
    proof.cases.push({name: 'A same-actor ready cycle revalidates detail and keeps approval disabled until newly fetched bytes decode; revoked URLs cannot become ready again'});

    await reset(page, {mobile: 'defer'}); await open(page);
    await page.waitForFunction(() => window.__reviewHardeningFixture.stats().liveUrls === 1);
    assert.ok(await button(page, 'Approve content').isDisabled());
    await page.evaluate(() => window.__reviewHardeningFixture.releasePhoto('mobile', 'conflict'));
    await changed(page); assert.equal((await stats(page)).decide, 0);
    proof.cases.push({name: 'A deleted or changed phone image prevents approval and revokes an already decoded main image'});

    await reset(page, {mobile: 'unavailable'}); await open(page);
    await button(page, 'Load image again').waitFor();
    await page.waitForFunction(() => window.__reviewHardeningFixture.stats().liveUrls === 1);
    assert.ok(await button(page, 'Approve content').isDisabled()); before = await stats(page);
    await page.clock.fastForward(120000); assert.equal((await stats(page)).photoRequests.length, before.photoRequests.length);
    await page.evaluate(() => window.__reviewHardeningFixture.photoMode('mobile', 'success'));
    await button(page, 'Load image again').click(); await imagesReady(page);
    assert.equal((await stats(page)).photoRequests.length, 3);
    proof.cases.push({name: 'A generic unavailable phone image stays advisory and retries once only on the explicit image action'});

    await page.evaluate(() => window.__reviewHardeningFixture.visibility('hidden'));
    await page.waitForFunction(() => window.__reviewHardeningFixture.stats().liveUrls === 0);
    assert.equal(await page.locator('img[src^="blob:"]').count(), 0); before = await stats(page);
    await page.evaluate(() => window.__reviewHardeningFixture.visibility('visible'));
    await page.clock.fastForward(120000);
    assert.equal((await stats(page)).photoRequests.length, before.photoRequests.length);
    assert.ok(await button(page, 'Approve content').isDisabled());
    assert.equal(await button(page, 'Load image again').count(), 2);
    await button(page, 'Load image again').first().click();
    await button(page, 'Load image again').last().click(); await imagesReady(page);
    proof.cases.push({name: 'Hiding the document revokes both blobs; a visibility event alone does not resume reads, and each image can be deliberately loaded again'});

    await page.evaluate(() => window.__reviewHardeningFixture.stale()); await revalidate(page);
    await page.getByText('This submitted version is no longer current.', {exact: false}).waitFor();
    await page.waitForFunction(() => window.__reviewHardeningFixture.stats().liveUrls === 0);
    assert.equal(await page.locator('img[src^="blob:"]').count(), 0);
    assert.equal(await button(page, 'Approve content').count(), 0);
    assert.equal(await page.getByRole('heading', {name: 'AI assistance for review', exact: true}).count(), 0);
    proof.cases.push({name: 'Fresh authoritative detail returning a stale review and null record removes previous blobs and all decision/helper controls'});

    await reset(page, {helper: 'defer', decision: 'defer'}); await open(page); await imagesReady(page);
    await button(page, 'Approve content').click();
    await page.waitForFunction(() => window.__reviewHardeningFixture.stats().decide === 1);
    await page.evaluate(() => window.__reviewHardeningFixture.releaseHelper('conflict')); await changed(page);
    assert.ok(await button(page, 'Refresh status').isDisabled());
    assert.ok(await button(page, 'Refresh list').isDisabled());
    await page.evaluate(() => window.__reviewHardeningFixture.releaseDecision());
    await page.waitForFunction(() => [...document.querySelectorAll('button')].some(item => item.textContent === 'Refresh status' && !item.disabled));
    await changed(page); await page.clock.fastForward(120000);
    assert.equal((await stats(page)).decide, 1); assert.equal((await stats(page)).detail, 1);
    proof.cases.push({name: 'A terminal helper response during an already-sent decision hides detail but preserves its pending receipt; exact late success settles once without restoring obsolete media'});

    await reset(page, {helper: 'defer', decision: 'lost'}); await open(page); await imagesReady(page);
    await button(page, 'Approve content').click();
    await page.waitForFunction(() => window.__reviewHardeningFixture.stats().decide === 1);
    await page.evaluate(() => window.__reviewHardeningFixture.releaseHelper('conflict')); await changed(page);
    await page.evaluate(() => window.__reviewHardeningFixture.releaseDecision());
    await button(page, 'Check decision result').waitFor(); await removed(page);
    await page.clock.fastForward(120000); before = await stats(page);
    assert.equal(before.decide, 1); assert.equal(before.detail, 1);
    await button(page, 'Check decision result').click();
    await page.waitForFunction(() => window.__reviewHardeningFixture.stats().liveUrls === 2);
    const checked = await stats(page); assert.equal(checked.detail, 2); assert.equal(checked.decide, 1);
    assert.equal(await button(page, 'Approve content').count(), 0);
    assert.ok(checked.photoRequests.slice(-2).every(item => item.version === checked.version));
    proof.cases.push({name: 'Lost decision reply after invalidation performs no automatic read or repeated write; one explicit readback confirms the exact receipt and loads current approved media'});

    await reset(page, {main: 'defer', mobile: 'defer'}); await open(page);
    await page.waitForFunction(() => window.__reviewHardeningFixture.stats().photoRequests.length === 2);
    await page.evaluate(() => window.__reviewHardeningFixture.logout());
    await page.waitForFunction(() => !document.querySelector('#advertising-review-detail'));
    assert.ok((await stats(page)).photoRequests.every(item => item.aborted));
    await page.evaluate(() => {window.__reviewHardeningFixture.releasePhoto('main'); window.__reviewHardeningFixture.releasePhoto('mobile');});
    await page.clock.fastForward(120000); await removed(page);
    proof.cases.push({name: 'Logout/unmount aborts both in-flight private image reads and discards late successful bytes'});

    await reset(page, {main: 'refused', mobile: 'defer'}); await open(page);
    await page.waitForFunction(() => !document.querySelector('#advertising-review-queue') && !document.querySelector('#advertising-review-detail'));
    await removed(page); await revalidate(page); await page.clock.fastForward(120000);
    assert.equal((await stats(page)).list, 1); assert.equal((await stats(page)).detail, 1);
    proof.cases.push({name: 'Recognized private-image access denial clears queue/detail and cannot resume through a same-owner context refresh'});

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
    await fs.mkdir(output, {recursive: true}); await fs.writeFile(path.join(output, 'review-hardening-browser-result.json'), JSON.stringify(proof, null, 2));
    await browser?.close(); if (server) await new Promise(resolve => server.close(resolve));
    console.log(`${proof.status}: ${proof.cases.length} cases; ${path.join(output, 'review-hardening-browser-result.json')}`);
  }
})();
