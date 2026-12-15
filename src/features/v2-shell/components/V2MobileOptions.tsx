"use client";

import { useEffect, useId, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { shellUiMessages } from "@/lib/i18n/catalogs/shellUi";
import { useV2Translation } from "@/src/shared/i18n/V2LanguageProvider";
import V2LanguageSelect from "@/src/shared/i18n/V2LanguageSelect";

export default function V2MobileOptions({ onLogout, loggingOut = false }: {
  onLogout?: () => void; loggingOut?: boolean;
}) {
  const { t } = useV2Translation(shellUiMessages), pathname = usePathname(), id = useId();
  const root = useRef<HTMLDivElement>(null), trigger = useRef<HTMLButtonElement>(null);
  const [menu, setMenu] = useState({ pathname, open: false });
  const open = menu.pathname === pathname && menu.open;
  const close = () => setMenu({ pathname, open: false });
  useEffect(() => {
    if (!open) return;
    const pointer = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setMenu({ pathname, open: false });
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setMenu({ pathname, open: false }); trigger.current?.focus();
    };
    document.addEventListener("pointerdown", pointer);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", pointer); document.removeEventListener("keydown", escape); };
  }, [open, pathname]);
  return <div ref={root} className="relative shrink-0 md:hidden" onBlur={event => {
    if (event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) close();
  }}>
    <button ref={trigger} type="button" data-v2-mobile-options aria-label={t("header_options")}
      title={t("header_options")} aria-expanded={open} aria-controls={id}
      onClick={() => setMenu({ pathname, open: !open })}
      className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-neutral-200 bg-white text-neutral-700 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <circle cx="5" cy="12" r="1.7" /><circle cx="12" cy="12" r="1.7" /><circle cx="19" cy="12" r="1.7" />
      </svg>
    </button>
    {open && <div id={id} role="region" aria-label={t("header_options")}
      className="absolute right-0 top-[calc(100%+10px)] z-50 max-h-[70dvh] w-72 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-2xl border border-neutral-200 bg-white p-4 shadow-xl">
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="text-sm font-bold">{t("header_options")}</p>
        <button type="button" aria-label={t("close_options")} onClick={() => { close(); trigger.current?.focus(); }}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-neutral-200 text-xl focus-visible:outline-2 focus-visible:outline-black">×</button>
      </div>
      <V2LanguageSelect inMenu />
      {onLogout && <button type="button" disabled={loggingOut} onClick={onLogout}
        className="mt-4 min-h-11 w-full rounded-full border border-neutral-200 px-4 py-2 text-sm font-bold disabled:opacity-60">
        {loggingOut ? t("signing_out_2") : t("sign_out")}
      </button>}
    </div>}
  </div>;
}
