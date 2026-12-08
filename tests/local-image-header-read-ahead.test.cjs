// Actual Blob reads and parser output. No browser timing or network simulation.
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), ts = require('typescript'), sharp = require('sharp');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename, compilerOptions: {target: ts.ScriptTarget.ES2017, module: ts.ModuleKind.CommonJS, esModuleInterop: true},
}).outputText, filename);
const {readSelectedImageInfo, SelectedImageHeaderError, LOCAL_IMAGE_HEADER_LIMITS} = require('../src/shared/media/localImageHeader.ts');
const {prepareListingPhoto} = require('../src/entities/listing/model/listingPhotoPreparation.ts');
const fixture = name => fs.readFileSync(path.join(__dirname, 'fixtures/listing-publication-images-v1', name));
const noop = () => {}, ahead = 64 * 1024, logicalLimit = 1024 * 1024;
const invalid = error => error instanceof SelectedImageHeaderError && error.reason === 'invalid';

function tracked(parts, onRead) {
  const file = new Blob(parts), reads = [], slice = file.slice.bind(file);
  file.slice = (start, end, type) => {
    const part = slice(start, end, type), arrayBuffer = part.arrayBuffer.bind(part);
    part.arrayBuffer = async () => {
      reads.push({start, end, bytes: part.size});
      const bytes = await arrayBuffer();
      return onRead ? onRead(bytes) : bytes;
    };
    return part;
  };
  return {file, reads, get bytesRead() { return reads.reduce((total, read) => total + read.bytes, 0); }};
}
function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function pngChunk(kind, body = Buffer.alloc(0)) {
  const chunk = Buffer.alloc(body.length + 12);
  chunk.writeUInt32BE(body.length); chunk.write(kind, 4, 'ascii'); body.copy(chunk, 8);
  chunk.writeUInt32BE(crc32(chunk.subarray(4, -4)), chunk.length - 4);
  return chunk;
}
function pngParts(bytes) {
  const parts = [];
  for (let offset = 8; offset < bytes.length;) {
    const end = offset + 12 + bytes.readUInt32BE(offset);
    parts.push({kind: bytes.toString('ascii', offset + 4, offset + 8), bytes: bytes.subarray(offset, end), body: bytes.subarray(offset + 8, end - 4)});
    offset = end;
  }
  return parts;
}
const png = fixture('alpha.png'), pngPieces = pngParts(png);
const pngPart = kind => pngPieces.find(part => part.kind === kind).bytes;
const exif = pngParts(fixture('orientation-text.png')).find(part => part.kind === 'eXIf').body;
function webpChunk(kind, body) {
  const chunk = Buffer.alloc(8 + body.length + body.length % 2);
  chunk.write(kind, 0, 'ascii'); chunk.writeUInt32LE(body.length, 4); body.copy(chunk, 8);
  return chunk;
}
function paddedWebp(animated = false) {
  const source = fixture('still.webp'), parts = [];
  for (let offset = 12; offset < source.length;) {
    const size = source.readUInt32LE(offset + 4), end = offset + 8 + size + size % 2;
    if (source.toString('ascii', offset, offset + 4) === 'EXIF') parts.push(webpChunk('JUNK', Buffer.alloc(128 * 1024)));
    parts.push(source.subarray(offset, end)); offset = end;
  }
  if (animated) parts.push(webpChunk('ANIM', Buffer.alloc(6)));
  const bytes = Buffer.concat([source.subarray(0, 12), ...parts]); bytes.writeUInt32LE(bytes.length - 8, 4);
  return bytes;
}

for (const name of ['orientation-gps.jpg', 'orientation-text.png', 'still.webp']) {
  test('one physical read preserves dimensions, orientation and EXIF removal for ' + name, async () => {
    const bytes = fixture(name), f = tracked([bytes]), info = await readSelectedImageInfo(f.file, noop);
    const originalMetadata = await sharp(bytes).metadata(), output = Buffer.from(await info.source.arrayBuffer());
    const strippedMetadata = await sharp(output).metadata();
    assert.equal(f.reads.length, 1); assert.equal(f.bytesRead, bytes.length);
    assert.equal(info.width, originalMetadata.width); assert.equal(info.height, originalMetadata.height);
    assert.equal(info.orientation, 6); assert.equal(strippedMetadata.orientation, undefined); assert.equal(strippedMetadata.exif, undefined);
    assert.deepEqual(Buffer.from(await f.file.arrayBuffer()), bytes);
  });
}

test('a large JPEG reads only a bounded header window before the decoder owns compressed bytes', async () => {
  const original = fixture('orientation-gps.jpg'), bytes = Buffer.concat([original, Buffer.alloc(4 * 1024 * 1024)]);
  const f = tracked([bytes]), info = await readSelectedImageInfo(f.file, noop);
  assert.equal(info.mime, 'image/jpeg'); assert.equal(info.orientation, 6);
  assert.equal(f.reads.length, 1); assert.equal(f.bytesRead, ahead); assert.ok(f.bytesRead < f.file.size);
});

test('sparse PNG chunks spend read-ahead once and retain late EXIF and animation checks', async () => {
  const padding = Array.from({length: 12}, () => pngChunk('ruSt', Buffer.alloc(100 * 1024)));
  const animation = Buffer.alloc(8); animation.writeUInt32BE(1);
  const bytes = Buffer.concat([png.subarray(0, 8), pngPart('IHDR'), ...padding, pngPart('IDAT'),
    pngChunk('eXIf', exif), pngChunk('acTL', animation), pngPart('IEND')]);
  const f = tracked([bytes]), info = await readSelectedImageInfo(f.file, noop);
  assert.equal(info.mime, 'image/png'); assert.equal(info.orientation, 6); assert.equal(info.animated, true);
  assert.equal(f.reads[0].bytes, ahead);
  assert.ok(f.reads.slice(2).every(read => read.bytes === 8 || read.bytes === exif.length));
  const logicalBytes = 16 + (12 + 5) * 8 + 8 + exif.length;
  assert.ok(f.bytesRead <= logicalBytes + ahead); assert.ok(f.bytesRead < f.file.size / 10);
  const stripped = pngParts(Buffer.from(await info.source.arrayBuffer()));
  assert.equal(stripped.some(part => part.kind === 'eXIf'), false); assert.equal(stripped.some(part => part.kind === 'acTL'), true);
  await assert.rejects(prepareListingPhoto(new Blob([bytes])), /image_rejected/);
});

test('late WebP EXIF stays oriented and stripped after a sparse chunk without losing animation detection', async () => {
  for (const animated of [false, true]) {
    const bytes = paddedWebp(animated), f = tracked([bytes]), info = await readSelectedImageInfo(f.file, noop);
    const output = Buffer.from(await info.source.arrayBuffer());
    assert.equal(info.mime, 'image/webp'); assert.equal(info.orientation, 6); assert.equal(Boolean(info.animated), animated);
    assert.equal(output.readUInt32LE(4) + 8, output.length); assert.equal(output[20] & 0x08, 0);
    assert.equal((await sharp(output).metadata()).exif, undefined);
    assert.ok(f.bytesRead < ahead + 1024); assert.deepEqual(Buffer.from(await f.file.arrayBuffer()), bytes);
    if (animated) await assert.rejects(prepareListingPhoto(new Blob([bytes])), /image_rejected/);
  }
});

test('the original one-MiB logical boundary accepts a large EXIF payload and rejects one additional byte', async () => {
  assert.deepEqual(LOCAL_IMAGE_HEADER_LIMITS, {headerBytes: logicalLimit, chunks: 8192});
  // 16 signature bytes, four 8-byte chunk headers, eight IHDR dimension bytes.
  const payload = Buffer.alloc(logicalLimit - 56); exif.copy(payload);
  for (const extra of [0, 1]) {
    const body = extra ? Buffer.concat([payload, Buffer.alloc(extra)]) : payload;
    const f = tracked([png.subarray(0, 8), pngPart('IHDR'), pngPart('IDAT'), pngChunk('eXIf', body), pngPart('IEND')]);
    if (extra) await assert.rejects(readSelectedImageInfo(f.file, noop), invalid);
    else {
      const info = await readSelectedImageInfo(f.file, noop);
      assert.equal(info.orientation, 6); assert.deepEqual(Buffer.from(await info.source.arrayBuffer()), png);
    }
    assert.ok(f.bytesRead <= logicalLimit + ahead);
  }
});

test('cached and sparse headers retain the exact 8192-chunk boundary', async () => {
  const padding = pngChunk('ruSt');
  for (const extra of [0, 1]) {
    const f = tracked([png.subarray(0, 8), pngPart('IHDR'), ...Array(8189 + extra).fill(padding), pngPart('IDAT'), pngPart('IEND')]);
    if (extra) await assert.rejects(readSelectedImageInfo(f.file, noop), invalid);
    else assert.equal((await readSelectedImageInfo(f.file, noop)).mime, 'image/png');
    assert.ok(f.bytesRead <= logicalLimit + ahead);
  }
});

test('cancellation is checked on cache hits without starting another physical read', async () => {
  const f = tracked([fixture('orientation-gps.jpg')]); let checks = 0;
  await assert.rejects(readSelectedImageInfo(f.file, () => { if (++checks === 5) throw Error('context_changed'); }), /context_changed/);
  assert.equal(f.reads.length, 1);
});

test('cancellation during an outstanding read rejects before publishing cached bytes', async () => {
  let entered, release; const started = new Promise(resolve => entered = resolve), gate = new Promise(resolve => release = resolve);
  const controller = new AbortController(), f = tracked([fixture('orientation-gps.jpg')], async bytes => { entered(); await gate; return bytes; });
  const pending = readSelectedImageInfo(f.file, () => { if (controller.signal.aborted) throw Error('context_changed'); });
  await started; controller.abort(); release(); await assert.rejects(pending, /context_changed/); assert.equal(f.reads.length, 1);
});

test('short physical reads reject instead of serving partially filled cached headers', async () => {
  const f = tracked([fixture('orientation-gps.jpg')], bytes => bytes.slice(0, -1));
  await assert.rejects(readSelectedImageInfo(f.file, noop), invalid); assert.equal(f.reads.length, 1);
});

test('unsupported signatures and malformed lengths retain their existing errors and bounded reads', async () => {
  const gif = tracked([Buffer.from('GIF89a'), Buffer.alloc(100 * 1024)]);
  await assert.rejects(readSelectedImageInfo(gif.file, noop), error => error instanceof SelectedImageHeaderError && error.reason === 'unsupported');
  assert.equal(gif.bytesRead, ahead);
  const malformed = Buffer.from(png); malformed.writeUInt32BE(0x7fffffff, 8);
  const f = tracked([malformed]); await assert.rejects(readSelectedImageInfo(f.file, noop), invalid);
  assert.ok(f.bytesRead <= ahead);
});
