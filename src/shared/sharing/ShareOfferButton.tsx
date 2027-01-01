"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useV2Translation } from "../i18n/V2LanguageProvider";
import { getOfferTheme } from "../marketplace/offerTheme";
import { publicShareUrl } from "./shareImageLink";
import { shareOfferLink, type ShareOfferInput } from "./shareOffer";
import { shareMessages } from "./shareMessages";

// Capability is fixed for the lifetime of a page. Keep server markup stable during hydration.
const subscribe = () => () => {};
const nativeShareAvailable = () => typeof navigator.share === "function";
const serverSnapshot = () => null;
const button = "inline-flex min-h-11 min-w-0 items-center justify-center rounded-full px-3 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 ";

export default function ShareOfferButton(input: ShareOfferInput) {
  const url = publicShareUrl(input.kind, input.id);
  if (!url) return null;
  // Reset status on navigation, including a late share result for the previous offer.
  return <ShareActions key={url + "|" + input.title} input={input} url={url} />;
}

function ShareActions({input, url}: {input: ShareOfferInput; url: string}) {
  const { t } = useV2Translation(shareMessages);
  const isShop = input.kind === "shop";
  const theme = getOfferTheme(input.kind === "shop" ? "listing" : input.kind);
  const native = useSyncExternalStore<boolean | null>(subscribe, nativeShareAvailable, serverSnapshot);
  const running = useRef(false), mounted = useRef(false);
  const [phase, setPhase] = useState<"idle" | "sharing" | "copying" | "copied" | "manual">("idle");
  const busy = phase === "sharing" || phase === "copying";
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);

  async function run(action: "share" | "copy") {
    if (running.current) return;
    running.current = true;
    setPhase(action === "share" ? "sharing" : "copying");
    try {
      const result = await shareOfferLink(input, {
        share: data => navigator.share(data),
        copy: link => navigator.clipboard.writeText(link),
      }, action);
      if (mounted.current) setPhase(result === "copied" || result === "manual" ? result : "idle");
    } catch {
      if (mounted.current) setPhase("manual");
    } finally { running.current = false; }
  }

  // Keep the native share call on the user gesture. The URL supplies the preview.
  return <div className="min-w-0 space-y-2">
    <button type="button" onClick={() => void run(native === false ? "copy" : "share")} disabled={busy}
      className={button + "w-full font-bold " + theme.badge}>
      {native === false
        ? t(phase === "copying" ? "copying" : "copyLink")
        : t(phase === "sharing" ? "sharing" : isShop ? "shareShop" : "share")}
    </button>
    {phase === "copied" && <p role="status" className="text-sm text-neutral-600">{t("copied")}</p>}
    {phase === "manual" && <div className="space-y-2">
      <p role="status" className="text-sm text-neutral-600">{t(isShop ? "copyShop" : "copyManually")}</p>
      <input aria-label={t(isShop ? "shopLink" : "publicLink")} readOnly value={url} onFocus={event => event.currentTarget.select()}
        className="min-h-11 w-full min-w-0 rounded-xl border border-neutral-300 bg-white px-3 text-sm" />
    </div>}
  </div>;
}
