/** Actual administrator page, private transport, sessions and image hook.
 * Only authentication, translation context, navigation and API are synthetic. */
import React, {createContext, useContext, useEffect, useState} from "react";
import {createRoot} from "react-dom/client";
import {getCatalogTranslation, type MessageCatalog, type TranslationParams} from "../../lib/i18n/useTranslation";
import type {AdDraftPhoto} from "../../src/entities/advertising-draft/model/protocol";
import type {AdReviewDetail} from "../../src/entities/advertising-review/model/protocol";
import {AdvertisingDraftOwnerLease, type AdvertisingDraftOwner} from "../../src/features/advertising-draft/model/ownerLease";
import AdvertisingAdminPage from "../../src/features/advertising-review/components/AdvertisingAdminPage";

type Role = "main" | "mobile";
type Mode = "success" | "conflict" | "refused" | "unavailable" | "defer";
type Media = Readonly<{base64: string; byteLength: number; width: number; height: number; sha256: string}>;
type Options = Readonly<{main?: Mode; mobile?: Mode; helper?: Mode; decision?: "success" | "defer" | "lost"}>;
type OwnerContext = Readonly<{owner: AdvertisingDraftOwner | null; lease: AdvertisingDraftOwnerLease;
  ready: boolean; anonymous: boolean; error: null; refresh: () => void}>;
const ownerContext = createContext<OwnerContext | null>(null);
export const useFixtureOwner = () => useContext(ownerContext)!;
export function useFixtureTranslation<Key extends string>(catalog: MessageCatalog<Key>) {
  return {language: "en" as const, t: (key: Key, params?: TranslationParams) => getCatalogTranslation("en", catalog, key, params)};
}
const id = (number: number) => `12345678-1234-4234-8234-${String(number).padStart(12, "0")}`;
const userId = id(1), identityId = id(2), fit = {mode: "contain", focus_x: 500, focus_y: 500, zoom: 1000};
const mainId = id(31), mobileId = id(32);
const response = (value: unknown, status = 200) => new Response(JSON.stringify(value), {status, headers: {"content-type": "application/json"}});
const rejected = (mode: Mode) => response({error: mode}, mode === "conflict" ? 409 : mode === "refused" ? 403 : 503);
let serial = 0, currentDetail: AdReviewDetail, options: Options = {}, visibility: DocumentVisibilityState = "visible";
let photoModes: Record<Role, Mode> = {main: "success", mobile: "success"};
const deferredPhotos: Partial<Record<Role, (mode?: Mode) => void>> = {};
let deferredHelper: ((mode?: Mode) => void) | null = null, deferredDecision: (() => void) | null = null;
const liveUrls = new Set<string>(); let createdUrls = 0, revokedUrls = 0;
const createUrl = URL.createObjectURL.bind(URL), revokeUrl = URL.revokeObjectURL.bind(URL);
URL.createObjectURL = blob => {const url = createUrl(blob); createdUrls++; liveUrls.add(url); return url;};
URL.revokeObjectURL = url => {revokedUrls++; liveUrls.delete(url); revokeUrl(url);};
Object.defineProperty(document, "visibilityState", {configurable: true, get: () => visibility});
const photoRequests: {role: Role; reviewId: string; version: string; photoId: string; signal: AbortSignal | null}[] = [];
const requests: {path: string; body: Record<string, string>}[] = [];
const counts = {list: 0, detail: 0, decide: 0, ai: 0, link: 0};
function descriptor(role: Role): AdDraftPhoto {
  const media = window.__reviewHardeningMedia[role];
  return {id: role === "main" ? mainId : mobileId, name: `${role}.webp`, type: "image/webp", lastModified: 0,
    byteLength: media.byteLength, width: media.width, height: media.height, sha256: media.sha256};
}
function freshDetail(): AdReviewDetail {
  serial++;
  const reviewId = id(100 + serial), revision = id(200 + serial), contentRevision = id(300 + serial), draftId = id(400);
  const fields = JSON.stringify({version: 3, fields: {advertiserName: "Synthetic shop", headline: `Saved advertisement ${serial}`,
    description: "Synthetic private review content.", destinationUrl: "https://example.com/fixture", countryCode: "EE", surface: "services",
    scope: "country", centerId: "", radiusKm: "25"}, presentation: {format: "banner", desktop: fit, mobile: fit}});
  return {identityId, review: {id: reviewId, version: reviewId, draftRevision: revision, draftId, contentRevision,
    status: "pending", submittedAt: Date.now() - 1000, decidedAt: null, reason: null, communicationLanguage: "en",
    reasonBundle: null, linkCheck: "not_configured", publishable: false},
  record: {revision, savedAt: Date.now() - 2000, draft: {draftId, contentRevision, fields,
    photo: descriptor("main"), mobilePhoto: descriptor("mobile")}}};
}
const imageResponse = (role: Role) => {
  const bytes = Uint8Array.from(atob(window.__reviewHardeningMedia[role].base64), char => char.charCodeAt(0));
  return new Response(bytes, {headers: {"content-type": "image/webp"}});
};
async function syntheticFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const path = String(input), body = JSON.parse(String(init.body)) as Record<string, string>;
  if (!path.startsWith("/api/v2/advertising-")) throw new Error("fixture_unexpected_endpoint");
  requests.push({path, body});
  if (path === "/api/v2/advertising-review/admin-list") {
    counts.list++;
    return response({items: currentDetail.review.status === "pending" ? [{review: currentDetail.review, identityId,
      advertiserName: "Synthetic shop", countryCode: "EE", surface: "services", scope: "country"}] : [], nextCursor: null});
  }
  if (path === "/api/v2/advertising-review/admin-detail") {counts.detail++; return response(currentDetail);}
  if (path === "/api/v2/advertising-review/admin-photo") {
    const role: Role = body.photoId === mainId ? "main" : "mobile", mode = photoModes[role];
    photoRequests.push({role, reviewId: body.reviewId, version: body.expectedVersion, photoId: body.photoId, signal: init.signal ?? null});
    if (mode === "defer") return new Promise(resolve => {deferredPhotos[role] = (result = "success") => {
      delete deferredPhotos[role]; resolve(result === "success" ? imageResponse(role) : rejected(result));
    };});
    return mode === "success" ? imageResponse(role) : rejected(mode);
  }
  if (path === "/api/v2/advertising-review/admin-decide") {
    counts.decide++;
    currentDetail = {...currentDetail, review: {...currentDetail.review, version: body.requestId,
      status: body.decision as "approved" | "needs_changes", reason: body.reason || null, reasonBundle: null, decidedAt: Date.now()}};
    const result = response({outcome: "applied", review: currentDetail.review});
    if (options.decision === "defer" || options.decision === "lost") return new Promise((resolve, reject) => {
      deferredDecision = () => {deferredDecision = null;
        if (options.decision === "lost") reject(new Error("synthetic_lost_decision_reply")); else resolve(result);
      };
    });
    return result;
  }
  if (path === "/api/v2/advertising-review-ai/read") {
    counts.ai++;
    const result = () => response({configured: false, reviewId: body.reviewId, reviewVersion: body.expectedVersion, analysis: null, composition: null});
    if (options.helper === "defer") return new Promise(resolve => {deferredHelper = (mode = "success") => {
      deferredHelper = null; resolve(mode === "success" ? result() : rejected(mode));
    };});
    return options.helper && options.helper !== "success" ? rejected(options.helper) : result();
  }
  if (path === "/api/v2/advertising-link-safety/admin-read") {
    counts.link++;
    return response({configured: false, reviewId: body.reviewId, reviewVersion: body.expectedVersion,
      draftRevision: currentDetail.review.draftRevision, check: null, scope: "submitted_url_only", publishable: false});
  }
  throw new Error("fixture_unexpected_endpoint");
}
window.fetch = syntheticFetch;
function stats() {
  return {...counts, photoRequests: photoRequests.map(({signal, ...request}) => ({...request, aborted: !!signal?.aborted})),
    liveUrls: liveUrls.size, createdUrls, revokedUrls, requests: [...requests], reviewId: currentDetail.review.id,
    version: currentDetail.review.version};
}
declare global {
  interface Window {
    __reviewHardeningMedia: Record<Role, Media>;
    __reviewHardeningFixture: {
      reset: (next?: Options) => void; stats: typeof stats; fresh: () => void; stale: () => void;
      photoMode: (role: Role, mode: Mode) => void; releasePhoto: (role: Role, mode?: Mode) => void;
      releaseHelper: (mode?: Mode) => void; releaseDecision: () => void;
      visibility: (value: DocumentVisibilityState) => void; ready: (value: boolean) => void;
      suspend: () => void; revalidate: () => void; logout: () => void;
    };
  }
}
function Fixture() {
  const [lease] = useState(() => new AdvertisingDraftOwnerLease());
  const [owner, setOwner] = useState<AdvertisingDraftOwner | null>(null), [ready, setReady] = useState(false);
  const [generation, setGeneration] = useState(0), [anonymous, setAnonymous] = useState(false);
  useEffect(() => {
    let active = new AbortController();
    const revalidate = () => {
      active.abort(); active = new AbortController();
      setOwner(lease.bind({expectedUserId: userId, expectedIdentityId: identityId,
        accessToken: "synthetic-browser-actor-not-authorization", generation: 1, signal: active.signal}));
      setAnonymous(false); setReady(true);
    };
    const suspend = () => {active.abort(); lease.suspend(); setReady(false);};
    const logout = () => {active.abort(); lease.revoke(); setOwner(null); setAnonymous(true); setReady(false);};
    const reset = (next: Options = {}) => {
      active.abort(); lease.revoke();
      for (const role of ["main", "mobile"] as const) deferredPhotos[role]?.();
      deferredHelper?.(); deferredDecision?.();
      options = next; photoModes = {main: next.main ?? "success", mobile: next.mobile ?? "success"};
      currentDetail = freshDetail(); visibility = "visible";
      for (const key of Object.keys(counts) as (keyof typeof counts)[]) counts[key] = 0;
      photoRequests.length = 0; requests.length = 0; createdUrls = 0; revokedUrls = 0;
      setGeneration(value => value + 1); revalidate();
    };
    window.__reviewHardeningFixture = {reset, stats, fresh: () => {currentDetail = freshDetail();},
      stale: () => {currentDetail = {...currentDetail, review: {...currentDetail.review, status: "stale"}, record: null};},
      photoMode: (role, mode) => {photoModes[role] = mode;},
      releasePhoto: (role, mode) => deferredPhotos[role]?.(mode),
      releaseHelper: mode => deferredHelper?.(mode), releaseDecision: () => deferredDecision?.(),
      visibility: value => {visibility = value; document.dispatchEvent(new Event("visibilitychange"));},
      ready: setReady, suspend, revalidate, logout};
    reset(); return logout;
  }, [lease]);
  return <ownerContext.Provider value={{owner, lease, ready, anonymous, error: null, refresh: () => {}}}>
    <main className="mx-auto min-w-0 max-w-5xl space-y-5 px-4 py-8" data-fixture-ready={ready}>
      <AdvertisingAdminPage key={generation} />
    </main>
  </ownerContext.Provider>;
}
createRoot(document.getElementById("root")!).render(<Fixture />);
