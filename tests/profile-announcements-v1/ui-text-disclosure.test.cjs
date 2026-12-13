'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const {loader, language} = require('../helpers/jobs-public-loader.cjs');
const {clientHookHarness} = require('../publication-followup-v1/client-hook-harness.cjs');
const {React, renderToStaticMarkup} = require('../publication-followup-v1/client-render-runtime.cjs');
const preview = loader()('src/features/profile-announcements/model/announcementTextPreview.ts').announcementTextPreview;
const longText = 'Esimene lõik.\n\n' + 'Täielik teade säilitab kõik laused ja reavahetused. '.repeat(15) + '\nViimane lause.';

test('short announcements and text exactly at the preview limit remain complete', () => {
  for (const text of ['Uus info\nTeine rida', 'x'.repeat(350), '1\n2\n3\n4\n5']) assert.equal(preview(text), text);
});

test('a long paragraph becomes a bounded prefix at a word boundary without changing its saved text', () => {
  const result = preview(longText);
  assert.ok(result.length <= 351);assert.ok(result.endsWith('…'));assert.ok(longText.startsWith(result.slice(0, -1)));
  assert.ok(/\s/u.test(longText[result.length - 1]));assert.ok(result.startsWith('Esimene lõik.\n\n'));
  assert.ok(longText.endsWith('\nViimane lause.'));
});

test('a post with many short paragraphs is compact even below the character limit', () => {
  assert.equal(preview('1\n2\n3\n4\n5\n6\n7'), '1\n2\n3\n4\n5…');
  assert.equal(preview('1\r\n2\r\n3\r\n4\r\n5\r\n6'), '1\r\n2\r\n3\r\n4\r\n5…');
});

test('unbroken text and emoji keep valid Unicode at the preview boundary', () => {
  assert.equal(preview('界'.repeat(400)), '界'.repeat(350) + '…');
  assert.equal(preview('🙂'.repeat(400)), '🙂'.repeat(350) + '…');
});

test('each card expands and collapses independently and displays the complete original text', async () => {
  const first = clientHookHarness(), second = clientHookHarness();
  try {
    const useFirst = first.load('src/features/profile-announcements/model/useAnnouncementText.ts').useAnnouncementText;
    const useSecond = second.load('src/features/profile-announcements/model/useAnnouncementText.ts').useAnnouncementText;
    first.mount(() => useFirst(longText));second.mount(() => useSecond(longText));
    assert.equal(first.current.expanded, false);assert.equal(first.current.visibleText, preview(longText));
    first.current.toggle();await first.flush();
    assert.equal(first.current.expanded, true);assert.equal(first.current.visibleText, longText);
    assert.equal(second.current.expanded, false);assert.equal(second.current.visibleText, preview(longText));
    first.current.toggle();await first.flush();
    assert.equal(first.current.expanded, false);assert.equal(first.current.visibleText, preview(longText));
  } finally {first.close();second.close();}
});

test('a refreshed announcement cannot inherit expansion for different text', async () => {
  const h = clientHookHarness();let text = longText;
  try {
    const useText = h.load('src/features/profile-announcements/model/useAnnouncementText.ts').useAnnouncementText;
    h.mount(() => useText(text));h.current.toggle();await h.flush();assert.equal(h.current.expanded, true);
    text = 'Uuendatud lõik.\n' + longText;
    const current = h.renderWithoutEffects(() => useText(text));
    assert.equal(current.expanded, false);assert.equal(current.visibleText, preview(text));
  } finally {h.close();}
});

test('the real text component renders an accessible translated disclosure and no toggle on a short post', () => {
  for (const [locale, label] of [['et', 'Näita kogu teksti'], ['en', 'Show full text']]) {
    const load = loader({'src/shared/i18n/V2LanguageProvider.tsx': language(locale)});
    const Body = load('src/features/profile-announcements/components/AnnouncementText.tsx').default;
    const html = renderToStaticMarkup(React.createElement(Body, {text: longText}));
    assert.match(html, /aria-expanded="false"/);assert.ok(html.includes(label));
    const bodyId = html.match(/<p id="([^"]+)"/)[1];assert.ok(html.includes('aria-controls="' + bodyId + '"'));
    assert.ok(html.includes('min-h-11'));assert.ok(html.includes('whitespace-pre-line'));
    assert.ok(!html.includes('Viimane lause.'));
    const short = renderToStaticMarkup(React.createElement(Body, {text: 'Lühike <tekst>\nTeine rida'}));
    assert.ok(!short.includes('<button'));assert.ok(short.includes('Lühike &lt;tekst&gt;\nTeine rida'));
  }
});

test('two text disclosures in one render have distinct accessible targets', () => {
  const Body = loader({'src/shared/i18n/V2LanguageProvider.tsx': language('et')})('src/features/profile-announcements/components/AnnouncementText.tsx').default;
  const html = renderToStaticMarkup(React.createElement('section', {}, React.createElement(Body, {text: longText}), React.createElement(Body, {text: longText})));
  const ids = [...html.matchAll(/<p id="([^"]+)"/g)].map(match => match[1]);
  assert.equal(ids.length, 2);assert.notEqual(ids[0], ids[1]);
  for (const id of ids) assert.ok(html.includes('aria-controls="' + id + '"'));
});
