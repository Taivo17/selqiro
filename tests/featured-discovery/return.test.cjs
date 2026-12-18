"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const {loader} = require("../helpers/jobs-public-loader.cjs");

const modulePath = "src/shared/discovery/featuredDiscoveryReturn.ts";
const visitKey = "__selqiroFeaturedVisitV1", returnKey = "__selqiroFeaturedReturnV1", pendingKey = "selqiro:featured-pending:v1";
const id = number => "48000000-0000-4000-8000-" + String(number).padStart(12, "0");
const audienceKey = "1:anonymous:0", scopeKey = "services:EE:repair";
const input = {tab: "services", scopeKey, audienceKey};

function fixture(run, initial = "/v2/services?country=EE&q=repair") {
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, "window"), storage = new Map();
  const entries = [{url: initial, state: {__NA: true, router: {preserved: "source"}}}];
  let index = 0;
  const browser = {location: new URL(initial, "https://selqiro.test"), scrollY: 680,
    sessionStorage: {getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key)},
    history: {
      get state() {return entries[index].state;},
      replaceState(state, _title, url) {entries[index] = {state: structuredClone(state), url: new URL(url, browser.location).pathname + new URL(url, browser.location).search + new URL(url, browser.location).hash}; browser.location = new URL(url, browser.location);},
      pushState(state, _title, url) {entries.splice(index + 1); entries.push({state: structuredClone(state), url}); index++; browser.location = new URL(url, browser.location);},
      back() {assert.ok(index > 0); index--; browser.location = new URL(entries[index].url, browser.location);},
      forward() {assert.ok(index + 1 < entries.length); index++; browser.location = new URL(entries[index].url, browser.location);},
    }};
  Object.defineProperty(globalThis, "window", {configurable: true, value: browser});
  const api = loader()(modulePath);
  const navigate = (url, state = {__NA: true, router: {preserved: "next-entry"}}) => browser.history.pushState(state, "", url);
  const save = (extra = {}) => {
    const visit = api.readFeaturedVisit(input);
    return api.saveFeaturedReturn({...input, seed: visit.seed, offerRef: {kind: "service", id: id(1)}, cursor: null,
      mode: "rail", scrollLeft: 720, top: 105, ...extra});
  };
  try {return run({api, browser, storage, navigate, save});}
  finally {if (previousWindow) Object.defineProperty(globalThis, "window", previousWindow); else delete globalThis.window;}
}

test("one history entry keeps its rotation seed; filter replacement can retain it; a fresh visit rotates", () => fixture(({api, browser, navigate}) => {
  const first = api.readFeaturedVisit(input);
  assert.equal(api.readFeaturedVisit(input).seed, first.seed);
  browser.history.replaceState(null, "", "/v2/services?country=EE&q=other");
  const changed = api.readFeaturedVisit({...input, scopeKey: "services:EE:other", preferredSeed: first.seed});
  assert.equal(changed.seed, first.seed);
  assert.equal(changed.context, null);
  assert.equal(browser.history.state[visitKey].scopeKey, "services:EE:other");
  navigate("/v2/services?country=EE&q=other");
  assert.notEqual(api.readFeaturedVisit({...input, scopeKey: "services:EE:other"}).seed, first.seed);
}));

test("View all retains every filter and visit order without putting a seed in the URL", () => fixture(({api, browser, navigate}) => {
  const visit = api.readFeaturedVisit(input), params = new URLSearchParams("country=EE&center=" + id(9) + "&q=Remont+%26+hooldus&category=home&subcategory=repair");
  const href = api.featuredViewUrl("services", params, true), parsed = new URL(href, browser.location);
  assert.equal(api.featuredMode(params), "rail");
  assert.equal(api.featuredMode(parsed.searchParams), "all");
  assert.equal(parsed.searchParams.get("q"), "Remont & hooldus");
  for (const [key, value] of params) assert.equal(parsed.searchParams.get(key), value);
  assert.equal(href.includes(visit.seed), false);
  api.prepareFeaturedBrowse(href, {...input, seed: visit.seed}); navigate(href);
  assert.deepEqual(api.readFeaturedVisit(input), {seed: visit.seed, context: null});
  const back = api.featuredViewUrl("services", parsed.searchParams, false);
  assert.equal(new URL(back, browser.location).searchParams.has("featured"), false);
  for (const query of ["featured=", "featured=1", "featured=all&featured=all", "featured=wrong"])
    assert.equal(api.featuredMode(new URLSearchParams(query)), "invalid", query);
}));

test("detail and browser Back retain the exact anchor and cursor while preserving Next state", () => fixture(({api, browser, storage, save, navigate}) => {
  browser.history.replaceState({...browser.history.state, __selqiroLocationSearchReturnV1: "old-organic-token"}, "", browser.location.href);
  storage.set("selqiro:location-search-return:v1", JSON.stringify({token: "old-organic-token"}));
  const context = save(); assert.ok(context);
  assert.equal(browser.history.state.router.preserved, "source");
  assert.equal(Object.hasOwn(browser.history.state, "__selqiroLocationSearchReturnV1"), false);
  assert.equal(storage.has("selqiro:location-search-return:v1"), false);
  navigate("/v2/service/" + id(1));
  assert.equal(api.readFeaturedDetailReturn(id(2)), null);
  assert.deepEqual(api.readFeaturedDetailReturn(id(1)), context);
  assert.equal(browser.history.state.router.preserved, "next-entry");
  browser.history.back();
  assert.deepEqual(api.readFeaturedVisit(input), {seed: context.seed, context});
  api.consumeFeaturedReturn(id(99)); assert.equal(api.readFeaturedVisit(input).context.token, context.token);
  api.consumeFeaturedReturn(context.token);
  assert.deepEqual(api.readFeaturedVisit(input), {seed: context.seed, context: null});
  browser.history.forward(); assert.equal(api.readFeaturedDetailReturn(id(1)).token, context.token);
  browser.history.back(); assert.equal(api.readFeaturedVisit(input).context.token, context.token);
}));

test("a consumed entry can resume after Forward and Back, but a fresh same-URL visit never borrows its witness", () => fixture(({api, browser, save, navigate}) => {
  const context = save(); navigate("/v2/service/" + id(1)); api.readFeaturedDetailReturn(id(1));
  browser.history.back(); api.readFeaturedVisit(input); api.consumeFeaturedReturn(context.token);
  browser.history.forward(); api.readFeaturedDetailReturn(id(1));
  navigate(context.sourceUrl);
  const fresh = api.readFeaturedVisit(input);
  assert.equal(fresh.context, null); assert.notEqual(fresh.seed, context.seed);
}));

test("an explicit detail return restores a bounded View all page and exact original filters", () => fixture(({api, browser, save, navigate}) => {
  const cursor = {version: 1, position: 30, last: id(9)};
  const context = save({mode: "all", cursor, scrollLeft: 0}); assert.ok(context);
  navigate("/v2/service/" + id(1));
  const detail = api.readFeaturedDetailReturn(id(1)); api.prepareFeaturedSourceReturn(detail);
  navigate(detail.sourceUrl);
  const restored = api.readFeaturedVisit(input);
  assert.equal(restored.seed, context.seed); assert.deepEqual(restored.context.cursor, cursor);
  assert.equal(restored.context.mode, "all"); assert.equal(restored.context.top, 105); assert.equal(restored.context.scrollY, 680);
  assert.equal(browser.location.search, "?country=EE&q=repair&featured=all");
}, "/v2/services?country=EE&q=repair&featured=all"));

test("a later visit never overwrites an earlier history entry's featured return", () => fixture(({api, browser, save, navigate}) => {
  const first = save(); navigate("/v2/service/" + id(1)); api.readFeaturedDetailReturn(id(1));
  navigate("/v2/services?country=EE&q=other");
  const other = {...input, scopeKey: "services:EE:other"}, visit = api.readFeaturedVisit(other);
  const second = api.saveFeaturedReturn({...other, seed: visit.seed, offerRef: {kind: "service", id: id(2)}, mode: "rail", cursor: null, scrollLeft: 0, top: 240});
  navigate("/v2/service/" + id(2)); api.readFeaturedDetailReturn(id(2));
  browser.history.back(); assert.equal(api.readFeaturedVisit(other).context.token, second.token);
  browser.history.back(); assert.equal(api.readFeaturedDetailReturn(id(1)).token, first.token);
  browser.history.back(); assert.equal(api.readFeaturedVisit(input).context.token, first.token);
}));

test("same UUID on another offer type, another ID and detail query strings cannot adopt a pending return", () => fixture(({api, save, navigate}) => {
  const context = save();
  navigate("/v2/job/" + id(1)); assert.equal(api.readFeaturedDetailReturn(id(1)), null);
  navigate("/v2/service/" + id(2)); assert.equal(api.readFeaturedDetailReturn(id(2)), null);
  navigate("/v2/service/" + id(1) + "?from=elsewhere"); assert.equal(api.readFeaturedDetailReturn(id(1)), null);
  navigate("/v2/service/" + id(1)); assert.equal(api.readFeaturedDetailReturn(id(1)).token, context.token);
}));

test("source restoration requires the exact URL, scope and audience and discards mismatched active context", () => fixture(({api, browser, save, navigate}) => {
  const context = save(); navigate("/v2/service/" + id(1)); api.readFeaturedDetailReturn(id(1));
  api.prepareFeaturedSourceReturn(context); navigate(context.sourceUrl + "&category=other");
  assert.equal(api.readFeaturedVisit(input).context, null);
  navigate(context.sourceUrl); assert.equal(api.readFeaturedVisit({...input, audienceKey: "other-account"}).context, null);
  assert.equal(api.readFeaturedVisit(input).context, null, "An audience mismatch retires the handoff");
  const next = save(); navigate("/v2/service/" + id(1)); api.readFeaturedDetailReturn(id(1)); browser.history.back();
  assert.equal(api.readFeaturedVisit({...input, scopeKey: "different-scope"}).context, null);
  assert.equal(api.readFeaturedVisit(input).context, null, "A mismatched source entry cannot later replay an old anchor");
  assert.notEqual(next.token, context.token);
}));

test("numeric listings and horse UUIDs preserve type-specific detail routes", () => {
  for (const offerRef of [{kind: "listing", id: "184"}, {kind: "horse_offer", id: id(4)}]) fixture(({api, navigate}) => {
    const scope = {...input, tab: "products", scopeKey: "marketplace:EE"}, visit = api.readFeaturedVisit(scope);
    const context = api.saveFeaturedReturn({...scope, seed: visit.seed, offerRef, cursor: null, mode: "rail", top: 100, scrollLeft: 300});
    assert.ok(context);
    navigate(`/v2/${offerRef.kind === "listing" ? "listing" : "horse-offer"}/${offerRef.id}`);
    assert.equal(api.readFeaturedDetailReturn(offerRef.id).token, context.token);
  }, "/v2/products?country=EE");
});

test("blocked session storage keeps the same-tab detail and explicit-source handoffs usable", () => fixture(({api, browser, save, navigate}) => {
  Object.defineProperty(browser, "sessionStorage", {get() {throw Error("Browser storage disabled");}});
  const context = save(); navigate("/v2/service/" + id(1));
  const detail = api.readFeaturedDetailReturn(id(1)); assert.equal(detail.token, context.token);
  api.prepareFeaturedSourceReturn(detail); navigate(detail.sourceUrl);
  assert.equal(api.readFeaturedVisit(input).context.token, context.token);
}));

test("metadata excludes offer payloads and rejects malformed, old, excessive or unsafe return contexts", () => fixture(({api, browser, storage, save}) => {
  const context = save({title: "DO-NOT-STORE-TITLE", bearer: "DO-NOT-STORE-SECRET", offerRef: {kind: "service", id: id(1), content: "DO-NOT-STORE-CONTENT"}});
  assert.ok(context); assert.doesNotMatch(JSON.stringify(browser.history.state) + [...storage.values()].join(""), /DO-NOT-STORE/);
  for (const patch of [{createdAt: Date.now() - 7_200_001}, {createdAt: Date.now() + 2000}, {token: "not-uuid"}, {seed: "bad"},
    {top: NaN}, {scrollLeft: -1}, {scrollY: Infinity}, {scopeKey: "x".repeat(8193)}, {audienceKey: "x".repeat(1025)},
    {cursor: {payload: "x".repeat(16385)}}, {cursor: {position: 30}}, {tab: "jobs"}, {mode: "all"},
    {sourceUrl: "//elsewhere.invalid/v2/services"}, {sourceUrl: "https://elsewhere.invalid/v2/services"},
    {sourceUrl: "/v2/services/other"}, {sourceUrl: "/v2/services?featured=wrong"}, {sourceUrl: "/v2/services\\other"},
    {offerRef: {kind: "service", id: "../private"}}, {offerRef: {kind: "service", id: id(1), title: "extra"}}, {unexpected: "field"}])
    assert.equal(api.normalizeFeaturedReturn({...context, ...patch}), null, JSON.stringify(patch));
  const accessor = {...context}; Object.defineProperty(accessor, "seed", {enumerable: true, get() {assert.fail("Getter must not execute");}});
  assert.equal(api.normalizeFeaturedReturn(accessor), null);
}));

test("malformed or oversized pending storage never becomes a detail return", () => fixture(({api, browser, storage, navigate}) => {
  for (const raw of ["{broken-json", "x".repeat(48_001), JSON.stringify({role: "detail", target: "/v2/service/" + id(1), at: Date.now(), context: {}})]) {
    storage.set(pendingKey, raw); navigate("/v2/service/" + id(1));
    assert.equal(api.readFeaturedDetailReturn(id(1)), null);
    assert.equal(storage.has(pendingKey), false);
    assert.equal(Object.hasOwn(browser.history.state, returnKey), false);
  }
}));

test("foreign and cross-tab browse targets cannot transfer a seed", () => fixture(({api, storage}) => {
  const visit = api.readFeaturedVisit(input);
  for (const href of ["https://evil.invalid/v2/services?featured=all", "//evil.invalid/v2/services", "/v2/my-area", "/v2/jobs?featured=all"])
    api.prepareFeaturedBrowse(href, {...input, seed: visit.seed});
  assert.equal(storage.has(pendingKey), false);
}));
