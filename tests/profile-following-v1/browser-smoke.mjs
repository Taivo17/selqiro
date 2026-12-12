import assert from "node:assert/strict";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {createRequire} from "node:module";
import {mkdir, readFile, writeFile, stat, readdir} from "node:fs/promises";
import {createHash} from "node:crypto";
import {createServer} from "node:http";
const require = createRequire(import.meta.url), root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const output = path.resolve(process.env.SELQIRO_FOLLOW_BROWSER_OUTPUT || path.join(root, "../checks/profile-following-browser"));
const fixture = path.join(root, "tests/profile-following-v1/browser-fixture.jsx");
await mkdir(output, {recursive: true});
const loader = path.join(output, "loader.cjs");
await writeFile(loader, `const ts=require(${JSON.stringify(require.resolve("typescript"))});module.exports=function(source){return ts.transpileModule(source,{fileName:this.resourcePath,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;};`);
const mocks = {
  "src/shared/i18n/V2LanguageProvider.tsx": "export const useV2Translation=catalog=>({language:'et',t:key=>catalog.et[key]??catalog.en[key]});",
  "src/shared/supabase/browserClient.ts": `import {fixture} from ${JSON.stringify(fixture)};export const supabaseBrowserClient={auth:{getSession:(...args)=>fixture.auth.getSession(...args),getUser:(...args)=>fixture.auth.getUser(...args),onAuthStateChange:(...args)=>fixture.auth.onAuthStateChange(...args)},from:(...args)=>fixture.from(...args)};`,
};
const replacements = new Map();
for (const [index, [name, source]] of Object.entries(mocks).entries()) {
  const file = path.join(output, `mock-${index}.jsx`);await writeFile(file, source);replacements.set(name, file);
}
const webpack = require("next/dist/compiled/webpack/webpack").webpack;
const compiler = webpack({mode: "development", devtool: false, target: "web", context: root, entry: fixture,
  output: {path: output, filename: "app.js"}, optimization: {minimize: false},
  resolve: {extensions: [".tsx", ".ts", ".jsx", ".js"], modules: [path.join(root, "node_modules"), "node_modules"]},
  module: {rules: [{test: /\.(?:tsx?|jsx)$/, exclude: /node_modules/, use: [{loader}]}]},
  plugins: [new webpack.DefinePlugin({"process.env.NEXT_PUBLIC_SUPABASE_URL": JSON.stringify("https://abcdefghijklmnopqrst.supabase.co"),
    "process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY": JSON.stringify("synthetic.anon.key")}),
  new webpack.NormalModuleReplacementPlugin(/.*/, resource => {
    const candidate = resource.request.startsWith(".") ? path.resolve(resource.context, resource.request) : resource.request;
    for (const suffix of ["", ".ts", ".tsx"]) {
      const relative = path.relative(root, candidate + suffix).split(path.sep).join("/");
      if (replacements.has(relative)) {resource.request = replacements.get(relative);return;}
    }
  })],
});
const stats = await new Promise((resolve, reject) => compiler.run((error, result) => error ? reject(error) : resolve(result)));
await new Promise((resolve, reject) => compiler.close(error => error ? reject(error) : resolve()));
if (stats.hasErrors()) throw Error(stats.toString({all: false, errors: true}));
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const proof = {format: "selqiro-profile-following-browser-v1", started_at: new Date().toISOString(),
  boundary: "Actual StrictMode React following button, following hook/session/parser/transport, conversation actor and provider visibility subscriptions. Synthetic Supabase auth/profile observations and HTTP replies; no real authentication, DB, storage or production request.",
  cases: [], failures: [], page_errors: [], blocked_requests: [], inputs: [], mocks: Object.keys(mocks)};
for (const file of stats.compilation.fileDependencies)
  if (file.startsWith(root + path.sep) && !file.includes(path.sep + "node_modules" + path.sep) && (await stat(file)).isFile())
    proof.inputs.push({path: path.relative(root, file), sha256: sha(await readFile(file))});
const js = await readFile(path.join(output, "app.js"));proof.bundle_sha256 = sha(js);
const cssRoot = path.resolve(process.env.SELQIRO_FOLLOW_CSS_ROOT || root);
async function cssFiles(dir) {return (await Promise.all((await readdir(dir, {withFileTypes: true})).map(entry => entry.isDirectory()
  ? cssFiles(path.join(dir, entry.name)) : entry.name.endsWith(".css") ? [path.join(dir, entry.name)] : []))).flat();}
const paths = await cssFiles(path.join(cssRoot, ".next/static"));assert.ok(paths.length, "Production CSS is required for visual verification");
const cssParts = await Promise.all(paths.map(file => readFile(file))), css = Buffer.concat(cssParts);
proof.css = paths.map((file, index) => ({path: path.relative(cssRoot, file), sha256: sha(cssParts[index])}));
if (process.env.SELQIRO_FOLLOW_BUILD_ONLY === "1") {
  await writeFile(path.join(output, "browser-bundle.json"), JSON.stringify({...proof, status: "BUNDLE_ONLY"}, null, 2));
  console.log(`BUNDLE_ONLY: ${output}`);process.exit(0);
}
const server = createServer((request, response) => {
  if (request.url === "/app.js") {response.setHeader("content-type", "application/javascript");response.end(js);}
  else if (request.url === "/app.css") {response.setHeader("content-type", "text/css");response.end(css);}
  else if (request.url.startsWith("/favicon")) {response.statusCode = 204;response.end();}
  else {response.setHeader("content-type", "text/html; charset=utf-8");response.end('<!doctype html><html lang="et"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/app.css"></head><body><div id="root"></div><script src="/app.js"></script></body></html>');}
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));const origin = `http://127.0.0.1:${server.address().port}`;
const moduleRoot = process.env.SELQIRO_BROWSER_MODULES || process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;
const {chromium} = moduleRoot ? require(path.join(moduleRoot, "playwright")) : require("playwright");
let executablePath = process.env.SELQIRO_BROWSER_EXECUTABLE || undefined, args = ["--disable-dev-shm-usage"];
if (process.env.SELQIRO_BROWSER_HELPER) {const imported = require(path.resolve(process.env.SELQIRO_BROWSER_HELPER)), helper = imported.default || imported;
  executablePath ||= await helper.executablePath();args = helper.args;}
let browser, page;
const record = name => {proof.cases.push({name});console.log("PASS " + name);};
const follow = () => page.getByRole("button", {name: "Jälgi", exact: true});
const stop = () => page.getByRole("button", {name: "Lõpeta jälgimine", exact: true});
const check = () => page.getByRole("button", {name: "Kontrolli salvestatud seisu", exact: true});
const writeCount = () => page.evaluate(() => window.__profileFollowing.requests.filter(request => request.name === "set_my_profile_follow_v2").length);
async function ready(query = "", actionable = true) {await page.goto(origin + "/" + query);
  await page.waitForFunction(() => window.__profileFollowing?.appReady);if (actionable) await follow().waitFor();}
async function pending() {await page.evaluate(() => {window.__profileFollowing.mode = "pending";});await follow().click();
  await page.waitForFunction(() => !!window.__profileFollowing.release);}
try {
  browser = await chromium.launch({headless: true, executablePath, args});proof.browser = browser.version();
  page = await browser.newPage({viewport: {width: 1280, height: 900}});page.setDefaultTimeout(10000);
  page.on("pageerror", error => proof.page_errors.push(error.message));
  await page.route("**/*", route => {if (new URL(route.request().url()).origin === origin) return route.continue();
    proof.blocked_requests.push(route.request().url());return route.abort();});
  await ready();await follow().click();await stop().waitFor();await stop().click();await follow().waitFor();
  assert.equal(await writeCount(), 2);
  assert.deepEqual(await page.evaluate(() => window.__profileFollowing.requests.filter(request => request.name.startsWith("set_")).map(request => request.body.p_is_following)), [true, false]);
  record("Desktop explicit Follow and Stop following send one desired-state write each.");
  for (const mode of ["lost-applied", "lost-unapplied"]) {
    await ready();await page.evaluate(value => {window.__profileFollowing.mode = value;}, mode);await follow().click();await check().waitFor();
    assert.equal(await writeCount(), 1);assert.equal(await follow().count(), 0);await check().click();
    if (mode === "lost-applied") await stop().waitFor();else {await follow().waitFor();assert.equal(await page.getByText("Jälgid nüüd seda profiili.", {exact: true}).count(), 0);}
    assert.equal(await writeCount(), 1);record(`${mode}: lost response is read-reconciled without another write or false success.`);
  }
  await ready();await pending();await page.evaluate(() => window.__profileFollowing.switchIdentity());await follow().waitFor();
  await page.evaluate(() => window.__profileFollowing.release());assert.equal(await page.getByText("Jälgid nüüd seda profiili.", {exact: true}).count(), 0);
  assert.equal(await writeCount(), 1);record("Identity change retires pending write; late success cannot enter the new identity view.");
  await ready();await pending();await page.evaluate(() => window.__profileFollowing.rotateToken());await stop().waitFor();
  await page.evaluate(() => window.__profileFollowing.release());assert.equal(await page.getByText("Jälgid nüüd seda profiili.", {exact: true}).count(), 0);
  const tokens = await page.evaluate(() => window.__profileFollowing.requests.map(request => request.bearer));
  assert.ok(tokens.includes("Bearer synthetic.follow.bearer.1") && tokens.includes("Bearer synthetic.follow.bearer.2"));
  assert.equal(await writeCount(), 1);record("Token rotation on the same identity uses a new captured bearer/read, never the old write result.");
  await ready();await pending();await page.evaluate(() => window.__profileFollowing.changeVisibility(false));
  await page.locator("[data-profile-follow-control]").waitFor({state: "detached"});await page.evaluate(() => window.__profileFollowing.release());
  assert.equal(await writeCount(), 1);record("Visibility/block change retires pending write and removes the action before its late acknowledgement.");
  await ready();await pending();await page.evaluate(() => window.__profileFollowing.changeTarget());await follow().waitFor();
  await page.evaluate(() => window.__profileFollowing.release());assert.equal(await page.getByText("Jälgid nüüd seda profiili.", {exact: true}).count(), 0);
  assert.equal(await writeCount(), 1);record("Navigating to another public profile retires the previous target write.");
  for (const query of ["?anonymous=1", "?own=1", "?missing=1"]) {
    await ready(query, false);await page.waitForTimeout(100);assert.equal(await page.locator("[data-profile-follow-control]").count(), 0);
    assert.equal(await writeCount(), 0);
  }
  record("Anonymous, own active profile and missing release expose no fake working Follow button.");
  for (const [name, viewport] of [["desktop", {width: 1280, height: 900}], ["mobile", {width: 390, height: 844}]]) {
    await page.setViewportSize(viewport);await ready();await follow().click();await stop().waitFor();
    const geometry = await page.evaluate(() => ({width: innerWidth, scroll: document.documentElement.scrollWidth}));
    assert.ok(geometry.scroll <= geometry.width + 1, `${name} horizontal overflow`);
    await page.screenshot({path: path.join(output, `profile-following-${name}.png`), fullPage: true});
    record(`${name} layout renders an actionable, readable follow state without horizontal overflow.`);
  }
  assert.deepEqual(proof.page_errors, []);assert.deepEqual(proof.blocked_requests, []);
} catch (error) {proof.failures.push({message: error.message, stack: error.stack});
  if (page) {await page.screenshot({path: path.join(output, "failure.png"), fullPage: true});proof.failure_text = await page.locator("body").innerText();}}
finally {proof.finished_at = new Date().toISOString();proof.passed = proof.failures.length === 0;
  await writeFile(path.join(output, "browser-result.json"), JSON.stringify(proof, null, 2) + "\n");
  await browser?.close();await new Promise(resolve => server.close(resolve));}
console.log(JSON.stringify({passed: proof.cases.length, failures: proof.failures.map(failure => failure.message), output}));
if (proof.failures.length) process.exitCode = 1;
