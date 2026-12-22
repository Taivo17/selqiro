/* eslint-disable @typescript-eslint/no-require-imports */
/* Actual Estonian editor/session/photo/fit components, synthetic account storage. */
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs/promises');
const {createHash} = require('node:crypto');
const {createServer} = require('node:http');
const {pathToFileURL} = require('node:url');
const root = path.resolve(__dirname, '../..');
const output = path.resolve(process.env.SELQIRO_AD_CARD_FIT_BROWSER_OUTPUT || path.join(root, '../work-card-fit-browser'));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const proof = {format: 'selqiro-advertising-card-fit-browser-v1', startedAt: new Date().toISOString(), status: 'NOT_RUN',
  boundary: 'Actual Estonian advertisement editor, fitting controls, preview, session, owner lease, photo decoding and shared saved-record review preview in Chromium with fresh Next CSS. Synthetic authenticated actor and isolated IndexedDB persistence replace server storage. Owner review panel is omitted. Shared administrator preview is exercised with saved fields, not a complete administrator session. No live auth, database, Storage, review decision, AI, Web Risk or publication action.',
  cases: [], failures: [], screenshots: [], inputs: [], externalRequests: [], pageErrors: []};
async function files(dir) {
  return (await Promise.all((await fs.readdir(dir, {withFileTypes: true})).map(entry => entry.isDirectory()
    ? files(path.join(dir, entry.name)) : path.join(dir, entry.name)))).flat();
}
async function bundle() {
  await fs.mkdir(output, {recursive: true});
  const fixture = path.join(__dirname, 'browser-fixture.tsx'), loader = path.join(output, 'card-fit-typescript-loader.cjs');
  await fs.writeFile(loader, `const ts=require(${JSON.stringify(require.resolve('typescript'))});module.exports=function(source){return ts.transpileModule(source,{fileName:this.resourcePath,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;};`);
  const sources = {
    'next/link': 'import React from "react";export default function Link({href,children,prefetch,...props}){return <a href={href} {...props}>{children}</a>;}',
    'src/shared/i18n/V2LanguageProvider.tsx': `export {useFixtureTranslation as useV2Translation} from ${JSON.stringify(fixture)};`,
    'src/features/advertising-draft/model/serverDraftStore.ts': `export {createFixtureStore as createServerAdvertisingDraftStore} from ${JSON.stringify(fixture)};`,
    'src/features/advertising-review/components/AdvertisingOwnerReview.tsx': `export {FixtureReviewBoundary as default} from ${JSON.stringify(fixture)};`,
  };
  const replacements = new Map();
  for (const [index, [name, content]] of Object.entries(sources).entries()) {
    const file = path.join(output, `card-fit-mock-${index}.jsx`); await fs.writeFile(file, content); replacements.set(name, file);
  }
  proof.mocks = Object.keys(sources);
  const wrapper = require('next/dist/compiled/webpack/webpack'); if (wrapper.init) wrapper.init(); const webpack = wrapper.webpack;
  const compiler = webpack({mode: 'production', target: 'web', context: root, entry: fixture,
    output: {path: output, filename: 'card-fit-app.js'}, optimization: {minimize: false},
    resolve: {extensions: ['.tsx', '.ts', '.jsx', '.js'], modules: [path.join(root, 'node_modules'), 'node_modules']},
    module: {rules: [{test: /\.(?:tsx?|jsx)$/, exclude: /node_modules/, use: [{loader}]}]},
    plugins: [new webpack.NormalModuleReplacementPlugin(/.*/, resource => {
      if (replacements.has(resource.request)) {resource.request = replacements.get(resource.request); return;}
      if (!resource.request.startsWith('.')) return;
      const candidate = path.resolve(resource.context, resource.request);
      for (const suffix of ['', '.ts', '.tsx']) {
        const relative = path.relative(root, candidate + suffix).split(path.sep).join('/');
        if (replacements.has(relative)) {resource.request = replacements.get(relative); return;}
      }
    })]});
  const stats = await new Promise((resolve, reject) => compiler.run((error, result) => error ? reject(error) : resolve(result)));
  await new Promise((resolve, reject) => compiler.close(error => error ? reject(error) : resolve()));
  if (stats.hasErrors()) throw new Error(stats.toString({all: false, errors: true}));
  for (const file of stats.compilation.fileDependencies) {
    if (file.startsWith(root + path.sep) && !file.includes(`${path.sep}node_modules${path.sep}`) && (await fs.stat(file)).isFile())
      proof.inputs.push({path: path.relative(root, file), sha256: sha(await fs.readFile(file))});
  }
  proof.inputs.push({path: path.relative(root, __filename), sha256: sha(await fs.readFile(__filename))});
  const cssFiles = (await files(path.join(root, '.next/static'))).filter(file => file.endsWith('.css'));
  assert.ok(cssFiles.length, 'A fresh Next build must precede this browser gate.');
  const parts = await Promise.all(cssFiles.map(file => fs.readFile(file)));
  proof.css = cssFiles.map((file, i) => ({path: path.relative(root, file), sha256: sha(parts[i])}));
  return {js: await fs.readFile(path.join(output, 'card-fit-app.js')), css: Buffer.concat(parts)};
}
const owner = page => page.getByTestId('owner');
const button = (scope, name) => scope.getByRole('button', {name, exact: true});
const save = page => button(owner(page), 'Salvesta mustand');
const preview = scope => scope.locator('section').filter({has: scope.page().getByRole('heading', {name: 'Eelvaade', exact: true})}).last();
const fit = page => owner(page).locator('section').filter({has: page.getByRole('heading', {name: /^Sobita (arvutile|telefonile)$/})}).last();
const field = (page, name) => owner(page).locator(`[name="${name}"]`);
const presentation = async page => page.evaluate(async () => JSON.parse((await window.__cardFitFixture.saved()).draft.fields).presentation);
async function ready(page, origin) {
  await page.goto(origin);
  await page.waitForFunction(() => !!window.__cardFitFixture && !!document.querySelector('[name="headline"]') && !document.querySelector('[name="headline"]').disabled);
}
async function saveDraft(page) {
  await save(page).click();
  await page.waitForFunction(() => [...document.querySelectorAll('[role="status"]')].some(item => item.textContent.startsWith('Salvestatud sinu kontole'))
    && [...document.querySelectorAll('button')].find(item => item.textContent === 'Salvesta mustand')?.disabled);
}
async function upload(page, file, mobile = false) {
  await owner(page).locator('input[type="file"]').nth(mobile ? 1 : 0).setInputFiles(file);
  await owner(page).getByText(path.basename(file), {exact: true}).waitFor();
  await page.waitForFunction(() => [...document.querySelectorAll('[data-testid="owner"] img[src^="blob:"]')].every(image => image.complete && image.naturalWidth > 0)
    && [...document.querySelectorAll('button')].find(item => item.textContent === 'Sobita arvutile' && !item.disabled));
}
async function switchMode(scope, mode) {await button(scope, mode === 'desktop' ? 'Arvuti' : 'Telefon').click();}
async function startFit(page, mode) {
  await button(owner(page), mode === 'desktop' ? 'Sobita arvutile' : 'Sobita telefonile').click();
  await fit(page).getByRole('radio', {name: 'Kogu pilt', exact: true}).waitFor();
  await page.waitForFunction(() => [...document.querySelectorAll('button')].some(item => item.textContent === 'Rakenda sobitus' && !item.disabled));
}
async function range(page, index, value) {
  await fit(page).locator('input[type="range"]').nth(index).evaluate((element, next) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(element, String(next));
    element.dispatchEvent(new Event('input', {bubbles: true})); element.dispatchEvent(new Event('change', {bubbles: true}));
  }, value);
}
async function cover(page, {zoom = 1500, x = 800, y = 200} = {}) {
  await fit(page).getByRole('radio', {name: 'Täida raam', exact: true}).check();
  await range(page, 0, zoom); await range(page, 1, x); await range(page, 2, y);
}
async function imageGeometry(image) {
  return image.evaluate(item => {
    const rect = item.parentElement.getBoundingClientRect(), computed = getComputedStyle(item);
    return {width: rect.width, height: rect.height, ratio: rect.width / rect.height,
      fit: computed.objectFit, position: computed.objectPosition, transform: item.style.transform,
      naturalWidth: item.naturalWidth, naturalHeight: item.naturalHeight};
  });
}
async function centerPixel(image) {
  const png = await image.locator('..').screenshot();
  const {data, info} = await require('sharp')(png).raw().toBuffer({resolveWithObject: true});
  const at = (Math.floor(info.height / 2) * info.width + Math.floor(info.width / 2)) * info.channels;
  return [...data.subarray(at, at + 3)];
}
async function checkGeometry(page, mode, ratio, label) {
  const p = preview(owner(page)); await switchMode(p, mode); await startFit(page, mode);
  const editor = await imageGeometry(fit(page).locator('img')), displayed = await imageGeometry(p.locator('img'));
  assert.ok(Math.abs(editor.ratio - ratio) < 0.02, `${label} editor ratio ${editor.ratio}`);
  assert.ok(Math.abs(displayed.ratio - ratio) < 0.02, `${label} preview ratio ${displayed.ratio}`);
  assert.deepEqual([editor.fit, editor.position, editor.transform], [displayed.fit, displayed.position, displayed.transform]);
  const overflow = await page.evaluate(() => ({width: innerWidth, scrollWidth: document.documentElement.scrollWidth}));
  assert.ok(overflow.scrollWidth <= overflow.width + 1, `${label} horizontal overflow`);
  proof.cases.push({name: label, editor, displayed, overflow});
}
async function screen(page, filename, locator) {
  const file = path.join(output, filename);
  if (locator) await locator.screenshot({path: file}); else await page.screenshot({path: file, fullPage: true});
  proof.screenshots.push({file: filename, sha256: sha(await fs.readFile(file))});
}
(async () => {
  let browser, server, page;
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
    const {chromium} = require(process.env.SELQIRO_PLAYWRIGHT_PATH || '/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
    const runtime = process.env.SELQIRO_BROWSER_RUNTIME_MODULE ? (await import(pathToFileURL(process.env.SELQIRO_BROWSER_RUNTIME_MODULE).href)).default : null;
    browser = await chromium.launch({headless: true, executablePath: process.env.SELQIRO_BROWSER_EXECUTABLE || (runtime ? await runtime.executablePath() : undefined), args: runtime?.args || ['--disable-dev-shm-usage']});
    proof.browser = browser.version();
    const context = await browser.newContext({viewport: {width: 1280, height: 1000}, colorScheme: 'light'});
    await context.route('**/*', route => {
      const url = route.request().url();
      if (new URL(url).origin === new URL(origin).origin) return route.continue();
      proof.externalRequests.push(url); return route.abort();
    });
    context.on('page', opened => opened.on('pageerror', error => proof.pageErrors.push(error.message)));
    page = await context.newPage(); page.setDefaultTimeout(10000); await ready(page, origin);
    await owner(page).locator('input[type="radio"][value="card"]').check();
    for (const [name, value] of Object.entries({advertiserName: 'Näidisettevõte', headline: 'Pildi sobitamise näidis', description: 'Sama reklaamitekst arvutis ja telefonis.', destinationUrl: 'https://example.com/pakkumine'})) await field(page, name).fill(value);
    await field(page, 'countryCode').selectOption('EE'); await field(page, 'surface').selectOption('services');
    const sharp = require('sharp');
    const mainPath = path.join(output, 'synthetic-card-main.png'), phonePath = path.join(output, 'synthetic-card-phone.png');
    await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="900" height="300"><rect width="300" height="300" fill="#b03038"/><rect x="300" width="300" height="300" fill="#188166"/><rect x="600" width="300" height="300" fill="#2351b6"/><circle cx="450" cy="150" r="85" fill="#fff"/><path d="M405 185V115h25l50 70v-70h25v70h-25l-50-70v70Z" fill="#188166"/></svg>')).png().toFile(mainPath);
    await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="800"><rect width="400" height="400" fill="#e1ab28"/><rect y="400" width="400" height="400" fill="#5b36a3"/><circle cx="200" cy="600" r="100" fill="#fff"/></svg>')).png().toFile(phonePath);
    await upload(page, mainPath); await saveDraft(page);
    const initial = await presentation(page), writes = await page.evaluate(() => window.__cardFitFixture.stats().writes);
    assert.equal(initial.format, 'card'); assert.equal(initial.desktop.mode, 'contain'); assert.equal(initial.mobile.mode, 'contain');
    assert.equal(await button(owner(page), 'Sobita arvutile').count(), 1); assert.equal(await button(owner(page), 'Sobita telefonile').count(), 1);
    proof.cases.push({name: 'Card exposes separate Estonian computer/phone fitting controls; whole-image defaults remain unchanged'});

    await startFit(page, 'desktop'); await cover(page); assert.ok(await save(page).isDisabled());
    await button(fit(page), 'Loobu').click();
    assert.equal((await imageGeometry(preview(owner(page)).locator('img'))).fit, 'contain');
    assert.deepEqual(await presentation(page), initial); assert.equal(await page.evaluate(() => window.__cardFitFixture.stats().writes), writes);
    await startFit(page, 'desktop'); await cover(page);
    const crop = fit(page).getByRole('group', {name: 'Pildi sobitamise eelvaade'});
    await crop.focus(); await page.keyboard.press('Shift+ArrowLeft');
    assert.equal(await fit(page).locator('input[type="range"]').nth(1).inputValue(), '750');
    await button(fit(page), 'Rakenda sobitus').click();
    assert.deepEqual(await presentation(page), initial, 'Apply alone does not persist');
    const desktop = await imageGeometry(preview(owner(page)).locator('img'));
    assert.equal(desktop.fit, 'cover'); assert.equal(desktop.position, '75% 20%'); assert.equal(desktop.transform, 'scale(1.5)');
    const blue = await centerPixel(preview(owner(page)).locator('img')); assert.ok(blue[2] > 160 && blue[0] < 60 && blue[1] < 110, 'Rendered desktop crop selects the blue right-hand part of the actual bitmap');
    await switchMode(preview(owner(page)), 'mobile'); assert.equal((await imageGeometry(preview(owner(page)).locator('img'))).fit, 'contain');
    proof.cases.push({name: 'Cancel preserves saved and displayed fit; Apply changes only selected local layout; keyboard crop movement works; pending editor blocks save'});

    await startFit(page, 'mobile'); await cover(page, {zoom: 1200, x: 250, y: 750}); await button(fit(page), 'Rakenda sobitus').click();
    await saveDraft(page); const savedFits = await presentation(page);
    assert.deepEqual(savedFits.desktop, {mode: 'cover', focus_x: 750, focus_y: 200, zoom: 1500});
    assert.deepEqual(savedFits.mobile, {mode: 'cover', focus_x: 250, focus_y: 750, zoom: 1200});
    await ready(page, origin); await page.waitForFunction(() => document.querySelector('[data-testid="owner"] img')?.naturalWidth === 900);
    assert.deepEqual(await presentation(page), savedFits);
    assert.equal((await imageGeometry(preview(owner(page)).locator('img'))).position, '75% 20%');
    await switchMode(preview(owner(page)), 'mobile'); assert.equal((await imageGeometry(preview(owner(page)).locator('img'))).position, '25% 75%');
    proof.cases.push({name: 'Independent desktop/phone fit, focus and zoom survive explicit save and page reopen through actual draft session'});

    for (const width of [1280, 390, 320]) {
      await page.setViewportSize({width, height: width < 500 ? 844 : 1000});
      for (const mode of ['desktop', 'mobile']) {
        await checkGeometry(page, mode, mode === 'desktop' ? 1 : 2, `${width}px card ${mode}: editor and preview agree without horizontal overflow`);
        if (width === 1280 && mode === 'desktop' || width === 390 && mode === 'mobile') await screen(page, `card-fit-${mode}-${width}.png`, fit(page));
        await button(fit(page), 'Loobu').click();
      }
      if (width === 1280 || width === 320) await screen(page, `card-preview-phone-${width}.png`, preview(owner(page)));
    }
    await page.setViewportSize({width: 1280, height: 1000}); await upload(page, phonePath, true);
    await switchMode(preview(owner(page)), 'mobile');
    let mobile = await imageGeometry(preview(owner(page)).locator('img'));
    assert.equal(mobile.naturalWidth, 400); assert.equal(mobile.naturalHeight, 800); assert.equal(mobile.fit, 'contain');
    await startFit(page, 'mobile'); await cover(page, {zoom: 1400, x: 500, y: 1000}); await button(fit(page), 'Rakenda sobitus').click();
    const purple = await centerPixel(preview(owner(page)).locator('img')); assert.ok(purple[2] > 140 && purple[0] > 70 && purple[0] < 120 && purple[1] < 90, 'Rendered phone crop selects the purple bottom of the separate bitmap');
    await saveDraft(page); const separate = await presentation(page); assert.deepEqual(separate.desktop, savedFits.desktop);
    await page.evaluate(() => window.__cardFitFixture.mirror());
    const mirror = page.getByTestId('saved-review'); await mirror.locator('img').waitFor();
    for (const mode of ['desktop', 'mobile']) {
      await switchMode(preview(owner(page)), mode); await switchMode(preview(mirror), mode);
      const left = await imageGeometry(preview(owner(page)).locator('img')), right = await imageGeometry(preview(mirror).locator('img'));
      assert.deepEqual([left.fit, left.position, left.transform, left.naturalWidth, left.naturalHeight], [right.fit, right.position, right.transform, right.naturalWidth, right.naturalHeight]);
    }
    await screen(page, 'card-saved-review-phone.png', mirror);
    proof.cases.push({name: 'Selected phone image retains its own source and fitting; shared saved-record review preview matches owner desktop and phone crops'});

    await page.evaluate(() => window.__cardFitFixture.mirror(true));
    await mirror.getByRole('button', {name: 'Telefon', exact: true}).waitFor(); await switchMode(preview(mirror), 'mobile');
    assert.equal(await mirror.locator('img').count(), 0, 'Unavailable selected phone image cannot fall back to main');
    await switchMode(preview(mirror), 'desktop'); await mirror.locator('img').waitFor();
    assert.equal((await imageGeometry(mirror.locator('img'))).naturalWidth, 900);
    await page.evaluate(() => window.__cardFitFixture.closeMirror());
    await button(owner(page), 'Kasuta telefonis põhipilti').click(); await switchMode(preview(owner(page)), 'mobile');
    mobile = await imageGeometry(preview(owner(page)).locator('img')); assert.equal(mobile.naturalWidth, 900); assert.equal(mobile.fit, 'contain');
    await saveDraft(page); assert.equal(await page.evaluate(async () => (await window.__cardFitFixture.saved()).draft.photos.length), 1);
    proof.cases.push({name: 'Unavailable selected phone image stays unavailable; deliberate phone-image removal restores main-image fallback and resets only phone fitting'});

    await startFit(page, 'desktop'); await cover(page, {zoom: 2000, x: 0, y: 0});
    await page.evaluate(() => window.__cardFitFixture.switchOwner('B'));
    await page.waitForFunction(() => document.querySelector('[data-fixture-owner]')?.getAttribute('data-fixture-owner')?.endsWith('0002') && !!document.querySelector('[name="headline"]') && !document.querySelector('[name="headline"]').disabled);
    assert.equal(await field(page, 'headline').inputValue(), ''); assert.equal(await owner(page).locator('img').count(), 0);
    assert.equal(await button(owner(page), 'Rakenda sobitus').count(), 0);
    await page.evaluate(() => window.__cardFitFixture.switchOwner('A'));
    await page.waitForFunction(() => document.querySelector('[name="headline"]')?.value === 'Pildi sobitamise näidis' && !!document.querySelector('[data-testid="owner"] img'));
    assert.equal((await presentation(page)).desktop.zoom, 1500);
    proof.cases.push({name: 'Identity switch removes pending image fitting and image URLs; returning restores the original saved owner fit'});

    await owner(page).locator('input[type="radio"][value="banner"]').check();
    for (const mode of ['desktop', 'mobile']) {
      await checkGeometry(page, mode, mode === 'desktop' ? 5 : 2, `Prepared banner ${mode} retains its original frame and fit geometry`);
      await button(fit(page), 'Loobu').click();
    }
    assert.equal(await preview(owner(page)).locator('article').count(), 0);
    assert.equal(await preview(owner(page)).locator('figure').count(), 1);
    assert.equal(await preview(owner(page)).getByRole('heading', {name: 'Pildi sobitamise näidis'}).count(), 0);
    await saveDraft(page);
    assert.deepEqual(proof.externalRequests, []); assert.deepEqual(proof.pageErrors, []);
    proof.status = 'PASS'; await context.close();
  } catch (error) {
    proof.status = proof.bundleStatus !== 'PASS' ? 'BUNDLE_FAILED' : browser ? 'FAIL' : 'BROWSER_NOT_EXECUTED';
    proof.failures.push({message: error.message, stack: error.stack}); process.exitCode = 1;
    if (page) {try {await page.screenshot({path: path.join(output, 'failure.png'), fullPage: true});} catch {}}
  } finally {
    proof.inputDrift = [];
    for (const input of proof.inputs) if (sha(await fs.readFile(path.join(root, input.path))) !== input.sha256) proof.inputDrift.push(input.path);
    if (proof.inputDrift.length) {proof.status = 'FAIL'; process.exitCode = 1;}
    proof.finishedAt = new Date().toISOString();
    await fs.mkdir(output, {recursive: true}); await fs.writeFile(path.join(output, 'card-fit-browser-result.json'), JSON.stringify(proof, null, 2));
    await browser?.close(); if (server) await new Promise(resolve => server.close(resolve));
    console.log(`${proof.status}: ${proof.cases.length} cases; ${path.join(output, 'card-fit-browser-result.json')}`);
  }
})();
