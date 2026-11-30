// Real Chromium + actual profile editor/v2 hook/session/client. Network and actor boundaries are synthetic.
import assert from "node:assert/strict";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {createRequire} from "node:module";
import {readFile, writeFile, mkdir, readdir, stat} from "node:fs/promises";
import {createHash} from "node:crypto";
import {createServer} from "node:http";

const require = createRequire(import.meta.url), root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const output = path.resolve(process.env.SELQIRO_ADDRESS_BROWSER_OUTPUT || path.join(root, "../checks/business-address-browser"));
const cssRoot = path.resolve(process.env.SELQIRO_ADDRESS_CSS_ROOT || root), sha = value => createHash("sha256").update(value).digest("hex");
const fixture = path.join(root, "tests/business-address-point-v1/browser-fixture.jsx");
const webpack = require("next/dist/compiled/webpack/webpack").webpack;
await mkdir(output, {recursive: true});
const loaderPath = path.join(output, "typescript-loader.cjs");
await writeFile(loaderPath, `const ts=require(${JSON.stringify(require.resolve("typescript"))});module.exports=function(source){return ts.transpileModule(source,{fileName:this.resourcePath,compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;};`);
const mockSources = {
  "next/link": `import React from 'react';export default function Link({href,children,prefetch,...props}){return <a href={href} {...props}>{children}</a>;}`,
  "src/shared/i18n/V2LanguageProvider.tsx": `import {fixture} from ${JSON.stringify(fixture)};import {getCatalogTranslation} from ${JSON.stringify(path.join(root,"lib/i18n/useTranslation.ts"))};export const useV2Translation=catalog=>({language:fixture.language,t:(key,params)=>getCatalogTranslation(fixture.language,catalog,key,params)});`,
  "src/features/listing-conversation/model/useConversationActor.ts": `export {useFixtureActor as useConversationActor} from ${JSON.stringify(fixture)};`,
  "src/shared/supabase/browserClient.ts": `import {fixture} from ${JSON.stringify(fixture)};export const supabaseBrowserClient={rpc:(...args)=>fixture.rpc(...args)};`,
  "src/features/v2-shell/model/identityEvents.ts": `import {fixture} from ${JSON.stringify(fixture)};export const notifyIdentityResolutionNeeded=()=>{fixture.acknowledged++;};`,
  "src/features/profile-media/model/useProfileMediaEditor.ts": `export const useProfileMediaEditor=()=>({view:null});`,
  "src/features/profile-media/components/ProfileMediaEditor.tsx": `export default function MediaBoundary(){return null;}`,
};
const mocks = new Map();
for (const [index, [key, contents]] of Object.entries(mockSources).entries()) {
  const file = path.join(output, `mock-${index}.jsx`); await writeFile(file, contents); mocks.set(key, file);
}
const proof = {format: "selqiro-business-address-browser-smoke-v1", started_at: new Date().toISOString(),
  boundary: "Actual React ProfileEditorPage, hook, session, v3 client, address picker and current production CSS in Chromium. Synthetic actor/RPC/HTTP fixtures; unrelated profile media omitted. All external map requests are aborted. Real Geoapify, external map tiles, Next server, live accounts, DB, Storage and production are not verified.",
  source_root: root, mocks: Object.keys(mockSources), cases: [], failures: [], inputs: [], screenshots: []};
const compiler = webpack({mode: "production", target: "web", context: root, entry: fixture,
  output: {path: output, filename: "app.js"}, optimization: {minimize: false},
  resolve: {extensions: [".tsx", ".ts", ".jsx", ".js"], modules: [path.join(root, "node_modules"), "node_modules"]},
  module: {rules: [{test: /\.(?:tsx?|jsx)$/, exclude: /node_modules/, use: [{loader: loaderPath}]}]},
  plugins: [new webpack.NormalModuleReplacementPlugin(/.*/, resource => {
    if (mocks.has(resource.request)) {resource.request = mocks.get(resource.request);return;}
    const candidate = resource.request.startsWith("@/") ? path.join(root, resource.request.slice(2))
      : resource.request.startsWith(".") ? path.resolve(resource.context, resource.request) : resource.request;
    for (const suffix of ["", ".ts", ".tsx"]) {
      const relative = path.relative(root, candidate + suffix).split(path.sep).join("/");
      if (mocks.has(relative)) {resource.request = mocks.get(relative);return;}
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
proof.harness = await Promise.all(["browser-smoke.mjs", "browser-fixture.jsx"].map(async name => ({path: `tests/business-address-point-v1/${name}`,
  sha256: sha(await readFile(path.join(root, "tests/business-address-point-v1", name)))})));
async function files(dir) {return (await Promise.all((await readdir(dir, {withFileTypes: true})).map(item => item.isDirectory()
  ? files(path.join(dir, item.name)) : path.join(dir, item.name)))).flat();}
const cssFiles = (await files(path.join(cssRoot, ".next/static"))).filter(file => file.endsWith(".css"));
assert.ok(cssFiles.length, "The candidate production build must supply CSS.");
const cssParts = await Promise.all(cssFiles.map(file => readFile(file)));
proof.css = cssFiles.map((file, index) => ({path: path.relative(cssRoot, file), sha256: sha(cssParts[index])}));
const js = await readFile(path.join(output, "app.js")), css = Buffer.concat(cssParts); proof.bundle_sha256 = sha(js);
const html = '<!doctype html><html lang="et"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/app.css"></head><body><div id="root"></div><script src="/app.js"></script></body></html>';
const server = createServer((request, response) => {
  const url = new URL(request.url, "http://localhost");
  if (url.pathname === "/app.js") {response.setHeader("content-type", "application/javascript");response.end(js);}
  else if (url.pathname === "/app.css") {response.setHeader("content-type", "text/css");response.end(css);}
  else if (url.pathname === "/") {response.setHeader("content-type", "text/html");response.end(html);}
  else {response.statusCode = 404;response.end();}
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const moduleRoot = process.env.SELQIRO_BROWSER_MODULES || process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;
const {chromium} = moduleRoot ? require(path.join(moduleRoot, "playwright")) : require("playwright");
let executablePath = process.env.SELQIRO_BROWSER_EXECUTABLE || undefined;
let launchArgs = ["--disable-dev-shm-usage"];
// Optional test-only browser distribution, kept outside application dependencies.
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
const address = () => page.getByRole("textbox", {name: "Ettevõtte aadress", exact: false});
const visibility = () => page.getByLabel("Asukoha nähtavus", {exact: true});
const find = () => page.getByRole("button", {name: "Leia aadress kaardil", exact: true});
const save = () => page.getByRole("button", {name: "Salvesta muudatused", exact: true});
const usePoint = () => page.getByRole("button", {name: "Kasuta seda punkti", exact: true});
const iframe = () => page.locator('iframe[title="Ettevõtte aadressi kaardipunkti eelvaade"]');
const country = () => page.getByRole("combobox", {name: "Riik", exact: true});
const city = () => page.getByRole("combobox", {name: "Linn või piirkond", exact: true});
async function ready(extra = "") {
  await page.goto(origin + "/" + extra);
  await page.getByRole("heading", {name: "Sinu avalik profiil", exact: true}).waitFor();
  await page.waitForFunction(() => window.__businessAddress?.reads.length && document.querySelector('[role="combobox"]'));
  await page.waitForFunction(() => !document.querySelector('#profile-display_name')?.disabled);
}
async function chooseCountry(name) {
  await country().fill(name); await page.getByRole("option", {name: new RegExp(name)}).first().waitFor();
  await country().press("ArrowDown"); await country().press("Enter");
}
async function choosePlace(name) {
  await city().fill(name); await page.getByRole("option", {name: new RegExp(name)}).waitFor();
  await city().press("ArrowDown"); await city().press("Enter");
}
async function preview(expectedAddress = "Pärnu mnt 35 Paide") {
  await find().click();
  const candidate = page.getByRole("button", {name: new RegExp(`^Näita kaardil: ${expectedAddress},`)});
  await candidate.waitFor(); await candidate.click(); await usePoint().waitFor();
  const url = new URL(await iframe().getAttribute("src"));
  assert.equal(url.origin, "https://www.openstreetmap.org"); assert.ok(url.searchParams.has("marker"));
  return url;
}
async function select(expectedAddress) {await preview(expectedAddress); await usePoint().click(); await page.getByText("Kaardipunkt on valitud, kuid veel salvestamata. Vajuta lehe all „Salvesta muudatused”.", {exact: true}).waitFor();}
async function saved(count) {
  await page.waitForFunction(value => window.__businessAddress.saves.length === value, count);
  await page.getByText("Profiil salvestatud.", {exact: true}).waitFor();
}
async function screenshot(name) {
  const file = path.join(output, name); await page.screenshot({path: file, fullPage: true});
  proof.screenshots.push({file: name, sha256: sha(await readFile(file))});
}
try {
  browser = await chromium.launch({headless: true, executablePath, args: launchArgs}); proof.browser = browser.version();
  const context = await browser.newContext({viewport: {width: 1280, height: 1000}}); page = await context.newPage();
  page.on("pageerror", error => errors.push(error.message));
  page.on("dialog", dialog => dialog.accept());
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin === origin) return route.continue();
    blocked.push({origin: url.origin, pathname: url.pathname, resource_type: route.request().resourceType()});
    return route.abort();
  });

  await ready();
  assert.equal(await page.evaluate(() => window.__businessAddress.requests.length), 0); assert.equal(await iframe().count(), 0);
  const marker = await preview();
  assert.equal(marker.searchParams.get("marker"), "58.882,25.553");
  assert.equal(await page.evaluate(() => window.__businessAddress.saves.length), 0); assert.equal(await save().isDisabled(), true);
  assert.equal(await address().inputValue(), "Pärnu mnt 35 Paide");
  await screenshot("business-address-desktop-preview.png");
  await usePoint().click(); assert.equal(await save().isEnabled(), true);
  await save().click(); await saved(1);
  let result = await page.evaluate(() => ({saved: window.__businessAddress.saved, write: window.__businessAddress.saves[0]}));
  assert.equal(result.saved.address_point.address_text, "Pärnu mnt 35 Paide"); assert.equal(result.saved.address_point.latitude, 58.882);
  assert.deepEqual(Object.keys(result.write.address_point).sort(), ["action", "proof"]); assert.equal(result.write.address_point.action, "select");
  assert.deepEqual(result.write.location, {action: "keep"});
  await page.evaluate(() => window.__businessAddress.refresh());
  await page.getByText("See aadressipunkt on profiilis salvestatud.", {exact: true}).waitFor();
  assert.equal(await page.evaluate(() => window.__businessAddress.saves.length), 1);
  proof.cases.push({name: "Explicit Find -> candidate -> exact marker preview -> Use -> single atomic Save; owner refresh retains point", marker: marker.searchParams.get("marker")});

  await address().fill("Pärnu mnt 36 Paide"); assert.equal(await iframe().count(), 0);
  await page.getByText(/Salvestamisel eemaldatakse senine punkt/).waitFor(); await save().click(); await saved(2);
  result = await page.evaluate(() => ({saved: window.__businessAddress.saved, write: window.__businessAddress.saves[1]}));
  assert.equal(result.saved.address_point, null); assert.equal(result.saved.profile.address_text, "Pärnu mnt 36 Paide");
  assert.deepEqual(result.write.address_point, {action: "clear"});
  proof.cases.push({name: "Address edit immediately drops the stale marker; Save clears point while preserving the edited text"});

  await ready("?saved=1"); await chooseCountry("Soome"); await choosePlace("Helsinki");
  assert.equal(await address().inputValue(), ""); assert.equal(await visibility().inputValue(), "city"); assert.equal(await iframe().count(), 0);
  await address().fill("Mannerheimintie 1 Helsinki"); await visibility().selectOption("exact"); await select("Mannerheimintie 1 Helsinki");
  await save().click(); await saved(1);
  result = await page.evaluate(() => ({saved: window.__businessAddress.saved, write: window.__businessAddress.saves[0],
    lookup: window.__businessAddress.requests.find(value => value.url.endsWith("/address-suggest")).body}));
  assert.equal(result.saved.address_point.country_code, "FI"); assert.equal(result.saved.location.place_name, "Helsinki");
  assert.equal(result.lookup.location.action, "select"); assert.equal(result.write.location.action, "select");
  assert.equal(result.write.address_point.action, "select");
  proof.cases.push({name: "Country/locality change removes old address, then one Save binds new Finnish locality and address proof"});

  await ready("?saved=1"); assert.equal(await iframe().count(), 1); await visibility().selectOption("hidden");
  assert.equal(await iframe().count(), 0); await save().click(); await saved(1);
  assert.equal(await page.evaluate(() => window.__businessAddress.saved.address_point.source_id), "synthetic-saved-building");
  assert.deepEqual(await page.evaluate(() => window.__businessAddress.saves[0].address_point), {action: "keep"});
  await visibility().selectOption("exact"); assert.equal(await iframe().count(), 1);
  await visibility().selectOption("city"); assert.equal(await iframe().count(), 0); await save().click(); await saved(2);
  assert.equal(await page.evaluate(() => window.__businessAddress.saved.address_point.source_id), "synthetic-saved-building");
  proof.cases.push({name: "Hidden/city visibility hides iframe immediately and preserves the previously saved point with keep"});

  await ready("?kind=private"); assert.equal(await address().count(), 0); assert.equal(await iframe().count(), 0);
  assert.equal(await page.getByRole("heading", {name: "Ettevõtte aadress kaardil", exact: true}).count(), 0);
  assert.equal(await page.evaluate(() => window.__businessAddress.requests.length), 0);
  proof.cases.push({name: "Private profile has no business address controls, marker or automatic address request"});

  await ready(); await page.evaluate(() => {window.__businessAddress.slowAddress = true;}); await find().click();
  await page.waitForFunction(() => window.__businessAddress.requests.length === 1); await address().fill("Muudetud aadress 2");
  await page.waitForTimeout(1300); assert.equal(await iframe().count(), 0); assert.equal(await usePoint().count(), 0);
  assert.equal(await page.getByRole("button", {name: /^Näita kaardil: Pärnu mnt 35 Paide,/}).count(), 0);
  await find().click(); await page.waitForFunction(() => window.__businessAddress.requests.length === 2);
  await page.evaluate(() => window.__businessAddress.switchActor()); await page.getByText("Teine profiil", {exact: true}).waitFor();
  await page.waitForTimeout(1300); assert.equal(await address().count(), 0); assert.equal(await iframe().count(), 0);
  assert.equal(await page.evaluate(() => window.__businessAddress.saves.length), 0);
  proof.cases.push({name: "Late address responses cannot reappear after address editing or active identity switching"});

  await ready(); await select(); await page.evaluate(() => {window.__businessAddress.loseSaveAck = true;}); await save().click();
  const check = page.getByRole("button", {name: "Kontrolli salvestatud tulemust", exact: true}); await check.waitFor();
  assert.equal(await page.evaluate(() => window.__businessAddress.saves.length), 1); await check.click();
  await page.getByText("Sinu muudatused on salvestatud profiilis olemas.", {exact: true}).waitFor();
  assert.equal(await page.evaluate(() => window.__businessAddress.requests.filter(value => value.url.endsWith("/save-v3")).length), 1);
  assert.equal(await page.evaluate(() => window.__businessAddress.saved.address_point.address_text), "Pärnu mnt 35 Paide");
  proof.cases.push({name: "Unknown Save acknowledgement reconciles the saved point with one read and no second mutation"});

  await ready(); await page.evaluate(() => {window.__businessAddress.emptyAddress = true;}); await find().click();
  await page.getByText(/Valitud piirkonnast täpset aadressi ei leitud/).waitFor(); assert.equal(await iframe().count(), 0);
  assert.equal(await page.evaluate(() => window.__businessAddress.saves.length), 0);
  await page.evaluate(() => {window.__businessAddress.emptyAddress = false; window.__businessAddress.expireAddress = true;});
  await preview(); await usePoint().click(); await page.getByText(/See kaardivalik on aegunud/).waitFor();
  assert.equal(await iframe().count(), 0); assert.equal(await save().isDisabled(), true);
  assert.equal(await page.evaluate(() => window.__businessAddress.saves.length), 0);
  proof.cases.push({name: "Empty result creates no marker; expired selection cannot enable a Save"});

  await page.setViewportSize({width: 390, height: 844}); await ready(); await preview();
  const geometry = await page.evaluate(() => ({scrollWidth: document.documentElement.scrollWidth, innerWidth,
    iframe: (() => {const box = document.querySelector('iframe').getBoundingClientRect(); return {left: box.left, right: box.right, width: box.width};})()}));
  assert.ok(geometry.scrollWidth <= geometry.innerWidth + 1, "Mobile page overflows horizontally");
  assert.ok(geometry.iframe.left >= 0 && geometry.iframe.right <= geometry.innerWidth, "Mobile map preview is outside viewport");
  await iframe().scrollIntoViewIfNeeded(); await screenshot("business-address-mobile-preview.png");
  await usePoint().click(); await save().click(); await saved(1);
  assert.equal(await page.evaluate(() => window.__businessAddress.saved.address_point.country_code), "EE");
  proof.cases.push({name: "390px mobile preview/selection/Save works without horizontal overflow", geometry});
  assert.deepEqual(errors, [], "Browser JavaScript errors"); proof.status = "PASS"; await context.close();
} catch (error) {
  proof.status = browser ? "FAIL" : "BROWSER_NOT_EXECUTED"; proof.failures.push({message: error.message, stack: error.stack}); process.exitCode = 1;
  if (page) {try {await screenshot("failure.png");} catch {}}
} finally {
  proof.input_drift = [];
  for (const input of proof.inputs) if (sha(await readFile(path.join(root, input.path))) !== input.sha256) proof.input_drift.push(input.path);
  if (proof.input_drift.length) {proof.status = "FAIL"; process.exitCode = 1;}
  proof.browser_errors = errors; proof.blocked_external_requests = blocked;
  proof.finished_at = new Date().toISOString(); await writeFile(path.join(output, "browser-result.json"), JSON.stringify(proof, null, 2));
  await browser?.close(); await new Promise(resolve => server.close(resolve));
  console.log(`${proof.status}: ${proof.cases.length} cases; ${path.join(output, "browser-result.json")}`);
}
