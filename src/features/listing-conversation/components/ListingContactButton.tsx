"use client";

import { renderUiMessage, uiMessage } from "@/lib/i18n/interfaceMessage";

import { useV2Translation } from "@/src/shared/i18n/V2LanguageProvider";


import { messagesUiMessages } from "@/lib/i18n/catalogs/messagesUi";

import type { ListingOfferTerms } from "../../../entities/listing/model/listingOfferTerms";
import { listingContactLabels } from "../../../entities/listing/model/listingOfferPresentation";
import { useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { v2IntegrationEnabled } from "../../../shared/config/v2Integration";
import { contactListingSeller } from "../../../entities/conversation/api/managedConversationClient";
import { isConversationId, ListingContactError, type ListingContactCommand } from "../../../entities/conversation/model/listingContact";
import { contactDiagnostic, formatContactDiagnostic } from "../../../entities/conversation/model/contactDiagnostic";
import type { useConversationActor } from "../model/useConversationActor";
import { offerConversationHref } from "../model/listingConversationNavigation";

type Props = { context: ReturnType<typeof useConversationActor>; listingId: string; className?: string; terms?: ListingOfferTerms | null };
export default function ListingContactButton(props: Props) {
  return v2IntegrationEnabled() ? <EnabledListingContactButton {...props} /> : null;
}
function EnabledListingContactButton({ context, listingId, className, terms }: Props) {
  const { language: uiLanguage, t } = useV2Translation(messagesUiMessages);

  const labels = listingContactLabels(terms, uiLanguage);
  const router = useRouter();
  const pending = useRef<ListingContactCommand | null>(null), inFlight = useRef(false), target = useRef(listingId);
  useLayoutEffect(() => { target.current = listingId; }, [listingId]);
  const [busy, setBusy] = useState(false), [problem, setProblem] = useState<{ generation: number; text: string } | null>(null);
  async function contact() {
    const actor = context.actor;
    if (!actor || !context.isCurrent(actor) || inFlight.current || !isConversationId(listingId)) return;
    inFlight.current = true; setBusy(true); setProblem(null);
    const old = pending.current;
    const command = old && old.expectedUserId === actor.expectedUserId && old.expectedIdentityId === actor.expectedIdentityId
      && old.listingId === listingId ? old : Object.freeze({ expectedUserId: actor.expectedUserId,
        expectedIdentityId: actor.expectedIdentityId, requestKey: crypto.randomUUID(), listingId });
    pending.current = command;
    try {
      const receipt = await contactListingSeller(actor.accessToken, command, actor.signal);
      if (context.isCurrent(actor) && target.current === command.listingId) router.push(offerConversationHref(receipt.conversation_id, { type: "listing", id: receipt.listing_id, entryKey: crypto.randomUUID() }));
    } catch (error) {
      const diagnostic = error instanceof ListingContactError ? error.diagnostic
        ?? contactDiagnostic(error.code === "response" ? "browser_response" : "browser_request", error.code)
        : contactDiagnostic("browser_request", "outcome_unknown");
      if (context.isCurrent(actor) && target.current === command.listingId) setProblem({ generation: actor.generation,
        text: uiMessage("contact_failure", { code: formatContactDiagnostic(diagnostic) }) });
    } finally { inFlight.current = false; setBusy(false); }
  }
  const style = className ?? "block w-full rounded-2xl bg-[#171717] px-5 py-4 text-center font-semibold text-white disabled:opacity-50";
  const currentProblem = context.actor && problem?.generation === context.actor.generation ? problem.text : null;
  return <div className="space-y-2">
    {!context.loading && context.anonymous && isConversationId(listingId)
      ? <Link href={"/auth?next=" + encodeURIComponent("/v2/listing/" + listingId)} className={style}>{labels.signIn}</Link>
      : <button type="button" className={style}
      disabled={busy || context.loading || !context.actor || !isConversationId(listingId)} onClick={() => void contact()}>
      {busy ? t("opening_conversation") : labels.button}
    </button>}
    {(currentProblem || context.error) && <p role="status" className="text-sm text-neutral-600">{renderUiMessage(uiLanguage, currentProblem || context.error)}</p>}
  </div>;
}
