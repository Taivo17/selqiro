'use strict';
// Synthetic addresses and mocked DNS. No lookup or socket is opened.
const test = require('node:test');
const assert = require('node:assert/strict');
const dns = require('node:dns/promises');
const {getEventListeners} = require('node:events');
const {loader} = require('../helpers/jobs-public-loader.cjs');
const file = 'src/server/advertising-destination/network.ts';
const {selectPublicAddress: select} = loader()(file);
const v4 = (address = '93.184.216.34') => ({address, family: 4});
const v6 = (address = '2606:4700:4700::1111') => ({address, family: 6});

test('one immutable pin is selected after checking all answers, with deterministic family preference', () => {
  const record = v4();
  const selected = select([v6(), record, v4('8.8.8.8')]);
  assert.deepEqual(selected, record);
  assert.ok(Object.isFrozen(selected));
  record.address = '127.0.0.1';
  assert.deepEqual(selected, v4());
  for (const address of ['2001:4860:4860::8888', '2A00:1450:400F:80D::200E', '2606:4700:4700:0:0:0:0:1111']) {
    assert.deepEqual(select([v6(address)]), v6(address));
  }
  assert.deepEqual(select(Array.from({length: 32}, () => v4())), v4());
});

test('IPv4 special use, multicast, documentation, platform and metadata addresses poison the entire set', () => {
  for (const address of ['0.0.0.0','0.12.0.1','10.255.255.255','100.64.0.0','100.100.100.200','100.127.255.255',
    '127.0.0.1','127.255.255.255','168.63.129.16','169.254.169.254','169.254.170.2','172.16.0.0','172.31.255.255',
    '192.0.0.9','192.0.2.1','192.31.196.1','192.52.193.9','192.88.99.1','192.168.3.2','192.175.48.1',
    '198.18.0.1','198.19.255.255','198.51.100.1','203.0.113.1','224.0.0.1','239.255.255.255','240.0.0.1','255.255.255.255']) {
    assert.equal(select([v6(), v4(), v4(address)]), null, address);
  }
  for (const address of ['100.63.255.255','100.128.0.0','172.15.255.255','172.32.0.0']) {
    assert.deepEqual(select([v4(address)]), v4(address), address);
  }
});

test('IPv6 must be assigned unicast and free from scope IDs or transition encodings', () => {
  for (const address of ['::','::1','::ffff:7f00:1','::ffff:8.8.8.8','64:ff9b::808:808','64:ff9b:1::1','100::1',
    '2001::1','2001:1ff::1','2001:2::1','2001:db8::1','2001:0DB8:0:0:0:0:0:1','2002:808:808::1','2620:4f:8000::1',
    '2606:4700::8.8.8.8','2606:4700::5efe:808:808','2606:4700::200:5efe:808:808','2606:4700::1%eth0',
    '3fff::1','3000::1','3ffe::1','5f00::1','fc00::1','fd00:ec2::254','fe80::1','fec0::1','ff02::1']) {
    assert.equal(select([v4(), v6(address)]), null, address);
  }
});

test('empty, oversized, malformed or mismatched records never yield a partial pin', () => {
  for (const records of [null, 4, '8.8.8.8', {}, [], [null], [v4(),{}], Array(33).fill(v4()), [v4(),,v4()],
    [{...v4(), port: 80}], [v4(v6().address)], [v6(v4().address)], [{...v4(),family:'4'}],
    [{family:4, get address() {throw Error('invalid');}}], [v4('8.8.8.8\n')], [v4('008.8.8.8')], [v4('127.1')],
    [v4('0x7f000001')], [v4('2130706433')], [v4('8.8.8.8:443')], [v6('[2606::1]')]]) {
    assert.equal(select(records), null);
  }
});

const host = 'shop.example.com';
const error = code => Object.assign(new Error('synthetic'), {code});
const hanging = () => new Promise(() => {});
function fixture(t) {
  const events = [];
  const invoke = async (family, name) => {
    events.push({family, name});
    const result = fixtureData[family];
    if (result instanceof Error) throw result;
    return typeof result === 'function' ? result() : result;
  };
  const fixtureData = {4:[v4().address], 6:[v6().address]};
  t.mock.method(dns, 'Resolver', function MockResolver(options) {
    events.push(options);
    this.resolve4 = name => invoke(4, name);
    this.resolve6 = name => invoke(6, name);
    this.cancel = () => events.push('cancel');
  });
  const {resolvePublicAddress} = loader()(file);
  const controller = new AbortController();
  const resolve = (name = host) => resolvePublicAddress(name, controller.signal);
  return {resolve, controller, events, records:fixtureData};
}

test('invalid input and prior cancellation do not initialize DNS', async t => {
  const {resolve, controller, events} = fixture(t);
  for (const name of ['', null, 2, 'localhost','host.local','x.lan','local.internal','test.invalid','x.onion','name.arpa',
    '127.0.0.1','2130706433','[::1]','a..b.cc','a:b.com','Äri.ee','USER@shop.example.com','shop.example.com.',
    'https://shop.example.com','shop.example.com:443','shop.example.com/#demo','A.b.ee','a'.repeat(255) + '.ee']) {
    assert.equal(await resolve(name), null, String(name));
  }
  const {resolvePublicAddress} = loader()(file);
  assert.equal(await resolvePublicAddress(host, {}), null);
  assert.equal(await resolvePublicAddress(host, undefined), null);
  controller.abort();
  assert.equal(await resolve(), null);
  assert.deepEqual(events, []);
});

test('fresh absolute A and AAAA queries each time, including when a previously public name changes', async t => {
  const {resolve, records, controller, events} = fixture(t);
  assert.deepEqual(await resolve(), v4());
  const cycle = [{timeout:2000, tries:1}, {family:4,name:host+'.'}, {family:6,name:host+'.'}, 'cancel'];
  assert.deepEqual(events, cycle);
  records[6] = [v6().address, 'fd00::1'];
  assert.equal(await resolve(), null);
  assert.deepEqual(events, [...cycle, ...cycle]);
  assert.equal(getEventListeners(controller.signal, 'abort').length, 0);
});

test('only an absent record family can be skipped, never a partial failure or excess answer count', async t => {
  const {resolve, records} = fixture(t);
  records[6] = error('ENODATA');
  assert.deepEqual(await resolve(), v4());
  records[4] = error('ENODATA');
  assert.equal(await resolve(), null);
  records[6] = [v6().address];
  assert.deepEqual(await resolve(), v6());
  for (const value of [error('ENOTFOUND'),error('ESERVFAIL'),error('ETIMEOUT'),error('ECANCELLED'),
    ['192.168.1.1'], [v6().address], 'bad', null, Array(32).fill(v4().address), Array(33).fill(v4().address)]) {
    records[4] = value;
    assert.equal(await resolve(), null);
  }
});

test('aborting with one family still outstanding releases the resolver and the signal listener', async t => {
  const {resolve, records, controller, events} = fixture(t);
  records[6] = hanging;
  const pending = resolve();
  controller.abort();
  assert.equal(await pending, null);
  assert.equal(events.at(-1), 'cancel');
  assert.equal(getEventListeners(controller.signal, 'abort').length, 0);
});

test('one wall deadline bounds DNS even if the resolver never completes', {timeout: 8000}, async t => {
  const {resolve, records, controller, events} = fixture(t);
  records[4] = hanging;
  assert.equal(await resolve(), null);
  assert.equal(events.at(-1), 'cancel');
  assert.equal(getEventListeners(controller.signal, 'abort').length, 0);
});
