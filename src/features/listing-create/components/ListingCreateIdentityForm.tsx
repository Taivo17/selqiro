"use client";
import HorseVerifiedLocationFields from "./HorseVerifiedLocationFields";
import { getHorseOfferLocationBranch } from "../model/horseOfferLocationFields";
import { offerLocationCommand, validOfferLocationDraft } from "../../../entities/location/model/offerLocation";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { listingCreateMessages, translateListingCreateMessage } from "../model/listingCreateMessages";
import { useCallback, useEffect, useRef, useState } from "react";
import type { useOrdinaryPublication } from "../model/useOrdinaryPublication";
import { useListingCreateDraft } from "../model/useListingCreateDraft";
import { useOrdinaryListingLocation } from "../model/useOrdinaryListingLocation";
import { useHorseOfferLocationDefault } from "../model/useHorseOfferLocationDefault";
import { useOrdinaryListingCurrency } from "../model/useOrdinaryListingCurrency";
import type { ListingCreateDraftEntry } from "../model/listingCreateDrafts";
import { buildHorseOfferDraftSaveInput } from "../model/horseOfferDraftSave";
import { useHorsePublication } from "../../horse-publication/model/useHorsePublication";
import { horsePublicationMessages } from "../../horse-publication/model/horsePublicationMessages";
import HorsePublicationAction from "../../horse-publication/components/HorsePublicationAction";
import type { HorsePolicySnapshot } from "../../../entities/horse-offer/model/publication";
import { getListingCreateTextGuidance } from "../model/listingCreateTextGuidance";
import { getLiveAnimalOfferCapability, LIVE_ANIMAL_SPECIES } from "../model/liveAnimalOfferCapabilities";
import { applyHorseOfferPriceFieldChange } from "../model/horseOfferPriceFields";
import { applyHorseOfferLocationFieldChange } from "../model/horseOfferLocationFields";
import { applyHorseOfferPublicationConfirmationGroupChange, createHorseOfferPublicationConfirmationState, getHorseOfferPublicationConfirmationProgress } from "../model/horseOfferPublicationGate";
import OrdinaryPublicationAction from "./OrdinaryPublicationAction";
import OrdinaryListingFields from "./OrdinaryListingFields";
import ListingCreateContentTypeSelector from "./ListingCreateContentTypeSelector";
import HorseOfferTypeSelector from "./HorseOfferTypeSelector";
import HorseOfferBasicFields from "./HorseOfferBasicFields";
import HorseOfferUseFields from "./HorseOfferUseFields";
import HorseOfferDisclosureFields from "./HorseOfferDisclosureFields";
import HorseOfferPriceFields from "./HorseOfferPriceFields";
import HorseOfferPublicationGate from "./HorseOfferPublicationGate";
import ListingCreateTextFields from "./ListingCreateTextFields";
import ListingCreateImageFields from "./ListingCreateImageFields";
import LocalListingDraftStatus from "./LocalListingDraftStatus";

type Props = { userId: string; entry: ListingCreateDraftEntry; publication: ReturnType<typeof useOrdinaryPublication> };
export default function ListingCreateIdentityForm({ userId, entry, publication }: Props) {
  const { language, t } = useV2Translation(listingCreateMessages);

  const [publicationSubmitting, setPublicationSubmitting] = useState(false);
  const formHeading = useRef<HTMLHeadingElement>(null);
  const focusNextHorseForm = useRef(false);
  const { ordinaryFields, setOrdinaryFields, ordinaryLocation, setOrdinaryLocation, contentType, setContentType, horseOfferType, setHorseOfferType,
    horseOfferFields, setHorseOfferFields, horseOfferUseFields, setHorseOfferUseFields,
    horseOfferDisclosureFields, setHorseOfferDisclosureFields, horseOfferPriceFields, setHorseOfferPriceFields,
    horseOfferLocationFields, horseLocations, setHorseLocation, horseOfferPublicationConfirmations, setHorseOfferPublicationConfirmations,
    files, setFiles, title, setTitle, description, setDescription } = useListingCreateDraft(entry, () => publication.ownsForm(entry.actor));
  const hasTextContext =
    Boolean(title.value.trim()) ||
    Boolean(
      description.value.trim()
    );

  const liveAnimalCapability =
    getLiveAnimalOfferCapability(
      contentType
    );

  const horseMode =
    liveAnimalCapability?.species ===
    LIVE_ANIMAL_SPECIES.horse;
  // The old ordinary action may still await its effect cleanup when this form
  // renders horse mode, another actor or a changed selection. Local dispatch
  // reads this current scope even through the previous render's callback.
  const photoScope = useRef({horseMode, files, userId, actor: entry.actor, publication});
  photoScope.current = {horseMode, files, userId, actor: entry.actor, publication};
  const canWarmOrdinaryPhoto = useCallback((file: Blob) => {
    const current = photoScope.current;
    return current.actor.userId === entry.actor.userId && current.actor.identityId === entry.actor.identityId
      && !current.horseMode && current.userId === current.actor.userId && current.publication.canAct(current.actor)
      && current.files.includes(file as File);
  }, [entry.actor.userId, entry.actor.identityId]);
  useOrdinaryListingLocation(entry, publication, !horseMode);
  const chooseCurrency = useOrdinaryListingCurrency(entry, publication, !horseMode);

  const textGuidance =
    getListingCreateTextGuidance(
      contentType,
      horseOfferType,
      language
    );

  const { t: horseText } = useV2Translation(horsePublicationMessages);
  const [policies, setPolicies] = useState<readonly HorsePolicySnapshot[] | null>(null);
  const [horseError, setHorseError] = useState("");
  const horsePublication = useHorsePublication(entry.actor, null, publication.ownsForm(entry.actor),
    () => publication.ownsForm(entry.actor), userId, {
      preparePhoto: publication.prepareLocalPhoto,
      canWarmPhoto: file => horseMode && userId === entry.actor.userId && publication.canAct(entry.actor)
        && files.includes(file as File),
    });
  const horseLocked = horsePublication.view.phase !== "editing";
  useHorseOfferLocationDefault(entry, publication, horsePublication, horseMode);
  useEffect(() => {
    if (horseLocked || !focusNextHorseForm.current) return;
    focusNextHorseForm.current = false;
    if (userId === entry.actor.userId && publication.canAct(entry.actor)) {
      formHeading.current?.focus();
      formHeading.current?.scrollIntoView({block: "start"});
    }
  }, [horseLocked, userId, entry.actor, publication.canAct]);
  useEffect(() => {
    const session = horsePublication.session;
    if (horseMode && !horseLocked && publication.contextReady && userId === entry.actor.userId && publication.canAct(entry.actor))
      session?.warmPhotos(files);
    else session?.pausePhotoPreparation();
  }, [horseMode, horseLocked, horsePublication.session, publication.contextReady, publication.canAct, userId, entry.actor, files]);
  const submitHorse = () => {
    if (!horseOfferType || !policies || !horsePublication.session || !publication.canAct(entry.actor)) return;
    setHorseError("");
    const session = horsePublication.session;
    // Policies were accepted by the separate gate before this click. Capture
    // the actual start here, before validating/capturing the form and draft.
    const finishTiming = session.beginTiming("start", files);
    try {
      const content = buildHorseOfferDraftSaveInput({offerType: horseOfferType, title: title.value, description: description.value,
        basicFields: horseOfferFields, useFields: horseOfferUseFields, disclosureFields: horseOfferDisclosureFields,
        priceFields: horseOfferPriceFields, locationFields: horseOfferLocationFields});
      const operation = session.start({content, expectedRevision: null,
        location: offerLocationCommand(horseLocations[getHorseOfferLocationBranch(horseOfferType)]),
        gallery: files.map((file, index) => ({file, isPrimary: index === 0})),
        confirmations: horseOfferPublicationConfirmations, policySnapshot: policies}, entry.captureSubmission());
      void operation.then(() => finishTiming(), () => finishTiming()); return operation;
    } catch { finishTiming("refused"); setHorseError("checkDetails"); }
  };

  // A restored or finished operation owns its own result/recovery controls.
  // Keep them before the form so an intentionally locked draft cannot look
  // unresponsive. Only the exact successful reset brings the form back.
  const horseAction = (horseMode && horseOfferType) || horseLocked ? <HorsePublicationAction
    session={horsePublication.session} view={horsePublication.view} ready={publication.contextReady}
    timing={horsePublication.timing} canDownloadTiming={horsePublication.canDownloadTiming}
    canSubmit={horseMode && !!horseOfferType && validOfferLocationDraft(horseLocations[getHorseOfferLocationBranch(horseOfferType)]) && !!policies && getHorseOfferPublicationConfirmationProgress(horseOfferType!, horseOfferPublicationConfirmations).complete}
    onSubmit={submitHorse} localError={horseError}
    onReset={requestKey => {
      entry.finishHorse(requestKey, horsePublication.view.phase === "published");
      setHorseError(""); focusNextHorseForm.current = true;
    }} /> : null;

  return (
    <div
      className="min-w-0 space-y-6"
      data-listing-create-content-type={
        contentType
      }
      data-horse-offer-type={
        horseMode
          ? horseOfferType ||
            "unselected"
          : undefined
      }
    >
      <section className="overflow-hidden rounded-[34px] border border-amber-200 bg-amber-50 shadow-sm">
        <div className="border-t-4 border-amber-400 p-6 sm:p-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <p className="text-xs font-black uppercase tracking-[0.26em] text-amber-700">{t("newListing")}</p>

              <h1 ref={formHeading} tabIndex={-1} className="mt-3 scroll-mt-48 break-words text-4xl font-black tracking-tight sm:text-5xl">{t("addListing")}</h1>

              <p className="mt-3 max-w-3xl text-sm leading-6 text-neutral-600 sm:text-base">
                {textGuidance.heroDescription}
              </p>
            </div>


          </div>

          <p className="mt-5 rounded-2xl border border-amber-200 bg-white/70 px-4 py-3 text-xs leading-5 text-amber-950/75">
            {horseMode
              ? horseText("explanation")
              : publication.enabled
                ? t("publicationExplanation")
                : t("previewOnlyExplanation")}
          </p>
        </div>
      </section>

      {!publication.contextReady ? <section role="status" className="rounded-2xl border border-amber-200 bg-white p-5">
        <p>{publication.contextError ? translateListingCreateMessage(language, publication.contextError) : t("checkingIdentity")}</p>
        {publication.contextError ? <button type="button" className="mt-3 font-bold underline" onClick={publication.retryContext}>{t("checkIdentity")}</button> : null}
      </section> : null}

      {horseLocked ? horseAction : null}

      <fieldset className="min-w-0 space-y-6"
        hidden={horseMode ? horseLocked : publication.enabled && publication.view.phase !== "editing"}
        disabled={!publication.contextReady || (horseMode && horseLocked) || (!horseMode && publication.enabled && (publicationSubmitting || publication.view.phase !== "editing"))}>
      {!horseMode ? <LocalListingDraftStatus entry={entry} /> : null}
      <ListingCreateContentTypeSelector
        value={contentType}
        onChange={setContentType}
      />

      {horseMode ? (
        <HorseOfferTypeSelector
          value={horseOfferType}
          disabled={horseLocked}
          onChange={(nextOfferType) => {
            if (horseLocked) return;
            setHorseOfferType(
              nextOfferType
            );
            setHorseOfferPublicationConfirmations(
              createHorseOfferPublicationConfirmationState()
            );
          }}
        />
      ) : null}

      <ListingCreateTextFields title={title} description={description}
        setTitle={setTitle} setDescription={setDescription} textGuidance={textGuidance} />

      {(!publication.enabled || horseMode || publication.view.phase === "editing") ? <ListingCreateImageFields files={files} setFiles={setFiles} /> : null}

      {!horseMode ? <OrdinaryListingFields value={ordinaryFields} onChange={setOrdinaryFields} onCurrencyChange={chooseCurrency}
        title={title.value} description={description.value} location={publication.enabled
          ? {actor: entry.actor, draft: ordinaryLocation, onChange: setOrdinaryLocation,
            disabled: publicationSubmitting || !publication.contextReady} : undefined} /> : null}

      {horseMode && horseOfferType ? (
        <HorseOfferBasicFields
          offerType={horseOfferType}
          value={horseOfferFields}
          onChange={(
            field,
            nextValue
          ) =>
            setHorseOfferFields(
              (current) => ({
                ...current,
                [field]: nextValue,
              })
            )
          }
        />
      ) : null}

      {horseMode && horseOfferType ? (
        <HorseOfferUseFields
          offerType={horseOfferType}
          value={horseOfferUseFields}
          onSpecificChange={(
            field,
            nextValue
          ) =>
            setHorseOfferUseFields(
              (current) => ({
                ...current,
                specific: {
                  ...current.specific,
                  [field]: nextValue,
                },
              })
            )
          }
          onWantedChange={(
            field,
            nextValue
          ) =>
            setHorseOfferUseFields(
              (current) => ({
                ...current,
                wanted: {
                  ...current.wanted,
                  [field]: nextValue,
                },
              })
            )
          }
        />
      ) : null}

      {horseMode && horseOfferType ? (
        <HorseOfferDisclosureFields
          offerType={horseOfferType}
          value={
            horseOfferDisclosureFields
          }
          onSpecificChange={(
            field,
            nextValue
          ) =>
            setHorseOfferDisclosureFields(
              (current) => ({
                ...current,
                specific: {
                  ...current.specific,
                  [field]: nextValue,
                },
              })
            )
          }
          onWantedChange={(
            field,
            nextValue
          ) =>
            setHorseOfferDisclosureFields(
              (current) => ({
                ...current,
                wanted: {
                  ...current.wanted,
                  [field]: nextValue,
                },
              })
            )
          }
        />
      ) : null}

      {horseMode && horseOfferType ? (
        <HorseOfferPriceFields
          offerType={horseOfferType}
          value={horseOfferPriceFields}
          onChange={(change) =>
            setHorseOfferPriceFields(
              (current) =>
                applyHorseOfferPriceFieldChange(
                  current,
                  change
                )
            )
          }
        />
      ) : null}

      {horseMode && horseOfferType ? (
        <HorseVerifiedLocationFields actor={entry.actor}
          wanted={horseOfferType === "wanted"} draft={horseLocations[getHorseOfferLocationBranch(horseOfferType)]}
          disabled={horseLocked || !publication.contextReady}
          onChange={draft => setHorseLocation(getHorseOfferLocationBranch(horseOfferType), draft)} />
      ) : null}

      {horseMode && horseOfferType ? (
        <HorseOfferPublicationGate
          onPoliciesChange={setPolicies}
          offerType={horseOfferType}
          value={
            horseOfferPublicationConfirmations
          }
          onConfirmAllChange={(checked) =>
            setHorseOfferPublicationConfirmations(
              applyHorseOfferPublicationConfirmationGroupChange(
                horseOfferType,
                checked
              )
            )
          }
        />
      ) : null}
      </fieldset>
      {!horseLocked ? horseAction : null}
      {!horseMode && publication.enabled && ["needs_files", "resume"].includes(publication.view.phase)
        ? <fieldset disabled={publicationSubmitting || !publication.contextReady}><ListingCreateImageFields files={files} setFiles={setFiles} /></fieldset> : null}
      {!horseMode ? <OrdinaryPublicationAction controller={publication} fields={ordinaryFields} title={title.value}
        description={description.value} files={files} location={ordinaryLocation} onSubmittingChange={setPublicationSubmitting}
        canWarmPhoto={canWarmOrdinaryPhoto}
        onCaptureSubmission={() => entry.captureSubmission()} onNew={entry.finishOrdinaryAndPersist}
        onFlushDraft={entry.flushLocalDraft} /> : null}
    </div>
  );
}
