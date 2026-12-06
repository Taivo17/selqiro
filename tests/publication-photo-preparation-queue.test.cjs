// Actual local preparation/proof code; controlled codecs, real Blob bytes and SHA-256.
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), crypto = require('node:crypto'), ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename, compilerOptions: {target: ts.ScriptTarget.ES2017, module: ts.ModuleKind.CommonJS, esModuleInterop: true},
}).outputText, filename);
const {PublicationPhotoPreparationQueue} = require('../src/features/listing-create/model/publicationPhotoPreparationQueue.ts');
const {bindFilePreparation} = require('../src/entities/listing/model/publicationFilePreparation.ts');
const {OrdinaryPublicationSession} = require('../src/features/listing-create/model/ordinaryPublicationSession.ts');
const id = n => `87000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const hash = async blob => crypto.createHash('sha256').update(Buffer.from(await blob.arrayBuffer())).digest('hex');
const context = () => ({signal: new AbortController().signal, checkContext: () => {}});
const flush = async () => {for (let i = 0; i < 25; i++) await Promise.resolve();};
const deferred = () => {let resolve; const promise = new Promise(yes => {resolve = yes;}); return {promise, resolve};};
const source = value => new Blob([value.repeat(20)], {type: 'image/jpeg'});

test('preparation starts at selection and both click/session snapshots reuse exactly one encode', async () => {
  const original = source('first'), encoded = new Blob(['small-webp']); let encodes = 0, hashes = 0;
  const q = new PublicationPhotoPreparationQueue({digest: async bytes => {hashes++; return hash(bytes);},
    preparePhoto: async () => {encodes++; return {bytes: encoded, recipe: 'webp-2048-q90-v1'};}});
  q.warm([original]); await flush(); assert.equal(encodes, 1); assert.equal(hashes, 0);
  const clicked = q.capture([original]), session = q.capture(clicked);
  assert.notEqual(clicked[0], original); assert.equal(clicked[0], session[0]);
  const result = await q.prepare(session[0], id(1), context());
  assert.equal(encodes, 1); assert.equal(hashes, 2);
  assert.equal(await result.bytes.text(), 'small-webp');
  assert.deepEqual(bindFilePreparation(result.preparation), {version: 1, clientFileId: id(1),
    recipe: 'webp-2048-q90-v1', originalBytes: original.size, originalSha256: await hash(original),
    uploadBytes: encoded.size, uploadSha256: await hash(encoded)});
  q.clear();
});

test('ten selected photos decode one at a time and preserve all ten independent byte proofs', async () => {
  const gates = Array.from({length: 10}, deferred), files = Array.from({length: 10}, (_, i) => source(String(i)));
  let running = 0, peak = 0, calls = 0;
  const q = new PublicationPhotoPreparationQueue({digest: hash, preparePhoto: async bytes => {
    const index = calls++; running++; peak = Math.max(peak, running);
    await gates[index].promise; running--;
    return {bytes, recipe: 'original-v1'};
  }});
  q.warm(files); assert.equal(calls, 1);
  for (let i = 0; i < 10; i++) {gates[i].resolve(); await flush(); assert.equal(calls, Math.min(10, i + 2));}
  const snapshots = q.capture(files);
  for (let i = 0; i < 10; i++) {
    const result = await q.prepare(snapshots[i], id(i + 1), context());
    assert.equal(result.preparation.originalSha256, await hash(files[i]));
    assert.equal(result.preparation.uploadSha256, await hash(files[i]));
  }
  assert.equal(calls, 10); assert.equal(peak, 1); q.clear();
});

test('reordering retains completed local preparation; same-sized replacement gets new preparation', async () => {
  const a = source('a'), b = source('b'), replacement = source('c'); let calls = 0;
  const q = new PublicationPhotoPreparationQueue({digest: hash, preparePhoto: async bytes => {
    calls++; return {bytes, recipe: 'original-v1'};
  }});
  q.warm([a, b]); await flush();
  const [second, first] = q.capture([b, a]);
  assert.equal((await q.prepare(second, id(2), context())).preparation.originalSha256, await hash(b));
  assert.equal((await q.prepare(first, id(1), context())).preparation.originalSha256, await hash(a));
  assert.equal(calls, 2);
  const [changed] = q.capture([replacement]);
  const result = await q.prepare(changed, id(3), context());
  assert.equal(calls, 3); assert.equal(result.preparation.originalSha256, await hash(replacement)); q.clear();
});

test('removed in-flight photo is aborted and cannot displace the new selection', async () => {
  const gate = deferred(), a = source('a'), b = source('b'); let firstSignal, calls = 0;
  const q = new PublicationPhotoPreparationQueue({digest: hash, preparePhoto: async (bytes, signal) => {
    if (++calls === 1) {firstSignal = signal; await gate.promise;}
    return {bytes, recipe: 'original-v1'};
  }});
  q.warm([a]); const [snapshot] = q.capture([b]);
  assert.equal(firstSignal.aborted, true); assert.equal(calls, 1);
  gate.resolve(); await flush();
  const result = await q.prepare(snapshot, id(2), context());
  assert.equal(calls, 2); assert.equal(result.preparation.originalSha256, await hash(b)); q.clear();
});

test('leaving the actor session rejects pending consumption and releases queued work', async () => {
  const gate = deferred(), a = source('a'), b = source('b'); let calls = 0;
  const q = new PublicationPhotoPreparationQueue({digest: hash, preparePhoto: async bytes => {
    calls++; await gate.promise; return {bytes, recipe: 'original-v1'};
  }});
  const snapshots = q.capture([a, b]);
  const work = q.prepare(snapshots[0], id(1), context()); await flush();
  q.clear(); await assert.rejects(work, /context_changed/);
  gate.resolve(); await flush(); assert.equal(calls, 1);
  const next = new PublicationPhotoPreparationQueue({digest: hash});
  const fresh = next.capture([b]);
  assert.equal((await next.prepare(fresh[0], id(2), context())).preparation.originalSha256, await hash(b));
  next.clear();
});

test('failed optional warm-up has no retry loop and a later deliberate capture can retry', async () => {
  const original = source('a'); let calls = 0;
  const q = new PublicationPhotoPreparationQueue({digest: hash, preparePhoto: async bytes => {
    if (++calls === 1) throw Error('temporary_decode_failure');
    return {bytes, recipe: 'original-v1'};
  }});
  q.warm([original]); await flush(); assert.equal(calls, 1); await flush(); assert.equal(calls, 1);
  const clicked = q.capture([original]);
  const copied = q.capture(clicked);
  const result = await q.prepare(copied[0], id(1), context());
  assert.equal(calls, 2); assert.equal(result.preparation.originalSha256, await hash(original)); q.clear();
});

test('explicit recovery waits for an aborted native job to finish, or stops on actor invalidation', async () => {
  for (const abandon of [false, true]) {
    const gate = deferred(), actor = new AbortController(); let drained = false;
    const q = new PublicationPhotoPreparationQueue({digest: hash, preparePhoto: async bytes => {
      await gate.promise; return {bytes, recipe: 'original-v1'};
    }});
    q.warm([source('a')]); q.clear();
    const work = q.waitForIdle({signal: actor.signal, checkContext: () => {}}).then(() => {drained = true;});
    await flush(); assert.equal(drained, false);
    if (abandon) {actor.abort(); await assert.rejects(work, /context_changed/); gate.resolve();}
    else {gate.resolve(); await work; assert.equal(drained, true);}
    await flush();
  }
});

test('cached encoder result still passes strict recipe, size and digest binding before use', async () => {
  const original = source('a');
  const q = new PublicationPhotoPreparationQueue({digest: hash,
    preparePhoto: async () => ({bytes: new Blob(['changed']), recipe: 'original-v1'})});
  const [snapshot] = q.capture([original]);
  await assert.rejects(q.prepare(snapshot, id(1), context()), /photo_preparation_invalid/); q.clear();
});

test('invalid count, empty files, sparse array and byte budgets fail before any decode', () => {
  let calls = 0; const q = new PublicationPhotoPreparationQueue({digest: hash,
    preparePhoto: async bytes => {calls++; return {bytes, recipe: 'original-v1'};}});
  for (const files of [Array(11).fill(source('a')), [new Blob([])], new Array(1),
    [new Blob([new Uint8Array(25 * 1024 * 1024 + 1)])],
    Array(5).fill(new Blob([new Uint8Array(21 * 1024 * 1024)]))])
    assert.throws(() => q.capture(files), /images_invalid/);
  assert.equal(calls, 0); q.clear();
});

test('real publication session warms locally and binds the same prepared bytes to its explicit command', async () => {
  const file = source('a'), encoded = new Blob(['small-webp']);
  let journal = null, encodes = 0, sequence = 20; const requests = [];
  const session = new OrdinaryPublicationSession({actor: {userId: id(1), identityId: id(2)},
    projectOrigin: 'https://abcdefghijklmnopqrst.supabase.co',
    readJournal: () => structuredClone(journal), writeJournal: value => {journal = structuredClone(value);},
    clearJournal: () => {journal = null;}, withLock: async work => work(), uuid: () => id(sequence++), digest: hash,
    preparePhoto: async () => {encodes++; return {bytes: encoded, recipe: 'webp-2048-q90-v1'};},
    putPart: async () => assert.fail('Preparation must not send photo bytes'),
    request: async (action, body) => {
      requests.push({action, body});
      throw {code: '54000', message: 'publication_retained_bytes_limit'};
    }});
  session.warmPhotos([file]); await flush();
  assert.equal(encodes, 1); assert.equal(journal, null); assert.deepEqual(requests, []);
  const clicked = session.capturePhotos([file]);
  await session.start({basics: {title: 'Prepared photo', description: 'Same immutable photo bytes', condition: 'used'},
    price: {kind: 'fixed', amount: '20', currency: 'EUR'}, category_path: ['electronics', 'computers'],
    location: {country: 'Eesti', city: 'Paide', latitude: null, longitude: null},
    attributes: {manufacturer: '', part_number: '', oem_number: '', vehicle_brand: '', vehicle_model: '', vehicle_year: '', engine: ''},
    details: {}, language: 'et'}, clicked, {version: 1, transaction_kind: 'sale', rental_period: null});
  assert.equal(encodes, 1); assert.deepEqual(requests.map(r => r.action), ['prepare-with-terms']);
  assert.equal(requests[0].body.images[0].byte_length, encoded.size);
  assert.equal(requests[0].body.images[0].sha256, await hash(encoded));
  assert.equal(journal.preparation[0].originalSha256, await hash(file));
  assert.equal(journal.preparation[0].uploadSha256, await hash(encoded));
  session.invalidate();
});
