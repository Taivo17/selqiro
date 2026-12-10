// Actual Chromium fresh-mount regression; all service responses are synthetic.
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {mkdir, readFile, writeFile, stat, readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
const require = createRequire(import.meta.url), root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const output = path.resolve(process.env.SELQIRO_HORSE_RECOVERY_OUTPUT || path.join(root, '../checks/horse-create-recovery'));
await mkdir(output, {recursive: true});
const fixture = path.join(root, 'tests/horse-create-recovery/fixture.jsx');
const loader = path.join(output, 'loader.cjs');
await writeFile(loader, 'const ts=require(' + JSON.stringify(require.resolve('typescript')) + ');module.exports=function(source){return ts.transpileModule(source,{fileName:this.resourcePath,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;};');
const imported = 'import {fixture} from ' + JSON.stringify(fixture) + ';';
const mocks = {
  'next/link': "import React from 'react';export default function Link({children,prefetch,...props}){return <a {...props}>{children}</a>;}",
  'src/shared/i18n/V2LanguageProvider.tsx': "export const useV2Language=()=>({language:'et'});export const useV2Translation=catalog=>({language:'et',t:(key,params={})=>Object.entries(params).reduce((s,[name,value])=>s.replaceAll('{'+name+'}',String(value)),catalog.et?.[key]??catalog.en[key])});",
  'src/entities/horse-offer/api/horsePublicationClient.ts': imported + 'export const horsePublicationRequest=(...args)=>fixture.request(...args);',
  'src/entities/listing/api/publicationJourneyClient.ts': imported + 'export const putPublicationPart=(...args)=>fixture.put(...args);export const publicationJourneyRequest=()=>{throw Error("Unexpected ordinary request")};',
  'src/entities/listing/model/listingPhotoPreparation.ts': 'export const prepareListingPhoto=()=>{throw Error("Unexpected photo preparation")};',
  'src/shared/config/v2Integration.ts': 'export const publicationUploadOrigin=()=>undefined;export const v2IntegrationEnabled=()=>true;',
  'src/shared/location/offerLocationClient.ts': imported + 'export const readOfferLocationDefault=(...args)=>fixture.readDefault(...args);export const suggestOfferLocation=async()=>[];',
  'src/entities/publication-policy/api/getMyRequiredPublicationPolicyStatus.ts': imported + 'export const getMyRequiredPublicationPolicyStatus=()=>fixture.policies();',
  'src/entities/publication-policy/api/acceptPublicationPolicy.ts': 'export const acceptPublicationPolicy=()=>{throw Error("Unexpected policy write")};',
  'src/shared/supabase/browserClient.ts': 'export const supabaseBrowserClient={auth:{getSession:async()=>({data:{session:null}}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},rpc:()=>{throw Error("Unexpected RPC")}};',
};
const replacements = new Map();
for (const [index, [name, body]] of Object.entries(mocks).entries()) {
  const file = path.join(output, 'mock-' + index + '.jsx'); await writeFile(file, body); replacements.set(name, file);
}
const webpack = require('next/dist/compiled/webpack/webpack').webpack;
const compiler = webpack({
  mode: 'development', devtool: false, target: 'web', context: root, entry: fixture,
  output: {path: output, filename: 'app.js'}, optimization: {minimize: false},
  resolve: {extensions: ['.tsx', '.ts', '.jsx', '.js'], modules: [path.join(root, 'node_modules'), 'node_modules']},
  module: {rules: [{test: /\.(?:tsx?|jsx)$/, exclude: /node_modules/, use: [{loader}]}]},
  plugins: [
    new webpack.DefinePlugin({'process.env.NEXT_PUBLIC_SUPABASE_URL': JSON.stringify('https://abcdefghijklmnopqrst.supabase.co')}),
    new webpack.NormalModuleReplacementPlugin(/.*/, resource => {
      if (replacements.has(resource.request)) {resource.request = replacements.get(resource.request); return;}
      const candidate = resource.request.startsWith('.') ? path.resolve(resource.context, resource.request) : resource.request;
      for (const suffix of ['', '.ts', '.tsx']) {
        const relative = path.relative(root, candidate + suffix).split(path.sep).join('/');
        if (replacements.has(relative)) {resource.request = replacements.get(relative); return;}
      }
    }),
  ],
});
const stats = await new Promise((resolve, reject) => compiler.run((error, result) => error ? reject(error) : resolve(result)));
await new Promise((resolve, reject) => compiler.close(error => error ? reject(error) : resolve()));
if (stats.hasErrors()) throw Error(stats.toString({all: false, errors: true}));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const proof = {format: 'selqiro-horse-create-recovery-browser-v1', started_at: new Date().toISOString(),
  boundary: 'Actual React StrictMode form, draft entry, horse hook, session, action and child fields in Chromium. Synthetic actor, lock acquisition, policies, publication replies and defaults; no production, real lock contention, Storage upload or authentication is verified.',
  cases: [], failures: [], page_errors: [], blocked_requests: [], inputs: [], mocks: Object.keys(mocks)};
for (const file of stats.compilation.fileDependencies)
  if (file.startsWith(root + path.sep) && !file.includes(path.sep + 'node_modules' + path.sep) && (await stat(file)).isFile())
    proof.inputs.push({path: path.relative(root, file), sha256: sha(await readFile(file))});
const js = await readFile(path.join(output, 'app.js'));
proof.bundle_sha256 = sha(js);
proof.harness_sha256 = sha(await readFile(fileURLToPath(import.meta.url)));
const cssRoot = process.env.SELQIRO_HORSE_RECOVERY_CSS_ROOT ? path.resolve(process.env.SELQIRO_HORSE_RECOVERY_CSS_ROOT) : null;
async function cssFiles(directory) {
  const entries = await readdir(directory, {withFileTypes: true});
  return (await Promise.all(entries.map(entry => entry.isDirectory() ? cssFiles(path.join(directory, entry.name))
    : entry.name.endsWith('.css') ? [path.join(directory, entry.name)] : []))).flat();
}
let css = Buffer.alloc(0);
if (cssRoot) {
  const paths = await cssFiles(path.join(cssRoot, '.next/static'));
  assert.ok(paths.length, 'The requested production build must contain CSS.');
  const parts = await Promise.all(paths.map(file => readFile(file)));
  css = Buffer.concat(parts);
  proof.css = paths.map((file, index) => ({path: path.relative(cssRoot, file), sha256: sha(parts[index])}));
}
const head = cssRoot ? '<link rel="stylesheet" href="/app.css">'
  : '<style>body{font-family:sans-serif;max-width:980px;margin:20px auto}section{margin:18px 0;padding:16px;border:1px solid #ddd}label{display:block;margin:10px 0}input,textarea,select{display:block;padding:8px}button{padding:10px;margin:5px}[hidden]{display:none!important}</style>';
const server = createServer(async (request, response) => {
  if (request.url === '/app.js') {response.setHeader('content-type', 'application/javascript'); response.end(js);}
  else if (request.url === '/app.css') {response.setHeader('content-type', 'text/css'); response.end(css);}
  else if (cssRoot && request.url.startsWith('/_next/static/')) {
    const file = path.resolve(cssRoot, '.next', request.url.slice('/_next/'.length));
    if (!file.startsWith(path.join(cssRoot, '.next/static/'))) {response.statusCode = 404; response.end(); return;}
    try {response.end(await readFile(file));} catch {response.statusCode = 404; response.end();}
  } else {response.setHeader('content-type', 'text/html; charset=utf-8'); response.end('<!doctype html><html lang="et"><head><meta charset="utf-8">' + head + '</head><body><div id="root"></div><script src="/app.js"></script></body></html>');}
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = 'http://127.0.0.1:' + server.address().port;
const moduleRoot = process.env.SELQIRO_BROWSER_MODULES || process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;
const {chromium} = moduleRoot ? require(path.join(moduleRoot, 'playwright')) : require('playwright');
let executablePath = process.env.SELQIRO_BROWSER_EXECUTABLE || undefined, launchArgs = ['--disable-dev-shm-usage'];
if (process.env.SELQIRO_BROWSER_HELPER) {
  const imported = require(path.resolve(process.env.SELQIRO_BROWSER_HELPER)), helper = imported.default || imported;
  executablePath ||= await helper.executablePath(); launchArgs = helper.args;
}
let browser, page;
const record = name => {proof.cases.push({name}); console.log('PASS ' + name);};
const phase = value => page.locator('[data-horse-publication-phase="' + value + '"]').waitFor();
const ordinary = () => page.getByRole('button', {name: 'Avalda kuulutus', exact: true});
async function ready(query = '') {
  await page.goto(origin + '/' + query);
  await page.waitForFunction(() => !!window.__horseRecovery);
}
async function recoveryHasNoEditor() {
  assert.equal(await ordinary().count(), 0, 'An unfinished horse operation cannot render a second ordinary Publish action.');
  assert.equal(await page.getByRole('radio', {name: /Tavaline kuulutus/}).count(), 0);
  assert.equal(await page.evaluate(() => window.__horseRecovery.draftUnchanged()), true, 'Recovery must not overwrite the independent editable draft.');
}
try {
  browser = await chromium.launch({headless: true, executablePath, args: launchArgs});
  proof.browser = browser.version();
  page = await browser.newPage({viewport: {width: 1280, height: 900}}); page.setDefaultTimeout(10000);
  page.on('pageerror', error => proof.page_errors.push(error.message)); page.on('dialog', dialog => dialog.accept());
  await page.route('**/*', route => {
    if (new URL(route.request().url()).origin === origin) return route.continue();
    proof.blocked_requests.push(route.request().url()); return route.abort();
  });
  await ready(); await phase('busy');
  const beforeEffects = await page.evaluate(() => {
    const doc = new DOMParser().parseFromString(window.__horseRecovery.initialMarkup, 'text/html');
    return {ordinaryActions: doc.querySelectorAll('section[aria-label="Kuulutuse avaldamine"]').length,
      editorHidden: !!doc.querySelector('input[name="listing-create-content-type"]')?.closest('fieldset[hidden]')};
  });
  const pending = {ordinaryActions: await ordinary().count(), defaults: await page.evaluate(() => window.__horseRecovery.defaultReads),
    policies: await page.evaluate(() => window.__horseRecovery.policyReads)};
  await page.evaluate(() => window.__horseRecovery.releaseStatus()); await phase('resume'); await recoveryHasNoEditor();
  assert.equal(beforeEffects.ordinaryActions, 0, 'The first render must wait for horse recovery before mounting ordinary actions.');
  assert.equal(beforeEffects.editorHidden, true);
  assert.deepEqual(pending, {ordinaryActions: 0, defaults: 0, policies: 0});
  await page.getByText('Vaata toimingu andmeid', {exact: true}).click();
  await page.getByText('2 fotot 10-st', {exact: true}).waitFor();
  assert.ok((await page.locator('body').innerText()).includes('Tarbja'));
  assert.equal(await page.locator('input').evaluateAll(inputs => inputs.some(input => input.value === 'hobutest')), true);
  assert.equal(await page.evaluate(() => window.__horseRecovery.journal() === window.__horseRecovery.originalJournal), true);
  record('Fresh default ordinary draft stays hidden before effects, during status and after restoring the two-photo horse intent.');

  await page.getByRole('button', {name: 'Jätka', exact: true}).click(); await phase('unknown'); await recoveryHasNoEditor();
  const continued = await page.evaluate(() => ({calls: window.__horseRecovery.calls, prohibited: window.__horseRecovery.prohibited,
    sameJournal: window.__horseRecovery.journal() === window.__horseRecovery.originalJournal}));
  assert.deepEqual(continued.prohibited, []); assert.ok(continued.calls.some(call => call.action === 'image-verify'));
  assert.ok(continued.calls.every(call => ['status', 'image-verify'].includes(call.action)));
  assert.equal(new Set(continued.calls.map(call => call.body.attemptId)).size, 1); assert.equal(continued.sameJournal, true);
  await page.screenshot({path: path.join(output, 'horse-recovery-no-second-form.png'), fullPage: true});
  record('Continue uses the retained horse attempt and verify-only image path; no new prepare, publish or SOURCE PUT occurs.');
  await page.evaluate(() => window.__horseRecovery.remount()); await phase('resume'); await recoveryHasNoEditor();
  record('StrictMode remount restores the same horse recovery without exposing a fresh ordinary form.');

  await ready('?retained=1'); await phase('busy'); await recoveryHasNoEditor();
  const saved = await page.evaluate(() => window.__horseRecovery.snapshot());
  assert.equal(saved.title, 'Teine tavakuulutus'); assert.equal(saved.files.length, 1);
  assert.equal(await page.evaluate(() => window.__horseRecovery.warmAllowed), 0);
  await page.evaluate(() => window.__horseRecovery.releaseStatus()); await phase('resume');
  await page.getByRole('button', {name: 'Katkesta toiming', exact: true}).click(); await phase('closed'); await recoveryHasNoEditor();
  assert.notEqual(await page.evaluate(() => window.__horseRecovery.journal()), null);
  await page.getByRole('button', {name: 'Tagasi vormi', exact: true}).click(); await ordinary().waitFor();
  assert.deepEqual(await page.evaluate(() => window.__horseRecovery.snapshot()), saved);
  assert.equal(await page.evaluate(() => window.__horseRecovery.journal()), null);
  record('Only the guarded terminal reset reveals the separately retained ordinary draft, preserving its text, currency, place and photo.');

  await ready('?retained=1'); await phase('busy');
  await page.evaluate(() => window.__horseRecovery.releaseStatus()); await phase('resume');
  await page.getByRole('button', {name: 'Katkesta toiming', exact: true}).click(); await phase('closed');
  const newer = await page.evaluate(() => window.__horseRecovery.replaceWithNewer());
  await page.getByRole('button', {name: 'Tagasi vormi', exact: true}).click(); await phase('unknown');
  await recoveryHasNoEditor();
  assert.equal(await page.evaluate(() => window.__horseRecovery.journal()), newer);
  record('An older reset cannot erase a newer tab journal or reveal the ordinary editor.');

  await ready('?empty=1&retained=1'); await ordinary().waitFor();
  assert.equal(await page.getByRole('radio', {name: /Tavaline kuulutus/}).isChecked(), true);
  assert.equal(await page.evaluate(() => window.__horseRecovery.calls.length), 0);
  await page.waitForFunction(() => window.__horseRecovery.canWarmRetainedPhoto());
  await page.evaluate(() => window.__horseRecovery.showRetainedOperation()); await phase('busy');
  await recoveryHasNoEditor();
  assert.equal(await page.evaluate(() => window.__horseRecovery.canWarmRetainedPhoto()), false);
  record('Without a journal ordinary editing works; a later horse journal revokes the previously captured photo permission.');
  assert.deepEqual(proof.page_errors, []); assert.deepEqual(proof.blocked_requests, []);
} catch (error) {
  proof.failures.push({message: error.message, stack: error.stack});
  if (page) {await page.screenshot({path: path.join(output, 'failure.png'), fullPage: true}); proof.failure_text = await page.locator('body').innerText();}
} finally {
  proof.finished_at = new Date().toISOString(); proof.passed = proof.failures.length === 0;
  await writeFile(path.join(output, 'report.json'), JSON.stringify(proof, null, 2) + '\n');
  await browser?.close(); await new Promise(resolve => server.close(resolve));
}
console.log(JSON.stringify({passed: proof.cases.length, failures: proof.failures.map(failure => failure.message), output}));
if (proof.failures.length) process.exitCode = 1;
