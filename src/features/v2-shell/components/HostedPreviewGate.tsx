"use client";

import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { shellUiMessages } from "../../../../lib/i18n/catalogs/shellUi";
import { getCatalogTranslation } from "../../../../lib/i18n/useTranslation";
import { listingOfferMessages } from "../../../entities/listing/model/listingOfferPresentation";
import { useEffect, useState, type ReactNode } from "react";
import { installHostedPreviewCapability } from "../../../shared/config/v2Integration";
import type { HostedPreviewCapability } from "../../../shared/config/hostedPreviewProtocol";

/** Mount current V2 readers only after the release, instance and origin are verified. */
export default function HostedPreviewGate({capability, children}: {
  capability: HostedPreviewCapability | null; children: ReactNode;
}) {
  const { language, t } = useV2Translation(shellUiMessages);
  const [state, setState] = useState<"waiting" | "ready" | "unavailable">("waiting");
  useEffect(() => {
    setState(installHostedPreviewCapability(capability) ? "ready" : "unavailable");
    return () => { installHostedPreviewCapability(null); };
  }, [capability]);
  if (state === "waiting") return <p role="status" className="mx-auto max-w-7xl px-4 py-8 text-sm text-neutral-600">{t("preparing_the_page")}</p>;
  if (state === "unavailable") return <section className="mx-auto max-w-7xl space-y-4 px-4 py-8" role="status">
    <p>{getCatalogTranslation(language, listingOfferMessages, "portal_unavailable")}</p>
    <button type="button" className="rounded-full border border-neutral-300 px-5 py-3 font-bold" onClick={() => window.location.reload()}>
      {getCatalogTranslation(language, listingOfferMessages, "reload")}
    </button>
  </section>;
  return <>{children}</>;
}
