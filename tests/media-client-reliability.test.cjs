'use strict';
// Actual client/parser/decoder modules, controlled local promises and streams.
// Fault injection never contacts an account and never sends a real message.
const test = require('node:test'), assert = require('node:assert/strict');
const {loader, deferred, U, I, J, P, project} = require('./helpers/jobs-public-loader.cjs');
const load = loader();
const {createProfileMediaClient} = load('src/features/profile-media/api/profileMediaClient.ts');
const {createMessageImageClient} = load('src/entities/conversation/api/messageImages.ts');
const {decodeLocalImage} = load('src/shared/media/localImageDecode.ts');
const tick = () => new Promise(setImmediate);
const pair = {expectedUserId: U, expectedIdentityId: I}, token = 'synthetic.test.token';
const context = signal => ({...pair, accessToken: token, generation: 1, signal});
const prepared = {imageBase64: 'YWJj', sourceSha256: 'a'.repeat(64), sourceBytes: 3, sourceMime: 'image/webp',
  preview: new Blob(['abc'], {type: 'image/webp'}), width: 40, height: 30};
const snapshot = () => ({user_id: U, identity_id: I, revision: P, avatar: null, cover: null, focus_x: 500, focus_y: 500, zoom: 1000});
process.env.NEXT_PUBLIC_SUPABASE_URL = project;
const observe = promise => {const result = {state: 'pending', value: null, error: null};
  result.done = promise.then(value => {result.state = 'fulfilled'; result.value = value;}, error => {result.state = 'rejected'; result.error = error;}); return result;};
const calls = {
  'profile snapshot': {milliseconds: 20000, fail: e => e.kind === 'unknown', run: (fetcher, signal) => createProfileMediaClient(fetcher).snapshot(context(signal))},
  'profile update': {milliseconds: 20000, fail: e => e.kind === 'unknown', run: (fetcher, signal) => createProfileMediaClient(fetcher).update(context(signal),
    {...pair, expectedRevision: P, slot: 'avatar', action: 'remove', assetId: null, focusX: 500, focusY: 500, zoom: 1000})},
  'profile upload': {milliseconds: 60000, fail: e => e.kind === 'unknown', run: (fetcher, signal) => createProfileMediaClient(fetcher).upload(context(signal),
    {...pair, expectedRevision: P, slot: 'cover', assetId: J, imageBase64: prepared.imageBase64, sourceSha256: prepared.sourceSha256,
      sourceBytes: prepared.sourceBytes, sourceMime: prepared.sourceMime})},
  'message upload': {milliseconds: 30000, fail: e => e.code === 'outcome_unknown', run: (fetcher, signal) => createMessageImageClient(fetcher).upload(token,
    {...pair, conversationId: '38', requestKey: J}, prepared, signal)},
  'message read': {milliseconds: 30000, fail: e => e.code === 'outcome_unknown', run: (fetcher, signal) => createMessageImageClient(fetcher).read(token,
    {...pair, conversationId: '38', messageId: '40'}, signal)},
  'message cancel': {milliseconds: 30000, fail: e => e.code === 'outcome_unknown', run: (fetcher, signal) => createMessageImageClient(fetcher).cancel(token,
    {...pair, conversationId: '38', attachmentId: P}, signal)},
};
for (const [name, operation] of Object.entries(calls)) test(name + ': ignored fetch abort settles once and a late response is discarded', async t => {
  t.mock.timers.enable({apis: ['setTimeout']});
  const gate = deferred(), controller = new AbortController(); let requested = 0, requestSignal, cancelled = 0;
  const late = new Response(new ReadableStream({start(stream) {stream.enqueue(new Uint8Array([1]));}, cancel() {cancelled++;}}));
  t.after(() => gate.resolve(late));
  const result = observe(operation.run(async (_url, init) => {requested++; requestSignal = init.signal; return gate.promise;}, controller.signal));
  await tick(); assert.equal(requested, 1);
  t.mock.timers.tick(operation.milliseconds - 1); await tick(); assert.equal(result.state, 'pending');
  t.mock.timers.tick(1); await tick(); assert.equal(result.state, 'rejected'); assert.ok(operation.fail(result.error));
  assert.equal(requestSignal.aborted, true); assert.equal(requested, 1);
  gate.resolve(late); await tick(); assert.equal(cancelled, 1); assert.equal(result.state, 'rejected'); assert.equal(requested, 1);
});
for (const name of ['profile snapshot', 'message read']) test(name + ': one deadline covers fetch and stalled response body', async t => {
  t.mock.timers.enable({apis: ['setTimeout']});
  const operation = calls[name], gate = deferred(); let cancelCount = 0, requested = 0;
  const response = new Response(new ReadableStream({pull() {return new Promise(() => {});}, cancel() {cancelCount++; return new Promise(() => {});}}),
    {headers: {'content-type': name.startsWith('message') ? 'image/webp' : 'application/json'}});
  const result = observe(operation.run(() => {requested++; return gate.promise;}, new AbortController().signal));
  await tick(); t.mock.timers.tick(operation.milliseconds - 1000); gate.resolve(response); await tick();
  t.mock.timers.tick(999); await tick(); assert.equal(result.state, 'pending');
  t.mock.timers.tick(1); await tick(); assert.equal(result.state, 'rejected'); assert.ok(operation.fail(result.error));
  assert.equal(cancelCount, 1); assert.equal(requested, 1);
});
for (const name of ['profile snapshot', 'message upload']) test(name + ': caller cancellation settles despite ignored fetch abort', async t => {
  t.mock.timers.enable({apis: ['setTimeout']});
  const gate = deferred(), controller = new AbortController(); let requestSignal, count = 0;
  t.after(() => gate.resolve(Response.json(snapshot())));
  const result = observe(calls[name].run((_url, init) => {requestSignal = init.signal; count++; return gate.promise;}, controller.signal));
  await tick(); controller.abort(); await tick();
  assert.equal(result.state, 'rejected'); assert.equal(result.error.kind ?? result.error.code, 'aborted');
  assert.equal(requestSignal.aborted, true); assert.equal(count, 1);
});
test('client distinguishes definitive first-attempt HTTP refusal from uncertain upload response', async () => {
  for (const [status, code] of [[400, 'refused'], [409, 'refused'], [503, 'outcome_unknown']]) {
    await assert.rejects(createMessageImageClient(async () => Response.json({error: 'synthetic'}, {status}))
      .upload(token, {...pair, conversationId: '38', requestKey: J}, prepared), error => error.code === code);
  }
});
function install(t, name, value) {const prior = Object.getOwnPropertyDescriptor(globalThis, name);
  Object.defineProperty(globalThis, name, {configurable: true, writable: true, value});
  t.after(() => prior ? Object.defineProperty(globalThis, name, prior) : delete globalThis[name]);}
const info = {source: new Blob(['local-only']), width: 400, height: 300, mime: 'image/webp', orientation: 1};
test('stalled bitmap decode times out without a second decoder and closes its late bitmap', async t => {
  t.mock.timers.enable({apis: ['setTimeout']}); const gate = deferred(); let closed = 0, fallbacks = 0;
  install(t, 'createImageBitmap', () => gate.promise); install(t, 'Image', class {constructor() {fallbacks++;}});
  const result = observe(decodeLocalImage(info, 200, 150)); await tick();
  t.mock.timers.tick(20000); await tick(); assert.equal(result.state, 'rejected'); assert.match(result.error.message, /decode_timeout/);
  assert.equal(fallbacks, 0); gate.resolve({width: 200, height: 150, close() {closed++;}}); await tick();
  assert.equal(closed, 1); assert.equal(result.state, 'rejected');
});
test('aborted bitmap wait settles promptly and late native pixels are closed once', async t => {
  const gate = deferred(), controller = new AbortController(); let closed = 0;
  install(t, 'createImageBitmap', () => gate.promise);
  const result = observe(decodeLocalImage(info, 200, 150, controller.signal)); await tick(); controller.abort(); await tick();
  assert.equal(result.state, 'rejected'); assert.match(result.error.message, /aborted/);
  gate.resolve({width: 200, height: 150, close() {closed++;}}); await tick(); assert.equal(closed, 1);
});
function prepareFixture(t, extra = {}) {
  let disposed = 0, encodings = 0, encodedCallback; const canvas = {width: 0, height: 0,
    getContext: () => ({transform() {}, drawImage() {}}), toBlob(callback) {encodings++; encodedCallback = callback; extra.encode?.(callback);}};
  install(t, 'document', {createElement: () => canvas});
  const source = loader({
    'src/entities/conversation/model/messageImageSelection.ts': {MESSAGE_IMAGE_SELECTION_LIMITS: {bytes: 32*1024*1024, edge: 32768, pixels: 64000000},
      SelectedImageHeaderError: class extends Error {}, readSelectedImageInfo: extra.header ?? (async () => info)},
    'src/entities/conversation/model/messageImageDecode.ts': {decodeMessageImage: async () => ({source: {}, width: 200, height: 150, dispose() {disposed++;}})},
  });
  return {prepare: source('src/entities/conversation/model/messageImagePreparation.ts').prepareMessageImage,
    canvas, get disposed() {return disposed;}, get encodings() {return encodings;}, late() {encodedCallback(new Blob(['late'], {type: 'image/webp'}));}};
}
test('stalled message WebP callback settles, releases pixels/canvas, and ignores late callback', async t => {
  t.mock.timers.enable({apis: ['setTimeout']}); const f = prepareFixture(t);
  const result = observe(f.prepare({size: 3})); await tick(); assert.equal(f.encodings, 1);
  t.mock.timers.tick(20000); await tick(); assert.equal(result.state, 'rejected');
  assert.equal(f.disposed, 1); assert.equal(f.canvas.width, 0); assert.equal(f.canvas.height, 0);
  f.late(); await tick(); assert.equal(result.state, 'rejected'); assert.equal(f.encodings, 1);
});
test('aborting message encoding releases its resources without waiting for a callback', async t => {
  const f = prepareFixture(t), controller = new AbortController();
  const result = observe(f.prepare({size: 3}, controller.signal)); await tick(); controller.abort(); await tick();
  assert.equal(result.state, 'rejected'); assert.equal(result.error.code, 'aborted'); assert.equal(f.disposed, 1); assert.equal(f.canvas.width, 0);
  f.late(); await tick(); assert.equal(f.disposed, 1);
});
for (const kind of ['message', 'profile']) test(kind + ': whole local preparation bounds a stalled header and prevents later decoding', async t => {
  t.mock.timers.enable({apis: ['setTimeout']}); const gate = deferred(); let decoded = 0;
  const overrides = {'src/shared/media/localImageHeader.ts': {readSelectedImageInfo: () => gate.promise, SelectedImageHeaderError: class extends Error {}},
    'src/shared/media/localImageDecode.ts': {decodeLocalImage: async () => {decoded++; throw Error('late decode');}}};
  const source = loader(overrides);
  const prepare = kind === 'profile' ? source('src/features/profile-media/model/prepareProfileImage.ts').prepareProfileImage
    : source('src/entities/conversation/model/messageImagePreparation.ts').prepareMessageImage;
  const result = observe(kind === 'profile' ? prepare({size: 3}, 'cover') : prepare({size: 3})); await tick();
  t.mock.timers.tick(60000); await tick(); assert.equal(result.state, 'rejected');
  gate.resolve(info); await tick(); assert.equal(decoded, 0); assert.equal(result.state, 'rejected');
});
test('message final byte read cannot hold preparation forever and late bytes do not reach digest', async t => {
  t.mock.timers.enable({apis: ['setTimeout']}); const gate = deferred(); let digestCalls = 0;
  const encoded = new Blob(['webp'], {type: 'image/webp'}); encoded.arrayBuffer = () => gate.promise;
  install(t, 'crypto', {subtle: {digest() {digestCalls++; throw Error('late hash');}}});
  const f = prepareFixture(t, {encode: callback => callback(encoded)});
  const result = observe(f.prepare({size: 3})); await tick(); t.mock.timers.tick(60000); await tick();
  assert.equal(result.state, 'rejected'); assert.equal(f.disposed, 1); assert.equal(f.canvas.width, 0);
  gate.resolve(new ArrayBuffer(4)); await tick(); assert.equal(digestCalls, 0); assert.equal(f.disposed, 1);
});
for (const kind of ['profile image', 'avatar fit']) test(kind + ': a stalled final digest releases image resources at the total deadline', async t => {
  t.mock.timers.enable({apis: ['setTimeout']}); const digest = deferred(); let closed = 0;
  const encoded = new Blob(['webp'], {type: 'image/webp'}), canvas = {width: 0, height: 0,
    getContext: () => ({transform() {}, drawImage() {}}), toBlob: callback => callback(encoded)};
  install(t, 'document', {createElement: () => canvas}); install(t, 'crypto', {subtle: {digest: () => digest.promise}});
  const source = loader({'src/shared/media/localImageHeader.ts': {readSelectedImageInfo: async () => info, SelectedImageHeaderError: class extends Error {}},
    'src/shared/media/localImageDecode.ts': {decodeLocalImage: async () => ({source: {}, width: 400, height: 300, dispose() {closed++;}})}});
  const module = source('src/features/profile-media/model/prepareProfileImage.ts');
  const result = observe(kind === 'profile image' ? module.prepareProfileImage({size: 3}, 'cover')
    : module.prepareAvatarImage({...prepared, preview: encoded, sourceBytes: 4, width: 400, height: 300},
      {mode: 'cover', focus_x: 500, focus_y: 500, zoom: 1000}));
  await tick(); assert.equal(result.state, 'pending'); t.mock.timers.tick(60000); await tick();
  assert.equal(result.state, 'rejected'); assert.equal(closed, 1); assert.equal(canvas.width, 0); assert.equal(canvas.height, 0);
  digest.resolve(new ArrayBuffer(32)); await tick(); assert.equal(result.state, 'rejected'); assert.equal(closed, 1);
});
