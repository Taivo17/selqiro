'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const {loader, language} = require('../helpers/jobs-public-loader.cjs');
const {clientHookHarness} = require('../publication-followup-v1/client-hook-harness.cjs');
const {React, renderToStaticMarkup} = require('../publication-followup-v1/client-render-runtime.cjs');
const {observeAnnouncementTextOverflow} = loader()('src/features/profile-announcements/model/announcementTextPreview.ts');
const longText = 'Esimene lõik.\n\n' + 'Täielik teade säilitab kõik laused ja reavahetused. '.repeat(15) + '\nViimane lause. 🙂';

// DOM metrics are supplied, not calculated here. Real line wrapping and the CSS
// clamp are covered by the browser check; this exercises observation/lifecycle.
function paragraphMetrics({height = 140, width = 300, lineHeight = '28px'} = {}) {
  const frames = new Map(), resize = new Set(), fontEvents = new Set();
  let nextFrame = 0, observer, disconnected = false, finishFonts;
  const fonts = {
    ready: new Promise(resolve => {finishFonts = resolve;}),
    addEventListener(type, fn) {assert.equal(type, 'loadingdone');fontEvents.add(fn);},
    removeEventListener(type, fn) {assert.equal(type, 'loadingdone');fontEvents.delete(fn);},
  };
  const view = {
    requestAnimationFrame(fn) {frames.set(++nextFrame, fn);return nextFrame;},
    cancelAnimationFrame(id) {frames.delete(id);},
    getComputedStyle() {return {lineHeight};},
    ResizeObserver: class {
      constructor(fn) {observer = fn;}
      observe(target) {assert.equal(target, element);}
      disconnect() {disconnected = true;}
    },
    addEventListener(type, fn) {assert.equal(type, 'resize');resize.add(fn);},
    removeEventListener(type, fn) {assert.equal(type, 'resize');resize.delete(fn);},
  };
  const element = {clientWidth: width, scrollHeight: height, ownerDocument: {defaultView: view, fonts}};
  return {
    element,
    measure() {const pending = [...frames.values()];frames.clear();for (const fn of pending) fn();},
    resize() {for (const fn of resize) fn();},
    observe() {observer();},
    fontLoaded() {for (const fn of fontEvents) fn();},
    finishFonts() {finishFonts();},
    lineHeight(value) {lineHeight = value;},
    get disconnected() {return disconnected;},
    get listeners() {return resize.size + fontEvents.size;},
    get frames() {return frames.size;},
  };
}

test('disclosure follows rendered height rather than the number of characters', () => {
  const p = paragraphMetrics({height: 112}), changes = [];
  const stop = observeAnnouncementTextOverflow(p.element, value => changes.push(value));
  try {
    p.measure();assert.deepEqual(changes, [false]);
    p.element.scrollHeight = 140;p.observe();p.measure();assert.deepEqual(changes, [false, true]);
    p.element.scrollHeight = 113;p.resize();p.measure();assert.equal(changes.at(-1), false);
    p.element.scrollHeight = 84;p.observe();p.measure();assert.equal(changes.at(-1), false);
  } finally {stop();}
});

test('font readiness and later font loads update the measured disclosure', async () => {
  const p = paragraphMetrics({height: 112}), changes = [];
  const stop = observeAnnouncementTextOverflow(p.element, value => changes.push(value));
  try {
    p.measure();assert.equal(changes.at(-1), false);
    p.element.scrollHeight = 140;p.finishFonts();await Promise.resolve();p.measure();assert.equal(changes.at(-1), true);
    p.lineHeight('35px');p.fontLoaded();p.measure();assert.equal(changes.at(-1), false);
  } finally {stop();}
});

test('hidden and unmeasurable paragraphs wait for a usable size', () => {
  const p = paragraphMetrics({width: 0}), changes = [];
  const stop = observeAnnouncementTextOverflow(p.element, value => changes.push(value));
  try {
    p.measure();assert.deepEqual(changes, []);
    p.element.clientWidth = 300;p.lineHeight('normal');p.observe();p.measure();assert.deepEqual(changes, []);
    p.lineHeight('28px');p.observe();p.measure();assert.deepEqual(changes, [true]);
  } finally {stop();}
});

test('unmount cancels queued measurements, observers, events and a late font-ready callback', async () => {
  const p = paragraphMetrics(), changes = [];
  const stop = observeAnnouncementTextOverflow(p.element, value => changes.push(value));
  assert.equal(p.frames, 1);assert.equal(p.listeners, 2);
  stop();assert.equal(p.frames, 0);assert.equal(p.listeners, 0);assert.equal(p.disconnected, true);
  p.finishFonts();await Promise.resolve();p.observe();p.measure();assert.deepEqual(changes, []);assert.equal(p.frames, 0);
});

test('each card expands independently and collapse keeps its control in view', async () => {
  const first = clientHookHarness(), second = clientHookHarness(), a = paragraphMetrics(), b = paragraphMetrics();
  const scrolls = [];
  try {
    const useFirst = first.load('src/features/profile-announcements/model/useAnnouncementText.ts').useAnnouncementText;
    const useSecond = second.load('src/features/profile-announcements/model/useAnnouncementText.ts').useAnnouncementText;
    first.mount(() => {const body = useFirst(longText);body.textRef.current = a.element;body.toggleRef.current = {scrollIntoView: value => scrolls.push(value)};return body;});
    second.mount(() => {const body = useSecond(longText);body.textRef.current = b.element;return body;});
    a.measure();b.measure();await first.flush();await second.flush();
    assert.equal(first.current.expandable, true);assert.equal(first.current.expanded, false);
    first.current.toggle();await first.flush();assert.equal(first.current.expanded, true);assert.equal(second.current.expanded, false);
    first.current.toggle();await first.flush();assert.equal(first.current.expanded, false);
    assert.deepEqual(scrolls, [{block: 'nearest', inline: 'nearest', behavior: 'auto'}]);
  } finally {first.close();second.close();}
});

test('short rendered text has no disclosure; widening an open post still allows it to collapse', async () => {
  const h = clientHookHarness(), p = paragraphMetrics({height: 112});
  try {
    const useText = h.load('src/features/profile-announcements/model/useAnnouncementText.ts').useAnnouncementText;
    h.mount(() => {const body = useText(longText);body.textRef.current = p.element;return body;});
    p.measure();await h.flush();assert.equal(h.current.expandable, false);
    h.current.toggle();await h.flush();assert.equal(h.current.expanded, false);
    p.element.scrollHeight = 140;p.observe();p.measure();await h.flush();h.current.toggle();await h.flush();
    p.element.scrollHeight = 112;p.resize();p.measure();await h.flush();
    assert.equal(h.current.expanded, true);assert.equal(h.current.expandable, true);
    h.current.toggle();await h.flush();assert.equal(h.current.expanded, false);assert.equal(h.current.expandable, false);
  } finally {h.close();}
});

test('changed announcement text cannot inherit expansion or the old overflow measurement', async () => {
  const h = clientHookHarness(), p = paragraphMetrics();let text = longText;
  try {
    const useText = h.load('src/features/profile-announcements/model/useAnnouncementText.ts').useAnnouncementText;
    h.mount(() => {const body = useText(text);body.textRef.current = p.element;return body;});
    p.measure();await h.flush();h.current.toggle();await h.flush();assert.equal(h.current.expanded, true);
    text = 'Uuendatud lõik.\n' + longText;
    const current = h.renderWithoutEffects(() => useText(text));
    assert.equal(current.expanded, false);assert.equal(current.expandable, false);
  } finally {h.close();}
});

const measuredBody = expanded => ({useAnnouncementText: () => ({textRef: {current: null}, toggleRef: {current: null}, expandable: true, expanded, toggle() {}})});
test('the real paragraph preserves the entire saved text and uses a translated accessible disclosure', () => {
  for (const [locale, label] of [['et', 'Näita kogu teksti'], ['en', 'Show full text']]) {
    const load = loader({'src/shared/i18n/V2LanguageProvider.tsx': language(locale),
      'src/features/profile-announcements/model/useAnnouncementText.ts': measuredBody(false)});
    const Body = load('src/features/profile-announcements/components/AnnouncementText.tsx').default;
    const html = renderToStaticMarkup(React.createElement(Body, {text: longText}));
    assert.match(html, /aria-expanded="false"/);assert.ok(html.includes(label));
    const bodyId = html.match(/<p id="([^"]+)"/)[1];assert.ok(html.includes('aria-controls="' + bodyId + '"'));
    assert.ok(html.includes(longText));
  }
  const Body = loader({'src/shared/i18n/V2LanguageProvider.tsx': language('et')})('src/features/profile-announcements/components/AnnouncementText.tsx').default;
  const short = renderToStaticMarkup(React.createElement(Body, {text: 'Lühike <tekst>\nTeine rida'}));
  assert.ok(!short.includes('<button'));assert.ok(short.includes('Lühike &lt;tekst&gt;\nTeine rida'));
});

test('two text disclosures in one render have distinct accessible targets', () => {
  const Body = loader({'src/shared/i18n/V2LanguageProvider.tsx': language('et'),
    'src/features/profile-announcements/model/useAnnouncementText.ts': measuredBody(false)})('src/features/profile-announcements/components/AnnouncementText.tsx').default;
  const html = renderToStaticMarkup(React.createElement('section', {}, React.createElement(Body, {text: longText}), React.createElement(Body, {text: longText})));
  const ids = [...html.matchAll(/<p id="([^"]+)"/g)].map(match => match[1]);
  assert.equal(ids.length, 2);assert.notEqual(ids[0], ids[1]);
  for (const id of ids) assert.ok(html.includes('aria-controls="' + id + '"'));
});
