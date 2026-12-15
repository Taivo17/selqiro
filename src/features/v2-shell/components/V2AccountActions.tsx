"use client";

import { useV2Translation } from "@/src/shared/i18n/V2LanguageProvider";


import { shellUiMessages } from "@/lib/i18n/catalogs/shellUi";


import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, useSyncExternalStore } from "react";
import { useAuth } from "../../../../lib/useAuth";
import { supabaseBrowserClient } from "../../../shared/supabase/browserClient";
import { publicV2Href, v2ReturnHref } from "../model/navigationContext";
import V2IdentityBadge from "./V2IdentityBadge";
import V2MobileOptions from "./V2MobileOptions";

function subscribeToHashChange(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

function accountLoading() {
  return (
    <div className="flex min-w-0 items-center justify-end gap-2">
      <div className="h-11 w-28 min-w-0 rounded-full bg-neutral-100 md:w-44" />
      <div className="hidden h-10 w-24 shrink-0 rounded-full bg-neutral-100 md:block" />
      <V2MobileOptions />
    </div>
  );
}

function AccountActions({ authReturnHref }: { authReturnHref?: string }) {
  const { t } = useV2Translation(shellUiMessages);

  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const hash = useSyncExternalStore(subscribeToHashChange, () => window.location.hash, () => "");
  const { user, loading, error, retry } = useAuth();
  const search = searchParams.toString();
  const returnPath = v2ReturnHref(authReturnHref) ||
    v2ReturnHref((pathname || "/v2") + (search ? "?" + search : "") + hash) || "/v2";
  const authHref = "/auth?next=" + encodeURIComponent(returnPath);

  const [loggingOut, setLoggingOut] =
    useState(false);

  const handleLogout = async () => {
    if (loggingOut) return;

    const destination = publicV2Href(window.location.pathname + window.location.search + window.location.hash) ||
      publicV2Href(authReturnHref) || "/v2";
    setLoggingOut(true);

    const { error } =
      await supabaseBrowserClient.auth.signOut();

    setLoggingOut(false);

    if (error) {
      alert(
        t("sign_out_failed")
      );
      return;
    }

    router.replace(destination, { scroll: false });
    router.refresh();
  };

  if (loading) {
    return accountLoading();
  }

  if (error) {
    return (
      <div className="flex min-w-0 items-center justify-end gap-2">
      <button type="button" onClick={retry}
        title={t("we_could_not_verify_your_sign_in_please_try_again")}
        className="min-h-11 min-w-0 rounded-full border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900 sm:px-4 sm:text-sm">
        {t("check_account")} </button>
        <V2MobileOptions />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-w-0 items-center justify-end gap-2">
        <Link
          href={authHref}
          className="flex min-h-11 items-center rounded-full bg-emerald-600 px-3 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 sm:px-4 sm:text-sm"
        >
          {t("sign_in")} <span className="hidden sm:inline">
            {" "}
            {t("create_account")} </span>
        </Link>
        <V2MobileOptions />
      </div>
    );
  }

  return (
    <div className="flex min-w-0 items-center justify-end gap-2">
      <Link
        href="/v2/messages"
        className="hidden rounded-full border border-neutral-200 bg-white px-4 py-2 text-sm font-medium shadow-sm transition hover:border-neutral-300 md:inline-flex"
      >
        {t("messages")} </Link>

      <Link
        href="/v2/my-area"
        className="hidden rounded-full border border-neutral-200 bg-white px-4 py-2 text-sm font-medium shadow-sm transition hover:border-neutral-300 md:inline-flex"
      >
        {t("my_area")} </Link>

      <V2IdentityBadge
        userId={user.id}
        userEmail={user.email}
      />

      <V2MobileOptions onLogout={() => { void handleLogout(); }} loggingOut={loggingOut} />
      <button
        type="button"
        onClick={handleLogout}
        disabled={loggingOut}
        aria-label={
          loggingOut
            ? t("signing_out")
            : t("sign_out")
        }
        title={t("sign_out")}
        className="hidden shrink-0 items-center justify-center rounded-full border border-transparent bg-emerald-600 px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-wait disabled:opacity-60 md:inline-flex"
      >
        <span>
          {loggingOut
            ? t("signing_out_2")
            : t("sign_out")}
        </span>
      </button>
    </div>
  );
}

export default function V2AccountActions({ authReturnHref }: { authReturnHref?: string }) {
  return (
    <Suspense fallback={accountLoading()}>
      <AccountActions authReturnHref={authReturnHref} />
    </Suspense>
  );
}
