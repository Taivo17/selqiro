// Actual Chromium fresh-mount regression; all service responses are synthetic.
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {mkdir, readFile, writeFile, stat, readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
const require = createRequire(import.meta.url), root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const output = path.resolve(process.env.SELQIRO_HORSE_PHOTOS_OUTPUT || path.join(root, '../checks/horse-draft-photos'));
await mkdir(output, {recursive: true});
const fixture = path.join(root, 'tests/horse-draft-photos/fixture.jsx');
const loader = path.join(output, 'loader.cjs');
await writeFile(loader, 'const ts=require(' + JSON.stringify(require.resolve('typescript')) + ');module.exports=function(source){return ts.transpileModule(source,{fileName:this.resourcePath,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;};');
const imported = 'import {fixture} from ' + JSON.stringify(fixture) + ';';
const mocks = {
  'src/shared/supabase/browserClient.ts': imported + 'export const supabaseBrowserClient=new Proxy({}, {get:(_target,key)=>fixture.supabase[key]});',
  'lib/supabase.ts': imported + 'export const supabase=new Proxy({}, {get:(_target,key)=>fixture.supabase[key]});',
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
    new webpack.DefinePlugin({'process.env.NEXT_PUBLIC_SUPABASE_URL': 'window.location.origin', 'process.env.NEXT_PUBLIC_SELQIRO_V2_LOCAL_INTEGRATION': JSON.stringify('v1')}),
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
const proof = {format: 'selqiro-horse-draft-photos-browser-v1', started_at: new Date().toISOString(),
  boundary: 'Actual React StrictMode owner editor, gallery, owner context, location hook, publication controller, native input change handling and UI in Chromium. Only Supabase Auth/database reads and outbound HTTP responses are synthetic. Controlled DOM focus/change ordering reproduces the OS-dialog race; this is not a macOS native-dialog or phone owner-draft test. No production upload or database write.',
  cases: [], failures: [], page_errors: [], blocked_requests: [], inputs: [], mocks: Object.keys(mocks)};
for (const file of stats.compilation.fileDependencies)
  if (file.startsWith(root + path.sep) && !file.includes(path.sep + 'node_modules' + path.sep) && (await stat(file)).isFile())
    proof.inputs.push({path: path.relative(root, file), sha256: sha(await readFile(file))});
const js = await readFile(path.join(output, 'app.js'));
proof.bundle_sha256 = sha(js);
proof.harness_sha256 = sha(await readFile(fileURLToPath(import.meta.url)));
const cssRoot = process.env.SELQIRO_HORSE_PHOTOS_CSS_ROOT ? path.resolve(process.env.SELQIRO_HORSE_PHOTOS_CSS_ROOT) : null;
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
  } else {response.setHeader('content-type', 'text/html; charset=utf-8'); response.end('<!doctype html><html lang="et"><head><meta charset="utf-8">' + head + '</head><body><div id="root"></div><script>window.process={env:{}};</script><script src="/app.js"></script></body></html>');}
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = 'http://127.0.0.1:' + server.address().port;
const moduleRoot = process.env.SELQIRO_BROWSER_MODULES || process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;
const {chromium} = moduleRoot ? require(path.join(moduleRoot, 'playwright')) : require('playwright');
let executablePath = process.env.SELQIRO_BROWSER_EXECUTABLE || undefined, launchArgs = ['--no-sandbox', '--disable-dev-shm-usage'];
if (process.env.SELQIRO_BROWSER_HELPER) {
  const imported = require(path.resolve(process.env.SELQIRO_BROWSER_HELPER)), helper = imported.default || imported;
  executablePath ||= await helper.executablePath(); launchArgs = helper.args;
}
let browser, page;
const sharp = require('sharp');
const png = await sharp({create:{width:12,height:10,channels:3,background:{r:70,g:110,b:160}}}).png().toBuffer();
const jpeg = await sharp({create:{width:12,height:10,channels:3,background:{r:110,g:160,b:70}}}).jpeg().toBuffer();
const photo = (name='photo.png', mimeType='image/png', buffer=png) => ({name,mimeType,buffer});
const editor = () => page.locator('[data-owner-horse-offer-edit-id]');
const add = () => page.getByRole('button',{name:'Lisa fotosid',exact:true});
const input = () => editor().locator('input[type="file"]').first();
const photos = () => editor().getByRole('group',{name:'Kuulutuse fotod',exact:true});
const count = async value => {
  await page.waitForFunction(value => [...document.querySelectorAll('p')].some(node=>node.textContent===value+' fotot 10-st'),value);
};
const editable = () => page.waitForFunction(()=>document.querySelector('[data-owner-horse-offer-edit-mode]')?.getAttribute('data-owner-horse-offer-edit-mode')==='publication-edit');
const readonly = () => page.waitForFunction(()=>document.querySelector('[data-owner-horse-offer-edit-mode]')?.getAttribute('data-owner-horse-offer-edit-mode')==='read-only');
async function ready() {
  await page.goto(origin+'/');await page.waitForFunction(()=>!!window.__horseDraftPhotos);
  await editable();await add().waitFor();await count(0);
  assert.equal(await editor().getAttribute('data-owner-horse-offer-edit-id'),await page.evaluate(()=>window.__horseDraftPhotos.offerId));
  assert.equal(await page.locator('input[value="Saved horse draft"]').count(),1);
  await page.locator('input[name="horse-offer-publication-confirm-all"]').check();
  await page.waitForFunction(()=>[...document.querySelectorAll('button')].some(button=>button.textContent==='Avalda kuulutus'&&!button.disabled));
}
async function choose() {
  const awaited=page.waitForEvent('filechooser');await add().click();return awaited;
}
async function pendingFocus() {
  await page.evaluate(()=>{window.__horseDraftPhotos.holdProfile();window.__horseDraftPhotos.focus();});
  await readonly();assert.equal(await page.getByRole('button',{name:'Avalda kuulutus',exact:true}).isDisabled(),true);
}
async function release() {await page.evaluate(()=>window.__horseDraftPhotos.releaseProfile());await editable();}
async function caseDone(name) {
  assert.deepEqual(await page.evaluate(()=>window.__horseDraftPhotos.writes),[]);
  proof.cases.push({name,events:await page.evaluate(()=>window.__horseDraftPhotos.events)});console.log('PASS '+name);
}
try {
  browser=await chromium.launch({headless:true,executablePath,args:launchArgs});proof.browser=browser.version();
  page=await browser.newPage({viewport:{width:1280,height:900}});page.setDefaultTimeout(10000);
  page.on('pageerror',error=>proof.page_errors.push(error.message));page.on('dialog',dialog=>dialog.accept());
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.origin===origin||url.protocol==='blob:'||url.protocol==='data:')return route.continue();
    proof.blocked_requests.push(route.request().url());return route.abort();
  });

  await ready();
  const delayed=await choose();await pendingFocus();await delayed.setFiles(photo('pending.jpg','image/jpeg',jpeg));
  await count(0);const pendingValue=await input().inputValue();
  await release();proof.focus_after_read=await page.evaluate(()=>({mode:document.querySelector('[data-owner-horse-offer-edit-mode]')?.getAttribute('data-owner-horse-offer-edit-mode'),counts:[...document.querySelectorAll('p')].map(node=>node.textContent).filter(text=>/fotot 10-st/.test(text))}));
  await count(1);assert.equal(pendingValue,'','File input must reset even while same-owner readiness is pending.');
  await page.waitForFunction(()=>[...document.querySelectorAll('fieldset img')].some(image=>image.complete&&image.naturalWidth>0));
  assert.equal(await page.getByRole('button',{name:'Avalda kuulutus',exact:true}).isEnabled(),true);
  assert.equal(await page.locator('input[value="Saved horse draft"]').count(),1);
  assert.equal(await editor().getAttribute('data-owner-horse-offer-edit-id'),await page.evaluate(()=>window.__horseDraftPhotos.offerId));
  proof.local_preview=await photos().locator('img').evaluate(image=>({naturalWidth:image.naturalWidth,localBlob:image.src.startsWith('blob:')}));
  await page.screenshot({path:path.join(output,'pending-focus-photo-retained.png'),fullPage:true});
  await caseDone('A JPEG selected during a delayed same-owner focus read appends only after readiness returns; publication remains locked meanwhile.');

  await ready();const first=await choose();await first.setFiles(photo());await count(1);
  await photos().getByRole('button',{name:'Eemalda foto',exact:true}).click();await count(0);
  const cancelled=await choose();await input().dispatchEvent('cancel');await cancelled.setFiles(photo());await count(0);
  const retry=await choose();await retry.setFiles(photo());await count(1);assert.equal(await input().inputValue(),'');
  await page.waitForFunction(()=>[...document.querySelectorAll('fieldset img')].some(image=>image.complete&&image.naturalWidth>0));
  assert.equal(await page.locator('input[value="Saved horse draft"]').count(),1);
  await caseDone('A valid PNG appends immediately and can be selected again after removal or picker cancellation.');

  await ready();const identity=await choose();await pendingFocus();await identity.setFiles(photo());
  await page.evaluate(()=>window.__horseDraftPhotos.changeIdentity());await page.evaluate(()=>window.__horseDraftPhotos.releaseProfile());
  await page.getByRole('button',{name:'Kontrolli identiteeti',exact:true}).waitFor();
  await page.evaluate(()=>window.__horseDraftPhotos.changeIdentity(window.__horseDraftPhotos.actor.identityId));
  await editable();await count(0);
  await caseDone('A hard identity change revokes a queued selection permanently, including return to the same identity.');

  await ready();const failed=await choose();await pendingFocus();await failed.setFiles(photo());
  await page.evaluate(()=>window.__horseDraftPhotos.rejectProfile());
  await page.getByRole('button',{name:'Kontrolli identiteeti',exact:true}).click();await editable();await count(0);
  await caseDone('An unknown owner read discards pending files; successful identity retry does not revive that selection.');

  await ready();const locked=await choose();await pendingFocus();await locked.setFiles(photo());
  await page.evaluate(()=>window.__horseDraftPhotos.seedUnknownOperation());
  await page.locator('[data-horse-publication-phase="unknown"]').waitFor();
  await page.evaluate(()=>window.__horseDraftPhotos.releaseProfile());await count(0);assert.equal(await add().isDisabled(),true);
  await caseDone('A publication session entering unknown recovery revokes a pending photo choice and sends no new publication or upload.');

  await ready();const reload=await choose();await page.evaluate(()=>window.__horseDraftPhotos.holdProfile());
  await page.getByRole('button',{name:'Laadi salvestatud versioon',exact:true}).click();await readonly();await reload.setFiles(photo());
  await page.evaluate(()=>{window.__horseDraftPhotos.row.edit_revision='13';window.__horseDraftPhotos.row.title='Reloaded server draft';window.__horseDraftPhotos.releaseProfile();});
  await editable();await count(0);assert.equal(await page.locator('input[value="Reloaded server draft"]').count(),1);
  await caseDone('Explicit reload revokes the open picker before the owner read; a new snapshot cannot receive its old files.');

  await ready();await pendingFocus();assert.equal(await add().isDisabled(),true);
  await add().evaluate(button=>button.click());await input().setInputFiles(photo());await release();await count(0);
  await caseDone('A disabled picker cannot authorize a native input change, and later readiness does not adopt files without an opening ticket.');

  await ready();const invalid=await choose();await invalid.setFiles([photo('bad.txt','text/plain',Buffer.from('bad')),photo('empty.png','image/png',Buffer.alloc(0)),photo()]);await count(1);
  await photos().getByRole('alert').waitFor();await photos().getByRole('button',{name:'Eemalda foto',exact:true}).click();await count(0);
  const many=await choose();await many.setFiles(Array.from({length:12},(_,index)=>photo('photo-'+index+'.png')));await count(10);
  assert.equal(await add().isDisabled(),true);await photos().getByRole('alert').waitFor();
  assert.equal(await photos().getByRole('button',{name:'Põhipilt',exact:true}).count(),1);
  await caseDone('Selection validates MIME and empty files, keeps the ten-photo limit, and chooses exactly one primary photo.');

  await ready();const logout=await choose();await pendingFocus();await logout.setFiles(photo());
  await page.evaluate(()=>{window.__horseDraftPhotos.logout();window.__horseDraftPhotos.releaseProfile();});await readonly();
  assert.equal(await add().count(),0);
  await caseDone('Sign-out removes the editor and revokes queued files without a write.');
  assert.deepEqual(proof.page_errors,[]);assert.deepEqual(proof.blocked_requests,[]);
} catch(error) {
  proof.failures.push({message:error.message,stack:error.stack});
  if(page){await page.screenshot({path:path.join(output,'failure.png'),fullPage:true});proof.failure_text=await page.locator('body').innerText();
    proof.failure_events=await page.evaluate(()=>window.__horseDraftPhotos?.events||[]);}
} finally {
  proof.finished_at=new Date().toISOString();proof.passed=proof.failures.length===0;
  await writeFile(path.join(output,'report.json'),JSON.stringify(proof,null,2)+'\n');
  await browser?.close();await new Promise(resolve=>server.close(resolve));
}
console.log(JSON.stringify({passed:proof.cases.length,failures:proof.failures.map(item=>item.message),output}));
if(proof.failures.length)process.exitCode=1;
