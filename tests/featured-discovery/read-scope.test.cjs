"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const {loader, U, I} = require("../helpers/jobs-public-loader.cjs");

const hookPath = "src/shared/discovery/useFeaturedReadScope.ts";
const protocolPath = "src/features/v2-shell/model/identityEvents.ts";
const audience = {key: "1:" + U + ":0", ready: true, actor: {userId: U}};
async function fixture(run) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "window"), values = new Map(), handlers = new Map();
  const browser = {
    localStorage: {getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value)},
    addEventListener(name, fn) {if (!handlers.has(name)) handlers.set(name, new Set()); handlers.get(name).add(fn);},
    removeEventListener(name, fn) {handlers.get(name)?.delete(fn);},
    dispatchEvent(event) {for (const fn of [...(handlers.get(event.type) ?? [])]) fn(event); return true;},
  };
  Object.defineProperty(globalThis, "window", {configurable: true, value: browser});
  const load = loader({"lib/i18n/interfaceMessage.ts": {uiMessage: key => key}}), api = load(hookPath), protocol = load(protocolPath);
  const store = api.createFeaturedIdentityBoundaryStore();
  let notifications = 0;
  const subscribe = () => store.subscribe(() => notifications++);
  const scope = (value = audience) => api.featuredReadScope(value, store.getSnapshot());
  const flush = async () => {await Promise.resolve();};
  try {await run({api, protocol, store, subscribe, scope, flush, browser, values, handlers, notifications: () => notifications});}
  finally {if (previous) Object.defineProperty(globalThis, "window", previous); else delete globalThis.window;}
}

test("provider focus revisions revalidate reads without changing the visit audience", () => fixture(({scope, subscribe}) => {
  assert.equal(scope().ready, false);
  const stop = subscribe(), first = scope();
  assert.equal(first.ready, true);
  const refreshed = scope({...audience, key: "1:" + U + ":1"});
  assert.equal(refreshed.stableKey, first.stableKey);
  assert.notEqual(refreshed.requestKey, first.requestKey);
  assert.equal(refreshed.ready, true);
  stop();
}));

test("actual identity changing/changed protocol suspends before write and replaces signed cursor context after resolution", () => fixture(async ({protocol, subscribe, scope, flush, values}) => {
  const stop = subscribe(), before = scope(), change = protocol.beginIdentityChange(U);
  const pending = scope(); assert.equal(pending.ready, false); assert.notEqual(pending.requestKey, before.requestKey);
  assert.equal(pending.stableKey, before.stableKey);
  assert.equal(protocol.finishIdentityChange(change), true);
  assert.equal(scope().ready, false, "Do not read between notification and persisted identity signal");
  await flush();
  const after = scope(); assert.equal(after.ready, true); assert.notEqual(after.stableKey, before.stableKey);
  assert.ok(after.stableKey.includes(values.get(protocol.ACTIVE_IDENTITY_STORAGE_KEY)));
  stop();
}));

test("failed switches release through the existing protocol, stale completion cannot release a newer operation", () => fixture(async ({protocol, subscribe, scope, flush}) => {
  const stop = subscribe(), first = protocol.beginIdentityChange(U);
  protocol.finishIdentityChange(first);
  const second = protocol.beginIdentityChange(U);
  await flush(); assert.equal(scope().ready, false, "A queued older resolution cannot resume a newer pending switch");
  assert.equal(protocol.finishIdentityChange(first), false); assert.equal(scope().ready, false);
  protocol.finishIdentityChange(second); await flush(); assert.equal(scope().ready, true);
  stop();
}));

test("signed-out reads remain valid during an old account's identity change and account changes retire the scope", () => fixture(async ({protocol, subscribe, scope, flush}) => {
  const stop = subscribe(), before = scope(), change = protocol.beginIdentityChange(U);
  const anonymous = scope({key: "2:anonymous:0", ready: true, actor: null});
  assert.equal(anonymous.ready, true); assert.notEqual(anonymous.stableKey, before.stableKey);
  const other = scope({key: "3:" + I + ":0", ready: true, actor: {userId: I}});
  assert.equal(other.ready, true); assert.notEqual(other.stableKey, before.stableKey);
  assert.equal(scope({...audience, ready: false}).ready, false);
  protocol.finishIdentityChange(change); await flush(); stop();
}));

test("cross-tab identity signal and a switch while unmounted retire history context without an identity query", () => fixture(({protocol, subscribe, scope, browser, values}) => {
  let stop = subscribe(); const first = scope();
  values.set(protocol.ACTIVE_IDENTITY_STORAGE_KEY, I);
  browser.dispatchEvent({type: "storage", key: protocol.ACTIVE_IDENTITY_STORAGE_KEY});
  const second = scope(); assert.notEqual(second.stableKey, first.stableKey); assert.equal(second.ready, true);
  stop();
  values.set(protocol.ACTIVE_IDENTITY_STORAGE_KEY, U);
  stop = subscribe(); const third = scope(); assert.notEqual(third.stableKey, second.stableKey);
  stop(); stop = subscribe(); assert.equal(scope().stableKey, third.stableKey, "An ordinary remount keeps the same visit audience"); stop();
}));

test("blocked storage retains same-tab safety and cannot expose account/profile fields", () => fixture(async ({protocol, subscribe, scope, browser, flush}) => {
  Object.defineProperty(browser, "localStorage", {get() {throw Error("Storage unavailable");}});
  const stop = subscribe(), before = scope(), change = protocol.beginIdentityChange(U);
  assert.equal(scope().ready, false); protocol.finishIdentityChange(change); await flush();
  const after = scope(); assert.equal(after.ready, true); assert.notEqual(after.stableKey, before.stableKey);
  assert.doesNotMatch(after.stableKey, /access_token|identity_id|profile/);
  stop(); const again = subscribe(); assert.equal(scope().stableKey, after.stableKey); again();
}));

test("one listener set is shared, irrelevant storage and focus do not rotate the audience, and cleanup retires queued resolution", () => fixture(async ({protocol, subscribe, scope, browser, handlers, flush, notifications}) => {
  const first = subscribe(), second = subscribe(), before = scope(), count = notifications();
  assert.equal(handlers.get(protocol.ACTIVE_IDENTITY_CHANGED_EVENT).size, 1);
  assert.equal(handlers.has("focus"), false);
  browser.dispatchEvent({type: "storage", key: "unrelated"}); browser.dispatchEvent({type: "focus"});
  assert.equal(notifications(), count); assert.equal(scope().stableKey, before.stableKey);
  first(); assert.equal(handlers.get(protocol.ACTIVE_IDENTITY_CHANGED_EVENT).size, 1);
  const change = protocol.beginIdentityChange(U); protocol.finishIdentityChange(change); second(); await flush();
  assert.equal(handlers.get(protocol.ACTIVE_IDENTITY_CHANGED_EVENT).size, 0);
  const third = subscribe(); assert.equal(scope().ready, true); assert.notEqual(scope().stableKey, before.stableKey); third();
}));
