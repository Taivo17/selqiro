/** Actual editor and shared review preview with isolated synthetic account storage. */
import React, {useEffect, useState} from "react";
import {createRoot} from "react-dom/client";
import {getCatalogTranslation, type MessageCatalog, type TranslationParams} from "../../lib/i18n/useTranslation";
import AdvertisingDraftEditor from "../../src/features/advertising-draft/components/AdvertisingDraftEditor";
import AdvertisingPreview from "../../src/features/advertising-draft/components/AdvertisingPreview";
import {parseAdvertisingDraftFields} from "../../src/features/advertising-draft/model/creative";
import {AdvertisingDraftOwnerLease, type AdvertisingDraftOwner} from "../../src/features/advertising-draft/model/ownerLease";
import {createEditableDraftStore, type EditableDraftRecord, type EditableDraftStore} from "../../src/shared/drafts/editableDraftStore";

export function useFixtureTranslation<Key extends string>(catalog: MessageCatalog<Key>) {
  return {language: "et" as const, t: (key: Key, params?: TranslationParams) => getCatalogTranslation("et", catalog, key, params)};
}
const stores = new Map<string, EditableDraftStore>();
const calls = {reads: 0, writes: 0};
export function createFixtureStore(owner: AdvertisingDraftOwner, lease: AdvertisingDraftOwnerLease): EditableDraftStore {
  const underlying = createEditableDraftStore(owner, {namespace: "advertising-create",
    canAct: () => lease.current(owner) && !!lease.getActor(),
    factory: {open: (name: string, version?: number) => indexedDB.open("synthetic-card-fit-" + name, version)} as IDBFactory});
  const store = {read: async () => {calls.reads++; return underlying.read();},
    compareAndWrite: async (...args: Parameters<EditableDraftStore["compareAndWrite"]>) => {
      calls.writes++; return underlying.compareAndWrite(...args);
    }};
  stores.set(owner.identityId, store);
  return store;
}
/** Review transport is outside this focused browser fixture. */
export function FixtureReviewBoundary() {return null;}
type OwnerKey = "A" | "B";
const userId = "10000000-0000-4000-8000-000000000001";
const identities = {A: "20000000-0000-4000-8000-000000000001", B: "20000000-0000-4000-8000-000000000002"};
declare global {interface Window {__cardFitFixture: {
  switchOwner: (key: OwnerKey) => void; owner: OwnerKey;
  saved: () => Promise<EditableDraftRecord | null>;
  mirror: (phoneUnavailable?: boolean) => Promise<void>;
  closeMirror: () => void;
  stats: () => typeof calls;
};}}

function SavedReview({record, phoneUnavailable}: {record: EditableDraftRecord; phoneUnavailable: boolean}) {
  const [images, setImages] = useState<{main: string; mobile?: string | null} | null>(null);
  useEffect(() => {
    const main = record.draft?.photos[0], phone = record.draft?.photos[1];
    if (!main) return;
    const mainUrl = URL.createObjectURL(main.bytes), phoneUrl = phone && !phoneUnavailable ? URL.createObjectURL(phone.bytes) : null;
    setImages({main: mainUrl, ...(phone ? {mobile: phoneUrl} : {})});
    return () => {URL.revokeObjectURL(mainUrl); if (phoneUrl) URL.revokeObjectURL(phoneUrl);};
  }, [record, phoneUnavailable]);
  const fields = record.draft && parseAdvertisingDraftFields(record.draft.fields);
  return <section data-testid="saved-review" className="min-w-0 border-t border-neutral-200 pt-6">
    <h2 className="mb-4 text-xl font-black">Salvestatud versiooni ühine eelvaade</h2>
    {fields && images ? <AdvertisingPreview fields={fields} imageUrl={images.main} mobileImageUrl={images.mobile} /> : null}
  </section>;
}

function Fixture() {
  const [lease] = useState(() => new AdvertisingDraftOwnerLease());
  const [owner, setOwner] = useState<AdvertisingDraftOwner | null>(null);
  const [mirror, setMirror] = useState<{record: EditableDraftRecord; phoneUnavailable: boolean} | null>(null);
  useEffect(() => {
    let active: AbortController | null = null, generation = 0;
    const switchOwner = (key: OwnerKey) => {
      active?.abort(); lease.revoke(); active = new AbortController(); setMirror(null);
      setOwner(lease.bind({expectedUserId: userId, expectedIdentityId: identities[key],
        accessToken: "synthetic-browser-context-not-authorization", generation: ++generation, signal: active.signal}));
      window.__cardFitFixture.owner = key;
    };
    const read = async () => stores.get(identities[window.__cardFitFixture.owner])?.read() ?? null;
    window.__cardFitFixture = {switchOwner, owner: "A", saved: read,
      mirror: async (phoneUnavailable = false) => {const record = await read(); if (record?.draft) setMirror({record, phoneUnavailable});},
      closeMirror: () => setMirror(null), stats: () => ({...calls})};
    switchOwner("A");
    return () => {active?.abort(); lease.revoke();};
  }, [lease]);
  return <div style={{background: "#f7f8f7", minHeight: "100vh"}}>
    <header style={{background: "white", borderBottom: "1px solid #e8e8e8", padding: "18px 20px"}}>
      <div style={{maxWidth: 1320, margin: "0 auto", display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 12}}>
        <strong style={{fontSize: 26, letterSpacing: -1}}>Selqiro</strong>
        <span style={{fontSize: 14, color: "#737373"}}>Pildi sobitamise arenduseelvaade</span>
      </div>
    </header>
    <main className="mx-auto min-w-0 max-w-[1368px] space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <section data-testid="owner" data-fixture-owner={owner?.identityId} className="min-w-0">
        <h1 className="mb-6 text-3xl font-black">Valmista reklaam ette</h1>
        {owner ? <AdvertisingDraftEditor key={`${owner.key}:${owner.generation}`} owner={owner} lease={lease} ready /> : null}
      </section>
      {mirror ? <SavedReview key={`${mirror.record.revision}:${mirror.phoneUnavailable}`} {...mirror} /> : null}
    </main>
  </div>;
}
createRoot(document.getElementById("root")!).render(<Fixture />);
