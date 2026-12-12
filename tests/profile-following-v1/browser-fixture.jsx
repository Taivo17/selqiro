// Real following button/hook/session/bearer transport and actor/visibility hooks.
// Only authentication/profile observations and HTTP responses are synthetic.
import React, {useSyncExternalStore} from "react";
import {createRoot} from "react-dom/client";
import {beginIdentityChange, finishIdentityChange} from "../../src/features/v2-shell/model/identityEvents.ts";
import {notifyProviderControlsChanged} from "../../src/shared/provider-controls/providerControlEvents.ts";

const U = "11111111-1111-4111-8111-111111111111", I = "22222222-2222-4222-8222-222222222222";
const T = "33333333-3333-4333-8333-333333333333", OTHER = "44444444-4444-4444-8444-444444444444";
const NEXT_TARGET = "55555555-5555-4555-8555-555555555555";
const params = new URLSearchParams(location.search), snapshots = new Map(), authListeners = new Set(), targetListeners = new Set();
let userId = params.has("anonymous") ? null : U, activeIdentityId = I, tokenVersion = 1;
let targetIdentityId = params.has("own") ? I : T;
const session = () => userId ? {user: {id: userId}, access_token: `synthetic.follow.bearer.${tokenVersion}`} : null;
const json = (body, status = 200) => new Response(JSON.stringify(body), {status, headers: {"content-type": "application/json"}});
export const fixture = {
  requests: [], mode: "normal", available: true, release: null, appReady: false,
  auth: {
    getSession: async () => ({data: {session: session()}, error: null}),
    getUser: async () => ({data: {user: userId ? {id: userId} : null}, error: null}),
    onAuthStateChange(callback) {authListeners.add(callback);return {data: {subscription: {unsubscribe() {authListeners.delete(callback);}}}};},
  },
  from(name) {
    if (name !== "profiles") throw Error("Unexpected auth relation");
    return {select() {return this;}, eq() {return this;}, maybeSingle: async () => ({data: {active_identity_id: activeIdentityId}, error: null})};
  },
  switchIdentity() {const change = beginIdentityChange(userId); activeIdentityId = OTHER;finishIdentityChange(change);},
  rotateToken() {tokenVersion++;for (const callback of authListeners) callback("TOKEN_REFRESHED", session());},
  signOut() {userId = null;for (const callback of authListeners) callback("SIGNED_OUT", null);},
  changeVisibility(available) {fixture.available = available;notifyProviderControlsChanged("blocked");},
  changeTarget() {targetIdentityId = NEXT_TARGET;for (const listener of targetListeners) listener();},
};
function current(body, outcome = "current") {
  const saved = snapshots.get(`${body.p_expected_identity_id}:${body.p_target_identity_id}`) ?? {following: false, revision: null};
  const available = fixture.available && body.p_expected_identity_id !== body.p_target_identity_id;
  return {contract: "profile-following-v2", actor_user_id: body.p_expected_user_id, actor_identity_id: body.p_expected_identity_id,
    target_identity_id: body.p_target_identity_id, available, can_follow: available, is_following: available ? saved.following : false,
    revision: available ? saved.revision : null, outcome: available ? outcome : "unavailable"};
}
window.fetch = async (url, init) => {
  if (!String(url).startsWith("https://abcdefghijklmnopqrst.supabase.co/rest/v1/rpc/")) throw Error("Unexpected external request");
  const body = JSON.parse(init.body), name = String(url).split("/").at(-1);
  const entry = {name, body, bearer: new Headers(init.headers).get("authorization"), aborted: false}; fixture.requests.push(entry);
  init.signal.addEventListener("abort", () => {entry.aborted = true;}, {once: true});
  if (params.has("missing")) return json({code: "PGRST202", message: "release missing"}, 404);
  if (name === "get_my_profile_follow_v2") return json(current(body));
  if (name !== "set_my_profile_follow_v2") throw Error("Unexpected following RPC");
  const key = `${body.p_expected_identity_id}:${body.p_target_identity_id}`, before = current(body);
  if (body.p_expected_revision !== before.revision) return json(current(body, "conflict"));
  if (fixture.mode === "conflict") {
    snapshots.set(key, {following: true, revision: "77777777-7777-4777-8777-777777777777"});
    return json(current(body, "conflict"));
  }
  if (fixture.mode === "lost-unapplied") throw Error("Synthetic lost acknowledgement");
  snapshots.set(key, {following: body.p_is_following, revision: body.p_next_revision});
  const reply = current(body, "applied");
  if (fixture.mode === "lost-applied") throw Error("Synthetic lost acknowledgement");
  if (fixture.mode === "pending") await new Promise(resolve => {fixture.release = resolve;});
  return json(reply);
};
window.__profileFollowing = fixture;

function FixturePage({Button}) {
  const target = useSyncExternalStore(listener => {targetListeners.add(listener);return () => targetListeners.delete(listener);},
    () => targetIdentityId, () => targetIdentityId);
  return <main className="min-h-screen bg-stone-50 px-4 py-8"><section className="mx-auto max-w-4xl rounded-3xl border border-stone-200 bg-white p-6 sm:p-10">
    <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-start"><div><p className="text-sm font-semibold text-emerald-800">SELQIRO PROFIIL</p>
      <h1 className="mt-2 text-3xl font-semibold text-stone-950">Näidisprofiil</h1><p className="mt-2 text-stone-600">Türi linn, Eesti</p></div>
      <Button identityId={target} profileKey={target}/></div>
    <section className="mt-10 border-t border-stone-100 pt-6"><h2 className="text-xl font-semibold">Tutvustus</h2>
      <p className="mt-3 text-stone-700">See on kohalik katseprofiil jälgimise kontrollimiseks.</p></section>
  </section></main>;
}
// Eager import keeps one bundle, while letting the synthetic fetch boundary exist
// before the actual module captures fetch. No following logic is replaced.
import(/* webpackMode: "eager" */ "../../src/features/profile-following/components/ProfileFollowButton.tsx").then(({default: Button}) => {
  createRoot(document.getElementById("root")).render(<React.StrictMode><FixturePage Button={Button}/></React.StrictMode>);
  fixture.appReady = true;
});
