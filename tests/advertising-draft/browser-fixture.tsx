/** Isolated browser fixture. No portal account, provider, API or production writes. */
import React, { createContext, useContext, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { getCatalogTranslation, type MessageCatalog, type TranslationParams } from "../../lib/i18n/useTranslation";
import type { Language } from "../../lib/i18n/translations";
import AdvertisingDraftEditor from "../../src/features/advertising-draft/components/AdvertisingDraftEditor";
import { AdvertisingDraftOwnerLease, type AdvertisingDraftOwner } from "../../src/features/advertising-draft/model/ownerLease";
import { advertisingDraftMessages } from "../../src/features/advertising-draft/model/messages";

const languageContext = createContext<Language>("et");
export function useFixtureTranslation<Key extends string>(catalog: MessageCatalog<Key>) {
  const language = useContext(languageContext);
  return { language, t: (key: Key, params?: TranslationParams) => getCatalogTranslation(language, catalog, key, params) };
}

type OwnerKey = "A" | "B" | "C";
declare global {
  interface Window {
    __advertisingFixture: {
      switchOwner: (key: OwnerKey) => void;
      language: (language: Language) => void;
      owner: OwnerKey;
    };
  }
}
const users = { A: "10000000-0000-4000-8000-000000000001", B: "10000000-0000-4000-8000-000000000001", C: "10000000-0000-4000-8000-000000000002" };
const identities = { A: "20000000-0000-4000-8000-000000000001", B: "20000000-0000-4000-8000-000000000002", C: "20000000-0000-4000-8000-000000000003" };

function Editor() {
  const [language, setLanguage] = useState<Language>("et");
  const [lease] = useState(() => new AdvertisingDraftOwnerLease());
  const [owner, setOwner] = useState<AdvertisingDraftOwner | null>(null);
  const t = (key: keyof typeof advertisingDraftMessages.en) => getCatalogTranslation(language, advertisingDraftMessages, key);
  useEffect(() => {
    let active: AbortController | null = null;
    const switchOwner = (key: OwnerKey) => {
      active?.abort(); lease.revoke(); active = new AbortController();
      const next = lease.bind({expectedUserId: users[key], expectedIdentityId: identities[key],
        accessToken: "synthetic-browser-context-not-authorization", generation: 1, signal: active.signal});
      setOwner(next); window.__advertisingFixture.owner = key;
    };
    window.__advertisingFixture = {switchOwner, language: setLanguage, owner: "A"};
    switchOwner("A");
    return () => {active?.abort(); lease.revoke();};
  }, [lease]);

  return <languageContext.Provider value={language}>
    <div style={{background: "#f7f8f7", minHeight: "100vh"}}>
      <header style={{background: "white", borderBottom: "1px solid #e8e8e8", padding: "20px 24px"}}>
        <div style={{maxWidth: 1320, margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16}}>
          <strong style={{fontSize: 26, letterSpacing: -1}}>Selqiro</strong>
          <nav aria-label="Näidispäis" style={{display: "flex", alignItems: "center", gap: 16}}>
            <a href="/fixture-navigation" style={{fontSize: 14}}>Kuulutused</a>
            <span style={{fontSize: 13, color: "#737373"}}>Arenduseelvaade</span>
          </nav>
        </div>
      </header>
      <main data-fixture-owner={owner?.identityId} className="mx-auto min-w-0 max-w-[1368px] space-y-5 px-4 py-8 sm:px-6 sm:py-10">
        <header className="max-w-3xl">
          <p className="mb-2 text-xs font-bold uppercase tracking-widest text-emerald-700">{t("draftLabel")}</p>
          <h1 className="text-3xl font-black tracking-tight sm:text-4xl">{t("pageTitle")}</h1>
          <p className="mt-3 text-base leading-7 text-neutral-600">{t("pageHelp")}</p>
          <p className="mt-3 text-sm leading-6 text-neutral-500">{t("stageHelp")}</p>
        </header>
        {owner ? <AdvertisingDraftEditor key={`${owner.key}:${owner.generation}`} owner={owner} lease={lease} ready /> : null}
      </main>
    </div>
  </languageContext.Provider>;
}

createRoot(document.getElementById("root")!).render(<Editor />);
