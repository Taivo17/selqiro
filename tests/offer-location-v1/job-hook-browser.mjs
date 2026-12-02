// Focused lifecycle regression: actual React StrictMode, JOB hook and context-error form.
import assert from "node:assert/strict";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {createRequire} from "node:module";
import {mkdir, readFile, writeFile, stat} from "node:fs/promises";
import {createHash} from "node:crypto";
import {createServer} from "node:http";
const require = createRequire(import.meta.url), root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const output = path.resolve(process.env.SELQIRO_JOB_HOOK_OUTPUT || path.join(root, "../checks/job-location-hook"));
await mkdir(output, {recursive: true});
const fixture = path.join(root, "tests/offer-location-v1/job-hook-fixture.jsx"), loader = path.join(output, "loader.cjs");
await writeFile(loader, `const ts=require(${JSON.stringify(require.resolve("typescript"))});module.exports=function(source){return ts.transpileModule(source,{fileName:this.resourcePath,compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;};`);
const mocks = new Map(), sources = {
  "next/link": "import React from 'react';export default function Link({children,prefetch,...props}){return <a {...props}>{children}</a>;}",
  "src/shared/location/offerLocationClient.ts": `import {fixture} from ${JSON.stringify(fixture)};export const readOfferLocationDefault=(...args)=>fixture.readDefault(...args);export const suggestOfferLocation=()=>Promise.reject(Error('Unexpected provider request'));`,
  "src/shared/i18n/V2LanguageProvider.tsx": "export const useV2Translation=catalog=>({language:'et',t:key=>catalog.et?.[key]??catalog.en[key]});",
  "src/features/jobs/model/useJobCategories.ts": "export const useJobCategories=()=>({items:[],loading:false,error:false,reload:()=>{}});",
};
for (const [index, [key, body]] of Object.entries(sources).entries()) {const file = path.join(output, `mock-${index}.jsx`); await writeFile(file, body); mocks.set(key, file);}
const webpack = require("next/dist/compiled/webpack/webpack").webpack;
const compiler = webpack({mode: "development", devtool: false, target: "web", context: root, entry: fixture,
  output: {path: output, filename: "app.js"}, optimization: {minimize: false},
  resolve: {extensions: [".tsx", ".ts", ".jsx", ".js"], modules: [path.join(root, "node_modules"), "node_modules"]},
  module: {rules: [{test: /\.(?:tsx?|jsx)$/, exclude: /node_modules/, use: [{loader}]}]},
  plugins: [new webpack.NormalModuleReplacementPlugin(/.*/, resource => {
    if (mocks.has(resource.request)) {resource.request = mocks.get(resource.request); return;}
    const candidate = resource.request.startsWith(".") ? path.resolve(resource.context, resource.request) : resource.request;
    for (const suffix of ["", ".ts", ".tsx"]) {const relative = path.relative(root, candidate + suffix).split(path.sep).join("/");
      if (mocks.has(relative)) {resource.request = mocks.get(relative); return;}}
  })]});
const stats = await new Promise((resolve, reject) => compiler.run((error, value) => error ? reject(error) : resolve(value)));
await new Promise((resolve, reject) => compiler.close(error => error ? reject(error) : resolve()));
if (stats.hasErrors()) throw Error(stats.toString({all: false, errors: true}));
const sha = data => createHash("sha256").update(data).digest("hex");
const proof = {format: "selqiro-job-location-hook-browser-v1", started_at: new Date().toISOString(),
  boundary: "Actual React StrictMode JOB location hook and one real JobEditorForm context-error case in Chromium. Initial-location transport and session/actor context are synthetic. No live network, Auth, provider, database, Storage or production is verified.",
  cases: [], errors: [], inputs: [], mocks: Object.keys(sources)};
for (const file of stats.compilation.fileDependencies) if (file.startsWith(root + path.sep) && !file.includes(`${path.sep}node_modules${path.sep}`) && (await stat(file)).isFile())
  proof.inputs.push({path: path.relative(root, file), sha256: sha(await readFile(file))});
proof.harness_sha256 = sha(await readFile(fileURLToPath(import.meta.url)));
const js = await readFile(path.join(output, "app.js")); proof.bundle_sha256 = sha(js);
const server = createServer((request, response) => {
  if (request.url === "/app.js") {response.setHeader("content-type", "application/javascript"); response.end(js);}
  else {response.setHeader("content-type", "text/html; charset=utf-8"); response.end('<!doctype html><html lang="et"><head><meta charset="utf-8"></head><body><div id="root"></div><script src="/app.js"></script></body></html>');}
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const origin = `http://127.0.0.1:${server.address().port}`, {chromium} = require("playwright");
let executablePath = process.env.SELQIRO_BROWSER_EXECUTABLE || undefined, args = ["--disable-dev-shm-usage"];
if (process.env.SELQIRO_BROWSER_HELPER) {const imported = require(path.resolve(process.env.SELQIRO_BROWSER_HELPER)), helper = imported.default || imported;
  executablePath ||= await helper.executablePath(); args = helper.args;}
let browser;
try {
  browser = await chromium.launch({headless: true, executablePath, args});
  const page = await browser.newPage(); page.on("pageerror", error => proof.errors.push(String(error)));
  await page.route("**/*", route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  const ready = async (query = "") => {await page.goto(origin + "/" + query); await page.waitForFunction(() => !!window.__jobLocationHook.snapshot || document.querySelector('[role="alert"]'));};
  const snapshot = () => page.evaluate(() => window.__jobLocationHook.snapshot);
  const record = name => {proof.cases.push({name}); process.stdout.write(`PASS ${name}\n`);};
  await ready(); await page.waitForFunction(() => window.__jobLocationHook.requests.length === 2);
  assert.equal(await page.evaluate(() => window.__jobLocationHook.requests[0].signal.aborted), true);
  await page.evaluate(() => window.__jobLocationHook.resolve());
  await page.waitForFunction(() => window.__jobLocationHook.snapshot.draft.initialized);
  assert.equal((await snapshot()).draft.placeQuery, "Paide");
  await page.evaluate(() => window.__jobLocationHook.rerender());
  assert.equal(await page.evaluate(() => window.__jobLocationHook.requests.length), 2);
  record("StrictMode aborts then restarts the initial lookup and adopts its result once");

  await ready(); await page.evaluate(() => {window.__jobLocationHook.manual("Tartu"); window.__jobLocationHook.resolve("Paide");});
  await page.waitForFunction(() => window.__jobLocationHook.snapshot.draft.placeQuery === "Tartu");
  await page.evaluate(() => window.__jobLocationHook.rerender());
  assert.equal((await snapshot()).draft.selection.location.place_name, "Tartu");
  record("Manual choice wins over a late default and later ordinary renders");
  await ready(); await page.evaluate(() => {window.__jobLocationHook.clear(); window.__jobLocationHook.resolve("Paide");});
  await page.waitForFunction(() => window.__jobLocationHook.snapshot.draft.initialized);
  assert.equal((await snapshot()).draft.mode, "clear"); record("An explicit empty choice wins over a late default");

  for (const branch of ["owner", "pending"]) {
    await ready(`?${branch}=1`); await page.waitForFunction(() => window.__jobLocationHook.snapshot.draft.initialized);
    assert.equal((await snapshot()).draft.placeQuery, "Tartu");
    assert.equal(await page.evaluate(() => window.__jobLocationHook.requests.length), 0);
  }
  record("Restored owner and pending command locations never read a new profile default");

  for (const kind of ["authChanged", "actorChanged", "forbidden"]) {
    await ready(); await page.evaluate(code => {window.__jobLocationHook.manual("Tartu"); window.__jobLocationHook.reject(code);}, kind);
    await page.waitForFunction(() => window.__jobLocationHook.snapshot.contextError);
    assert.equal((await snapshot()).defaultError, false);
    await page.evaluate(() => {window.__jobLocationHook.clear(); window.__jobLocationHook.rerender();});
    assert.equal((await snapshot()).draft.placeQuery, "Tartu");
    assert.equal(await page.evaluate(() => window.__jobLocationHook.requests.length), 2);
    await page.evaluate(() => window.__jobLocationHook.setEnabled(false));
    await page.waitForFunction(() => !window.__jobLocationHook.snapshot.enabled);
    await page.evaluate(() => window.__jobLocationHook.setEnabled(true));
    await page.waitForFunction(() => window.__jobLocationHook.requests.length === 3);
    await page.evaluate(() => window.__jobLocationHook.resolve("Paide"));
    await page.waitForFunction(() => !window.__jobLocationHook.snapshot.contextError);
    assert.equal((await snapshot()).draft.placeQuery, "Tartu");
  }
  record("Typed context failures retain manual choice, block edits, and require a completed context recheck");

  await ready(); await page.evaluate(() => window.__jobLocationHook.reject("unavailable"));
  await page.waitForFunction(() => window.__jobLocationHook.snapshot.defaultError);
  assert.equal((await snapshot()).contextError, false);
  await page.evaluate(() => window.__jobLocationHook.manual("Tartu"));
  await page.waitForFunction(() => window.__jobLocationHook.snapshot.draft.placeQuery === "Tartu");
  assert.equal((await snapshot()).defaultError, false); record("Unavailable default still allows an explicit manual location");

  await ready(); await page.evaluate(() => window.__jobLocationHook.reject("unavailable"));
  await page.waitForFunction(() => window.__jobLocationHook.snapshot.defaultError);
  await page.evaluate(() => window.__jobLocationHook.hook.retryDefault());
  await page.waitForFunction(() => window.__jobLocationHook.requests.length === 3);
  await page.evaluate(() => window.__jobLocationHook.resolve("Paide"));
  await page.waitForFunction(() => window.__jobLocationHook.snapshot.draft.placeQuery === "Paide");
  assert.equal((await snapshot()).defaultError, false);
  record("An untouched failed default can be retried without reopening the JOB form");

  await ready(); await page.evaluate(() => window.__jobLocationHook.reject("unavailable"));
  await page.waitForFunction(() => window.__jobLocationHook.snapshot.defaultError);
  await page.evaluate(() => {window.__jobLocationHook.staleRetry = window.__jobLocationHook.hook.retryDefault; window.__jobLocationHook.hook.retryDefault();});
  await page.waitForFunction(() => window.__jobLocationHook.requests.length === 3);
  await page.evaluate(() => {window.__jobLocationHook.manual("Tartu"); window.__jobLocationHook.staleRetry(); window.__jobLocationHook.resolve("Paide");});
  await page.waitForFunction(() => window.__jobLocationHook.snapshot.draft.placeQuery === "Tartu");
  assert.equal((await snapshot()).draft.selection.location.place_name, "Tartu");
  assert.equal(await page.evaluate(() => window.__jobLocationHook.requests.length), 3);
  record("Manual location beats a retried default and a stale retry callback");

  await ready("?form=1");
  await page.getByRole("button", {name: "Kontrolli profiili uuesti", exact: true}).waitFor();
  assert.equal(await page.getByRole("combobox", {name: "Riik", exact: true}).isDisabled(), true);
  assert.equal(await page.getByRole("combobox", {name: "Linn või piirkond", exact: true}).isDisabled(), true);
  assert.equal(await page.locator('button[type="submit"]').isDisabled(), true);
  await page.getByRole("button", {name: "Kontrolli profiili uuesti", exact: true}).click();
  assert.equal(await page.evaluate(() => window.__jobLocationHook.rechecks), 1);
  record("Real JOB form disables location and save and exposes explicit profile recheck on forbidden");
  assert.deepEqual(proof.errors, []); proof.passed = true;
} catch (error) {proof.passed = false; proof.failure = String(error); throw error;}
finally {
  if (browser) await browser.close(); await new Promise(resolve => server.close(resolve));
  proof.finished_at = new Date().toISOString(); await writeFile(path.join(output, "job-hook-report.json"), JSON.stringify(proof, null, 2) + "\n");
}
