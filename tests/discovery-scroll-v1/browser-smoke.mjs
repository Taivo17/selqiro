// Actual discovery hooks, controller, IntersectionObserver, listing cards and Back
// restoration in React StrictMode. Synthetic read adapters; no production writes.
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {readFile, writeFile, mkdir, stat, readdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
const require = createRequire(import.meta.url), root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const output = path.resolve(process.env.SELQIRO_DISCOVERY_BROWSER_OUTPUT || path.join(root, '../checks/discovery-scroll-browser'));
const fixture = path.join(root, 'tests/discovery-scroll-v1/browser-fixture.jsx'), webpack = require('next/dist/compiled/webpack/webpack').webpack;
const sha = value => createHash('sha256').update(value).digest('hex');
await mkdir(output, {recursive: true});
const loader = path.join(output, 'typescript-loader.cjs');
await writeFile(loader, `const ts=require(${JSON.stringify(require.resolve('typescript'))});module.exports=function(source){return ts.transpileModule(source,{fileName:this.resourcePath,compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;};`);
const mockSources = {
  'next/link': `import React from 'react';import {fixture} from ${JSON.stringify(fixture)};export default function Link({href,children,prefetch,onClick,...props}){return <a href={href} {...props} onClick={event=>{onClick?.(event);if(!event.defaultPrevented&&event.button===0&&!event.metaKey&&!event.ctrlKey){event.preventDefault();fixture.navigate(href);}}}>{children}</a>;}`,
  'next/navigation': `export const useSearchParams=()=>new URLSearchParams(location.search);`,
  'src/shared/i18n/V2LanguageProvider.tsx': `import {getCatalogTranslation} from ${JSON.stringify(path.join(root, 'lib/i18n/useTranslation.ts'))};export const useV2Language=()=>({language:'et'});export const useV2Translation=catalog=>({language:'et',t:(key,params)=>getCatalogTranslation('et',catalog,key,params)});`,
  'src/shared/provider-controls/useViewerReadScope.ts': `import {fixture} from ${JSON.stringify(fixture)};export const useViewerReadScope=()=>({ready:true,key:fixture.audience,error:false,refresh:()=>{}});`,
  'src/entities/listing/api/searchPublicListings.ts': `import {fixture} from ${JSON.stringify(fixture)};import {PUBLIC_SEARCH_PAGE_SIZE} from ${JSON.stringify(path.join(root, 'src/entities/listing/model/publicSearch.ts'))};export const searchPublicListings=(input,signal)=>fixture.read('listings',input.query,input.offset,signal,PUBLIC_SEARCH_PAGE_SIZE);`,
  'src/entities/service/api/getPublicService.ts': `import {fixture} from ${JSON.stringify(fixture)};import {DISCOVERY_BATCH_SIZE} from ${JSON.stringify(path.join(root, 'src/shared/discovery/discoveryConstants.ts'))};export const SERVICE_SEARCH_PAGE_SIZE=DISCOVERY_BATCH_SIZE;export const searchPublicServices=(input,offset,signal,limit=SERVICE_SEARCH_PAGE_SIZE)=>fixture.read('services',input.query,offset,signal,limit);`,
  'src/entities/job/api/jobClient.ts': `import {fixture} from ${JSON.stringify(fixture)};export const searchPublicJobs=(input,cursor,signal,limit)=>fixture.read('jobs',input.query,cursor?Number(cursor.id):0,signal,limit);`,
};
const mocks = new Map();
for (const [index, [name, content]] of Object.entries(mockSources).entries()) {
  const file = path.join(output, `mock-${index}.jsx`); await writeFile(file, content); mocks.set(name, file);
}
const proof = {format: 'selqiro-discovery-scroll-browser-v1', started_at: new Date().toISOString(),
  boundary: 'Actual React hooks, bounded controller, native IntersectionObserver and listing card/history restoration in development StrictMode. Read adapters are synthetic. Optional candidate CSS is recorded separately; fallback fixture CSS tests geometry only. No live server, database, Next routing, auth or production verification.',
  mocks: Object.keys(mockSources), inputs: [], cases: [], failures: [], screenshots: []};
const compiler = webpack({mode: 'development', devtool: false, target: 'web', context: root, entry: fixture,
  output: {path: output, filename: 'app.js'}, optimization: {minimize: false},
  resolve: {alias: {'@': root}, extensions: ['.tsx', '.ts', '.jsx', '.js'], modules: [path.join(root, 'node_modules'), 'node_modules']},
  module: {rules: [{test: /\.(?:tsx?|jsx)$/, exclude: /node_modules/, use: [{loader}]}]},
  plugins: [new webpack.NormalModuleReplacementPlugin(/.*/, resource => {
    if (mocks.has(resource.request)) {resource.request = mocks.get(resource.request); return;}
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
if (stats.hasErrors()) throw Error(stats.toString({all: false, errors: true}));
for (const file of stats.compilation.fileDependencies) if (file.startsWith(root + path.sep) && !file.includes(`${path.sep}node_modules${path.sep}`) && (await stat(file)).isFile())
  proof.inputs.push({path: path.relative(root, file), sha256: sha(await readFile(file))});
const layout = '*{box-sizing:border-box}body{margin:0;background:#f6f7f6;font-family:Arial,sans-serif;color:#111}main{max-width:1180px;padding:24px;margin:auto}h1{font-size:30px}label{display:block;margin-bottom:24px}input{max-width:100%;padding:12px;border:1px solid #999;border-radius:12px}button{padding:12px 24px;margin:12px 0;border:1px solid #ccc;border-radius:24px;background:white;font-weight:700;cursor:pointer}button:disabled{opacity:.5}.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px}article{min-width:0;min-height:260px;padding:16px;border:1px solid #ddd;border-radius:24px;background:white}article a{display:block;color:inherit;text-decoration:none}article h3{margin:24px 0;font-size:20px}article p{overflow-wrap:anywhere}button:focus-visible,input:focus-visible,a:focus-visible{outline:2px solid #007b5e;outline-offset:3px}@media(max-width:640px){.grid{grid-template-columns:1fr}main{padding:16px}}';
let css = Buffer.from(layout);
if (process.env.SELQIRO_DISCOVERY_CSS_ROOT) {
  const cssRoot = path.resolve(process.env.SELQIRO_DISCOVERY_CSS_ROOT);
  const files = async dir => (await Promise.all((await readdir(dir, {withFileTypes: true})).map(file => file.isDirectory() ? files(path.join(dir, file.name)) : path.join(dir, file.name)))).flat();
  const paths = (await files(path.join(cssRoot, '.next/static'))).filter(file => file.endsWith('.css'));
  assert.ok(paths.length); const bytes = await Promise.all(paths.map(file => readFile(file)));
  proof.css = paths.map((file, index) => ({path: path.relative(cssRoot, file), sha256: sha(bytes[index])}));
  css = Buffer.concat([...bytes, Buffer.from(layout)]);
} else proof.fixture_css_only = true;
const js = await readFile(path.join(output, 'app.js')); proof.bundle_sha256 = sha(js);
const html = '<!doctype html><html lang="et"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/app.css"></head><body><div id="root"></div><script src="/app.js"></script></body></html>';
const server = createServer((request, response) => {
  if (request.url === '/app.js') {response.setHeader('content-type', 'application/javascript'); response.end(js);}
  else if (request.url === '/app.css') {response.setHeader('content-type', 'text/css'); response.end(css);}
  else {response.setHeader('content-type', 'text/html'); response.end(html);}
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const moduleRoot = process.env.SELQIRO_BROWSER_MODULES || process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;
const {chromium} = moduleRoot ? require(path.join(moduleRoot, 'playwright')) : require('playwright');
let browser;
try {browser = await chromium.launch({headless: true, executablePath: process.env.SELQIRO_BROWSER_EXECUTABLE || undefined, args: ['--disable-dev-shm-usage']});}
catch (error) {
  proof.status = 'BLOCKED'; proof.blocked_at = 'browser-launch'; proof.blocked_reason = error.message;
  proof.finished_at = new Date().toISOString();
  await writeFile(path.join(output, 'browser-report.json'), JSON.stringify(proof, null, 2) + '\n');
  await new Promise(resolve => server.close(resolve));
  console.log(JSON.stringify({passed: 0, status: 'BLOCKED', output, reason: error.message})); process.exit(2);
}
const context = await browser.newContext({viewport: {width: 1280, height: 900}}), page = await context.newPage();
const errors = [], external = [];
page.on('pageerror', error => errors.push(error.message));
await page.route('**/*', route => {if (new URL(route.request().url()).origin === origin) return route.continue(); external.push(route.request().url()); return route.abort();});
const read = () => page.evaluate(() => window.__scrollDiscovery.snapshot());
const count = number => page.waitForFunction(value => window.__scrollDiscovery.snapshot().count === value, number);
const cards = () => page.locator('[data-listing-card-id], [data-scroll-card]');
const record = name => {proof.cases.push({name}); console.log('PASS ' + name);};
const shot = async name => {await page.screenshot({path: path.join(output, name)}); proof.screenshots.push({file: name, sha256: sha(await readFile(path.join(output, name)))});};
async function ready(kind) {await page.goto(origin + '/v2/' + kind); await count(30);}
async function reach(index) {await cards().nth(index - 1).evaluate(element => window.scrollTo(0, window.scrollY + element.getBoundingClientRect().top - innerHeight + 20));}
try {
  for (const kind of ['products', 'services', 'jobs']) {
    await ready(kind);
    await cards().nth(24).evaluate(element => window.scrollTo(0, window.scrollY + element.getBoundingClientRect().top - innerHeight - 20));
    await page.waitForTimeout(100); assert.equal((await read()).count, 30);
    await reach(25); await count(60);
    assert.deepEqual((await read()).requests.filter(value => !value.aborted || value.completed).map(value => value.limit).filter(value => value !== 30), []);
    assert.equal((await read()).requests.filter(value => value.offset === 30).length, 1);
    await page.locator('#query').fill('Uus'); await count(30);
    assert.equal((await read()).requests.at(-1).query, 'Uus'); assert.equal((await read()).requests.at(-1).offset, 0);
    record(`${kind}: StrictMode first 30, no load before card 25, one next 30, filters reset server cursor`);
  }
  await ready('products'); await reach(25); await count(60);
  await cards().nth(34).evaluate(element => window.scrollTo(0, window.scrollY + element.getBoundingClientRect().top - 100));
  const before = await cards().nth(34).boundingBox();
  await cards().nth(34).getByRole('link').click(); await page.getByRole('heading', {name: 'Kuulutuse vaade'}).waitFor();
  await page.getByRole('button', {name: 'Tagasi', exact: true}).click(); await count(60); await page.waitForTimeout(450);
  assert.equal(new URL(page.url()).pathname, '/v2/products');
  const after = await page.locator('[data-listing-card-id="35"]').boundingBox();
  assert.ok(Math.abs(after.y - before.y) < 3, JSON.stringify({before: before.y, after: after.y}));
  assert.deepEqual((await read()).requests.slice(-2).map(value => value.offset), [0, 30]);
  record('Listing card Back re-reads both visited pages and restores the clicked card position');
  for (const kind of ['products', 'services', 'jobs']) {
    await ready(kind); await page.evaluate(() => {window.__scrollDiscovery.failNext = true;});
    await reach(25); await page.getByRole('alert').waitFor(); assert.equal((await read()).count, 30);
    await page.getByRole('button', {name: 'Proovi uuesti', exact: true}).click(); await count(60);
    assert.deepEqual((await read()).requests.filter(value => value.offset > 0).map(value => value.offset), [30, 30]);
    record(`${kind}: next-page failure keeps rows; explicit retry resumes the failed page`);
  }
  for (const kind of ['products', 'services', 'jobs']) {
    await ready(kind); await page.evaluate(() => {window.__scrollDiscovery.deferNext = true;});
    await reach(25); await page.waitForFunction(() => window.__scrollDiscovery.releases.length === 1);
    await page.locator('#query').fill('Teine'); await count(30);
    await page.evaluate(() => {window.__scrollDiscovery.releases.splice(0).forEach(resolve => resolve());});
    await page.waitForTimeout(80);
    assert.equal((await read()).count, 30); assert.equal((await read()).requests.find(value => value.offset === 30).aborted, true);
    assert.ok((await cards().first().innerText()).includes('Teine'));
    record(`${kind}: new filter aborts pending append; deliberately late old reply is ignored`);
  }
  for (const kind of ['products', 'services', 'jobs']) {
    await ready(kind); await page.evaluate(() => {window.__scrollDiscovery.overlap = true;}); await reach(25); await count(59);
    assert.equal(new Set((await read()).ids).size, 59);
    record(`${kind}: overlapping server pages preserve order without duplicated cards`);
  }
  await page.addInitScript(() => {window.IntersectionObserver = undefined;});
  for (const kind of ['products', 'services', 'jobs']) {
    await ready(kind); await page.evaluate(() => {window.__scrollDiscovery.deferNext = true;});
    await page.getByRole('button', {name: 'Laadi rohkem', exact: true}).click();
    await page.evaluate(() => {window.__scrollDiscovery.current.loadMore(); window.__scrollDiscovery.current.loadMore();});
    assert.equal((await read()).requests.filter(value => value.offset === 30).length, 1);
    await page.evaluate(() => {window.__scrollDiscovery.releases.splice(0).forEach(resolve => resolve());}); await count(60);
    await page.getByRole('button', {name: 'Laadi rohkem', exact: true}).click(); await count(90);
    assert.equal(await page.getByRole('button', {name: 'Laadi rohkem', exact: true}).count(), 0);
    record(`${kind}: manual fallback works without IntersectionObserver, duplicate clicks share a read, end stops`);
  }
  await page.setViewportSize({width: 390, height: 844}); await ready('products');
  await page.getByRole('button', {name: 'Laadi rohkem', exact: true}).click(); await count(60);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.locator('[data-listing-card-id="35"]').scrollIntoViewIfNeeded(); await shot('discovery-scroll-mobile.png');
  record('390px listing controls and 60 loaded cards stay within the viewport');
  assert.deepEqual(errors, []); assert.deepEqual(external, []);
} catch (error) {
  proof.failures.push({message: error.message, stack: error.stack}); await shot('discovery-scroll-failure.png');
  proof.failure_state = await read(); proof.failure_text = await page.locator('body').innerText();
} finally {
  proof.status = proof.failures.length ? 'FAIL' : 'PASS';
  proof.page_errors = errors; proof.external_requests = external; proof.browser = browser.version(); proof.finished_at = new Date().toISOString();
  await writeFile(path.join(output, 'browser-report.json'), JSON.stringify(proof, null, 2) + '\n');
  await browser.close(); await new Promise(resolve => server.close(resolve));
}
console.log(JSON.stringify({passed: proof.cases.length, failures: proof.failures, output}));
if (proof.failures.length) process.exitCode = 1;
