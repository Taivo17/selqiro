/* Real browser journey and bounded response reader with a synthetic session/fetch. */
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), ts = require('typescript');
const root = path.resolve(__dirname, '../..');
const actor = {userId: '11111111-1111-4111-8111-111111111111', identityId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'};
function client(body) {
 const cache = new Map(), calls = [];
 function load(file) {
  file = path.resolve(root, file); const relative = path.relative(root, file).split(path.sep).join('/');
  assert(file.startsWith(root + path.sep));
  if (relative === 'src/shared/supabase/browserClient.ts') return {supabaseBrowserClient: {auth: {getSession: async () => ({
   data: {session: {user: {id: actor.userId}, access_token: 'synthetic'}}, error: null,
  })}}};
  if (relative === 'src/shared/config/v2Integration.ts') return {v2IntegrationEnabled: () => true, localPublicationOrigin: () => false};
  if (cache.has(file)) return cache.get(file).exports;
  const module = {exports: {}}; cache.set(file, module);
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {fileName: file,
   compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS}}).outputText;
  vm.runInNewContext(code, {module, exports: module.exports, require: spec => {assert(spec.startsWith('.'));
   return load(path.resolve(path.dirname(file), spec) + '.ts');},
   window: {location: {origin: 'https://synthetic.example'}}, fetch: async (url, init) => {calls.push({url, init}); return Response.json(body);},
   setTimeout, clearTimeout, AbortController, Uint8Array, TextEncoder, TextDecoder, Headers, Promise, JSON, Number, Object, Array, Error, Map, Set}, {filename: file});
  return module.exports;
 }
 const api = load('src/entities/listing/api/publicationJourneyClient.ts');
 return {calls, http: load('src/entities/listing/api/privateUploadHttp.ts'), request: action =>
  api.publicationJourneyRequest(actor, action, {}, new AbortController().signal)};
}
const complete = {fields: Object.fromEntries(Array.from({length: 21}, (_, n) => ['field' + n, '😀'.repeat(1000)]))};
test('browser keeps complete legal Unicode owner detail replies on both read and save', async () => {
 for (const action of ['owner-edit-details-read', 'owner-edit-details-save']) {
  const f = client(complete); assert.deepEqual(await f.request(action), complete); assert.equal(f.calls.length, 1);
 }
});
test('ordinary publication and basic edit receipts retain the existing 64KiB ceiling', async () => {
 for (const action of ['owner-edit-read', 'prepare']) {
  const f = client(complete); await assert.rejects(f.request(action), error => error.code === 'invalid_response');
  assert.equal(f.calls.length, 1);
 }
});
test('owner detail replies remain bounded and larger limits require the explicit detail profile', async () => {
 const f = client({large: 'x'.repeat(512 * 1024)});
 await assert.rejects(f.request('owner-edit-details-read'), error => error.code === 'invalid_response');
 let fetched = 0;
 await assert.rejects(f.http.privateUploadHttp(async () => {fetched++; return Response.json({});}, 'https://synthetic.example', {},
  {responseBytes: 65537}), error => error.code === 'configuration');
 assert.equal(fetched, 0);
});
