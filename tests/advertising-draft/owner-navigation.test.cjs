'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {loader} = require('../helpers/jobs-public-loader.cjs');
const load = loader();
const {AdvertisingDraftOwnerLease} = load('src/features/advertising-draft/model/ownerLease.ts');
const {isAdvertisingEditorExit, installAdvertisingUnsavedNavigation} = load('src/features/advertising-draft/model/useAdvertisingUnsavedNavigation.ts');
const U = '11111111-1111-4111-8111-111111111111', I = '22222222-2222-4222-8222-222222222222';
const actor = (user = U, identity = I) => ({expectedUserId: user, expectedIdentityId: identity,
  generation: 1, signal: new AbortController().signal, accessToken: 'synthetic-only'});

test('focus and same-user cross-tab token refresh suspend the actor without replacing the private owner', () => {
  const lease = new AdvertisingDraftOwnerLease(); let notifications = 0;
  lease.subscribe(() => notifications++);
  const first = actor(), owner = lease.bind(first), permission = lease.captureSelection(owner);
  assert.equal(lease.getActor(), first); assert.equal(permission(), 'ready');
  const before = notifications;
  lease.authStorageChanged(JSON.stringify({user: {id: U}, access_token: 'a-new-synthetic-token'}));
  assert.equal(lease.getOwner(), owner); assert.equal(lease.getActor(), null);
  assert.equal(permission(), 'pending'); assert.ok(notifications > before);
  // Storage content is never promoted into an actor; a separately verified
  // actor from the account hook is needed to make the same owner ready again.
  const verified = actor(); lease.bind(verified);
  assert.equal(lease.getOwner(), owner); assert.equal(lease.getActor(), verified); assert.equal(permission(), 'ready');
  lease.suspend(); assert.equal(lease.getOwner(), owner); assert.equal(permission(), 'pending');
});

test('signout, different-user storage and malformed auth storage revoke prior owner/photo permission', () => {
  const other = '33333333-3333-4333-8333-333333333333';
  for (const value of [null, '', '{', '[]', '{}', JSON.stringify({user: {id: other}}), JSON.stringify({user: null})]) {
    const lease = new AdvertisingDraftOwnerLease(), owner = lease.bind(actor());
    const permission = lease.captureSelection(owner); lease.authStorageChanged(value);
    assert.equal(lease.getOwner(), null); assert.equal(lease.getActor(), null); assert.equal(permission(), 'revoked');
    const restored = lease.bind(actor()); assert.notEqual(restored, owner);
    assert.ok(restored.generation > owner.generation); assert.equal(permission(), 'revoked');
  }
  const lease = new AdvertisingDraftOwnerLease(), owner = lease.bind(actor());
  const permission = lease.captureSelection(owner); lease.revoke();
  assert.equal(permission(), 'revoked'); assert.equal(lease.current(owner), false);
});

test('verified legacy identity changes replace the context and cannot attach an old selected photo', () => {
  const lease = new AdvertisingDraftOwnerLease(), owner = lease.bind(actor());
  const permission = lease.captureSelection(owner);
  const next = lease.bind(actor(U, '44444444-4444-4444-8444-444444444444'));
  assert.notEqual(next, owner); assert.equal(permission(), 'revoked'); assert.equal(lease.captureSelection(owner), null);
  assert.equal(lease.captureSelection(next)(), 'ready');
});

const current = 'https://selqiro.vercel.app/v2/my-area/advertising';
function click(href = '/v2/products', extra = {}, anchorExtra = {}) {
  const anchor = {href, target: '', hasAttribute: key => key === 'download' && !!anchorExtra.download, ...anchorExtra};
  return {button: 0, defaultPrevented: false, metaKey: false, ctrlKey: false, altKey: false, shiftKey: false,
    target: {closest: () => anchor}, stopped: false,
    preventDefault() {this.defaultPrevented = true;}, stopPropagation() {this.stopped = true;}, ...extra};
}
function target() {
  const listeners = new Map();
  return {listeners, addEventListener(name, fn) {listeners.set(name, fn);},
    removeEventListener(name, fn) {if (listeners.get(name) === fn) listeners.delete(name);}};
}

test('only actual same-tab in-app exits prompt; modified/new-tab/download/hash actions are ignored', () => {
  assert.equal(isAdvertisingEditorExit(click(), current), true);
  assert.equal(isAdvertisingEditorExit(click('?different=1'), current), true);
  for (const event of [click('#preview'), click(current), click(current + '#image'),
    click('/v2/products', {ctrlKey: true}), click('/v2/products', {metaKey: true}),
    click('/v2/products', {shiftKey: true}), click('/v2/products', {altKey: true}),
    click('/v2/products', {button: 1}), click('/v2/products', {defaultPrevented: true}),
    click('/v2/products', {}, {target: '_blank'}), click('/v2/products', {}, {download: true}),
    click('https://example.com/'), click('mailto:test@example.com'), click('/v2/products', {target: null})]) {
    assert.equal(isAdvertisingEditorExit(event, current), false);
  }
});

test('dismissing the capture guard stops Next anchor navigation and leaves unload protection installed', () => {
  const doc = target(), win = {...target(), location: {href: current}}; let confirms = 0;
  win.confirm = () => {confirms++; return false;};
  const cleanup = installAdvertisingUnsavedNavigation(win, doc, 'Leave?');
  const event = click(); doc.listeners.get('click')(event);
  assert.equal(confirms, 1); assert.equal(event.defaultPrevented, true); assert.equal(event.stopped, true);
  const unload = {prevented: false, returnValue: undefined, preventDefault() {this.prevented = true;}};
  win.listeners.get('beforeunload')(unload); assert.equal(unload.prevented, true); assert.equal(unload.returnValue, '');
  cleanup(); assert.equal(doc.listeners.size, 0); assert.equal(win.listeners.size, 0);
});

test('an accepted anchor has one confirmation; a later unrelated unload is protected again', async () => {
  const doc = target(), win = {...target(), location: {href: current}}; let confirms = 0;
  win.confirm = () => {confirms++; return true;};
  const cleanup = installAdvertisingUnsavedNavigation(win, doc, 'Leave?');
  const event = click(); doc.listeners.get('click')(event);
  assert.equal(confirms, 1); assert.equal(event.defaultPrevented, false);
  const during = {prevented: false, preventDefault() {this.prevented = true;}};
  win.listeners.get('beforeunload')(during); assert.equal(during.prevented, false);
  await new Promise(resolve => setTimeout(resolve, 5));
  const later = {prevented: false, preventDefault() {this.prevented = true;}};
  win.listeners.get('beforeunload')(later); assert.equal(later.prevented, true);
  cleanup();
});
