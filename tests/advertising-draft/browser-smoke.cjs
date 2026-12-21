/* Real Chromium + actual advertisement editor/session/photo hooks.
 * Server storage is replaced with isolated synthetic IndexedDB persistence;
 * actor binding, page shell, language context and Next Link are synthetic. */
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs/promises");
const {createHash} = require("node:crypto");
const {createServer} = require("node:http");
const root = path.resolve(__dirname, "../..");
const output = path.resolve(process.env.SELQIRO_ADVERTISING_BROWSER_OUTPUT || path.join(root, "../evidence"));
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const proof = {format: "selqiro-advertising-draft-browser-v1", startedAt: new Date().toISOString(), status: "NOT_RUN",
  boundary: "Actual advertisement editor, preview, session, owner lease and photo processing in Chromium. Server store replaced by isolated IndexedDB simulation; synthetic authenticated actor and shell. No live auth, server authorization, payment, campaign, real upload or production action.",
  cases: [], failures: [], screenshots: [], inputs: [], externalRequests: [], pageErrors: []};

async function files(dir) {
  return (await Promise.all((await fs.readdir(dir, {withFileTypes: true})).map(entry => entry.isDirectory()
    ? files(path.join(dir, entry.name)) : path.join(dir, entry.name)))).flat();
}
async function bundle() {
  await fs.mkdir(output, {recursive: true});
  const fixture = path.join(__dirname, "browser-fixture.tsx"), loader = path.join(output, "advertising-typescript-loader.cjs");
  await fs.writeFile(loader, `const ts=require(${JSON.stringify(require.resolve("typescript"))});module.exports=function(source){return ts.transpileModule(source,{fileName:this.resourcePath,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;};`);
  const mockSources = {
    "next/link": "import React from 'react';export default function Link({href,children,prefetch,...props}){return <a href={href} {...props}>{children}</a>;}",
    "src/shared/i18n/V2LanguageProvider.tsx": `export {useFixtureTranslation as useV2Translation} from ${JSON.stringify(fixture)};`,
    "src/features/advertising-draft/model/serverDraftStore.ts": `import {createEditableDraftStore} from ${JSON.stringify(path.join(root, "src/shared/drafts/editableDraftStore.ts"))}; export function createServerAdvertisingDraftStore(owner,lease){return createEditableDraftStore(owner,{namespace:'advertising-create',canAct:()=>lease.current(owner)&&!!lease.getActor(),factory:{open:(name,version)=>indexedDB.open('synthetic-account-'+name,version)}});}`,
  };
  const mocks = new Map();
  for (const [index, [name, content]] of Object.entries(mockSources).entries()) {
    const file = path.join(output, `advertising-mock-${index}.jsx`); await fs.writeFile(file, content); mocks.set(name, file);
  }
  proof.mocks = Object.keys(mockSources);
  const wrapper = require("next/dist/compiled/webpack/webpack"); if (wrapper.init) wrapper.init(); const webpack = wrapper.webpack;
  const compiler = webpack({mode: "production", target: "web", context: root, entry: fixture,
    output: {path: output, filename: "advertising-app.js"}, optimization: {minimize: false},
    resolve: {extensions: [".tsx", ".ts", ".jsx", ".js"], modules: [path.join(root, "node_modules"), "node_modules"]},
    module: {rules: [{test: /\.(?:tsx?|jsx)$/, exclude: /node_modules/, use: [{loader}]}]},
    plugins: [new webpack.NormalModuleReplacementPlugin(/.*/, resource => {
      if (mocks.has(resource.request)) {resource.request = mocks.get(resource.request); return;}
      const candidate = resource.request.startsWith("@/") ? path.join(root, resource.request.slice(2))
        : resource.request.startsWith(".") ? path.resolve(resource.context, resource.request) : resource.request;
      for (const suffix of ["", ".ts", ".tsx"]) {
        const relative = path.relative(root, candidate + suffix).split(path.sep).join("/");
        if (mocks.has(relative)) {resource.request = mocks.get(relative); return;}
      }
    })]});
  const stats = await new Promise((resolve, reject) => compiler.run((error, result) => error ? reject(error) : resolve(result)));
  await new Promise((resolve, reject) => compiler.close(error => error ? reject(error) : resolve()));
  if (stats.hasErrors()) throw new Error(stats.toString({all: false, errors: true}));
  for (const file of stats.compilation.fileDependencies) {
    if (file.startsWith(root + path.sep) && !file.includes(`${path.sep}node_modules${path.sep}`) && (await fs.stat(file)).isFile())
      proof.inputs.push({path: path.relative(root, file), sha256: sha(await fs.readFile(file))});
  }
  const cssFiles = (await files(path.join(root, ".next/static"))).filter(file => file.endsWith(".css"));
  assert.ok(cssFiles.length, "Build CSS is required for the visual check.");
  const cssParts = await Promise.all(cssFiles.map(file => fs.readFile(file)));
  proof.css = cssFiles.map((file, index) => ({path: path.relative(root, file), sha256: sha(cssParts[index])}));
  return {js: await fs.readFile(path.join(output, "advertising-app.js")), css: Buffer.concat(cssParts)};
}
const field = (page, name) => page.locator(`[name="${name}"]`);
const save = page => page.getByRole("button", {name: "Salvesta mustand", exact: true});
async function ready(page, origin) {
  await page.goto(origin);
  await field(page, "headline").waitFor();
  await page.waitForFunction(() => !document.querySelector('[name="headline"]').disabled);
}
async function saved(page) {
  await page.waitForFunction(() => [...document.querySelectorAll('[role="status"]')].some(element => element.textContent.startsWith("Salvestatud sinu kontole"))
    && [...document.querySelectorAll("button")].find(button => button.textContent === "Salvesta mustand")?.disabled);
}
async function content(page, headline = "Sinu järgmine hea leid") {
  await field(page, "advertiserName").fill("Näidisettevõte");
  await field(page, "headline").fill(headline);
  await field(page, "description").fill("Vaata meie uusi pakkumisi ja leia endale sobiv lahendus.");
  await field(page, "destinationUrl").fill("https://example.com/pakkumised");
  await field(page, "countryCode").selectOption("EE");
  await field(page, "surface").selectOption("services");
}
async function switchOwner(page, owner) {
  await page.evaluate(value => window.__advertisingFixture.switchOwner(value), owner);
  const identity = {A: "20000000-0000-4000-8000-000000000001", B: "20000000-0000-4000-8000-000000000002", C: "20000000-0000-4000-8000-000000000003"}[owner];
  await page.waitForFunction(value => document.querySelector("main")?.dataset.fixtureOwner === value
    && !!document.querySelector('[name="headline"]') && !document.querySelector('[name="headline"]').disabled, identity);
}
async function geometry(page, label) {
  const data = await page.evaluate(() => ({width: innerWidth, scrollWidth: document.documentElement.scrollWidth,
    input: document.querySelector('[name="headline"]').getBoundingClientRect().toJSON()}));
  assert.ok(data.scrollWidth <= data.width + 1, `${label} horizontal overflow`);
  proof.cases.push({name: label, geometry: data});
}
async function screen(page, filename, fullPage = true) {
  const file = path.join(output, filename); await page.screenshot({path: file, fullPage});
  proof.screenshots.push({file: filename, sha256: sha(await fs.readFile(file))});
}
async function upload(page, file) {
  await page.locator('input[type="file"]').first().setInputFiles(file);
  await page.getByText(path.basename(file), {exact: true}).waitFor();
  await page.waitForFunction(() => {const image = document.querySelector('img[src^="blob:"]'); return image?.complete && image.naturalWidth > 0;});
}

(async () => {
  let browser, server;
  try {
    proof.bundleStatus = "BUILDING";
    const {js, css} = await bundle();
    proof.bundleStatus = "PASS";
    const html = '<!doctype html><html lang="et"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/app.css"></head><body><div id="root"></div><script src="/app.js"></script></body></html>';
    server = createServer((request, response) => {
      const pathname = new URL(request.url, "http://localhost").pathname;
      if (pathname === "/app.js") {response.setHeader("content-type", "application/javascript"); response.end(js);}
      else if (pathname === "/app.css") {response.setHeader("content-type", "text/css"); response.end(css);}
      else if (pathname === "/") {response.setHeader("content-type", "text/html"); response.end(html);}
      else if (pathname === "/fixture-navigation") {response.setHeader("content-type", "text/html"); response.end('<!doctype html><html lang="et"><body><h1>Näidisnavigeerimine lõpetatud</h1></body></html>');}
      else {response.statusCode = 404; response.end();}
    });
    await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
    const origin = `http://127.0.0.1:${server.address().port}/`;
    const playwrightPath = process.env.SELQIRO_PLAYWRIGHT_PATH || "/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright";
    const {chromium} = require(playwrightPath);
    browser = await chromium.launch({headless: true, executablePath: process.env.SELQIRO_BROWSER_EXECUTABLE || undefined, args: ["--disable-dev-shm-usage"]});
    proof.browser = browser.version();
    const context = await browser.newContext({viewport: {width: 1440, height: 1100}, colorScheme: "light"});
    await context.route("**/*", route => {
      const url = route.request().url();
      if (new URL(url).origin === new URL(origin).origin) return route.continue();
      proof.externalRequests.push(url); return route.abort();
    });
    context.on("page", page => page.on("pageerror", error => proof.pageErrors.push(error.message)));
    const page = await context.newPage(); await ready(page, origin);
    await content(page); await save(page).click(); await saved(page);
    await page.reload(); await field(page, "headline").waitFor();
    await page.waitForFunction(() => document.querySelector('[name="headline"]').value === "Sinu järgmine hea leid");
    assert.equal(await field(page, "countryCode").inputValue(), "EE");
    assert.equal(await field(page, "surface").inputValue(), "services");
    proof.cases.push({name: "Explicit save and isolated synthetic account-store reload restore draft fields"});

    const sharp = require("sharp");
    const logo = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="640" height="320"><rect width="640" height="320" fill="#e6f4f0"/><circle cx="320" cy="160" r="100" fill="#006d5b"/><path d="M265 195V125h25l60 70v-70h25v70h-25l-60-70v70Z" fill="#fff"/></svg>');
    const imagePaths = [];
    for (const format of ["jpeg", "png", "webp"]) {
      const filename = path.join(output, `synthetic-advertisement.${format}`);
      await sharp(logo)[format]().toFile(filename); imagePaths.push(filename);
      await upload(page, filename);
    }
    const previousSrc = await page.locator('img[src^="blob:"]').getAttribute("src");
    const invalid = path.join(output, "unsupported.svg"); await fs.writeFile(invalid, logo);
    await page.locator('input[type="file"]').first().setInputFiles(invalid);
    await page.getByRole("alert").filter({hasText: "Seda pilti ei saanud avada"}).waitFor();
    assert.equal(await page.locator('img[src^="blob:"]').getAttribute("src"), previousSrc);
    await upload(page, imagePaths[1]); await save(page).click(); await saved(page);
    await page.reload(); await field(page, "headline").waitFor();
    await page.waitForFunction(() => {const img = document.querySelector('img[src^="blob:"]'); return img?.complete && img.naturalWidth === 640;});
    proof.cases.push({name: "JPG, PNG and WebP previews load; unsupported replacement preserves photo; saved photo survives reload"});

    await switchOwner(page, "B"); assert.equal(await field(page, "headline").inputValue(), "");
    assert.equal(await page.locator('img[src^="blob:"]').count(), 0);
    await content(page, "Teise profiili eraldi mustand"); await save(page).click(); await saved(page);
    await switchOwner(page, "C"); assert.equal(await field(page, "headline").inputValue(), "");
    await switchOwner(page, "A");
    assert.equal(await field(page, "headline").inputValue(), "Sinu järgmine hea leid");
    await page.locator('img[src^="blob:"]').waitFor();
    proof.cases.push({name: "Legacy identity B and separate account C cannot see A draft; switching back restores A"});

    const second = await context.newPage(); await ready(second, origin);
    await field(page, "headline").fill("Esimeses aknas salvestatud");
    await field(second, "headline").fill("Teise akna salvestamata muudatus");
    await save(page).click(); await saved(page);
    await save(second).click(); await second.getByRole("alert").filter({hasText: "Salvestatud mustand on vahepeal muutunud"}).waitFor();
    assert.equal(await field(second, "headline").inputValue(), "Teise akna salvestamata muudatus");
    second.once("dialog", dialog => dialog.accept());
    await second.getByRole("button", {name: "Laadi salvestatud mustand", exact: true}).click();
    await second.waitForFunction(() => document.querySelector('[name="headline"]').value === "Esimeses aknas salvestatud");
    proof.cases.push({name: "Concurrent tabs detect CAS conflict, retain unsaved input, and reload acknowledged saved revision"});
    await second.close();

    let confirmed = false;
    page.once("dialog", async dialog => {assert.equal(dialog.type(), "confirm"); confirmed = true; await dialog.dismiss();});
    await page.getByRole("button", {name: "Kustuta mustand", exact: true}).click();
    assert.ok(confirmed); assert.equal(await field(page, "headline").inputValue(), "Esimeses aknas salvestatud");
    page.once("dialog", dialog => dialog.accept());
    await page.getByRole("button", {name: "Kustuta mustand", exact: true}).click();
    await page.waitForFunction(() => document.querySelector('[name="headline"]').value === "");
    await page.reload(); await field(page, "headline").waitFor();
    await page.waitForFunction(() => !document.querySelector('[name="headline"]').disabled);
    assert.equal(await field(page, "headline").inputValue(), ""); assert.equal(await page.locator('img[src^="blob:"]').count(), 0);
    proof.cases.push({name: "Actual discard confirmation cancel retains content; accept writes tombstone; reload remains empty"});

    await content(page, "Enne lahkumist salvestamata");
    const navigationDialogs = [];
    const cancelNavigation = async dialog => {navigationDialogs.push(dialog.type()); await dialog.dismiss();};
    page.once("dialog", cancelNavigation);
    await page.getByRole("link", {name: "Kuulutused", exact: true}).click();
    assert.deepEqual(navigationDialogs, ["confirm"]);
    assert.equal(page.url(), origin);
    assert.equal(await field(page, "headline").inputValue(), "Enne lahkumist salvestamata");
    const acceptNavigation = async dialog => {navigationDialogs.push(dialog.type()); await dialog.accept();};
    page.on("dialog", acceptNavigation);
    await page.getByRole("link", {name: "Kuulutused", exact: true}).click();
    await page.waitForURL(new URL("fixture-navigation", origin).href);
    page.off("dialog", acceptNavigation);
    assert.equal(navigationDialogs.filter(type => type === "confirm").length, 2);
    await ready(page, origin);
    assert.equal(await field(page, "headline").inputValue(), "");
    proof.cases.push({name: "Dirty header anchor cancellation preserves input; confirmed navigation leaves; unsaved edits were not persisted", dialogs: navigationDialogs});

    await content(page); await upload(page, imagePaths[1]); await save(page).click(); await saved(page);
    await geometry(page, "1440px desktop no horizontal overflow");
    await screen(page, "advertising-draft-desktop.png");
    await page.setViewportSize({width: 390, height: 844});
    await page.getByRole("button", {name: "Telefon", exact: true}).click();
    await geometry(page, "390px phone no horizontal overflow");
    await screen(page, "advertising-draft-phone-full.png");
    await page.getByRole("heading", {name: "Eelvaade", exact: true}).scrollIntoViewIfNeeded();
    await screen(page, "advertising-draft-phone-preview.png", false);
    await page.setViewportSize({width: 360, height: 800}); await geometry(page, "360px phone no horizontal overflow");
    await page.evaluate(() => window.__advertisingFixture.language("en"));
    await page.getByRole("heading", {name: "Preview", exact: true}).waitFor();
    assert.equal(await field(page, "headline").inputValue(), "Sinu järgmine hea leid");
    assert.equal(await page.getByRole("button", {name: "Save draft", exact: true}).count(), 1);
    proof.cases.push({name: "Language switch preserves draft and exposes English controls"});
    assert.deepEqual(proof.externalRequests, [], "Preview must not fetch external websites or images");
    assert.deepEqual(proof.pageErrors, [], "No browser errors");
    proof.status = "PASS"; await context.close();
  } catch (error) {
    proof.status = proof.bundleStatus !== "PASS" ? "BUNDLE_FAILED" : browser ? "FAIL" : "BROWSER_NOT_EXECUTED";
    proof.failures.push({message: error.message, stack: error.stack}); process.exitCode = 1;
  } finally {
    proof.inputDrift = [];
    for (const input of proof.inputs) if (sha(await fs.readFile(path.join(root, input.path))) !== input.sha256) proof.inputDrift.push(input.path);
    if (proof.inputDrift.length) {proof.status = "FAIL"; process.exitCode = 1;}
    proof.finishedAt = new Date().toISOString();
    await fs.mkdir(output, {recursive: true}); await fs.writeFile(path.join(output, "advertising-browser-result.json"), JSON.stringify(proof, null, 2));
    await browser?.close(); if (server) await new Promise(resolve => server.close(resolve));
    console.log(`${proof.status}: ${proof.cases.length} cases; ${path.join(output, "advertising-browser-result.json")}`);
  }
})();
