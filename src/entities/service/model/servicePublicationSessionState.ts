import type { PublicationImageJournal } from "../../listing/api/completePublicationImage";
import { bindFilePreparations, preparationMatchesUpload, type PublicationFilePreparation, type PrepareListingPhoto } from "../../listing/model/publicationFilePreparation";
import type { PublicationActor } from "../../listing/model/publicationJourney";
import { isUploadUuid } from "../../listing/model/privatePublicationUpload";
import { bindServicePublicationResult, type ServicePolicySnapshot, type ServicePublicationResult, type ServicePublicationContent, type ServiceOwnerSnapshot } from "./servicePublication";
import { bindServiceExpectedLocation, bindServicePublicationIntent, hasServiceOfferLocation, type ServicePublicationIntent } from "./serviceOfferLocation";
import type { SelectedLocation } from "../../location/model/location";
import type { OfferLocationCommand } from "../../location/model/offerLocation";
import type { ServiceDraftPhotoStore } from "../api/serviceDraftPhotoStore";
import type { UploadCleanupReport } from "../../listing/model/uploadCleanupReport";
import { readServiceCleanupReport } from "./serviceCleanupFailure";
import { bindEditableDraftBinding, type EditableDraftBinding, type EditableDraftSubmission } from "../../../shared/drafts/editableDraftStore";
import { publicationRecoveryDetail, type PublicationRecoveryDetail } from "../../listing/model/publicationRecovery";
import type { ServicePublicationTimingObserver } from "./servicePublicationTiming";

export type ServiceSelectedImage = Readonly<{imageId: string; isPrimary: boolean} | {file: Blob; isPrimary: boolean}>;
export type ServicePublicationStart = Readonly<{
  content: ServicePublicationContent; expectedRevision: string | null;
  gallery: readonly ServiceSelectedImage[];
  policySnapshot: readonly ServicePolicySnapshot[];
  location?: OfferLocationCommand; expectedLocation?: SelectedLocation | null;
}>;
export type ServicePublicationJournal = PublicationImageJournal & {
  command: ServicePublicationIntent; attemptId: string | null; preparation: readonly PublicationFilePreparation[];
  expectedLocation?: SelectedLocation | null;
  locationRecovery?: "rejected" | "editing";
  draftRecovery?: true;
  /** Browser-only editable content ownership and historical final observation. */
  editorBinding?: EditableDraftBinding;
  terminal?: Readonly<{version: 1; result: ServicePublicationResult}>;
};
export type ServicePublicationReset = (key: string, editorBinding?: EditableDraftBinding) => void | Promise<void>;
export type ServicePublicationPhase = "editing" | "busy" | "resume" | "needs_files" | "unknown" | "needs_attention" | "published" | "closed";
export type ServicePublicationView = Readonly<{
  phase: ServicePublicationPhase; message: string; result: ServicePublicationResult | null;
  confirmed: ServiceOwnerSnapshot | null; currentImage: number | null; intent: ServicePublicationIntent | null;
  recoveryDraft?: boolean;
  restoredPhotos?: readonly Readonly<{clientFileId: string; bytes: Blob}>[];
  photoStorageUnavailable?: boolean;
  cleanupReport?: UploadCleanupReport | null;
  recovery?: PublicationRecoveryDetail | null;
  editorBinding?: EditableDraftBinding | null;
}>;
export type ServicePublicationDeps = {
  actor: PublicationActor; serviceId: string | null; projectOrigin: string; storageOrigin?: string;
  readJournal: () => ServicePublicationJournal | null; writeJournal: (journal: ServicePublicationJournal) => void;
  clearJournal: () => void; withLock: <T>(work: () => Promise<T>) => Promise<T>;
  request: (action: string, body: object, signal: AbortSignal, timing?: ServicePublicationTimingObserver) => Promise<unknown>;
  putPart: (url: string, headers: Record<string, string>, bytes: Blob, signal: AbortSignal) => Promise<void>;
  uuid: () => string; digest: (bytes: Blob) => Promise<string>; preparePhoto?: PrepareListingPhoto;
  canAct: () => boolean;
  photoStore?: ServiceDraftPhotoStore;
};
export const initialServicePublicationView = (): ServicePublicationView => ({phase: "editing", message: "", result: null, confirmed: null, currentImage: null, intent: null,
  recoveryDraft: false, restoredPhotos: [], photoStorageUnavailable: false, cleanupReport: null, recovery: null, editorBinding: null});

/** Bind the unchanged durable intent independently from controller lifecycle. */
export function bindServicePublicationJournal(value: ServicePublicationJournal | null, actor: PublicationActor,
  serviceId: string | null): ServicePublicationJournal {
  const j = value;
  if (!j || j.version !== 1 || !isUploadUuid(j.requestKey) || (j.attemptId !== null && !isUploadUuid(j.attemptId))
    || !Array.isArray(j.dispatched) || j.dispatched.length > 10 || !j.dispatched.every(isUploadUuid)
    || new Set(j.dispatched).size !== j.dispatched.length) throw new Error("journal_missing");
  const command = bindServicePublicationIntent(j.command, actor, serviceId);
  if (command.requestKey !== j.requestKey) throw new Error("journal_missing");
  const expectedLocation = hasServiceOfferLocation(command) ? bindServiceExpectedLocation(command, j.expectedLocation) : undefined;
  if (!hasServiceOfferLocation(command) && Object.hasOwn(j, "expectedLocation")) throw new Error("journal_missing");
  if (Object.hasOwn(j, "locationRecovery") && (!hasServiceOfferLocation(command) || command.location.action !== "select"
    || !["rejected", "editing"].includes(j.locationRecovery!))) throw new Error("journal_missing");
  if (Object.hasOwn(j, "draftRecovery") && j.draftRecovery !== true) throw new Error("journal_missing");
  const editorBinding = Object.hasOwn(j, "editorBinding") ? bindEditableDraftBinding(j.editorBinding) : undefined;
  let terminal: ServicePublicationJournal["terminal"];
  if (Object.hasOwn(j, "terminal")) {
    const saved = j.terminal;
    if (!saved || Object.keys(saved).sort().join(",") !== "result,version" || saved.version !== 1) throw new Error("journal_missing");
    const result = bindServicePublicationResult(saved.result, command, j.attemptId);
    if (!["published", "cancelled"].includes(result.state)) throw new Error("journal_missing");
    terminal = Object.freeze({version: 1, result});
  }
  const preparation = bindFilePreparations(j.preparation);
  const images = command.gallery.filter(image => "clientFileId" in image);
  if (preparation.length !== images.length || images.some(image => !("clientFileId" in image)
    || !preparation.some(p => preparationMatchesUpload(p, image.clientFileId, image.byteLength, image.sha256)))) throw new Error("journal_missing");
  return {...j, command, preparation, ...(editorBinding ? {editorBinding} : {}), ...(terminal ? {terminal} : {}),
    ...(hasServiceOfferLocation(command) ? {expectedLocation} : {})};
}

export function servicePublicationFailurePatch(error: unknown, failedRead: PublicationRecoveryDetail | null,
  view: ServicePublicationView, terminal: string | null, hasJournal: () => boolean): Partial<ServicePublicationView> {
  const code = error instanceof Error ? error.message : "outcome_unknown";
  const recovery = failedRead ?? publicationRecoveryDetail(error);
  const messages: Record<string, string> = {files_required: "samePhotos", image_rejected: "imageRejected",
    image_processor_unavailable: "imageUnavailable", photo_preparation_changed: "samePhotos",
    revision_conflict: "conflict", details_rejected: "rejected", context_changed: "contextChanged",
    temporarily_limited: "limited", storage_limited: "storageLimited", open_attempts: "openAttemptsLimited",
    daily_attempts: "dailyAttemptsLimited", retained_capacity: "storageLimited", policies_changed: "policiesChanged", busy_elsewhere: "busyElsewhere",
    policies_required: "policiesRequired", details_invalid: "checkDetails", images_invalid: "checkImages",
    location_expired: "locationExpired"};
  const phase = !hasJournal() ? "editing" : code === "files_required" ? "needs_files"
    : ["image_rejected", "image_processor_unavailable", "photo_preparation_changed", "revision_conflict", "details_rejected", "policies_changed", "location_expired"].includes(code)
      ? "needs_attention" : "unknown";
  // Owner readback is required before editing an existing service, but is
  // not a condition for retiring a completed create and adding another one.
  const readbackPending = view.result?.state === "published" && code !== "context_changed"
    && terminal === view.intent?.requestKey;
  return {phase: readbackPending ? "published" : phase, message: readbackPending ? "publishedReadUnavailable"
    : recovery.code === "status_timeout" ? "statusTimeout" : recovery.code === "auth_timeout" ? "authTimeout"
      : messages[code] || (hasJournal() ? "unknown" : "checkDetails"), currentImage: null,
    recovery: readbackPending ? null : recovery,
    cleanupReport: !readbackPending && ["retained_capacity", "outcome_unknown"].includes(code)
      ? readServiceCleanupReport(error) : null};
}

/** The controller still invokes this at the explicit action boundary, before any await. */
export function captureServicePublicationStart(input: ServicePublicationStart, onIntentCreated: EditableDraftSubmission | undefined,
  capturePhotos: (photos: Blob[]) => Blob[]): {captured: ServicePublicationStart; editorBinding: EditableDraftBinding | undefined} {
  if (input.gallery.length > 10) throw new Error("images_invalid");
  const originals = capturePhotos(input.gallery.flatMap(image => "imageId" in image ? [] : [image.file]));
  let photoIndex = 0;
  const captured: ServicePublicationStart = {...JSON.parse(JSON.stringify({...input, gallery: []})), gallery: input.gallery.map(image => {
    if ("imageId" in image) return {...image};
    return {file: originals[photoIndex++], isPrimary: image.isPrimary};
  })};
  const editorBinding = onIntentCreated?.editorBinding ? bindEditableDraftBinding(onIntentCreated.editorBinding) : undefined;
  return {captured, editorBinding};
}
