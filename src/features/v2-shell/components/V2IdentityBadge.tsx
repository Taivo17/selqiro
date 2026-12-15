"use client";

import { renderUiMessage } from "@/lib/i18n/interfaceMessage";

import { useV2Translation } from "@/src/shared/i18n/V2LanguageProvider";
import { getCatalogTranslation, type TranslationParams } from "@/lib/i18n/useTranslation";
import type { Language } from "@/lib/i18n/translations";
import { shellUiMessages } from "@/lib/i18n/catalogs/shellUi";


import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { profileEditorMessages } from "../../profile-editor/i18n/messages";
import { accountStateMessages } from "../../account-lifecycle/i18n/messages";
import { shouldReloadIdentityScopedRoute } from "../model/identityRouteReload";
import type { IdentitySummary } from "../../../entities/identity/model/types";
import { useV2IdentitySwitcher } from "../model/useV2IdentitySwitcher";
import ProfileAvatar from "../../../shared/profile-media/ProfileAvatar";

function identityTypeLabel(
  identity: IdentitySummary, uiLanguage: Language = "en"
) {
  const t = (key: keyof typeof shellUiMessages.en, params?: TranslationParams) => getCatalogTranslation(uiLanguage, shellUiMessages, key, params);

  return identity.type === "business"
    ? t("business")
    : t("private_person");
}

function IdentityAvatar({
  identity,
  className,
}: {
  identity: IdentitySummary | null;
  className: string;
}) {
  return <ProfileAvatar url={identity?.avatarUrl} name={identity?.displayName} className={className} />;
}


export default function V2IdentityBadge({
  userId,
  userEmail,
}: {
  userId: string | null;
  userEmail?: string | null;
}) {
  const { language: uiLanguage, t } = useV2Translation(shellUiMessages);
  const {t: profileText} = useV2Translation(profileEditorMessages);
  const {t: accountText} = useV2Translation(accountStateMessages);

  const pathname = usePathname();

  const {
    identities,
    activeIdentity,
    loading,
    switchingIdentityId,
    error,
    errorKind,
    retryIdentityCheck,
    switchIdentity,
  } = useV2IdentitySwitcher({
    userId,
    userEmail,
  });

  const menuContext = `${userId ?? ""}\n${pathname ?? ""}`;
  const [menu, setMenu] = useState({ context: menuContext, open: false });
  if (menu.context !== menuContext) setMenu({ context: menuContext, open: false });
  const menuOpen = menu.context === menuContext && menu.open;
  const setMenuOpen = useCallback((value: boolean | ((current: boolean) => boolean)) => {
    setMenu(current => ({ context: menuContext, open: typeof value === "function"
      ? value(current.context === menuContext && current.open) : value }));
  }, [menuContext]);

  const rootRef =
    useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return;

    function handlePointerDown(
      event: PointerEvent
    ) {
      const target =
        event.target as Node | null;

      if (
        target &&
        !rootRef.current?.contains(
          target
        )
      ) {
        setMenuOpen(false);
      }
    }

    function handleKeyDown(
      event: KeyboardEvent
    ) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener(
      "pointerdown",
      handlePointerDown
    );

    document.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      document.removeEventListener(
        "pointerdown",
        handlePointerDown
      );

      document.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [menuOpen, setMenuOpen]);

  const label = loading
    ? t("checking")
    : switchingIdentityId ? t("switching") : errorKind === "load" ? t("identity_check_failed")
      : activeIdentity ? activeIdentity.displayName || t("identity") : t("choose_identity");
  const menuLabel = errorKind === "load" ? t("identity_check_failed") : t("choose_active_identity");

  async function handleIdentityChange(
    identityId: string
  ) {
    if (
      identityId ===
      activeIdentity?.id
    ) {
      setMenuOpen(false);
      return;
    }

    try {
      const result =
        await switchIdentity(
          identityId
        );

      setMenuOpen(false);

      if (
        result.changed &&
        shouldReloadIdentityScopedRoute(
          pathname
        )
      ) {
        window.location.reload();
      }
    } catch {
      /*
       * The hook exposes the user-facing error inside
       * the open menu.
       */
    }
  }

  return (
    <div
      ref={rootRef}
      className="relative min-w-0 max-w-[240px] md:max-w-none"
      onBlur={event => {
        if (event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) setMenuOpen(false);
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        aria-label={activeIdentity ? t("acting_as_change_identity", {name: activeIdentity.displayName || t("identity")}) : menuLabel}
        title={label}
        aria-busy={loading}
        disabled={Boolean(switchingIdentityId)}
        onClick={() =>
          setMenuOpen(
            (current) => !current
          )
        }
        className="flex min-h-11 w-full min-w-0 items-center gap-2 rounded-full border border-neutral-200 bg-white px-2 py-1.5 text-left text-sm shadow-sm transition hover:border-neutral-300 disabled:cursor-wait disabled:opacity-70 md:w-auto md:max-w-[250px] md:gap-3 md:px-3 md:py-2"
      >
        <IdentityAvatar
          identity={activeIdentity}
          className="h-7 w-7 md:h-9 md:w-9"
        />

        <span className="min-w-0 flex-1">
          <span className="hidden text-[10px] uppercase tracking-[0.18em] text-neutral-400 md:block">
            {t("acting_as")} </span>

          <span className="block truncate font-semibold md:max-w-[160px]">
            {label}
          </span>
        </span>

        <span
          aria-hidden="true"
          className={[
            "shrink-0 text-xs text-neutral-400 transition-transform",
            menuOpen
              ? "rotate-180"
              : "",
          ].join(" ")}
        >
          ⌄
        </span>
      </button>

      {menuOpen ? (
        <div
          role="menu"
          aria-label={menuLabel}
          className="absolute -right-[52px] top-[calc(100%+10px)] z-50 max-h-[70dvh] w-[320px] max-w-[calc(100vw-2rem)] overflow-y-auto rounded-[24px] border border-black/10 bg-white p-3 shadow-2xl md:right-0"
        >
          <div className="px-2 pb-3 pt-1">
            <p className="text-xs font-black uppercase tracking-[0.18em] text-neutral-400">
              {t("acting_as")} </p>

            <p className="mt-1 text-sm font-black">
              {menuLabel} </p>

            <p className="mt-1 text-xs leading-5 text-neutral-500">
              {t("your_active_identity_determines_the_listings_and_owner_information_shown_in")} </p>
          </div>

          <div className="space-y-2">
            {identities.map(
              (identity) => {
                const active =
                  activeIdentity?.id ===
                  identity.id;

                const switching =
                  switchingIdentityId ===
                  identity.id;

                return (
                  <button
                    key={identity.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={active}
                    disabled={
                      Boolean(
                        switchingIdentityId
                      ) || active
                    }
                    onClick={() =>
                      void handleIdentityChange(
                        identity.id
                      )
                    }
                    className={[
                      "flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition disabled:cursor-default",
                      active
                        ? "border-black bg-neutral-950 text-white"
                        : "border-neutral-200 bg-[#fbfbfa] text-neutral-950 hover:border-neutral-300 hover:bg-white",
                    ].join(" ")}
                  >
                    <IdentityAvatar
                      identity={identity}
                      className="h-10 w-10"
                    />

                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-black">
                        {identity.displayName || t("identity")}
                      </span>

                      <span
                        className={[
                          "mt-0.5 block text-xs",
                          active
                            ? "text-white/60"
                            : "text-neutral-500",
                        ].join(" ")}
                      >
                        {switching
                          ? t("switching")
                          : identityTypeLabel(
                              identity, uiLanguage
                            )}
                      </span>
                    </span>

                    {active ? (
                      <span
                        className="shrink-0 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-black"
                        aria-hidden="true"
                      >
                        {t("active")} </span>
                    ) : (
                      <span
                        className="shrink-0 text-lg text-neutral-300"
                        aria-hidden="true"
                      >
                        ›
                      </span>
                    )}
                  </button>
                );
              }
            )}
          </div>

          {userId ? <Link href="/v2/my-area/account" role="menuitem"
            onClick={() => setMenuOpen(false)}
            className="mt-3 flex min-h-11 items-center rounded-2xl border border-neutral-200 px-4 py-3 text-sm font-bold text-neutral-900 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700">
            {accountText("myAccount")}
          </Link> : null}

          {activeIdentity && !switchingIdentityId ? <Link href="/v2/my-area/profile" role="menuitem"
            onClick={() => setMenuOpen(false)}
            className="mt-3 flex min-h-11 items-center rounded-2xl border border-neutral-200 px-4 py-3 text-sm font-bold text-neutral-900 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700">
            {profileText("myProfile")}
          </Link> : null}

          {!loading && !error &&
          identities.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-neutral-200 bg-[#fbfbfa] p-4">
              <p className="text-sm font-black">
                {t("no_identities_found")} </p>

              <p className="mt-1 text-xs leading-5 text-neutral-500">
                {t("this_account_has_no_active_private_or_business_identity")} </p>
            </div>
          ) : null}

          {error ? (
            <div
              role="alert"
              className="mt-3 rounded-2xl border border-red-100 bg-red-50 p-3"
            >
              <p className="text-xs font-black text-red-950">
                {errorKind === "load" ? t("identity_check_failed") : t("could_not_switch_identity")} </p>

              <p className="mt-1 text-xs leading-5 text-red-800">
                {renderUiMessage(uiLanguage, error)}
              </p>

              {errorKind === "load" ? <button type="button" role="menuitem"
                disabled={loading}
                onClick={retryIdentityCheck}
                className="mt-3 min-h-11 rounded-xl border border-red-200 bg-white px-3 py-2 text-sm font-bold text-red-950 disabled:opacity-60">
                {t("retry_identity_check")}
              </button> : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
