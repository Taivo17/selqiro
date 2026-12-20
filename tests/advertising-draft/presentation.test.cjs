'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const {loader} = require('../helpers/jobs-public-loader.cjs');
const load = loader();
const model = load('src/entities/advertising-draft/model/presentation.ts');
const {EMPTY_ADVERTISING_DRAFT_FIELDS: empty, parseAdvertisingDraftFields: parse,
  serializeAdvertisingDraftFields: serialize} = load('src/features/advertising-draft/model/creative.ts');
const {parseAdDraftFields: serverParse} = load('src/entities/advertising-draft/model/protocol.ts');

test('new banners show the entire image and each layout has an independent immutable fit', () => {
  assert.equal(empty.presentation.format, 'banner');
  assert.deepEqual(empty.presentation.desktop, {mode: 'contain', focus_x: 500, focus_y: 500, zoom: 1000});
  const presentation = {format: 'banner', desktop: {mode: 'cover', focus_x: 50, focus_y: 900, zoom: 1200},
    mobile: {mode: 'contain', focus_x: 500, focus_y: 500, zoom: 1000}};
  const fields = {...empty, presentation}, encoded = serialize(fields), restored = parse(encoded);
  assert.deepEqual(JSON.parse(encoded), {version: 3, fields: Object.fromEntries(Object.entries(empty).filter(([k]) => k !== 'presentation')), presentation});
  serverParse(encoded);
  presentation.desktop.focus_x = 999;
  assert.equal(restored.presentation.desktop.focus_x, 50); assert.equal(restored.presentation.mobile.focus_x, 500);
  assert.ok(Object.isFrozen(restored.presentation)); assert.ok(Object.isFrozen(restored.presentation.desktop)); assert.ok(Object.isFrozen(restored.presentation.mobile));
});

test('client and server reject malformed, extra, fractional and out-of-range presentation values', () => {
  const valid = {...empty.presentation};
  const invalidFits = [null, [], {}, {...valid.desktop, mode: 'stretch'}, {...valid.desktop, zoom: '1000'},
    {...valid.desktop, zoom: 999}, {...valid.desktop, zoom: 2001}, {...valid.desktop, focus_x: -1},
    {...valid.desktop, focus_y: 1001}, {...valid.desktop, focus_x: 1.5}, {...valid.desktop, approved: true}];
  const invalid = [null, [], {}, {...valid, format: 'public'}, {...valid, approved: true},
    ...invalidFits.map(desktop => ({...valid, desktop})), ...invalidFits.map(mobile => ({...valid, mobile}))];
  for (const presentation of invalid) {
    assert.equal(model.parseAdDraftPresentation(presentation), null);
    assert.throws(() => serialize({...empty, presentation}), /advertising_draft_invalid/);
    const encoded = JSON.stringify({...JSON.parse(serialize(empty)), presentation});
    assert.equal(parse(encoded), null); assert.throws(() => serverParse(encoded), error => error.code === 'input');
  }
  for (const n of [NaN, Infinity, -Infinity]) assert.equal(model.parseAdDraftImageFit({...valid.desktop, focus_x: n}), null);
});

test('only interactive motion clamps values; wire values are never silently repaired', () => {
  assert.deepEqual(model.clampAdDraftImageFit({mode: 'cover', focus_x: -4, focus_y: 1004, zoom: 1500.8}),
    {mode: 'cover', focus_x: 0, focus_y: 1000, zoom: 1501});
  assert.deepEqual(model.clampAdDraftImageFit({mode: 'contain', focus_x: NaN, focus_y: Infinity, zoom: 999}),
    {mode: 'contain', focus_x: 500, focus_y: 500, zoom: 1000});
  assert.equal(model.parseAdDraftImageFit({mode: 'cover', focus_x: -4, focus_y: 1004, zoom: 1500.8}), null);
});
