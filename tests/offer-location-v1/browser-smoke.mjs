// Actual shared control + ordinary listing hooks/session/action/clients in
// Chromium. Synthetic authority/HTTP fixtures; no live account/provider writes.
import assert from "node:assert/strict";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {createRequire} from "node:module";
import {readFile, writeFile, mkdir, readdir, stat} from "node:fs/promises";
import {createHash} from "node:crypto";
import {createServer} from "node:http";

const require = createRequire(import.meta.url), root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const output = path.resolve(process.env.SELQIRO_OFFER_BROWSER_OUTPUT || path.join(root, "../checks/offer-location-browser"));
const cssRoot = path.resolve(process.env.SELQIRO_OFFER_CSS_ROOT || root), sha = value => createHash("sha256").update(value).digest("hex");
const fixture = path.join(root, "tests/offer-location-v1/browser-fixture.jsx"), webpack = require("next/dist/compiled/webpack/webpack").webpack;
await mkdir(output, {recursive: true});
const loaderPath = path.join(output, "typescript-loader.cjs");
await writeFile(loaderPath, `const ts=require(${JSON.stringify(require.resolve("typescript"))});module.exports=function(source){return ts.transpileModule(source,{fileName:this.resourcePath,compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;};`);
const mockSources = {
  "next/link": `import React from 'react';export default function Link({href,children,prefetch,...props}){return <a href={href} {...props}>{children}</a>;}`,
  "src/shared/i18n/V2LanguageProvider.tsx": `import {fixture} from ${JSON.stringify(fixture)};import {getCatalogTranslation} from ${JSON.stringify(path.join(root, "lib/i18n/useTranslation.ts"))};export const useV2Translation=catalog=>({language:fixture.language,t:(key,params)=>getCatalogTranslation(fixture.language,catalog,key,params)});`,
  "src/entities/listing/api/getListingActivityActor.ts": `import {fixture} from ${JSON.stringify(fixture)};export const getListingActivityActor=()=>fixture.readActor();`,
  "src/shared/supabase/browserClient.ts": `import {fixture} from ${JSON.stringify(fixture)};export const supabaseBrowserClient={auth:{getSession:()=>fixture.auth.getSession(),onAuthStateChange:(...args)=>fixture.auth.onAuthStateChange(...args)},rpc:(...args)=>fixture.rpc(...args)};`,
  "src/shared/config/v2Integration.ts": `export const v2IntegrationEnabled=()=>true;export const publicationUploadOrigin=()=>"https://abcdefghijklmnopqrst.supabase.co";`,
};
const mocks = new Map();
for (const [index, [key, contents]] of Object.entries(mockSources).entries()) {
  const file = path.join(output, `mock-${index}.jsx`); await writeFile(file, contents); mocks.set(key, file);
}
const proof = {format: "selqiro-offer-location-browser-smoke-v1", started_at: new Date().toISOString(),
  boundary: "Actual React shared OfferLocationFields and listing draft/identity/default lifecycle, publication action/session/HTTP clients, with development React StrictMode effect replay and candidate production CSS in Chromium. Auth, policy RPC and offer/publication HTTP responses are synthetic. No Next server, real account, Geoapify, database, Storage or production is verified.",
  source_root: root, mocks: Object.keys(mockSources), cases: [], failures: [], inputs: [], screenshots: []};
const compiler = webpack({mode: "development", devtool: false, target: "web", context: root, entry: fixture,
  output: {path: output, filename: "app.js"}, optimization: {minimize: false},
  resolve: {extensions: [".tsx", ".ts", ".jsx", ".js"], modules: [path.join(root, "node_modules"), "node_modules"]},
  module: {rules: [{test: /\.(?:tsx?|jsx)$/, exclude: /node_modules/, use: [{loader: loaderPath}]}]},
  plugins: [new webpack.DefinePlugin({"process.env.NEXT_PUBLIC_SUPABASE_URL": JSON.stringify("https://abcdefghijklmnopqrst.supabase.co")}),
    new webpack.NormalModuleReplacementPlugin(/.*/, resource => {
      if (mocks.has(resource.request)) {resource.request = mocks.get(resource.request); return;}
      const candidate = resource.request.startsWith("@/") ? path.join(root, resource.request.slice(2))
        : resource.request.startsWith(".") ? path.resolve(resource.context, resource.request) : resource.request;
      for (const suffix of ["", ".ts", ".tsx"]) {
        const relative = path.relative(root, candidate + suffix).split(path.sep).join("/");
        if (mocks.has(relative)) {resource.request = mocks.get(relative); return;}
      }
    })],
});
const stats = await new Promise((resolve, reject) => compiler.run((error, result) => error ? reject(error) : resolve(result)));
await new Promise((resolve, reject) => compiler.close(error => error ? reject(error) : resolve()));
if (stats.hasErrors()) throw Error(stats.toString({all: false, errors: true}));
for (const file of stats.compilation.fileDependencies) {
  if (file.startsWith(root + path.sep) && !file.includes(`${path.sep}node_modules${path.sep}`) && (await stat(file)).isFile())
    proof.inputs.push({path: path.relative(root, file), sha256: sha(await readFile(file))});
}
proof.harness = await Promise.all(["browser-smoke.mjs", "browser-fixture.jsx"].map(async name => ({path: `tests/offer-location-v1/${name}`,
  sha256: sha(await readFile(path.join(root, "tests/offer-location-v1", name)))})));
async function files(dir) {return (await Promise.all((await readdir(dir, {withFileTypes: true})).map(item => item.isDirectory()
  ? files(path.join(dir, item.name)) : path.join(dir, item.name)))).flat();}
const cssFiles = (await files(path.join(cssRoot, ".next/static"))).filter(file => file.endsWith(".css"));
assert.ok(cssFiles.length, "The candidate production build must supply CSS.");
const cssParts = await Promise.all(cssFiles.map(file => readFile(file)));
proof.css_root = cssRoot; proof.css = cssFiles.map((file, index) => ({path: path.relative(cssRoot, file), sha256: sha(cssParts[index])}));
const js = await readFile(path.join(output, "app.js")), css = Buffer.concat(cssParts); proof.bundle_sha256 = sha(js);
const html = '<!doctype html><html lang="et"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/app.css"></head><body><div id="root"></div><script src="/app.js"></script></body></html>';
const server = createServer((request, response) => {
  const url = new URL(request.url, "http://localhost");
  if (url.pathname === "/app.js") {response.setHeader("content-type", "application/javascript"); response.end(js);}
  else if (url.pathname === "/app.css") {response.setHeader("content-type", "text/css"); response.end(css);}
  else if (url.pathname === "/") {response.setHeader("content-type", "text/html"); response.end(html);}
  else {response.statusCode = 404; response.end();}
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const moduleRoot = process.env.SELQIRO_BROWSER_MODULES || process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;
const {chromium} = moduleRoot ? require(path.join(moduleRoot, "playwright")) : require("playwright");
let executablePath = process.env.SELQIRO_BROWSER_EXECUTABLE || undefined, launchArgs = ["--disable-dev-shm-usage"];
if (process.env.SELQIRO_BROWSER_HELPER) {
  const imported = require(path.resolve(process.env.SELQIRO_BROWSER_HELPER)), helper = imported.default || imported;
  executablePath ||= await helper.executablePath(); launchArgs = helper.args;
}
if (process.env.SELQIRO_BROWSER_ARGS_JSON) {
  const configured = JSON.parse(process.env.SELQIRO_BROWSER_ARGS_JSON);
  if (!Array.isArray(configured) || !configured.every(value => typeof value === "string")) throw Error("Invalid browser arguments");
  launchArgs = configured;
}
let browser, page;
const errors = [], blocked = [];
const A = "72000000-0000-4000-8000-000000000001", B = "72000000-0000-4000-8000-000000000002";
const country = () => page.getByRole("combobox", {name: "Riik", exact: true});
const city = () => page.getByRole("combobox", {name: "Linn või piirkond", exact: true});
const read = () => page.evaluate(() => window.__offerLocation.snapshot());
const initials = () => page.evaluate(() => window.__offerLocation.requests.filter(r => r.path.endsWith("/initial")));
async function ready(extra = "") {
  await page.goto(origin + "/" + extra);
  await page.getByRole("heading", {name: "Kuulutuse asukoht", exact: true}).waitFor();
  await page.waitForFunction(() => window.__offerLocation.current?.contextReady);
}
async function selected(name) {await page.waitForFunction(value => window.__offerLocation.current?.draft.value.ordinaryLocation.placeQuery === value
  && window.__offerLocation.current?.draft.value.ordinaryLocation.initialized, name);}
async function chooseCountry(name) {
  await country().fill(name); await page.getByRole("option", {name: new RegExp(name)}).first().waitFor();
  await country().press("ArrowDown"); await country().press("Enter");
}
async function choosePlace(name) {
  await city().fill(name); await page.getByRole("option", {name: new RegExp(name)}).waitFor();
  await city().press("ArrowDown"); await city().press("Enter");
  await page.waitForFunction(value => window.__offerLocation.current?.draft.value.ordinaryLocation.mode === "select"
    && window.__offerLocation.current.draft.value.ordinaryLocation.placeQuery === value, name);
}
async function shot(name) {
  await page.screenshot({path: path.join(output, name), fullPage: true});
  proof.screenshots.push({file: name, sha256: sha(await readFile(path.join(output, name)))});
}
const record = name => {proof.cases.push({name}); console.log("PASS " + name);};
try {
  browser = await chromium.launch({headless: true, executablePath, args: launchArgs}); proof.browser = browser.version();
  const context = await browser.newContext({viewport: {width: 1280, height: 1000}}); page = await context.newPage();
  page.setDefaultTimeout(10000); page.on("pageerror", error => errors.push(error.message));
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin === origin) return route.continue();
    blocked.push({origin: url.origin, pathname: url.pathname}); return route.abort();
  });
  await ready(); await selected("Paide");
  assert.equal((await initials()).length, 1);
  assert.equal(await page.getByRole("button", {name: "Taasta salvestatud asukoht", exact: true}).count(), 0);
  await page.evaluate(identity => {window.__offerLocation.setDefault(identity, "Tartu"); window.dispatchEvent(new Event("focus"));}, A);
  await page.waitForFunction(() => window.__offerLocation.current?.contextReady && window.__offerLocation.actorReads >= 2);
  assert.equal((await read()).draft.value.ordinaryLocation.placeQuery, "Paide"); assert.equal((await initials()).length, 1);
  await shot("offer-location-desktop-default.png");
  record("New draft copies active profile once; later profile change and focus do not move it");

  await choosePlace("Tartu");
  await page.evaluate(() => window.__offerLocation.revisit()); await page.getByText("Vorm on ajutiselt suletud.", {exact: true}).waitFor();
  await page.evaluate(() => window.__offerLocation.revisit()); await selected("Tartu");
  assert.equal((await initials()).length, 1);
  await page.evaluate(identity => window.__offerLocation.switchActor(identity), B); await selected("Helsinki");
  await page.evaluate(identity => window.__offerLocation.switchActor(identity), A); await selected("Tartu");
  assert.equal((await initials()).length, 2);
  assert.equal((await read()).draft.value.ordinaryFields.city, "Tartu");
  record("Manual place survives form revisit and A to B to A identity switch with independent defaults");

  await ready("?slow=1"); await page.waitForFunction(() => window.__offerLocation.requests.some(r => r.path.endsWith("/initial")));
  await chooseCountry("Eesti"); await choosePlace("Tartu");
  await page.evaluate(() => window.__offerLocation.releaseInitial());
  await page.waitForFunction(() => window.__offerLocation.requests.find(r => r.path.endsWith("/initial")).aborted);
  assert.equal((await read()).draft.value.ordinaryLocation.selection.location.place_name, "Tartu");
  record("Manual keyboard choice wins over a deliberately late profile default response");

  await ready("?slow=1"); await page.waitForFunction(() => window.__offerLocation.requests.some(r => r.path.endsWith("/initial")));
  await page.evaluate(identity => window.__offerLocation.switchActor(identity), B);
  await page.waitForFunction(() => window.__offerLocation.requests.filter(r => r.path.endsWith("/initial")).length === 2);
  await page.evaluate(() => window.__offerLocation.releaseInitial()); await selected("Helsinki");
  assert.equal((await read()).actor.identityId, B);
  assert.equal((await initials())[0].aborted, true);
  record("Identity switch aborts the first default; late previous-identity data cannot enter the new form");

  await ready(); await selected("Paide"); await page.evaluate(() => {window.__offerLocation.slowEE = true;});
  await city().fill("Tar"); await page.waitForFunction(() => window.__offerLocation.requests.some(r => r.body.query === "Tar"));
  await chooseCountry("Soome"); assert.equal(await city().inputValue(), ""); await choosePlace("Helsinki");
  await page.waitForFunction(() => window.__offerLocation.requests.find(r => r.body.query === "Tar").aborted);
  assert.equal((await read()).draft.value.ordinaryLocation.countryCode, "FI");
  assert.equal((await read()).draft.value.ordinaryFields.country, "Soome");
  assert.equal(await page.getByRole("option", {name: /Tartu/}).count(), 0);
  const publish = page.getByRole("button", {name: "Avalda kuulutus", exact: true});
  await publish.focus(); await publish.press("Enter");
  await page.waitForFunction(() => window.__offerLocation.current?.phase === "published");
  const writes = await page.evaluate(() => window.__offerLocation.requests.filter(r => r.path.endsWith("/prepare-with-location")));
  assert.equal(writes.length, 1); assert.equal(writes[0].body.locationCommand.selection.location.place_name, "Helsinki");
  assert.equal(writes[0].body.listing.location.city, "Helsinki"); assert.equal(writes[0].body.listing.location.latitude, null);
  assert.equal(Object.hasOwn(writes[0].body.listing, "locationCommand"), false);
  await page.evaluate(identity => window.__offerLocation.setDefault(identity, "Tartu"), A);
  await page.getByRole("button", {name: "Lisa järgmine kuulutus", exact: true}).click(); await selected("Tartu");
  assert.equal((await initials()).length, 2);
  record("EE to FI discards late EE suggestion; keyboard publish captures Helsinki and only an explicit next draft prefills again");

  await ready("?restored=1"); await selected("Tartu"); assert.equal((await initials()).length, 0);
  await page.evaluate(() => window.__offerLocation.revisit()); await page.getByText("Vorm on ajutiselt suletud.", {exact: true}).waitFor();
  await page.evaluate(() => window.__offerLocation.revisit()); await selected("Tartu"); assert.equal((await initials()).length, 0);
  record("Restored draft location is retained and never requests current profile default");

  await ready("?pending=1"); await page.waitForFunction(() => window.__offerLocation.current?.phase === "resume");
  assert.equal((await initials()).length, 0); assert.equal(await city().isDisabled(), true);
  await page.getByText("Tartu, Eesti", {exact: true}).waitFor();
  assert.equal((await read()).draft.value.ordinaryLocation.initialized, true);
  const journal = await page.evaluate(() => Object.values(localStorage).map(value => {try {return JSON.parse(value);} catch {return null;}}).find(value => value?.requestKey));
  assert.equal(journal.version, 1); assert.equal(Object.hasOwn(journal, "locationCommand"), false);
  record("Legacy pending journal restores original publication location and receives no default or journal mutation");

  await ready("?no-default=1"); await page.waitForFunction(() => window.__offerLocation.current?.draft.value.ordinaryLocation.initialized);
  assert.equal(await country().inputValue(), ""); await chooseCountry("Eesti"); await choosePlace("Tartu");
  assert.equal((await read()).draft.value.ordinaryFields.city, "Tartu");
  record("Unavailable optional profile default leaves a usable deliberate country/place selection");

  for (const failure of ["authChanged", "actorChanged", "forbidden"]) {
    await page.goto(origin + "/?context=" + failure);
    const recheck = page.getByRole("button", {name: "Kontrolli aktiivset profiili", exact: true});
    await recheck.waitFor();
    assert.equal(await country().count(), 0); assert.equal(await city().count(), 0);
    assert.equal(await page.getByRole("button", {name: "Avalda kuulutus", exact: true}).count(), 0);
    assert.equal((await read()).draft.value.ordinaryLocation.initialized, false);
    assert.equal((await initials()).length, 1);
    await page.evaluate(() => {window.__offerLocation.initialError = null;});
    await recheck.click(); await selected("Paide");
    assert.equal((await initials()).length, 2);
  }
  record("Typed Auth, active-identity and forbidden default failures close editing until explicit context recheck");

  await page.setViewportSize({width: 390, height: 844}); await ready(); await selected("Paide");
  await chooseCountry("Soome"); await city().fill("Hel"); await page.getByRole("option", {name: /Helsinki/}).waitFor();
  const overflow = await page.evaluate(() => ({width: innerWidth, scroll: document.documentElement.scrollWidth}));
  assert(overflow.scroll <= overflow.width, JSON.stringify(overflow));
  await shot("offer-location-mobile-suggestions.png");
  await city().press("ArrowDown"); await city().press("Enter"); await selected("Helsinki");
  assert.equal(await city().getAttribute("aria-expanded"), "false");
  await shot("offer-location-mobile-selected.png");
  record("390px mobile country/place selection is keyboard accessible and has no horizontal overflow");
  assert.deepEqual(errors, []); assert.deepEqual(blocked, []);
} catch (error) {
  proof.failures.push({message: error.message, stack: error.stack});
  if (page) {await shot("offer-location-failure.png"); proof.failure_text = await page.locator("body").innerText();}
} finally {
  proof.page_errors = errors; proof.blocked_requests = blocked; proof.finished_at = new Date().toISOString();
  await writeFile(path.join(output, "browser-report.json"), JSON.stringify(proof, null, 2) + "\n");
  await browser?.close(); await new Promise(resolve => server.close(resolve));
}
console.log(JSON.stringify({passed: proof.cases.length, failures: proof.failures, output, browser: proof.browser}));
if (proof.failures.length) process.exitCode = 1;
