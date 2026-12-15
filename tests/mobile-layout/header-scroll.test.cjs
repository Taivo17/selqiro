"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { loader } = require("../helpers/jobs-public-loader.cjs");
const { advanceMobileHeader } = loader()("src/features/v2-shell/model/mobileHeaderScroll.ts");

function gesture(positions, options = {}, initial = null) {
  return positions.reduce((state, position) => advanceMobileHeader(state, { maximum: 1500, position, ...options }), initial);
}

test("deliberate down/up travel hides/reveals and small reversals do not flicker", () => {
  let state = gesture([0, 20, 45, 70, 120]);
  assert.equal(state.hidden, true);
  state = gesture([117, 119, 116, 118], {}, state);
  assert.equal(state.hidden, true);
  state = gesture([108, 102], {}, state);
  assert.equal(state.hidden, false);
  state = gesture([110, 117, 125], {}, state);
  assert.equal(state.hidden, false);
  state = gesture([127], {}, state);
  assert.equal(state.hidden, true);
});

test("the top stays visible and rubber-band travel beyond the bottom cannot reveal", () => {
  assert.equal(gesture([0, -30, 0, 7]).hidden, false);
  let state = gesture([1400, 1450, 1500]);
  assert.equal(state.hidden, true);
  state = gesture([1560, 1520, 1500], {}, state);
  assert.equal(state.hidden, true);
  state = gesture([1475], {}, state);
  assert.equal(state.hidden, false);
});

test("focus/open controls reveal immediately and discard accumulated motion", () => {
  let state = gesture([0, 100, 140]);
  assert.equal(state.hidden, true);
  state = gesture([180, 240], { pinned: true }, state);
  assert.equal(state.hidden, false);
  state = gesture([245, 255], {}, state);
  assert.equal(state.hidden, false);
  assert.equal(gesture([270], {}, state).hidden, true);
});

test("chat resizing and content loading rebase without causing opposite-direction loops", () => {
  let state = gesture([100, 140], { hideAfter: 8 });
  assert.equal(state.hidden, true);
  state = advanceMobileHeader(state, { position: 100, maximum: 1439, hideAfter: 8 });
  assert.equal(state.hidden, true, "a shrinking history range is not an upward gesture");
  state = advanceMobileHeader(state, { position: 850, maximum: 2400, hideAfter: 8 });
  assert.equal(state.hidden, true, "loading messages is not a user gesture");
  state = advanceMobileHeader(state, { position: 830, maximum: 2400, hideAfter: 8 });
  assert.equal(state.hidden, false);
  state = advanceMobileHeader(state, { position: 850, maximum: 2461, hideAfter: 8 });
  assert.equal(state.hidden, false, "revealing the shell must not immediately hide it again");
});

test("the first programmatic history position does not hide the header", () => {
  assert.equal(gesture([1000], { hideAfter: 8 }).hidden, false);
  assert.equal(gesture([1500], { hideAfter: 8 }).hidden, false);
});

test("short chat history cannot oscillate by reclaiming more room than its overflow", () => {
  assert.equal(gesture([0, 25, 50], { maximum: 50, hideAfter: 8, reclaimHeight: 61 }).hidden, false);
  let state = gesture([0, 25, 50], { maximum: 100, hideAfter: 8, reclaimHeight: 61 });
  assert.equal(state.hidden, true);
  state = advanceMobileHeader(state, { position: 39, maximum: 39, hideAfter: 8, reclaimHeight: 61 });
  assert.equal(state.hidden, true, "the already reclaimed height is counted during resizing");
  state = advanceMobileHeader(state, { position: 20, maximum: 39, hideAfter: 8, reclaimHeight: 61 });
  assert.equal(state.hidden, false, "an upward gesture still reveals the header");
});
