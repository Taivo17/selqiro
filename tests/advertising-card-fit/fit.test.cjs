"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
const {loader, language} = require("../helpers/jobs-public-loader.cjs");
const {React, renderToStaticMarkup} = require("../publication-followup-v1/client-render-runtime.cjs");
const load = loader({"src/shared/i18n/V2LanguageProvider.tsx": language("et")});
const {EMPTY_ADVERTISING_DRAFT_FIELDS: empty, parseAdvertisingDraftFields: parse,
  serializeAdvertisingDraftFields: serialize} = load("src/features/advertising-draft/model/creative.ts");
const {parseAdDraftFields: serverParse} = load("src/entities/advertising-draft/model/protocol.ts");
const {DEFAULT_AD_DRAFT_IMAGE_FIT: contain} = load("src/entities/advertising-draft/model/presentation.ts");
const {AdvertisingDraftSession} = load("src/features/advertising-draft/model/draftSession.ts");
const Card = load("src/features/advertising-draft/components/AdvertisingCardPreview.tsx").default;
const Banner = load("src/features/advertising-draft/components/AdvertisingBannerPreview.tsx").default;
const FitEditor = load("src/features/advertising-draft/components/AdvertisingImageFitEditor.tsx").default;
const Media = load("src/features/advertising-draft/components/AdvertisingDraftMedia.tsx").default;
const cover = Object.freeze({mode: "cover", focus_x: 100, focus_y: 800, zoom: 1500});
const fields = (presentation = {format: "card", desktop: cover, mobile: contain}) => ({...empty,
  advertiserName: "Testreklaamija", headline: "Sõnum jääb nähtavale", description: "Kaardi kirjeldus",
  destinationUrl: "https://example.com", countryCode: "EE", surface: "services", presentation});
const render = (Component, props) => renderToStaticMarkup(React.createElement(Component, props));
const id = n => `10000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const photo = n => ({id: id(n), name: `private-${n}.png`, type: "image/png", lastModified: 1,
  bytes: new Blob(["private fixture image"], {type: "image/png"})});
const noop = () => {};
const photoHook = imageUrl => ({imageUrl, processing: false, error: false, captureSelection: noop, select: noop, remove: noop});
const media = (overrides = {}) => ({banner: false, editable: true, image: photo(1), photo: photoHook("blob:main"),
  mobileImage: null, mobilePhoto: photoHook(null), missingImage: false, fitting: null,
  onStartFit: noop, onChangeFit: noop, onApplyFit: noop, onCancelFit: noop, ...overrides});
function memory() {
  let value = null, serial = 100;
  const writes = [];
  return {writes, get value() {return value;}, store: {
    read: async () => value,
    compareAndWrite: async (expected, draft) => {
      assert.equal(expected, value?.revision ?? null);
      writes.push(draft); value = {revision: id(++serial), savedAt: serial, draft}; return value;
    },
  }};
}
function session(store) {
  let serial = 1000;
  return new AdvertisingDraftSession({store, canAct: () => true, uuid: () => id(++serial)});
}

test("card desktop and phone crops survive the existing client and server V3 codec independently", () => {
  const value = fields(), encoded = serialize(value), restored = parse(encoded);
  assert.equal(JSON.parse(encoded).version, 3);
  assert.deepEqual(restored, value);
  assert.deepEqual(serverParse(encoded), JSON.parse(encoded).fields);
  assert.deepEqual(restored.presentation.desktop, cover);
  assert.deepEqual(restored.presentation.mobile, contain);
  assert.ok(Object.isFrozen(restored.presentation.desktop));
  const phone = {...cover, focus_x: 850, focus_y: 50, zoom: 1200};
  const changed = parse(serialize({...restored, presentation: {...restored.presentation, mobile: phone}}));
  assert.deepEqual(changed.presentation.desktop, cover);
  assert.deepEqual(changed.presentation.mobile, phone);
});

test("an image-fit-only save creates a new review binding and restores both images and fits", async () => {
  const db = memory(), first = session(db.store); await first.load();
  for (const [key, value] of Object.entries(fields())) first.change(key, value);
  first.setPhoto(photo(1)); first.setMobilePhoto(photo(2)); await first.save();
  const before = first.getSavedVersion(); assert.ok(before);
  const savedPhotos = db.value.draft.photos;
  first.change("presentation", {format: "card", desktop: cover, mobile: {...cover, focus_x: 900}});
  assert.equal(first.getState().dirty, true); assert.equal(first.getSavedVersion(), null);
  assert.equal(db.writes.length, 1);
  await first.save(); const after = first.getSavedVersion();
  assert.equal(after.draftId, before.draftId); assert.notEqual(after.revision, before.revision);
  assert.notEqual(after.contentRevision, before.contentRevision); assert.equal(db.writes.length, 2);
  assert.deepEqual(db.value.draft.photos.map(p => p.id), savedPhotos.map(p => p.id));
  assert.equal(await db.value.draft.photos[0].bytes.text(), "private fixture image");
  const restored = session(db.store); await restored.load();
  assert.deepEqual(restored.getState().fields.presentation, {format: "card", desktop: cover, mobile: {...cover, focus_x: 900}});
  assert.deepEqual(restored.getSavedVersion(), after);
  assert.equal(restored.getState().photo.id, id(1)); assert.equal(restored.getState().mobilePhoto.id, id(2));
});

test("card preview renders each device's chosen fitting without hiding its text or activating its link", () => {
  for (const [mode, fit, ratio] of [["desktop", cover, "1 / 1"], ["mobile", contain, "2 / 1"]]) {
    const html = render(Card, {fields: fields(), imageUrl: "blob:private", mode});
    assert.ok(html.includes(`aspect-ratio:${ratio}`));
    assert.ok(html.includes(`object-fit:${fit.mode}`));
    if (fit.mode === "cover") {
      assert.ok(html.includes("object-position:10% 80%"));
      assert.ok(html.includes("transform-origin:10% 80%")); assert.ok(html.includes("transform:scale(1.5)"));
    } else assert.ok(!html.includes("transform:scale"));
    assert.ok(html.includes("Sõnum jääb nähtavale")); assert.ok(html.includes("Kaardi kirjeldus"));
    assert.ok(html.includes("Vaata lähemalt")); assert.ok(!/<a\b/.test(html));
  }
});

test("card fitting uses the same canonical device frame as card preview; prepared artwork keeps its own ratios", () => {
  for (const [format, layout, ratio] of [["card", "desktop", "1 / 1"], ["card", "mobile", "2 / 1"],
    ["banner", "desktop", "5 / 1"], ["banner", "mobile", "2 / 1"]]) {
    const props = {imageUrl: "blob:private", value: cover, layout, format, disabled: false,
      onChange: noop, onApply: noop, onCancel: noop};
    const editor = render(FitEditor, props);
    const preview = render(format === "card" ? Card : Banner,
      {fields: fields({format, desktop: cover, mobile: cover}), imageUrl: "blob:private", mode: layout});
    assert.ok(editor.includes(`aspect-ratio:${ratio}`)); assert.ok(preview.includes(`aspect-ratio:${ratio}`));
    assert.ok(editor.includes("Kogu pilt")); assert.ok(editor.includes("Täida raam"));
    assert.ok(editor.includes("Rakenda sobitus")); assert.ok(editor.includes("Loobu"));
    if (format === "card") assert.ok(!editor.includes("5:1"));
  }
});

test("card media offers both device fit buttons with one image and routes separate phone fitting to its own bytes", () => {
  const shared = render(Media, media());
  assert.equal((shared.match(/Sobita arvutile/g) ?? []).length, 1);
  assert.equal((shared.match(/Sobita telefonile/g) ?? []).length, 1);
  const separate = render(Media, media({mobileImage: photo(2), mobilePhoto: photoHook("blob:phone"),
    fitting: {layout: "mobile", value: cover}}));
  assert.ok(separate.includes('src="blob:phone"')); assert.ok(!separate.includes('src="blob:main"'));
  assert.ok(separate.includes("aspect-ratio:2 / 1"));
  const same = render(Media, media({fitting: {layout: "mobile", value: contain}}));
  assert.ok(same.includes('src="blob:main"')); assert.ok(same.includes("aspect-ratio:2 / 1"));
});

test("card fitting is unavailable without an image or while the selected local image is not ready", () => {
  const absent = render(Media, media({image: null, photo: photoHook(null)}));
  assert.ok(!absent.includes("Sobita arvutile")); assert.ok(!absent.includes("Sobita telefonile"));
  for (const extra of [{editable: false}, {photo: photoHook(null)}, {fitting: {layout: "desktop", value: contain}}]) {
    const html = render(Media, media(extra));
    for (const label of ["Sobita arvutile", "Sobita telefonile"]) {
      const button = html.match(new RegExp(`<button[^>]*>${label}</button>`))?.[0];
      assert.ok(button, label); assert.ok(button.includes('disabled=""'), label);
    }
  }
});

test("legacy card drafts still show the whole image and private previews never fetch remote or data image URLs", () => {
  const {presentation, ...legacyFields} = fields(); assert.equal(presentation.format, "card");
  const restored = parse(JSON.stringify({version: 2, fields: legacyFields}));
  assert.equal(restored.presentation.desktop.mode, "contain"); assert.equal(restored.presentation.mobile.mode, "contain");
  for (const imageUrl of [null, "https://example.com/image.jpg", "data:image/png;base64,private"]) {
    for (const mode of ["desktop", "mobile"]) {
      const html = render(Card, {fields: restored, imageUrl, mode});
      assert.ok(!html.includes("<img")); assert.ok(!html.includes("data:image"));
      assert.ok(html.includes("Sinu pilt või logo"));
    }
  }
});

test("replacing or removing card images resets only fitting tied to the changed image", async () => {
  const db = memory(), editor = session(db.store); await editor.load();
  editor.change("presentation", fields().presentation); editor.setPhoto(photo(1)); editor.setMobilePhoto(photo(2));
  editor.change("presentation", {format: "card", desktop: cover, mobile: {...cover, focus_x: 900}});
  editor.setPhoto(photo(3));
  assert.deepEqual(editor.getState().fields.presentation.desktop, contain);
  assert.deepEqual(editor.getState().fields.presentation.mobile, {...cover, focus_x: 900});
  editor.change("presentation", {format: "card", desktop: cover, mobile: {...cover, focus_x: 900}});
  editor.setMobilePhoto(null);
  assert.deepEqual(editor.getState().fields.presentation.desktop, cover);
  assert.deepEqual(editor.getState().fields.presentation.mobile, contain);
  assert.equal(editor.getState().photo.id, id(3)); assert.equal(editor.getState().mobilePhoto, null);
});
