"use client";

import Link from "next/link";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import type { useListingSave } from "../model/useListingSave";

const messages = {
  et: {
    save: "Salvesta kuulutus", remove: "Eemalda salvestatutest", login: "Salvestamiseks logi sisse",
    checking: "Kontrollin…", saving: "Salvestan…", removing: "Eemaldan…",
    retry: "Kontrolli uuesti", failed: "Salvestust ei õnnestunud kinnitada.",
    saved: "Salvestatud", open: "Vaata salvestatud kuulutusi",
  },
  en: {
    save: "Save listing", remove: "Remove from saved", login: "Sign in to save",
    checking: "Checking…", saving: "Saving…", removing: "Removing…",
    retry: "Check again", failed: "Could not confirm the saved status.",
    saved: "Saved", open: "View saved listings",
  },
} as const;

export default function ListingSaveButton({ state, compact = false }: {
  state: ReturnType<typeof useListingSave>; compact?: boolean;
}) {
  const { t } = useV2Translation(messages);
  const { phase, saved, anonymous, login, press } = state;
  const busy = phase === "checking" || phase === "saving";
  const label = anonymous ? t("login") : phase === "failed" ? t("retry") : phase === "checking" ? t("checking")
    : phase === "saving" ? t(saved ? "removing" : "saving") : t(saved ? "remove" : "save");
  const style = [
    "inline-flex shrink-0 items-center justify-center rounded-full border text-sm font-black disabled:opacity-60",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700",
    compact ? "size-11" : "min-h-11 w-full px-4 py-3 text-center",
    saved ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-neutral-200 bg-white text-neutral-950",
  ].join(" ");
  const content = compact ? (
    <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill={saved ? "currentColor" : "none"}
      stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
      <path d="M12 21 3.7 12.5C-1 7.7 5.2.2 10.1 4.7L12 6.5l1.9-1.8C18.8.2 25 7.7 20.3 12.5Z" />
    </svg>
  ) : label;
  if (anonymous) return <Link className={style} href={login} aria-label={label} prefetch={false}>{content}</Link>;
  const button = <button type="button" className={style} onClick={press} aria-pressed={saved}
    aria-label={label} title={compact ? label : undefined} disabled={busy}>{content}</button>;
  if (compact) return button;
  return <div className="text-center">
    {button}
    <div role="status" className="text-sm leading-5">
      {phase === "failed" && <p className="mt-2 text-neutral-700">{t("failed")}</p>}
      {phase === "ready" && saved && <p className="mt-2 text-emerald-900">
        <span className="sr-only">{t("saved")}. </span>
        {/* After a reload the client router can append the saved fragment twice.
            Let the browser resolve this cross-page anchor from its exact href. */}
        <a href="/v2/my-area#my-area-saved" className="font-bold underline underline-offset-4">
          {t("open")}
        </a>
      </p>}
    </div>
  </div>;
}
