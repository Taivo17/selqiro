/** Isolated browser fixture: actual panel, client, session, clock and owner lease.
 * Authentication and API responses are synthetic; no provider or live account. */
import React, {createContext, useContext, useEffect, useMemo, useState} from "react";
import {createRoot} from "react-dom/client";
import {getCatalogTranslation, type MessageCatalog, type TranslationParams} from "../../lib/i18n/useTranslation";
import type {Language} from "../../lib/i18n/translations";
import type {AdLinkSafetyJob, AdLinkSafetyMode, AdLinkSafetyRead} from "../../src/entities/advertising-link-safety/model/protocol";
import type {AdReview} from "../../src/entities/advertising-review/model/protocol";
import AdvertisingLinkSafety, {AdvertisingLinkSafetySubmissionNotice} from "../../src/features/advertising-link-safety/components/AdvertisingLinkSafety";
import {createAdvertisingLinkSafetyClient} from "../../src/features/advertising-link-safety/model/client";
import {AdvertisingDraftOwnerLease, type AdvertisingDraftOwner} from "../../src/features/advertising-draft/model/ownerLease";
import ReviewStatus from "../../src/features/advertising-review/components/ReviewStatus";

const languageContext = createContext<Language>("et");
export function useFixtureTranslation<Key extends string>(catalog: MessageCatalog<Key>) {
  const language = useContext(languageContext);
  return {language, t: (key: Key, params?: TranslationParams) => getCatalogTranslation(language, catalog, key, params)};
}
const id = (number: number) => `12345678-1234-4234-8234-${String(number).padStart(12, "0")}`;
type OwnerKey = "A" | "B";
type Outcome = "empty" | "clear" | "threat" | "invalid_url" | "unavailable";
const identifiers = {A: {user: id(1), identity: id(2)}, B: {user: id(3), identity: id(4)}};
const reviewBase = {id: id(10), version: id(11), draftRevision: id(12), draftId: id(13), contentRevision: id(14),
  status: "pending", submittedAt: Date.now() - 300000, decidedAt: null, reason: null,
  linkCheck: "not_configured", publishable: false, communicationLanguage: "et", reasonBundle: null} as const;
const store: Record<string, AdLinkSafetyJob | null> = {[id(2)]: null, [id(4)]: null};
const counts = {reads: 0, checks: 0, paths: [] as string[], requests: [] as Record<string, unknown>[], checkIds: [] as string[]};
let loseCheck = false, deferRead = false, releaseRead: (() => void) | null = null, configured = true;
const response = (value: unknown) => new Response(JSON.stringify(value), {headers: {"content-type": "application/json"}});
function completed(requestId: string, outcome: Outcome, expiresInMs = 3600000): AdLinkSafetyJob | null {
  if (outcome === "empty") return null;
  const now = Date.now();
  return {id: requestId, reviewId: reviewBase.id, draftRevision: reviewBase.draftRevision,
    policyVersion: "web-risk-lookup-v1", createdAt: now, finishedAt: now,
    state: outcome === "invalid_url" || outcome === "unavailable" ? "failed" : "completed",
    retryAt: outcome === "unavailable" ? now + 60000 : null, source: "lookup",
    error: outcome === "invalid_url" ? "invalid_url" : outcome === "unavailable" ? "provider_unavailable" : null,
    result: outcome === "invalid_url" || outcome === "unavailable" ? null : {verdict: outcome === "threat" ? "threat_detected" : "no_known_threats",
      threatTypes: outcome === "threat" ? ["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE"] : [],
      checkedAt: now, expiresAt: now + (outcome === "clear" ? 3600000 : expiresInMs)}};
}
async function syntheticFetch(url: string, init: RequestInit) {
  if (!/^\/api\/v2\/advertising-link-safety\/(owner|admin)-(read|check)$/.test(url)) throw new Error("fixture_unexpected_endpoint");
  const command = JSON.parse(String(init.body)) as Record<string, string>;
  counts.paths.push(url); counts.requests.push(command);
  const lookup = url.endsWith("-check"), identity = command.expectedIdentityId;
  if (lookup) {
    counts.checks++; counts.checkIds.push(command.requestId);
    if (loseCheck) {loseCheck = false; throw new Error("synthetic_lost_reply");}
    store[identity] = completed(command.requestId, "clear");
  } else counts.reads++;
  const value: AdLinkSafetyRead = {reviewId: command.reviewId, reviewVersion: command.expectedVersion,
    draftRevision: reviewBase.draftRevision, check: store[identity] ?? null, configured,
    scope: "submitted_url_only", publishable: false};
  if (!lookup && deferRead) {
    deferRead = false; await new Promise<void>(resolve => {releaseRead = resolve;});
  }
  return response(value);
}
declare global {
  interface Window {
    __linkSafetyFixture: {
      language: (language: Language) => void; mode: (mode: AdLinkSafetyMode) => void;
      login: (key: OwnerKey) => void; logout: () => void;
      approve: () => void; seed: (outcome: Outcome, expiresInMs?: number) => void;
      loseNextCheck: () => void; deferNextRead: () => void; releaseRead: () => void;
      configured: (value: boolean) => void; stats: () => typeof counts;
    };
  }
}

function Fixture() {
  const [language, setLanguage] = useState<Language>("et"), [mode, setMode] = useState<AdLinkSafetyMode>("owner");
  const [lease] = useState(() => new AdvertisingDraftOwnerLease());
  const [owner, setOwner] = useState<AdvertisingDraftOwner | null>(null), [review, setReview] = useState<AdReview>(reviewBase);
  const client = useMemo(() => createAdvertisingLinkSafetyClient(mode, syntheticFetch), [mode]);
  useEffect(() => {
    let active: AbortController | null = null, current: OwnerKey = "A";
    const login = (key: OwnerKey) => {
      active?.abort(); lease.revoke(); active = new AbortController(); current = key;
      setOwner(lease.bind({expectedUserId: identifiers[key].user, expectedIdentityId: identifiers[key].identity,
        accessToken: "synthetic-browser-actor-not-authorization", generation: 1, signal: active.signal}));
    };
    const logout = () => {active?.abort(); lease.revoke(); setOwner(null);};
    window.__linkSafetyFixture = {language: setLanguage, mode: setMode, login, logout,
      approve: () => setReview({...reviewBase, status: "approved", version: id(15), decidedAt: Date.now()}),
      seed: (outcome, expiresInMs) => {store[identifiers[current].identity] = completed(crypto.randomUUID(), outcome, expiresInMs);},
      loseNextCheck: () => {loseCheck = true; store[identifiers[current].identity] = null;},
      deferNextRead: () => {deferRead = true;}, releaseRead: () => {releaseRead?.(); releaseRead = null;},
      configured: value => {configured = value;}, stats: () => JSON.parse(JSON.stringify(counts)),
    };
    login("A"); return logout;
  }, [lease]);
  return <languageContext.Provider value={language}>
    <div style={{background: "#f7f8f7", minHeight: "100vh"}}>
      <header style={{background: "white", borderBottom: "1px solid #e8e8e8", padding: "20px 24px"}}>
        <div style={{maxWidth: 1200, margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16}}>
          <strong style={{fontSize: 26, letterSpacing: -1}}>Selqiro</strong>
          <span style={{fontSize: 13, color: "#737373"}}>Arenduseelvaade</span>
        </div>
      </header>
      <main data-fixture-owner={owner?.identityId ?? "logged-out"} data-fixture-mode={mode}
        className="mx-auto min-w-0 max-w-5xl space-y-5 px-4 py-8 sm:px-6 sm:py-10">
        <h1 className="text-3xl font-black tracking-tight">{language === "et" ? "Reklaami ülevaatus" : "Advertisement review"}</h1>
        {owner ? <>
          <section className="min-w-0 rounded-2xl border border-neutral-200 bg-white p-5"><ReviewStatus review={review} /></section>
          <AdvertisingLinkSafety key={`${owner.key}:${owner.generation}:${mode}`} owner={owner} lease={lease} review={review} ready client={client} />
          <section className="min-w-0 rounded-2xl border border-neutral-200 bg-white p-5"><AdvertisingLinkSafetySubmissionNotice /></section>
        </> : <p role="status">{language === "et" ? "Välja logitud" : "Signed out"}</p>}
      </main>
    </div>
  </languageContext.Provider>;
}
createRoot(document.getElementById("root")!).render(<Fixture />);
