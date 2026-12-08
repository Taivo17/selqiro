"use client";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { listingCreateMessages, translateListingCreateMessage } from "../model/listingCreateMessages";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { getMyRequiredPublicationPolicyStatus } from "../../../entities/publication-policy/api/getMyRequiredPublicationPolicyStatus";
import { acceptPublicationPolicy } from "../../../entities/publication-policy/api/acceptPublicationPolicy";
import type { PublicationPolicyStatus } from "../../../entities/publication-policy/model/types";
import { buildOrdinaryListingInput } from "../model/ordinaryListingInput";
import { buildOrdinaryListingTerms, type OrdinaryListingFieldState } from "../model/ordinaryListingFields";
import { awaitPublicationReadiness, type useOrdinaryPublication } from "../model/useOrdinaryPublication";
import { getOfferTheme, offerButtonLayout } from "../../../shared/marketplace/offerTheme";
import { offerLocationCommand, type OfferLocationCommand, type OfferLocationDraft } from "../../../entities/location/model/offerLocation";
import { captureListingOfferLocation } from "../../../entities/listing/model/listingOfferLocationCommand";
import type { ListingOfferTerms } from "../../../entities/listing/model/listingOfferTerms";
import { listingTransactionKindLabel, listingRentalPeriodLabel } from "../../../entities/listing/model/listingOfferTermsMessages";
import { ordinaryListingPriceSummary } from "../model/ordinaryListingPriceSummary";
import PublicationRecoveryDetails from "./PublicationRecoveryDetails";
import OrdinaryPublicationTimingDetails from "./OrdinaryPublicationTimingDetails";
import type { OrdinaryPublicationTimingOutcome } from "../../../entities/listing/model/ordinaryPublicationTimingReport";
import type { EditableDraftBinding, EditableDraftSubmission } from "../../../shared/drafts/editableDraftStore";

type Props = {controller: ReturnType<typeof useOrdinaryPublication>; fields: OrdinaryListingFieldState;
  title: string; description: string; files: readonly File[]; onNew: (requestKey: string, editorBinding?: EditableDraftBinding) => void | Promise<void>;
  onFlushDraft?: () => Promise<void>;
  location?: OfferLocationDraft;
  onCaptureSubmission: () => EditableDraftSubmission;
  canWarmPhoto?: (file: Blob) => boolean;
  onSubmittingChange: (submitting: boolean) => void};

// A policy read may fail without discarding the listing form. Late responses are
// ignored by the actor/operation guards below; a timeout never retries a write.
async function readPolicies(): Promise<PublicationPolicyStatus[]> {
  return awaitPublicationReadiness(
    getMyRequiredPublicationPolicyStatus({contentType: "listing", countryCode: null, locale: "et-EE"})
  );
}
function policySnapshot(policies: readonly PublicationPolicyStatus[]): string {
  return JSON.stringify(policies.map(p => [p.policyKey, p.policyDocumentId, p.policyVersion, p.contentHash]).sort());
}

export default function OrdinaryPublicationAction({controller: c, fields, title, description, files, location, onNew, onCaptureSubmission, onSubmittingChange, onFlushDraft, canWarmPhoto}: Props) {
  const { language, t } = useV2Translation(listingCreateMessages);

  const [policies, setPolicies] = useState<PublicationPolicyStatus[] | null>(null);
  const [policyState, setPolicyState] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [policyReload, setPolicyReload] = useState(0);
  const [checked, setChecked] = useState(false), [accepting, setAccepting] = useState(false);
  const [message, setMessage] = useState<string | null>(null), [cancelOpen, setCancelOpen] = useState(false);
  const submission = useRef<object | null>(null);
  useEffect(() => {
    // Work on local immutable copies while the user finishes the form. This
    // performs no upload, policy acceptance or publication command.
    if (c.enabled && c.contextReady && c.actor && c.canAct(c.actor) && c.view.phase === "editing")
      c.session.current?.warmPhotos(files, canWarmPhoto);
    else c.session.current?.pausePhotoPreparation();
  }, [c.enabled, c.contextReady, c.actor, c.canAct, c.view.phase, c.session, files, canWarmPhoto]);
  useEffect(() => {
    const session = c.session.current;
    return () => {session?.releasePhotoCapture?.(); session?.pausePhotoPreparation();};
  }, [c.session, c.actor]);
  useEffect(() => {
    let active = true;
    const epoch = c.epoch.current;
    setPolicies(null); setChecked(false); setAccepting(false); setMessage(null); setCancelOpen(false);
    submission.current = null; onSubmittingChange(false);
    setPolicyState(c.enabled && c.actor ? "loading" : "idle");
    if (c.enabled && c.actor) void readPolicies().then(value => {
      if (!active || c.epoch.current !== epoch) return;
      setPolicies(value);
      if (value.some(p => p.policyKey === "marketplace-general")) setPolicyState("ready");
      else { setPolicyState("error"); setMessage("policiesMissing"); }
    }).catch(() => {
      if (active && c.epoch.current === epoch) {
        setPolicyState("error"); setMessage("policiesLoadFailed");
      }
    });
    return () => { active = false; submission.current = null; onSubmittingChange(false); };
  }, [c.actor, c.enabled, c.epoch, onSubmittingChange, policyReload]);
  if (!c.enabled) return null;
  const busy = c.view.phase === "busy" || accepting;
  const readingResult = c.view.message === "checkingSavedPublication" || c.view.message === "checkingPublication";
  const needsAcceptance = policies?.some(p => !p.accepted) ?? true;
  const ready = !!c.actor && c.contextReady && c.canAct(c.actor) && policyState === "ready" && !!policies?.some(p => p.policyKey === "marketplace-general") && (!needsAcceptance || checked);
  const submit = async (resume: boolean) => {
    if (submission.current || busy || !ready || c.contextError || !c.actor || !policies || !c.session.current) return;
    const epoch = c.epoch.current, session = c.session.current, actor = c.actor;
    // Observe the actual click before capture can enqueue/retry photos and before
    // any local draft or policy wait. Timing has no publication authority.
    let finishTiming: ReturnType<typeof session.beginTiming> = () => {};
    try { const finish = session.beginTiming?.(resume ? "resume" : "start", files);
      if (finish) finishTiming = outcome => {try {finish(outcome);} catch { /* Optional evidence. */ }};
    } catch { /* Optional evidence. */ }
    let timingOutcome: OrdinaryPublicationTimingOutcome | undefined;
    const measure = <T,>(stage: "draft_store" | "policy", work: () => Promise<T>) =>
      session.measureTiming ? session.measureTiming(stage, work) : work();
    setMessage(null);
    let input, capturedTerms: ListingOfferTerms | undefined, capturedLocation: OfferLocationCommand | undefined;
    // Keep the selected bytes from this click across policy acceptance awaits.
    let capturedFiles: readonly Blob[];
    let markSubmitted: EditableDraftSubmission;
    try { markSubmitted = onCaptureSubmission(); } catch (error) { finishTiming("refused"); throw error; }
    try { capturedFiles = resume ? files.map(file => file.slice(0, file.size, "application/octet-stream"))
      : session.capturePhotos(files); if (!resume) {
      capturedTerms = buildOrdinaryListingTerms(fields);
      if (location) {
        if (location.mode !== "select" || !location.selection) throw new Error("locationSelect");
        try { capturedLocation = captureListingOfferLocation(offerLocationCommand(location)); }
        catch (error) { throw new Error(error instanceof Error && error.message === "offer_location_expired" ? "locationSelectionExpired" : "locationSelect"); }
      }
      input = buildOrdinaryListingInput(fields, title, description);
    } }
    catch (error) { session.releasePhotoCapture?.(); setMessage(error instanceof Error ? error.message : "checkForm"); finishTiming("refused"); return; }
    // Block a second click synchronously, before React renders the busy state.
    const operation = {};
    submission.current = operation; setAccepting(true); onSubmittingChange(true);
    const current = () => submission.current === operation && c.epoch.current === epoch && c.session.current === session && c.canAct(actor);
    try {
      // Best-effort bounded persistence before publication preparation. A failed
      // local save leaves the warning visible and does not prevent publishing.
      await measure("draft_store", async () => { await onFlushDraft?.(); });
      if (!current()) return;
      const policiesReady = await measure("policy", async () => {
        setMessage("checkingPolicies");
        const reviewed = await readPolicies();
        if (!current()) return false;
        setPolicies(reviewed);
        if (!reviewed.some(p => p.policyKey === "marketplace-general")) {
          setChecked(false); setPolicyState("error"); setMessage("policiesMissing"); return false;
        }
        if (policySnapshot(reviewed) !== policySnapshot(policies) || (reviewed.some(p => !p.accepted) && !checked)) {
          setChecked(false); setMessage("policiesChanged"); return false;
        }
        const missing = reviewed.filter(p => !p.accepted);
        for (const policy of missing) {
          if (!current()) return false;
          setMessage("savingAcceptance");
          await awaitPublicationReadiness(acceptPublicationPolicy({policyDocumentId: policy.policyDocumentId, policyVersion: policy.policyVersion,
            contentHash: policy.contentHash, identityId: actor.identityId}));
        }
        if (!current()) return false;
        if (missing.length > 0) {
          // Keep the real server acceptance state, including partial success. A new
          // policy snapshot needs another explicit review/click before publishing.
          const fresh = await readPolicies();
          if (!current()) return false;
          setPolicies(fresh); setChecked(false);
          if (!fresh.some(p => p.policyKey === "marketplace-general")) {
            setPolicyState("error"); setMessage("policiesMissing"); return false;
          }
          setPolicyState("ready");
          if (policySnapshot(fresh) !== policySnapshot(reviewed) || fresh.some(p => !p.accepted)) {
            setMessage("acceptanceIncomplete"); return false;
          }
        }
        return true;
      });
      // The timing wrapper settles in another microtask; context may have been
      // suspended since the policy task's final check.
      if (!current()) return;
      if (!policiesReady) { timingOutcome = "refused"; return; }
      setMessage(null);
      if (resume) await session.resume(capturedFiles);
      else if (input && capturedTerms) await session.start(input, capturedFiles, capturedTerms, markSubmitted, capturedLocation);
    } catch {
      // A lost policy/acceptance reply is uncertain, even while the form remains
      // editable. The report must not manufacture an authoritative refusal.
      timingOutcome = "unknown";
      if (current()) {
        setPolicies(null); setChecked(false); setPolicyState("loading");
        setMessage("preparationUnconfirmed");
        // A lost acceptance response is uncertain, not a failed remote write.
        // Read once to reconcile; even a successful read requires another click.
        try {
          const fresh = await measure("policy", readPolicies);
          if (!current()) return;
          setPolicies(fresh);
          setPolicyState(fresh.some(p => p.policyKey === "marketplace-general") ? "ready" : "error");
          setMessage("publicationWaiting");
        } catch {
          if (current()) {
            setPolicyState("error");
            setMessage("acceptanceCheckFailed");
          }
        }
      }
    } finally {
      session.releasePhotoCapture?.();
      finishTiming(session.view?.phase === "published" && session.view.receipt?.state === "published"
        ? undefined : !current() ? "aborted" : timingOutcome);
      if (submission.current === operation) {
        submission.current = null; setAccepting(false); onSubmittingChange(false);
      }
    }
  };
  const startNext = async () => {
    if (submission.current || busy || !c.actor || !c.canAct(c.actor) || !c.session.current) return;
    const session = c.session.current, operation = {};
    submission.current = operation; setAccepting(true); onSubmittingChange(true);
    try {
      // onNew is bound to this identity's entry and the completed request key.
      // It must run at reset's commit even if a harmless focus read is pending.
      await session.reset(onNew);
    } finally {
      if (submission.current === operation) {
        submission.current = null; setAccepting(false); onSubmittingChange(false);
      }
    }
  };
  const checkResult = async () => {
    if (submission.current || busy || !c.contextReady || c.contextError
      || !c.actor || !c.canAct(c.actor) || !c.session.current) return;
    const session = c.session.current, epoch = c.epoch.current, operation = {};
    submission.current = operation; setAccepting(true); setMessage(null); onSubmittingChange(true);
    try {
      // Reading an existing receipt does not accept policies, resume images or
      // publish. An authoritative open attempt exposes the separate continue action.
      await session.inspect();
    } catch {
      if (submission.current === operation && c.epoch.current === epoch && c.session.current === session)
        setMessage("outcomeUnknown");
    } finally {
      if (submission.current === operation) {
        submission.current = null; setAccepting(false); onSubmittingChange(false);
      }
    }
  };
  const terminal = ["published", "closed"].includes(c.view.phase);
  // A policy read may settle after a receipt check. Its transient feedback must
  // not replace a confirmed result or a later session-owned reset error.
  const transientMessage = terminal ? null : message;
  return <section className="space-y-4 rounded-[30px] border border-amber-200 bg-white p-6" aria-label={t("listingPublication")}>
    <h2 className="text-xl font-black">{t("listingPublication")}</h2>
    {!terminal && policyState === "loading" ? <p role="status" className="text-sm text-neutral-600">{t("loadingPolicies")}</p> : null}
    {c.view.snapshot?.payload && c.view.phase !== "editing" ? <div className="rounded-2xl bg-neutral-50 p-4">
      <p className="text-xs text-neutral-600">{t("savedPublicationDetails")}</p>
      <p className="font-bold">{c.view.snapshot.payload.basics.title}</p>
      <p className="text-sm">{t("savedTransactionKind", {kind: listingTransactionKindLabel(language, c.view.snapshot.terms?.transaction_kind ?? null)})}</p>
      <p className="text-sm">{[c.view.snapshot.payload.location.city, c.view.snapshot.payload.location.country].filter(Boolean).join(", ")}</p>
      <p className="text-sm">{ordinaryListingPriceSummary(c.view.snapshot.payload.price, c.view.snapshot.terms, language)}</p>
      {c.view.snapshot.terms?.rental_period ? <p className="text-sm">{t("savedRentalPeriod", {
        period: listingRentalPeriodLabel(language, c.view.snapshot.terms.rental_period)})}</p> : null}
      <p className="text-sm">{t("imageCount", { count: c.view.snapshot.slots.length })}</p>
    </div> : null}
    {!terminal && policies ? <div className="space-y-3">
      {language === "en" && policies.some(p => p.locale === "et-EE") ? <p className="text-sm text-neutral-600">{t("policyEstonianNotice")}</p> : null}
      {policies.map(p => <details key={p.policyDocumentId} className="rounded-xl border border-neutral-200 p-3">
        <summary className="cursor-pointer font-semibold"><span lang={p.locale === "et-EE" ? "et" : p.locale}>{p.title} · {p.policyVersion}</span>{p.accepted ? t("acceptedSuffix") : ""}</summary>
        <p lang={p.locale === "et-EE" ? "et" : p.locale} className="mt-2 text-sm">{p.summary}</p><p lang={p.locale === "et-EE" ? "et" : p.locale} className="mt-2 whitespace-pre-wrap text-sm">{p.bodyText}</p>
      </details>)}
      {needsAcceptance ? <label className="flex items-start gap-3 text-sm"><input type="checkbox" checked={checked} disabled={busy}
        onChange={e => setChecked(e.target.checked)} className="mt-1" />{t("acceptTerms")}</label> : null}
    </div> : null}
    <p role="status" aria-live="polite" className="text-sm">{translateListingCreateMessage(language, c.contextError || transientMessage || c.view.message, c.contextError || transientMessage ? undefined : c.view.messageParams)}</p>
    {busy && !terminal && !readingResult ? <p className="text-sm text-neutral-600">{t("keepPublicationPageOpen")}</p> : null}
    {!terminal && !busy ? <PublicationRecoveryDetails detail={c.contextRecovery ?? c.view.recovery} /> : null}
    {!busy ? <OrdinaryPublicationTimingDetails report={c.timing} canDownload={c.canDownloadTiming} /> : null}
    {!terminal && c.contextError ? <button type="button" disabled={busy}
      className="rounded-full border px-5 py-3 font-bold disabled:opacity-50"
      onClick={c.retryContext}>{t("checkIdentity")}</button> : null}
    {!terminal && policyState === "error" ? <button type="button" disabled={busy || !c.actor}
      className="rounded-full border px-5 py-3 font-bold disabled:opacity-50"
      onClick={() => { if (!submission.current) setPolicyReload(value => value + 1); }}>{t("reloadTerms")}</button> : null}
    {c.view.phase === "published" && c.view.receipt ? <div className="flex flex-wrap gap-4">
      <Link href={`/v2/listing/${c.view.receipt.listing_id}`} className="font-bold underline">{t("viewListing")}</Link>
      <Link href="/v2/my-area" className="font-bold underline">{t("openMyArea")}</Link>
    </div> : null}
    {terminal ? <button type="button" disabled={busy || !c.contextReady} className={`${offerButtonLayout} ${getOfferTheme("listing").button}`}
      onClick={() => { void startNext(); }}>{t("addNextListing")}</button> : <div className="flex flex-wrap gap-3">
      {c.view.phase === "unknown" ? <button type="button" disabled={busy || !c.contextReady || !!c.contextError || !c.actor}
        onClick={() => { void checkResult(); }} className={`${offerButtonLayout} ${getOfferTheme("listing").button}`}>
        {busy ? t("checkingPublication") : t("checkPublicationResult")}
      </button> : c.view.phase !== "needs_attention" ? <button type="button" disabled={busy || !ready || !!c.contextError} onClick={() => submit(c.view.phase !== "editing")}
        className={`${offerButtonLayout} ${getOfferTheme("listing").button}`}>
        {busy ? t(readingResult ? "checkingPublication" : "publicationInProgress") : c.view.phase === "editing" ? t("publishListing") : t("checkContinue")}
      </button> : null}
      {c.view.phase !== "editing" ? <button type="button" disabled={busy || !c.contextReady} className="rounded-full border px-5 py-3 font-bold disabled:opacity-50"
        onClick={() => { if (c.actor && c.canAct(c.actor)) setCancelOpen(true); }}>{t("cancelPublication")}</button> : null}
    </div>}
    {cancelOpen && !terminal ? <div role="alertdialog" aria-label={t("cancelThisPublication")} className="space-y-3 rounded-2xl border p-4">
      <p>{t("confirmCancel")}</p>
      <button type="button" disabled={busy || !c.contextReady} className="mr-4 font-bold underline" onClick={() => { if (c.actor && c.canAct(c.actor)) { setCancelOpen(false); void c.session.current?.cancel(); } }}>{t("yesCancel")}</button>
      <button type="button" onClick={() => setCancelOpen(false)}>{t("continueAttempt")}</button>
    </div> : null}
  </section>;
}
