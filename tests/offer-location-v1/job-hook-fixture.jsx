// Actual JOB hook (and one real editor form case) under React StrictMode.
// Only owner/session context and the initial-location transport are synthetic.
import React, {useEffect, useState} from "react";
import {createRoot} from "react-dom/client";
import {useJobOfferLocation} from "../../src/features/jobs/model/useJobOfferLocation.ts";
import JobEditorForm from "../../src/features/jobs/components/JobEditorForm.tsx";
import {clearOfferLocation, OfferLocationError, selectOfferLocation} from "../../src/entities/location/model/offerLocation.ts";

const params = new URLSearchParams(location.search), actor = {userId: "11111111-1111-4111-8111-111111111111", identityId: "22222222-2222-4222-8222-222222222222"};
const point = name => ({country_code: "EE", country_name: "Eesti", place_name: name, region_name: "",
  latitude: name === "Paide" ? 58.885 : 58.378, longitude: name === "Paide" ? 25.558 : 26.729,
  precision: "locality", source: "geoapify", source_id: `synthetic-${name}`, source_kind: "city"});
const suggestion = name => ({location: point(name), proof: `synthetic.${name}.proof`, expires_at: 2000000000});
const content = {title: "Näidisülesanne", description: "Sünteetiline asukohakontroll", category: "engineering", countryCode: "EE", city: "Tartu", locationLabel: null,
  workplaceType: "on_site", employmentType: null, workingTime: null, salaryMin: null, salaryMax: null, salaryCurrency: null, salaryPeriod: null};
const owner = {schema_version: 1, actor_user_id: actor.userId, identity_id: actor.identityId, job_id: "33333333-3333-4333-8333-333333333333",
  edit_revision: "1", status: "draft", content};
const pending = {operation: "save", input: {content, location: {action: "select", selection: suggestion("Tartu")}}};
let view = {phase: "editing", job: params.has("owner") ? owner : null, location: params.has("owner") ? point("Tartu") : null,
  pending: params.has("pending") ? pending : null, message: null, completion: 0};
const session = {getActor: () => actor, canPrefillLocation: () => !view.job && !view.pending,
  reload: async () => {}, submit: async () => {throw Error("Unexpected write in hook fixture");}};
export const fixture = {requests: [], snapshot: null, hook: null, rechecks: 0, setEnabled: null, rerender: null,
  point, suggestion,
  readDefault(readActor, kind, signal) {
    return new Promise((resolve, reject) => {
      const request = {actor: readActor, kind, signal, resolve, reject}; fixture.requests.push(request);
      if (params.has("form")) queueMicrotask(() => reject(new OfferLocationError("forbidden")));
    });
  },
  resolve(name = "Paide") {for (const request of fixture.requests) if (!request.done) {request.done = true; request.resolve(suggestion(name));}},
  reject(kind) {for (const request of fixture.requests) if (!request.done) {request.done = true; request.reject(new OfferLocationError(kind));}},
  manual(name) {fixture.hook.change(selectOfferLocation(fixture.hook.draft, suggestion(name)));},
  clear() {fixture.hook.change(clearOfferLocation(fixture.hook.draft));},
  complete(name) {view = {...view, job: owner, location: point(name), completion: view.completion + 1}; fixture.rerender();},
};
function App() {
  const [enabled, setEnabled] = useState(true), [, tick] = useState(0);
  fixture.setEnabled = setEnabled; fixture.rerender = () => tick(n => n + 1);
  const recheck = () => {fixture.rechecks++; setEnabled(false);};
  return params.has("form") ? <JobEditorForm session={session} view={view} enabled={enabled}
    policies={[{documentId: "44444444-4444-4444-8444-444444444444", version: "1", contentHash: "a".repeat(64), title: "Näidistingimused", body: "Sünteetiline kontroll"}]}
    reloadPolicies={recheck} defaultTask/> : <Probe enabled={enabled}/>;
}
function Probe({enabled}) {
  const hook = useJobOfferLocation(session, view, enabled); fixture.hook = hook;
  useEffect(() => {fixture.snapshot = {draft: hook.draft, defaultError: hook.defaultError, contextError: hook.contextError, enabled};});
  return <p>{hook.draft.placeQuery || "Asukoht puudub"}</p>;
}
window.__jobLocationHook = fixture;
createRoot(document.getElementById("root")).render(<React.StrictMode><App/></React.StrictMode>);
