"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type MouseEvent } from "react";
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
import ServicePublicationActions from "./ServicePublicationActions";
import ServiceStoreCategoryCard from "./ServiceStoreCategoryCard";
import ServiceActivityCard from "../../service-activity/components/ServiceActivityCard";
import OfferLocationFields from "../../../shared/location/OfferLocationFields";
import { offerLocationCommand, selectedOfferLocation } from "../../../entities/location/model/offerLocation";
import { useServiceOfferLocation } from "../model/useServiceOfferLocation";

const button = "inline-flex min-h-12 items-center justify-center rounded-full border border-neutral-300 bg-white px-5 py-3 text-sm font-bold disabled:opacity-40";
export default function ServiceEditor({userId, serviceId}: {userId: string; serviceId: string | null}) {
  const {t} = useV2Translation(serviceEditorMessages), router = useRouter(), context = useServiceOwnerContext(userId, serviceId);
  const publication = useServicePublication(context.actor, serviceId, context.active, context.canAct);
  const offerLocation = useServiceOfferLocation({...context, serviceId, session: publication.session, view: publication.view});
  const policy = useServicePolicy(context.actor, context.active, context.canAct);
  const refreshPolicy = policy.refresh;
  const [baseline, setBaseline] = useState<ServiceEditorForm>(() => serviceEditorForm()), [form, setForm] = useState<ServiceEditorForm>(() => serviceEditorForm());
  const [photos, setPhotos] = useState<ServiceEditorPhoto[]>([]), [formSnapshot, setFormSnapshot] = useState<ServiceOwnerSnapshot | null>(null);
  const [error, setError] = useState<ServiceMessageKey | null>(null);
  const [requiresReload, setRequiresReload] = useState(false);
  const [categoryPending, setCategoryPending] = useState(false);
  const [activityBusy, setActivityBusy] = useState(false), [activityCheckRequired, setActivityCheckRequired] = useState(false);
  const [recoveryPhotos, setRecoveryPhotos] = useState(false);
  const recoveredRequest = useRef<string | null>(null);
  const [navigating, setNavigating] = useState(false);
  const submittedRequest = useRef<string | null>(null), completion = useRef<{snapshot: ServiceOwnerSnapshot; preserveDraft: boolean} | null>(null);
  const createHandoff = useRef<string | null>(null), policyRefreshed = useRef<string | null>(null);
  const legacyLocationRead = useRef<ServiceOwnerSnapshot | null>(null);
  useEffect(() => {
    if (!context.snapshot) return;
    const next = serviceEditorForm(context.snapshot.service);
    // Adopt one externally verified snapshot atomically. Until the matching form
    // and gallery are committed, editable remains false; no draft is rebased silently.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setBaseline(next); setForm(next); setPhotos(serviceEditorPhotos(context.snapshot.images)); setFormSnapshot(context.snapshot); setError(null); setRequiresReload(false);
  }, [context.snapshot]);
  useEffect(() => {
    const intent = publication.view.intent;
    if (!publication.view.recoveryDraft || !intent || recoveredRequest.current === intent.requestKey
      || serviceId && (!context.snapshot || formSnapshot !== context.snapshot)) return;
    recoveredRequest.current = intent.requestKey;
    // The cancelled request remains durable until its replacement is prepared.
    // Restore text and kept-image order on reload; local Files remain in memory.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setForm(restoredServiceEditorForm(intent.content)); setError(null);
    if (submittedRequest.current !== intent.requestKey) {
      setPhotos(intent.gallery.flatMap(item => {
        if (!("imageId" in item)) return [];
        const image = context.snapshot?.images.find(saved => saved.id === item.imageId);
        return image ? [{key: image.id, image, isPrimary: item.isPrimary}] : [];
      }));
      setRecoveryPhotos(intent.gallery.some(item => "clientFileId" in item));
    }
  }, [publication.view.recoveryDraft, publication.view.intent, serviceId, context.snapshot, formSnapshot]);
  const dirty = serviceEditorDirty(baseline, form) || serviceGalleryDirty(context.snapshot?.images ?? [], photos) || offerLocation.dirty;
  const phase = publication.view.phase, working = phase === "busy", session = publication.session;
  // Returning from a native file chooser starts a soft actor check before its
  // change event. Keep local edits available; only server actions wait for ready.
  const hasLocationRead = !serviceId || !!context.snapshot && Object.hasOwn(context.snapshot, "location");
  const editable = context.active && !!session && phase === "editing" && !navigating && hasLocationRead && !offerLocation.contextFailure
    && (!serviceId || !!context.snapshot && formSnapshot === context.snapshot);
  const confirmed = publication.view.confirmed, requestKey = publication.view.result?.request_key;
  const {active, canAct, snapshot, adopt} = context;
  useEffect(() => {
    // A completed v1 journal deliberately used the old owner-read contract.
    // Read its location envelope once before allowing a new location command.
    if (!serviceId || !snapshot || Object.hasOwn(snapshot, "location") || phase !== "editing"
      || !active || !canAct() || legacyLocationRead.current === snapshot) return;
    legacyLocationRead.current = snapshot; context.reload();
  }, [serviceId, snapshot, phase, active, canAct, context]);
  useEffect(() => {
    if (phase !== "published" || !confirmed || !session || !active || !canAct()) return;
    if (!serviceId) {
      if (!requestKey || createHandoff.current === requestKey) return;
      createHandoff.current = requestKey;
      void (async () => {
        await session.inspect();
        const checked = session.getSnapshot();
        if (!canAct() || checked.phase !== "published" || checked.result?.request_key !== requestKey
          || checked.confirmed?.service.id !== confirmed.service.id) {createHandoff.current = null; return;}
        await session.reset(() => {setNavigating(true); router.replace(`/v2/my-area/services/${confirmed.service.id}/edit`);});
        createHandoff.current = null;
      })(); return;
    }
    if (completion.current?.snapshot !== confirmed) {
      const preserveDraft = dirty && requestKey !== submittedRequest.current;
      completion.current = {snapshot: confirmed, preserveDraft};
      if (!preserveDraft) adopt(confirmed);
      // A verified completion from another tab must mark this local draft stale
      // before finishEdit retires that operation and makes fields editable again.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      else setRequiresReload(true);
    }
    if (!completion.current.preserveDraft && (snapshot !== confirmed || formSnapshot !== confirmed)) return;
    void session.finishEdit(confirmed, completion.current.preserveDraft);
  }, [phase, confirmed, session, active, canAct, serviceId, requestKey, dirty, adopt, snapshot, formSnapshot, router]);
  useEffect(() => {
    if (publication.view.message === "policiesChanged" && requestKey !== policyRefreshed.current) {policyRefreshed.current = requestKey ?? "changed"; refreshPolicy();}
  }, [publication.view.message, requestKey, refreshPolicy]);
  useEffect(() => {const unload = (event: BeforeUnloadEvent) => {if (dirty || categoryPending || activityBusy || activityCheckRequired) {event.preventDefault(); event.returnValue = "";}};
    window.addEventListener("beforeunload", unload); return () => window.removeEventListener("beforeunload", unload);}, [dirty, categoryPending, activityBusy, activityCheckRequired]);
  const leave = (event: MouseEvent<HTMLAnchorElement>) => {if ((dirty || categoryPending || activityBusy || activityCheckRequired || !["editing", "published", "closed"].includes(phase)) && !window.confirm(t("leaveConfirm"))) event.preventDefault();};
  const reload = () => {if (dirty && !window.confirm(t("reloadConfirm"))) return; void session?.inspect(); context.reload();};
  const submit = () => {
    if (!editable || activityBusy || !context.ready || !context.canAct() || !session || !policy.snapshot || requiresReload || recoveryPhotos || !offerLocation.valid) return;
    setError(null);
    try {const content = buildServiceContent({...form, country: offerLocation.draft.countryQuery,
      city: offerLocation.draft.placeQuery}, serviceId, context.snapshot?.service);
      void session.start({content, expectedRevision: context.snapshot?.editRevision ?? null,
        gallery: photos.map(photo => photo.image ? {imageId: photo.image.id, isPrimary: photo.isPrimary} : {file: photo.file, isPrimary: photo.isPrimary}),
        policySnapshot: policy.snapshot, location: offerLocationCommand(offerLocation.draft),
        expectedLocation: selectedOfferLocation(offerLocation.draft)}, key => {submittedRequest.current = key;});
    } catch {setError("invalidFields");}
  };
  const publish = !serviceId || context.snapshot?.service.status === "draft";
  const view = phase === "editing" && dirty && ["changesSaved", "changedAfterSave", "published"].includes(publication.view.message)
    ? {...publication.view, message: ""} : publication.view;
  const publicationActions = <ServicePublicationActions key={publication.view.intent?.requestKey ?? "form"}
    session={session} view={view} ready={context.ready} publish={publish} error={error}
    canSubmit={editable && offerLocation.valid && !recoveryPhotos && !activityBusy && context.ready && !requiresReload && !!policy.snapshot && (publish || dirty)} onSubmit={submit} />;
  return <div className="mx-auto min-w-0 max-w-5xl space-y-6 pb-8" data-service-editor-id={serviceId ?? "create"} data-service-editor-mode={editable ? "editing" : "read-only"}>
    <header><Link href="/v2/my-area#my-area-services" onClick={leave} className="inline-flex min-h-11 items-center font-bold underline">{t("myArea")}</Link>
      <h1 className="mt-4 text-3xl font-black tracking-tight sm:text-4xl">{t(serviceId ? "editService" : "addService")}</h1>
      <p className="mt-3 leading-7 text-neutral-600">{t(serviceId ? "editHelp" : "createHelp")}</p></header>
    {!context.active || serviceId && !context.snapshot ? <section className="rounded-3xl border border-teal-200 bg-white p-6"><p role={context.error ? "alert" : "status"}>{t(context.error && context.error in serviceEditorMessages.en ? context.error as ServiceMessageKey : "loading")}</p>
      {context.error ? <button type="button" className={`${button} mt-4`} onClick={context.retry}>{t("retry")}</button> : null}</section> : <>
      {phase !== "editing" ? publicationActions : null}
      {offerLocation.contextFailure ? <section role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
        <p>{t("locationContextFailure")}</p><button type="button" className={`${button} mt-3`} onClick={offerLocation.retryContext}>{t("retry")}</button>
      </section> : null}
      <ServiceFields form={form} original={context.snapshot?.service} disabled={!editable}
        locationSlot={context.actor ? <><OfferLocationFields kind="service" actor={context.actor} draft={offerLocation.draft}
          disabled={!editable} invalid={error === "invalidFields"} onChange={next => {if (editable) {offerLocation.change(next); setError(null);}}} />
          {offerLocation.defaultUnavailable ? <div className="mt-3 text-sm text-neutral-600"><p role="status">{t("locationDefaultUnavailable")}</p>
            <button type="button" disabled={!editable} className={`${button} mt-3`} onClick={offerLocation.retryDefault}>{t("locationDefaultRetry")}</button></div> : null}</> : undefined}
        onChange={next => {if (editable && context.canAct()) {setForm(next); setError(null);}}} />
      <ServiceGalleryEditor title={form.title} photos={photos} actor={context.actor} disabled={!editable} onChange={next => {if (editable && context.canAct()) {setPhotos(next); setError(null);}}} />
      {recoveryPhotos ? <p role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm">{t("recoveryPhotos")}
        <button type="button" disabled={!editable} className={`${button} ml-3`} onClick={() => setRecoveryPhotos(false)}>{t("photosReviewed")}</button></p> : null}
      <ServicePolicyGate policy={policy} disabled={!editable || !context.ready} />
      {phase === "editing" ? publicationActions : null}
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
        {phase === "editing" ? <p className="text-sm">{t(dirty || categoryPending ? "unsaved" : "noChanges")}</p> : null}
        <div className="mt-3 flex flex-wrap gap-3">
          {serviceId ? <button type="button" className={button} disabled={working || activityBusy || phase !== "editing" || !context.ready} onClick={reload}>{t("reload")}</button> : null}
          <Link href="/v2/my-area#my-area-services" onClick={leave} className={button}>{t("myArea")}</Link>
        </div>
      </section>
    </> : null}
  </div>;
}
