"use client";
import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import type { PublicationActor } from "../../../entities/listing/model/publicationJourney";
import { featuredOfferKey } from "../../../entities/featured-management/model/protocol";
import { useConversationActor } from "../../listing-conversation/model/useConversationActor";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { v2IntegrationEnabled } from "../../../shared/config/v2Integration";
import { FeaturedManagementSession, type FeaturedManagementState, type FeaturedOffer } from "../model/featuredManagementSession";
import { browserFeaturedPendingJournal } from "../model/featuredPendingJournal";
import { readFeaturedManagementStatus, mutateFeaturedManagement, readFeaturedManagementOperation } from "../model/featuredManagementClient";
import { featuredManagementMessages } from "../model/messages";
import FeaturedManagementDialog, { featuredDate } from "./FeaturedManagementDialog";

type Context = {session: FeaturedManagementSession; state: FeaturedManagementState; publisherName: string};
const FeaturedContext = createContext<Context | null>(null);
export const featuredButton = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-bold text-amber-950 hover:bg-amber-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 disabled:cursor-not-allowed disabled:opacity-50";
const quietButton = "min-h-11 rounded-full border border-neutral-200 bg-white px-4 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:opacity-50";

/** The view is shared by the real provider and synthetic browser verification. */
export function FeaturedManagementView({session, publisherName, children}: {
  session: FeaturedManagementSession; publisherName: string; children: ReactNode;
}) {
  const state = useSyncExternalStore(session.subscribe, session.getSnapshot, session.getSnapshot);
  const value = useMemo(() => ({session, state, publisherName}), [session, state, publisherName]);
  return <FeaturedContext.Provider value={value}>{children}
    {state.dialog ? <FeaturedManagementDialog session={session} dialog={state.dialog} publisherName={publisherName} /> : null}
  </FeaturedContext.Provider>;
}
export default function FeaturedManagementProvider({actor: expected, publisherName, children}: {
  actor: PublicationActor | null; publisherName: string; children: ReactNode;
}) {
  const context = useConversationActor();
  const [session] = useState(() => new FeaturedManagementSession({status: readFeaturedManagementStatus,
    mutate: mutateFeaturedManagement, operation: readFeaturedManagementOperation, journal: browserFeaturedPendingJournal()}));
  const actor = v2IntegrationEnabled() && expected && context.actor?.expectedUserId === expected.userId
    && context.actor.expectedIdentityId === expected.identityId ? context.actor : null;
  useLayoutEffect(() => {
    session.bind(actor, context.isCurrent);
    return () => {session.bind(null, () => false);};
  }, [session, actor, context.isCurrent]);
  return <FeaturedManagementView session={session} publisherName={publisherName}>{children}</FeaturedManagementView>;
}

export function FeaturedManagementNotice() {
  const context = useContext(FeaturedContext), {t} = useV2Translation(featuredManagementMessages);
  if (!context) return null;
  const {state, session} = context;
  if (state.pending && state.canManage) return <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm">
    <p>{t("pending")}</p><button className={quietButton} type="button" onClick={session.openPending}>{t("check")}</button>
  </div>;
  if (state.storageError) return <p role="status" className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm">{t("storageError")}</p>;
  if (state.error) return <div role="status" className="flex flex-wrap items-center gap-3 text-sm text-neutral-600">
    <p>{t("statusError")}</p><button className={quietButton} type="button" disabled={state.loading} onClick={() => void session.refresh()}>{t("retry")}</button>
  </div>;
  if (state.canManage === null) return null;
  return <p className="text-sm leading-6 text-neutral-600">{t(state.canManage ? "testNotice" : "notEnabled")}</p>;
}

export function FeaturedOfferAction({eligible = true, kind, offerId, identityId, title, disabled: ownerDisabled}: FeaturedOffer) {
  const context = useContext(FeaturedContext), {language, t} = useV2Translation(featuredManagementMessages);
  const offer = useMemo(() => ({kind, offerId, identityId, title, eligible, disabled: ownerDisabled}), [kind, offerId, identityId, title, eligible, ownerDisabled]);
  const session = context?.session, key = featuredOfferKey(offer);
  useEffect(() => {
    if (session) return session.register(offer);
  }, [session, offer]);
  if (!context || !context.state.canManage) return null;
  const {state} = context, item = state.items[key];
  if (!item) return null;
  const pending = state.pending && featuredOfferKey(state.pending) === key;
  const disabled = offer.disabled || state.loading || state.error || !!state.pending || state.storageError;
  const live = item.entitlementId && item.endsAt && Date.parse(item.endsAt) > state.now;
  if (!pending && !live && (!eligible || !item.canActivate)) return null;
  return <div data-featured-control={key} tabIndex={-1} className="min-w-0 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700">
    {pending ? <button type="button" className={`${featuredButton} w-full`} onClick={session!.openPending}>{t("check")}</button>
      : live ? <div className="w-full min-w-0 space-y-1.5" data-featured-state={item.status}>
    <p className="break-words text-xs font-semibold leading-5 text-amber-900">{item.startsAt && Date.parse(item.startsAt) > state.now
      ? t("scheduled", {start: featuredDate(item.startsAt, language), end: featuredDate(item.endsAt!, language)})
      : t("activeUntil", {date: featuredDate(item.endsAt!, language)})}</p>
    {item.canRevoke ? <button type="button" className={`${quietButton} w-full`} disabled={disabled}
      onClick={() => session!.open(key, "revoke")}>{t("stop")}</button> : null}
    </div>
      : <button type="button" className={`${featuredButton} w-full`} disabled={disabled}
          onClick={() => session!.open(key, "grant")}><span aria-hidden="true">☆</span>{t("feature")}</button>}
  </div>;
}
