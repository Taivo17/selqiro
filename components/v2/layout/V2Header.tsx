"use client";

import { useV2Translation } from "@/src/shared/i18n/V2LanguageProvider";
import { getCatalogTranslation, type TranslationParams } from "@/lib/i18n/useTranslation";
import type { Language } from "@/lib/i18n/translations";
import { shellUiMessages } from "@/lib/i18n/catalogs/shellUi";


import V2AccountActions from "../../../src/features/v2-shell/components/V2AccountActions";
import V2LanguageSelect from "@/src/shared/i18n/V2LanguageSelect";
import DiscoveryNavigationLink from "@/src/shared/discovery/DiscoveryNavigationLink";
import { usePathname } from "next/navigation";
import { useMobileHeader } from "@/src/features/v2-shell/model/useMobileHeader";
import styles from "@/src/features/v2-shell/components/header.module.css";

const desktopNavigationItems = (uiLanguage: Language) => { const t = (key: keyof typeof shellUiMessages.en, params?: TranslationParams) => getCatalogTranslation(uiLanguage, shellUiMessages, key, params); return [
  { id: "listings", label: t("listings"), href: "/v2/products" },
  { id: "services", label: t("services"), href: "/v2/services" },
  { id: "jobs", label: t("jobs"), href: "/v2/jobs" },
  { id: "news", label: t("news"), href: "/v2/news" },
]; };

export default function V2Header({ authReturnHref }: { authReturnHref?: string }) {
  const { language: uiLanguage, t } = useV2Translation(shellUiMessages);
  const pathname = usePathname();
  const { headerRef, surfaceRef } = useMobileHeader(pathname);

  return (
    <header ref={headerRef} data-v2-header className={styles.header}>
      <div ref={surfaceRef} data-v2-header-surface className={styles.surface}>
      <div className="mx-auto grid w-full min-w-0 max-w-7xl grid-cols-[auto_minmax(0,1fr)] items-center gap-2 px-4 py-2 md:gap-3 md:px-5 md:py-4 xl:grid-cols-[auto_minmax(0,1fr)_auto]">
        <DiscoveryNavigationLink
          href="/v2/products"
          className="shrink-0 text-xl font-black tracking-tight md:text-2xl"
        >
          Selqiro
        </DiscoveryNavigationLink>

        <div className="col-span-2 row-start-2 hidden min-w-0 items-center justify-between gap-3 md:flex xl:col-span-1 xl:col-start-2 xl:row-start-1">
        <nav className="hidden min-w-0 items-center gap-1 md:flex" aria-label={t("main_navigation")}>
          {desktopNavigationItems(uiLanguage).map((item) => (
            <DiscoveryNavigationLink
              key={item.id}
              href={item.href}
              aria-current={pathname === item.href ? "page" : undefined}
              className={`whitespace-nowrap rounded-full px-2 py-2 text-sm font-medium transition hover:bg-neutral-100 hover:text-black ${pathname === item.href ? "bg-neutral-100 text-black" : "text-neutral-700"}`}
            >
              {item.label}
            </DiscoveryNavigationLink>
          ))}
        </nav>
        <V2LanguageSelect />
        </div>

        <div className="col-start-2 row-start-1 min-w-0 justify-self-stretch md:justify-self-end xl:col-start-3">
          <V2AccountActions authReturnHref={authReturnHref} />
        </div>
      </div>
      </div>
    </header>
  );
}
