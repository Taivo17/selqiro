import { connection } from "next/server";
import type { ReactNode } from "react";
import HostedPreviewGate from "../../src/features/v2-shell/components/HostedPreviewGate";
import { hostedPublicationRequested } from "../../src/shared/config/v2Integration";
import { hostedPreviewConfig } from "../../src/server/listing-publication/journey/hostedPreviewConfig";
import { hostedPreviewCapability } from "../../src/server/listing-publication/journey/hostedPreviewReadiness";
import type { HostedPreviewCapability } from "../../src/shared/config/hostedPreviewProtocol";
import V2LanguageProvider from "../../src/shared/i18n/V2LanguageProvider";

export default async function V2Layout({children}: {children: ReactNode}) {
  if (!hostedPublicationRequested()) return <V2LanguageProvider>{children}</V2LanguageProvider>;
  // No live backend read during build. Only a real hosted request asks its DB.
  await connection();
  const config = hostedPreviewConfig();
  let capability: HostedPreviewCapability | null = null;
  if (config) {
    try { capability = await hostedPreviewCapability(config); }
    catch { /* Readiness failure leaves the current portal closed until reload. */ }
  }
  return <V2LanguageProvider><HostedPreviewGate key={capability?.instanceId ?? "unavailable"} capability={capability}>{children}</HostedPreviewGate></V2LanguageProvider>;
}
