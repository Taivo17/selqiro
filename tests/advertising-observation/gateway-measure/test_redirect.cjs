'use strict';
// Entirely in memory, using the same staged policy and receipt function.
const assert = require('node:assert/strict');
const {EventEmitter} = require('node:events');
const {resolve} = require('node:path');
const {receipt, oneRequest} = require('./redirect_evidence.cjs');
const assess = require(resolve(process.argv[2]));
const body = '<!doctype html><html><body><p>Local offer</p></body></html>';
const raw = 'HTTP/1.1 302 Redirect\r\nLocation: https://127.0.0.1/fixture\r\n' +
  'Content-Type: text/html; charset=utf-8\r\nContent-Length: 59\r\nConnection: close\r\n\r\n' + body;
const cases = {redirect_local: [302, 'https://127.0.0.1/fixture']};
const read = (response, fn = assess) => receipt(Buffer.from(response), Buffer.from(body), cases, fn);
assert.equal(read(raw).toString(),
  'REDIRECT_REJECT case=redirect_local status=302 reason=invalid_location publishable=0 can_navigate=0\n');
for (const value of [
  raw.replace('302', '200'), raw.replace('302', '301'), raw.replace('Location: ', ''),
  raw.replace('Location: ', 'Location: /next\r\nLocation: '), raw.replace('127.0.0.1', '127.0.0.2'),
  raw.replace('59', '58'), raw.slice(0, -1), raw + 'X', raw.replace('Local', 'Other'),
]) assert.equal(read(value), null);
for (const override of [{publishable: true}, {canNavigate: true}, {publishable: undefined},
  {canNavigate: undefined}, {reason:'invalid_trace'}, {redirectCount:1}]) {
  assert.equal(read(raw, (...args) => ({...assess(...args), ...override})), null);
}

const get = Buffer.from('GET /offer HTTP/1.1\r\nHost: shop.example.com\r\nConnection: close\r\n\r\n');
function observe(chunks) {
  const socket = new EventEmitter();
  const complete = oneRequest(socket, () => {throw Error('wrong stream');});
  for (const chunk of chunks) socket.emit('data', chunk);
  return complete();
}
for (let i=0; i<=get.length; ++i) assert.equal(observe([get.subarray(0,i), get.subarray(i)]), true);
assert.equal(observe([get.subarray(0,-1)]), false);
for (const bad of [[get, get], [Buffer.concat([get, get])], [get, Buffer.from('G')], [get.subarray(1)]])
  assert.throws(() => observe(bad), /wrong stream/);
console.log('REDIRECT_UNIT_PASS policy=1 malformed=9 invalid_decisions=6 stream=1');
