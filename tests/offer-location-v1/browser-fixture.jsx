// Actual listing draft/identity/publication hooks, action, session, clients and
// shared location picker. Only Auth, policies and HTTP responses are synthetic.
import React, {useEffect, useState, useSyncExternalStore} from "react";
import {createRoot} from "react-dom/client";
import {ListingCreateDrafts} from "../../src/features/listing-create/model/listingCreateDrafts.ts";
import {useListingCreateDraft} from "../../src/features/listing-create/model/useListingCreateDraft.ts";
import {useOrdinaryPublication} from "../../src/features/listing-create/model/useOrdinaryPublication.ts";
import {useOrdinaryListingLocation} from "../../src/features/listing-create/model/useOrdinaryListingLocation.ts";
import OrdinaryPublicationAction from "../../src/features/listing-create/components/OrdinaryPublicationAction.tsx";
import OrdinaryListingLocationFields from "../../src/features/listing-create/components/OrdinaryListingLocationFields.tsx";
import {restoredOfferLocationDraft} from "../../src/entities/location/model/offerLocation.ts";
import {beginIdentityChange, finishIdentityChange} from "../../src/features/v2-shell/model/identityEvents.ts";

export const U = "71000000-0000-4000-8000-000000000001", A = "72000000-0000-4000-8000-000000000001";
export const B = "72000000-0000-4000-8000-000000000002";
const ATTEMPT = "73000000-0000-4000-8000-000000000001", REQUEST = "74000000-0000-4000-8000-000000000001";
const STAMP = "2026-11-30T12:00:00.000000Z", future = "2027-01-01T12:00:00.000000Z";
const params = new URLSearchParams(location.search), listeners = new Set(), pending = new Map();
const delay = ms => new Promise(resolve => setTimeout(resolve, ms)), copy = value => structuredClone(value);
let actor = Object.freeze({userId: U, identityId: A}), version = 0, mounted = true;
const emit = () => {++version; for (const listener of listeners) listener();};
export const places = {
  Paide: {country_code: "EE", country_name: "Eesti", place_name: "Paide", region_name: "Järvamaa", latitude: 58.886, longitude: 25.557,
    precision: "locality", source: "geoapify", source_id: "synthetic-paide", source_kind: "city"},
  Tartu: {country_code: "EE", country_name: "Eesti", place_name: "Tartu", region_name: "Tartumaa", latitude: 58.378, longitude: 26.729,
    precision: "locality", source: "geoapify", source_id: "synthetic-tartu", source_kind: "city"},
  Helsinki: {country_code: "FI", country_name: "Soome", place_name: "Helsinki", region_name: "Uusimaa", latitude: 60.17, longitude: 24.94,
    precision: "locality", source: "geoapify", source_id: "synthetic-helsinki", source_kind: "city"},
};
const suggestion = name => ({location: copy(places[name]), proof: `synthetic.offer.${name}`, expires_at: Math.floor(Date.now() / 1000) + 1800});
const defaults = new Map([[A, "Paide"], [B, "Helsinki"]]), waiting = [];
const journalKey = identity => `selqiro:v2:publication:1:${U}:${identity}`;
for (const identity of [A, B]) localStorage.removeItem(journalKey(identity));
function input(name) {return {basics: {title: "Näidiskuulutus", description: "Asukoha kasutustee kontroll", condition: "used"},
  price: {kind: "free", amount: null, currency: null}, category_path: ["electronics", "computers"],
  location: {country: places[name].country_name, city: name, latitude: null, longitude: null},
  attributes: {manufacturer: "", part_number: "", oem_number: "", vehicle_brand: "", vehicle_model: "", vehicle_year: "", engine: ""}, details: {}, language: "et"};}
function snapshot(key, identity, listing) {return {schema_version: 1, attempt_id: ATTEMPT, request_key: key,
  actor_user_id: U, identity_id: identity, state: "open", created_at: STAMP, expires_at: future,
  payload: {version: 1, ...copy(listing)}, slots: []};}
function receipt(value) {return {schema_version: 1, attempt_id: value.attempt_id, request_key: value.request_key,
  actor_user_id: U, identity_id: value.identity_id, listing_id: "5001", state: "published", published_at: STAMP,
  content_deleted: false, files_remaining: 0};}
if (params.has("pending")) {
  pending.set(REQUEST, {snapshot: snapshot(REQUEST, A, input("Tartu")), published: false});
  localStorage.setItem(journalKey(A), JSON.stringify({version: 1, requestKey: REQUEST, dispatched: []}));
}
export const fixture = {language: "et", requests: [], policyReads: 0, actorReads: 0, slowInitial: params.has("slow"),
  slowEE: false, failInitial: params.has("no-default"), initialError: params.get("context"), current: null,
  get actor() {return actor;},
  async readActor() {fixture.actorReads++; await delay(15); return actor;},
  switchActor(identity) {const lease = beginIdentityChange(U); actor = Object.freeze({userId: U, identityId: identity}); finishIdentityChange(lease);},
  releaseInitial() {while (waiting.length) waiting.shift()();},
  setDefault(identity, name) {defaults.set(identity, name);},
  revisit() {mounted = !mounted; emit();},
  snapshot() {return copy(fixture.current);},
  auth: {async getSession() {return {data: {session: {access_token: "synthetic.offer.user", user: {id: U}}}, error: null};},
    onAuthStateChange() {return {data: {subscription: {unsubscribe() {}}}};}},
  async rpc(name) {
    if (name !== "get_my_required_publication_policy_status_v1") throw Error("Unexpected fixture RPC " + name);
    fixture.policyReads++; return {data: [{policy_document_id: "81000000-0000-4000-8000-000000000001", policy_key: "marketplace-general",
      policy_version: "synthetic-v1", country_code: null, locale: "et-EE", title: "Näidistingimused", summary: "Sünteetiline kontroll",
      body_text: "Selle kontrolli tingimused on juba vastu võetud.", content_hash: "a".repeat(64), accepted: true}], error: null};
  },
};
const json = (body, status = 200) => new Response(JSON.stringify(body), {status, headers: {"content-type": "application/json"}});
window.fetch = async (url, init) => {
  if (init.signal?.aborted) throw new DOMException("Aborted before dispatch", "AbortError");
  const path = new URL(url, window.location.origin).pathname, body = JSON.parse(init.body);
  if (!path.startsWith("/api/v2/offer-location/") && !path.startsWith("/api/v2/publication/"))
    throw Error("Unexpected request blocked by fixture");
  const request = {path, body: copy(body), aborted: false}; fixture.requests.push(request);
  if (path.endsWith("/initial")) {
    const selection = suggestion(defaults.get(body.identity_id));
    if (fixture.slowInitial) await new Promise(resolve => waiting.push(resolve)); else await delay(25);
    request.aborted = !!init.signal.aborted;
    return fixture.initialError ? json({error: fixture.initialError}, 403)
      : fixture.failInitial ? json({error: "unavailable"}, 503) : json({selection});
  }
  if (path.endsWith("/suggest")) {
    // Deliberately ignore abort at this synthetic boundary; real client/session
    // must still drop late results after country or identity changes.
    await delay(fixture.slowEE && body.country_code === "EE" ? 900 : 30);
    request.aborted = !!init.signal.aborted;
    const matches = Object.keys(places).filter(name => places[name].country_code === body.country_code
      && name.toLowerCase().includes(body.query.toLowerCase()));
    return json({suggestions: matches.map(suggestion)});
  }
  const action = path.split("/").pop();
  if (action === "prepare-with-location" || action === "prepare") {
    const value = snapshot(body.requestKey, body.expectedIdentityId, body.listing);
    pending.set(body.requestKey, {snapshot: value, published: false}); return json(value);
  }
  const state = pending.get(body.requestKey);
  if (!state) return json({snapshot: null, receipt: null, intent_closed: false});
  if (action === "status") return json({snapshot: {...state.snapshot, ...(state.published ? {state: "published", payload: null} : {})},
    receipt: state.published ? receipt(state.snapshot) : null, intent_closed: false});
  if (action === "publish") {state.published = true; return json(receipt(state.snapshot));}
  throw Error("Unexpected fixture action " + action);
};
const unusedHorse = async () => {throw Error("Horse flow is not exercised by this ordinary listing fixture");};
const horseApi = {actor: async () => actor, create: unusedHorse, update: unusedHorse};
const seeded = new Set();
function seed(entry) {
  if (seeded.has(entry)) return; seeded.add(entry);
  entry.change(0, "title", field => ({...field, value: "Näidiskuulutus"}));
  entry.change(0, "description", field => ({...field, value: "Asukoha kasutustee kontroll"}));
  entry.change(0, "ordinaryFields", fields => ({...fields, categoryPath: ["electronics", "computers"], condition: "used", priceKind: "free"}));
  if (params.has("restored") && entry.actor.identityId === A)
    entry.changeOrdinaryLocation(0, restoredOfferLocationDraft(places.Tartu));
}
function Form({entry, publication}) {
  const [submitting, setSubmitting] = useState(false);
  const editable = () => publication.canAct(entry.actor) && publication.view.phase === "editing" && !submitting;
  const draft = useListingCreateDraft(entry, editable);
  useOrdinaryListingLocation(entry, publication, true);
  useEffect(() => {fixture.current = {actor: entry.actor, draft: entry.getSnapshot(), phase: publication.view.phase,
    contextReady: publication.contextReady};});
  return <div className="space-y-6">
    <h1 className="text-2xl font-bold">Kuulutuse asukoht</h1>
    <p data-testid="identity">{entry.actor.identityId === A ? "Profiil A" : "Profiil B"}</p>
    <section className="rounded-2xl border border-neutral-200 bg-white p-5">
      <OrdinaryListingLocationFields value={draft.ordinaryFields} onChange={draft.setOrdinaryFields}
        location={{actor: entry.actor, draft: draft.ordinaryLocation, disabled: !editable(), onChange: draft.setOrdinaryLocation}}/>
    </section>
    <OrdinaryPublicationAction controller={publication} fields={draft.ordinaryFields} location={draft.ordinaryLocation}
      title={draft.title.value} description={draft.description.value} files={draft.files} onSubmittingChange={setSubmitting}
      onCaptureSubmission={() => entry.captureSubmission()} onNew={request => entry.finishOrdinary(request)}/>
  </div>;
}
function App() {
  useSyncExternalStore(listener => {listeners.add(listener); return () => listeners.delete(listener);}, () => version, () => version);
  const [drafts] = useState(() => new ListingCreateDrafts(U, horseApi));
  const publication = useOrdinaryPublication(U, {suspend: drafts.suspend});
  if (!publication.actor || !publication.ownsForm(publication.actor)) return <section>
    <p role="status">{publication.contextError ? "Aktiivne profiil tuleb uuesti kontrollida." : "Profiili kontrollimine…"}</p>
    {publication.contextError ? <button type="button" onClick={publication.retryContext}>Kontrolli aktiivset profiili</button> : null}
  </section>;
  const entry = drafts.forActor(publication.actor); seed(entry);
  return mounted ? <Form key={entry.actor.identityId} entry={entry} publication={publication}/> : <p>Vorm on ajutiselt suletud.</p>;
}
window.__offerLocation = fixture;
createRoot(document.getElementById("root")).render(<React.StrictMode><main className="mx-auto min-h-screen max-w-3xl space-y-6 bg-neutral-50 px-4 py-6"><App/></main></React.StrictMode>);
