"use strict";
/* eslint-disable @typescript-eslint/no-require-imports -- CommonJS test harness */
const assert = require("node:assert/strict");
const test = require("node:test");
const {loader, jwt, config, project, origin, J, P, jsonResponse} = require("./helpers/jobs-public-loader.cjs");
/* eslint-enable @typescript-eslint/no-require-imports */
const {readAnonymousShopPreview: read} = loader()("src/server/sharing/anonymousShopPreview.ts");
const slug = "test-shop";
const photo = "/api/v2/listing-media/" + P + "/0";
function offer(changes = {}) {
  return {
    content_type: "listing", content_id: "12", offer_type: null, terms: null,
    title: "Test item", description_preview: "Unused text",
    price: {version: 1, kind: "free", amount: null, currency: null, legacy_text: null, legacy_amount: null},
    category: "other", subcategory: null, detail_category: null, condition: null, country: "EE", city: "Paide",
    image_url: photo, seller_name: "Mets & Meri", seller_slug: slug,
    seller_avatar_url: null, seller_type: "business", created_at: "2026-10-25T10:00:00Z", ...changes,
  };
}
function page(changes = {}) {
  return {
    schema_version: 3, content_scope: "public_profile_marketplace", seller_slug: slug,
    profile_available: true, store_category_id: null, sort: "newest", items: [offer()],
    total_count: "1", result_limit: 1, result_offset: 0, has_more: false, next_offset: null,
    window_limit_reached: false, ...changes,
  };
}
const preview = row => read(slug, config, async () => jsonResponse(row));

test("public shop uses one anonymous bounded request and its newest image", async () => {
  const calls = [];
  const card = await read(slug, config, async (url, init) => {
    calls.push({url, init});
    return jsonResponse(page());
  });
  assert.equal(calls.length, 1);
  const [{url, init}] = calls;
  assert.equal(url, project + "/rest/v1/rpc/get_public_profile_marketplace_v2");
  assert.equal(init.method, "POST");
  assert.deepEqual(JSON.parse(init.body), {p_seller_slug: slug, p_store_category_id: null, p_result_limit: 1, p_result_offset: 0});
  assert.equal(init.credentials, "omit");
  assert.equal(init.redirect, "error");
  assert.equal(init.referrerPolicy, "no-referrer");
  assert.equal(init.cache, "no-store");
  assert.deepEqual([...init.headers.keys()], ["apikey", "authorization", "content-type"]);
  assert.equal(init.headers.get("authorization"), "Bearer " + config.publicKey);
  assert.deepEqual(card, {url: origin + "/v2/profile/test-shop#store", title: "Mets & Meri",
    shopCount: "1", description: "1 avalik kuulutus Selqiros.", image: origin + photo});
});

test("profile with a public horse listing supports the same shop destination", async () => {
  const image = "/api/v2/horse-media/" + P + "/1";
  const horse = offer({content_type: "horse_offer", content_id: J, offer_type: "sale", category: "horses",
    subcategory: "sale", price: {kind: "contact", currency: "EUR", amount: null, period: null}, image_url: image});
  const result = await preview(page({items: [horse], total_count: "2", has_more: true, next_offset: 1}));
  assert.equal(result.image, origin + image);
  assert.equal(result.title, "Mets & Meri");
  assert.equal(result.description, "2 avalikku kuulutust Selqiros.");
  assert.equal(result.shopCount, "2");
});

test("no profile or offer details for empty, ambiguous, malformed or mismatched stores", async () => {
  for (const changes of [
    {items: [], total_count: "0"}, {profile_available: false, items: [], total_count: "0"},
    {profile_available: false}, {seller_slug: "other"}, {items: [offer({seller_slug: "other"})]},
    {items: [offer({seller_type: "unknown"})]}, {items: [offer({internal_id: J})]},
    {schema_version: 2}, {result_limit: 24}, {store_category_id: J}, {total_count: "0"}, {next_offset: 1},
  ]) assert.equal(await preview(page(changes)), null);
});

test("private seller names, owner fields and unsafe media never enter shop metadata", async () => {
  for (const image_url of [null, "https://example.org/a.jpg", photo + "?secret=1",
    "/api/v2/service-media/" + P + "/2", project + "/storage/v1/object/sign/test?token=x"]) {
    const item = offer({seller_type: "private", seller_name: "Private Name", image_url});
    const result = await preview(page({items: [item]}));
    assert.deepEqual(result, {url: origin + "/v2/profile/test-shop#store", title: "Selqiro pood",
      shopCount: "1", description: "1 avalik kuulutus Selqiros.", image: null});
  }
  for (const seller_name of ["", "Aa\u202eBb", "mail@example.org", "Tel +372 1234567", "https://example.org"]) {
    assert.equal((await preview(page({items: [offer({seller_name})]}))).title, "Selqiro pood");
  }
});

test("invalid slugs, user/service keys and other project origins never trigger a read", async () => {
  let calls = 0;
  const fetcher = async () => { calls++; return jsonResponse(page()); };
  for (const bad of ["", ".", "..", "test#store", "x/y", "x?token=1", "x%2Fy", "https://evil.invalid"])
    assert.equal(await read(bad, config, fetcher), null);
  for (const bad of [{projectOrigin: "https://other.invalid"}, {publicKey: jwt("service_role")}, {publicKey: jwt("authenticated")}])
    assert.equal(await read(slug, {...config, ...bad}, fetcher), null);
  assert.equal(calls, 0);
});

test("unavailable, oversized and invalid responses produce no shop preview or retry", async () => {
  for (const response of [jsonResponse(page(), 403), jsonResponse(page(), 500), new Response("x".repeat(65537)), new Response("{")]) {
    let calls = 0;
    assert.equal(await read(slug, config, async () => { calls++; return response; }), null);
    assert.equal(calls, 1);
  }
});
