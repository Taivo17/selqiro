"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import type { ServiceOwnerSnapshot } from "../../../entities/service/model/servicePublication";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { serviceEditorMessages, type ServiceMessageKey } from "../model/serviceEditorMessages";
import { serviceEditorForm, restoredServiceEditorForm, serviceEditorDirty, buildServiceContent, type ServiceEditorForm } from "../model/serviceEditorForm";
import { useServiceOwnerContext } from "../model/useServiceOwnerContext";
import { useServicePublication } from "../model/useServicePublication";
import { useServicePolicy } from "../model/useServicePolicy";
import ServiceFields from "./ServiceFields";
import ServiceGalleryEditor, {serviceEditorPhotos, serviceGalleryDirty, type ServiceEditorPhoto} from "./ServiceGalleryEditor";
import ServicePolicyGate from "./ServicePolicyGate";
import ServicePublicationActions, { ServicePublicationProgress } from "./ServicePublicationActions";
import ServiceStoreCategoryCard from "./ServiceStoreCategoryCard";
import ServiceActivityCard from "../../service-activity/components/ServiceActivityCard";
import OfferLocationFields from "../../../shared/location/OfferLocationFields";
import { offerLocationCommand, selectedOfferLocation } from "../../../entities/location/model/offerLocation";
import { useServiceOfferLocation } from "../model/useServiceOfferLocation";
import { readOfferCurrencyPreference, rememberOfferCurrency } from "../../../shared/currency/offerCurrencyPreference";
import { useServiceEditableDraft } from "../model/useServiceEditableDraft";
import { newServiceEditableValue, sameServiceDraftBinding, type ServiceEditablePhoto } from "../model/serviceEditableDraft";
import type { EditableDraftBinding, EditableDraftSubmission } from "../../../shared/drafts/editableDraftStore";

const button = "inline-flex min-h-12 items-center justify-center rounded-full border border-neutral-300 bg-white px-5 py-3 text-sm font-bold disabled:opacity-40";
export default function ServiceEditor({userId, serviceId}: {userId: string; serviceId: string | null}) {
  const {t} = useV2Translation(serviceEditorMessages), context = useServiceOwnerContext(userId, serviceId);
  const publication = useServicePublication(context.actor, serviceId, context.active, context.canAct);
  const editableDraft = useServiceEditableDraft(context.actor, serviceId, context.active, context.canAct);
  const localDraft = editableDraft.controller;
  const offerLocation = useServiceOfferLocation({...context, serviceId, session: publication.session, view: publication.view, editableDraft});
  const ownsRecoveredDraft = offerLocation.ownsRecoveredDraft;
  const policy = useServicePolicy(context.actor, context.active, context.canAct);
  const refreshPolicy = policy.refresh;
  const [baseline, setBaseline] = useState<ServiceEditorForm>(() => serviceEditorForm()), [memoryForm, setMemoryForm] = useState<ServiceEditorForm>(() => serviceEditorForm());
  const [memoryPhotos, setMemoryPhotos] = useState<ServiceEditorPhoto[]>([]), [formSnapshot, setFormSnapshot] = useState<ServiceOwnerSnapshot | null>(null);
  const form = editableDraft.snapshot?.value.form ?? memoryForm;
  const photos: readonly ServiceEditorPhoto[] = editableDraft.snapshot?.value.photos ?? memoryPhotos;
  const setForm = useCallback((next: ServiceEditorForm | ((current: ServiceEditorForm) => ServiceEditorForm)) => {
    if (!localDraft) {setMemoryForm(next); return;}
    const value = localDraft.getSnapshot().value;
    localDraft.change({...value, form: typeof next === "function" ? next(value.form) : next});
  }, [localDraft]);
  const setPhotos = useCallback((next: readonly ServiceEditorPhoto[]) => {
    if (!localDraft) {setMemoryPhotos([...next]); return;}
    // A create form only contains original local files, never owner-image IDs.
    const original = next.filter(photo => !!photo.file) as readonly ServiceEditablePhoto[];
    if (original.length !== next.length) return;
    localDraft.change({...localDraft.getSnapshot().value, photos: original}, true);
  }, [localDraft]);
  const [error, setError] = useState<ServiceMessageKey | null>(null);
  const [requiresReload, setRequiresReload] = useState(false);
  const [categoryPending, setCategoryPending] = useState(false);
  const [activityBusy, setActivityBusy] = useState(false), [activityCheckRequired, setActivityCheckRequired] = useState(false);
  const [recoveryPhotos, setRecoveryPhotos] = useState(false);
  const recoveredRequest = useRef<string | null>(null);
  const recoveredDraft = useRef<{requestKey: string; draftId: string} | null>(null);
  const [submittedRequest, setSubmittedRequest] = useState<string | null>(null);
  const completion = useRef<{snapshot: ServiceOwnerSnapshot; preserveDraft: boolean} | null>(null);
  const policyRefreshed = useRef<string | null>(null), currencySeeded = useRef<string | null>(null);
  const legacyLocationRead = useRef<ServiceOwnerSnapshot | null>(null);
  useEffect(() => {
    if (!context.snapshot) return;
    const next = serviceEditorForm(context.snapshot.service);
    // Adopt one externally verified snapshot atomically. Until the matching form
    // and gallery are committed, editable remains false; no draft is rebased silently.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setBaseline(next); setForm(next); setPhotos(serviceEditorPhotos(context.snapshot.images)); setFormSnapshot(context.snapshot); setError(null); setRequiresReload(false);
  }, [context.snapshot, setForm, setPhotos]);
  useEffect(() => {
    const intent = publication.view.intent;
    if (!publication.view.recoveryDraft || !intent || recoveredRequest.current === intent.requestKey
      || !serviceId && !editableDraft.ready || serviceId && (!context.snapshot || formSnapshot !== context.snapshot)) return;
    recoveredRequest.current = intent.requestKey;
    const local = localDraft?.getSnapshot();
    // Originals already belong to this submitted revision. A different saved
    // revision is a separate draft and must not be overwritten by the journal.
    const exactSubmittedDraft = sameServiceDraftBinding(local?.binding, publication.view.editorBinding)
      || ownsRecoveredDraft(intent.requestKey, local?.binding);
    if (local && (exactSubmittedDraft || local.restored
      || local.value.photos.length || local.value.locationManualChange || serviceEditorDirty(serviceEditorForm(), local.value.form))) {
      if (exactSubmittedDraft && local.binding) recoveredDraft.current = {requestKey: intent.requestKey, draftId: local.binding.draftId};
      setRecoveryPhotos(false); setError(null); return;
    }
    // The cancelled request remains durable until its replacement is prepared.
    // Restore text and exact photo order only after the session has verified
    // cached byte hashes and the old request's cancellation.
    setForm(restoredServiceEditorForm(intent.content)); setError(null);
    if (submittedRequest !== intent.requestKey) {
      // Adopt the external journal only once, after its cancellation is proved.
      const restored = intent.gallery.flatMap((item): ServiceEditorPhoto[] => {
        if ("clientFileId" in item) {
          const bytes = publication.view.restoredPhotos?.find(photo => photo.clientFileId === item.clientFileId)?.bytes;
          return bytes ? [{key: item.clientFileId, file: bytes, isPrimary: item.isPrimary}] : [];
        }
        const image = context.snapshot?.images.find(saved => saved.id === item.imageId);
        return image ? [{key: image.id, image, isPrimary: item.isPrimary}] : [];
      });
      // If the old primary is missing, show one current primary explicitly.
      // Any reduced selection is still confirmed beside the publish action.
      if (restored.length && !restored.some(photo => photo.isPrimary)) restored[0] = {...restored[0], isPrimary: true};
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPhotos(restored); setRecoveryPhotos(restored.length !== intent.gallery.length);
    }
    const binding = localDraft?.getSnapshot().binding;
    if (binding) recoveredDraft.current = {requestKey: intent.requestKey, draftId: binding.draftId};
  }, [publication.view.recoveryDraft, publication.view.intent, publication.view.restoredPhotos, publication.view.editorBinding,
    serviceId, context.snapshot, formSnapshot, submittedRequest, editableDraft.ready, localDraft, setForm, setPhotos, ownsRecoveredDraft]);
  const dirty = serviceEditorDirty(baseline, form) || serviceGalleryDirty(context.snapshot?.images ?? [], photos) || offerLocation.dirty;
  const phase = publication.view.phase, working = phase === "busy", session = publication.session;
  // Returning from a native file chooser starts a soft actor check before its
  // change event. Keep local edits available; only server actions wait for ready.
  const hasLocationRead = !serviceId || !!context.snapshot && Object.hasOwn(context.snapshot, "location");
  const editable = context.active && editableDraft.ready && !!session && phase === "editing" && hasLocationRead && !offerLocation.contextFailure
    && (!serviceId || !!context.snapshot && formSnapshot === context.snapshot);
  const confirmed = publication.view.confirmed, requestKey = publication.view.result?.request_key;
  const committedCreate = !serviceId && publication.view.result?.state === "published";
  const separateDraft = committedCreate && requestKey !== submittedRequest
    && !sameServiceDraftBinding(editableDraft.snapshot?.binding, publication.view.editorBinding)
    && (serviceEditorDirty(baseline, form) || serviceGalleryDirty([], photos) || offerLocation.manualChange);
  // Show the exact pending values on a reopened page. Keep an unrelated local
  // draft in state so another tab's completion cannot overwrite it silently.
  const displayedForm = phase !== "editing" && publication.view.intent
    ? restoredServiceEditorForm(publication.view.intent.content) : form;
  const displayedPhotos = phase !== "editing" && publication.view.intent
    ? publication.view.intent.gallery.flatMap((item): ServiceEditorPhoto[] => {
      if ("clientFileId" in item) {
        const bytes = publication.view.restoredPhotos?.find(photo => photo.clientFileId === item.clientFileId)?.bytes;
        return bytes ? [{key: item.clientFileId, file: bytes, isPrimary: item.isPrimary}] : [];
      }
      const image = context.snapshot?.images.find(saved => saved.id === item.imageId);
      return image ? [{key: image.id, image, isPrimary: item.isPrimary}] : [];
    }) : photos;
  const {active, canAct, snapshot, adopt} = context;
  useEffect(() => {
    if (editable && canAct()) session?.warmPhotos(photos.flatMap(photo => photo.file ? [photo.file] : []));
  }, [session, photos, editable, canAct]);
  useEffect(() => {
    const actor = context.actor;
    if (serviceId || !actor || !editable || !canAct() || publication.view.intent) return;
    const key = `${actor.userId}:${actor.identityId}`;
    if (currencySeeded.current === key) return;
    currencySeeded.current = key;
    if (editableDraft.snapshot?.restored) return;
    const currency = readOfferCurrencyPreference("service", actor);
    if (!currency) return;
    // A preference is only an initial value of a fresh form. Restored commands
    // and existing services always keep their own saved currency.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setForm(current => ({...current, currency})); setBaseline(current => ({...current, currency}));
  }, [serviceId, context.actor, editable, canAct, publication.view.intent, editableDraft.snapshot?.restored, setForm]);
  useEffect(() => {
    // A completed v1 journal deliberately used the old owner-read contract.
    // Read its location envelope once before allowing a new location command.
    if (!serviceId || !snapshot || Object.hasOwn(snapshot, "location") || phase !== "editing"
      || !active || !canAct() || legacyLocationRead.current === snapshot) return;
    legacyLocationRead.current = snapshot; context.reload();
  }, [serviceId, snapshot, phase, active, canAct, context]);
  useEffect(() => {
    if (!serviceId || phase !== "published" || !confirmed || !session || !active || !canAct()) return;
    if (completion.current?.snapshot !== confirmed) {
      const preserveDraft = dirty && requestKey !== submittedRequest;
      completion.current = {snapshot: confirmed, preserveDraft};
      if (!preserveDraft) adopt(confirmed);
      // A verified completion from another tab must mark this local draft stale
      // before finishEdit retires that operation and makes fields editable again.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      else setRequiresReload(true);
    }
    if (!completion.current.preserveDraft && (snapshot !== confirmed || formSnapshot !== confirmed)) return;
    void session.finishEdit(confirmed, completion.current.preserveDraft);
  }, [phase, confirmed, session, active, canAct, serviceId, requestKey, submittedRequest, dirty, adopt, snapshot, formSnapshot]);
  useEffect(() => {
    if (publication.view.message === "policiesChanged" && requestKey !== policyRefreshed.current) {policyRefreshed.current = requestKey ?? "changed"; refreshPolicy();}
  }, [publication.view.message, requestKey, refreshPolicy]);
  useEffect(() => {const unload = (event: BeforeUnloadEvent) => {if ((!committedCreate && dirty) || separateDraft || categoryPending || activityBusy || activityCheckRequired) {event.preventDefault(); event.returnValue = "";}};
    window.addEventListener("beforeunload", unload); return () => window.removeEventListener("beforeunload", unload);}, [committedCreate, separateDraft, dirty, categoryPending, activityBusy, activityCheckRequired]);
  const leave = (event: MouseEvent<HTMLAnchorElement>) => {if ((!committedCreate && (dirty || !["editing", "published", "closed"].includes(phase)) || separateDraft || categoryPending || activityBusy || activityCheckRequired) && !window.confirm(t("leaveConfirm"))) event.preventDefault();};
  const reload = () => {if (dirty && !window.confirm(t("reloadConfirm"))) return; void session?.inspect(); context.reload();};
  const resetForm = async (_requestKey?: string, binding?: EditableDraftBinding) => {
    if (serviceId || !context.actor || !context.canAct()) return;
    const next = {...serviceEditorForm(), currency: readOfferCurrencyPreference("service", context.actor) || form.currency};
    if (localDraft) {
      const current = localDraft.getSnapshot();
      // Old/legacy completions cannot retire unrelated local content. Explicit
      // clearing without a publication request may clear the current revision.
      const expected = _requestKey ? binding : current.binding ?? undefined;
      const fresh = newServiceEditableValue(next.currency);
      const retired = await localDraft.retire(expected, fresh);
      if (!context.canAct()) return;
      if (!retired || localDraft.getSnapshot().value !== fresh) {setError(null); return;}
    } else {setForm(next); setPhotos([]);}
    setBaseline(next); setError(null); setRecoveryPhotos(false); setRequiresReload(false);
    setSubmittedRequest(null); recoveredRequest.current = null; recoveredDraft.current = null; offerLocation.reset();
  };
  const clearForm = () => {
    if (serviceId || !context.ready || !context.canAct() || !session || working || !window.confirm(t("clearConfirm"))) return;
    if (publication.view.intent) {
      // Clearing an explicitly restored editable form captures its current
      // revision before cancellation/retirement can await anything.
      const current = localDraft?.getSnapshot().binding, recovered = recoveredDraft.current;
      const selected = editable && current && recovered?.requestKey === publication.view.intent.requestKey
        && recovered.draftId === current.draftId ? current : undefined;
      void session.discard((key, bound) => resetForm(key, selected ?? bound));
    }
    else if (editable) void resetForm().catch(() => setError("draftUnavailable"));
  };
  const nextService = () => {
    if (!committedCreate || !context.ready || !context.canAct()) return;
    void session?.reset(separateDraft ? () => setError(null) : resetForm);
  };
  const submit = () => {
    if (!editable || activityBusy || !context.ready || !context.canAct() || !session || !policy.snapshot || requiresReload || !offerLocation.valid) return;
    setError(null);
    try {const content = buildServiceContent({...form, country: offerLocation.draft.countryQuery,
      city: offerLocation.draft.placeQuery}, serviceId, context.snapshot?.service);
      if (recoveryPhotos && !window.confirm(t("photoReviewConfirm", {previous: publication.view.intent?.gallery.length ?? 0, count: photos.length}))) return;
      const onIntentCreated: EditableDraftSubmission = Object.assign((key: string) => {setSubmittedRequest(key); setRecoveryPhotos(false);},
        localDraft?.getSnapshot().binding ? {editorBinding: localDraft.getSnapshot().binding!} : {});
      void session.start({content, expectedRevision: context.snapshot?.editRevision ?? null,
        gallery: photos.map(photo => photo.image ? {imageId: photo.image.id, isPrimary: photo.isPrimary} : {file: photo.file, isPrimary: photo.isPrimary}),
        policySnapshot: policy.snapshot, location: offerLocationCommand(offerLocation.draft),
        expectedLocation: selectedOfferLocation(offerLocation.draft)}, onIntentCreated, () => localDraft?.flush() ?? Promise.resolve());
    } catch {setError("invalidFields");}
  };
  const publish = !serviceId || context.snapshot?.service.status === "draft";
  const view = phase === "editing" && dirty && ["changesSaved", "changedAfterSave", "published"].includes(publication.view.message)
    ? {...publication.view, message: ""} : publication.view;
  const publicationActions = <ServicePublicationActions key={publication.view.intent?.requestKey ?? "form"}
    session={session} view={view} timing={publication.timing} canDownloadTiming={publication.canDownloadTiming} ready={context.ready} publish={publish} error={error}
    canSubmit={editable && offerLocation.valid && !activityBusy && context.ready && !requiresReload && !!policy.snapshot && (publish || dirty)} onSubmit={submit}
    photoReview={recoveryPhotos ? {previous: publication.view.intent?.gallery.length ?? 0, count: photos.length} : undefined}
    onNext={!serviceId ? nextService : undefined} onClear={!serviceId ? clearForm : undefined} separateDraft={separateDraft}
    announceFeedback={phase === "editing" || committedCreate} />;
  return <div className="mx-auto min-w-0 max-w-5xl space-y-6 pb-8" data-service-editor-id={serviceId ?? "create"} data-service-editor-mode={editable ? "editing" : "read-only"}>
    <header><Link href="/v2/my-area#my-area-services" onClick={leave} className="inline-flex min-h-11 items-center font-bold underline">{t("myArea")}</Link>
      <h1 className="mt-4 text-3xl font-black tracking-tight sm:text-4xl">{t(serviceId ? "editService" : "addService")}</h1>
      <p className="mt-3 leading-7 text-neutral-600">{t(serviceId ? "editHelp" : "createHelp")}</p></header>
    {!context.active || !editableDraft.ready || serviceId && !context.snapshot ? <section className="rounded-3xl border border-teal-200 bg-white p-6"><p role={context.error ? "alert" : "status"}>{t(context.error && context.error in serviceEditorMessages.en ? context.error as ServiceMessageKey : "loading")}</p>
      {context.error ? <button type="button" className={`${button} mt-4`} onClick={context.retry}>{t("retry")}</button> : null}</section> : <>
      {phase !== "editing" ? publicationActions : null}
      {!committedCreate ? <>
      {!serviceId && editable && (dirty || publication.view.recoveryDraft || editableDraft.snapshot?.restored) ? <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-teal-200 bg-white p-4">
        <p role="status" className="text-sm">{t(editableDraft.snapshot?.state === "saved" ? "draftSaved"
          : editableDraft.snapshot?.state === "saving" ? "draftSaving" : editableDraft.snapshot?.state === "conflict" ? "draftConflict" : "draftUnavailable")}</p>
        {editableDraft.snapshot?.state === "unavailable" ? <button type="button" className={button} onClick={() => void localDraft?.retry()}>{t("retry")}</button> : null}
        <button type="button" className={button} disabled={!context.ready} onClick={clearForm}>{t("clearFields")}</button>
      </section> : null}
      {offerLocation.contextFailure ? <section role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
        <p>{t("locationContextFailure")}</p><button type="button" className={`${button} mt-3`} onClick={offerLocation.retryContext}>{t("retry")}</button>
      </section> : null}
      <ServiceFields form={displayedForm} original={context.snapshot?.service} disabled={!editable}
        locationSlot={context.actor ? <><OfferLocationFields kind="service" actor={context.actor} draft={offerLocation.displayedDraft}
          disabled={!editable} invalid={error === "invalidFields"} onChange={next => {if (editable) {offerLocation.change(next); setError(null);}}} />
          {offerLocation.defaultUnavailable ? <div className="mt-3 text-sm text-neutral-600"><p role="status">{t("locationDefaultUnavailable")}</p>
            <button type="button" disabled={!editable} className={`${button} mt-3`} onClick={offerLocation.retryDefault}>{t("locationDefaultRetry")}</button></div> : null}</> : undefined}
        onChange={next => {if (editable && context.canAct()) {setForm(next); setError(null);}}}
        onCurrencyChange={currency => {if (editable && context.canAct() && context.actor) {
          setForm(current => ({...current, currency})); setError(null);
          if (!serviceId) {currencySeeded.current = `${context.actor.userId}:${context.actor.identityId}`; rememberOfferCurrency("service", context.actor, currency);}
        }}} />
      <ServiceGalleryEditor title={displayedForm.title} photos={displayedPhotos} actor={context.actor} disabled={!editable} onChange={next => {if (editable && context.canAct()) {setPhotos(next); setError(null);}}} />
      <ServicePolicyGate policy={policy} disabled={!editable || !context.ready} />
      {phase === "editing" ? publicationActions : <ServicePublicationProgress view={view} />}
      </> : null}
    </>}
    {/* Keep the independent category draft mounted during a same-owner context read failure.
        Identity/auth events retire its hook; a temporary owner retry only hides and blocks it. */}
    {serviceId && context.actor && context.snapshot ? <div hidden={!context.active}>
      <ServiceStoreCategoryCard actor={context.actor} serviceId={serviceId}
        blocked={!editable || !context.ready || requiresReload || activityBusy} onPendingChange={setCategoryPending} />
      <div className="mt-6"><ServiceActivityCard actor={context.actor} serviceId={serviceId} scopeKey={context.actor.identityId}
        refreshKey={context.snapshot.editRevision}
        title={context.snapshot.service.title} enabled={context.active} canAct={context.canAct}
        blocked={!editable || !context.ready || requiresReload || dirty || categoryPending}
        pendingChanges={dirty || categoryPending} onBusyChange={setActivityBusy} onCheckRequired={setActivityCheckRequired} /></div>
    </div> : null}
    {context.active && (!serviceId || context.snapshot) ? <>
      <section className="rounded-3xl border border-neutral-200 bg-white p-5">
        {serviceId && phase === "editing" ? <p className="text-sm">{t(dirty || categoryPending ? "unsaved" : "noChanges")}</p> : null}
        <div className="mt-3 flex flex-wrap gap-3">
          {serviceId ? <button type="button" className={button} disabled={working || activityBusy || phase !== "editing" || !context.ready} onClick={reload}>{t("reload")}</button> : null}
          <Link href="/v2/my-area#my-area-services" onClick={leave} className={button}>{t("myArea")}</Link>
        </div>
      </section>
    </> : null}
  </div>;
}
