'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const load = require('../helpers/jobs-public-loader.cjs').loader();
const {assessLandingPage, MAX_LANDING_BYTES} = load('src/server/advertising-destination/landing.ts');
const bytes = value => new TextEncoder().encode(value);
const page = content => '<!doctype html><html lang="et"><head><meta charset="UTF-8"></head><body>' + content + '</body></html>';
const assess = content => assessLandingPage(bytes(page(content)));

test('plain HTML receives manual review only, including HTTPS links and UTF-8 text', () => {
  for (const content of ['<h1>Õunad</h1>', '<a href="https://shop.example.com/?a=1&amp;b=2">Pood</a>',
    '<p title="3 > 2">OK</p>', '<img src="/picture.webp" alt="Vaade">', '<p>redirect, script, refresh</p>']) {
    assert.equal(assess(content), 'manual_review_required');
  }
  assert.equal(assessLandingPage(Buffer.from('\ufeff <HTML><BODY>Leht</BODY></HTML>\n')), 'manual_review_required');
});

test('enforces the complete byte limit and rejects missing, non-HTML or malformed UTF-8 bodies', () => {
  assert.equal(MAX_LANDING_BYTES, 131072);
  const fitting = page('a'.repeat(MAX_LANDING_BYTES - bytes(page('')).length));
  assert.equal(assessLandingPage(bytes(fitting)), 'manual_review_required');
  assert.equal(assessLandingPage(bytes(fitting.replace('aaa', 'äää'))), 'invalid_html');
  for (const body of [null, {}, page('plain'), new Uint8Array(), bytes('   '), bytes('{"html":"<html></html>"}'),
    bytes('<svg></svg>'), bytes('<html><body>open'), bytes('<!doctype html>'), bytes('<html>ok</html>junk'),
    bytes(page('\0')), bytes(page('<meta charset=windows-1252>')), bytes(page('<p title="broken>')),
    Uint8Array.from([...bytes('<html>'), 0xc3, 0x28, ...bytes('</html>')])]) {
    assert.equal(assessLandingPage(body), 'invalid_html');
  }
});

test('meta refresh takes precedence, with reordered attributes, whitespace and uncertain encodings', () => {
  for (const item of [
    '<META HTTP-EQUIV = "REFRESH" CONTENT="0;url=/next">',
    '<meta content="3; URL=https://other.example.com/" http-equiv=refresh />',
    "<meta title='x > y' \nHTTP-EQUIV\t=\r' ReFrEsH '>",
    '<meta/http-equiv=refreSh>', '<meta http-equiv="re&#x66;resh">',
    '<meta HTTP-EQUIV="r&#101;fresh">', '<meta http-equiv="ref&Tab;resh">',
    '<meta http-equiv="%72efresh">', '<meta http-equiv="re\\fresh">',
    '<meta http-equiv="content-type" http-equiv=refresh>',
  ]) {
    assert.equal(assess(item), 'html_redirect');
    assert.equal(assess('<script src="/a.js"></script>' + item), 'html_redirect');
  }
});

test('interactive, executable, embedded or ambiguous content cannot appear as a plain page', () => {
  for (const item of [
    '<SCRIPT src="/app.js"></SCRIPT>', '<script>throw new Error("never execute")</script>',
    '<iframe srcdoc="next"></iframe>', '<frame>', '<embed>', '<object></object>', '<svg></svg>',
    '<form action="/pay"></form>', '<input type=password>', '<base href="/">',
    '<BODY ONLOAD="example()">', '<img/onerror=oops>', '<a href="JavaScript:void(0)">',
    '<a href="java\nscript:void(0)">', '<a href="&#106;avascript:example">',
    '<a href="javascript&colon;example">', '<a href=data:text/html,hi>',
    '<meta http-equiv=unsupported>',
  ]) assert.equal(assess(item), 'active_content');
});

test('large attribute sets and incomplete values terminate within the bounded body', () => {
  assert.equal(assess('<p' + ' data-test="a"'.repeat(8000) + ' onclick="example()">'), 'active_content');
  assert.equal(assess('<p title="' + ' '.repeat(120000)), 'invalid_html');
  assert.equal(assess('<p' + ' '.repeat(120000) + '>text</p>'), 'manual_review_required');
});
