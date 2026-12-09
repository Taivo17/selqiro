"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import V2Header from "../../components/v2/layout/V2Header";
import V2LanguageProvider from "../../src/shared/i18n/V2LanguageProvider";
import { v2PostLoginHref } from "../../src/features/v2-shell/model/navigationContext";

function AuthHeader() {
  const searchParams = useSearchParams();
  return <V2LanguageProvider><V2Header authReturnHref={v2PostLoginHref(searchParams.get("next"))} /></V2LanguageProvider>;
}

export default function SiteHeaderGate() {
  const pathname = usePathname();
  // V2 pages own their shell. Retired routes redirect or return 404 on the
  // server and must never mount the former header's data/write hooks.
  return pathname === "/auth" ? <Suspense fallback={null}><AuthHeader /></Suspense> : null;
}
