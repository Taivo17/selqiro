import { AdDraftError, adDraftRecord, type AdDraftPhoto, type AdDraftRecord, type AdDraftSave } from "../../../entities/advertising-draft/model/protocol";
import { parseAdDraftPhoto, parseAdDraftRead, parseAdDraftSave } from "../../../entities/advertising-draft/model/readParsers";
import type { EditableDraftData, EditableDraftPhoto, EditableDraftRecord, EditableDraftStore } from "../../../shared/drafts/editableDraftStore";
import type { AdvertisingDraftOwner, AdvertisingDraftOwnerLease } from "./ownerLease";
import { prepareAdvertisingPhoto } from "./prepareAdvertisingPhoto";
import { advertisingBase64, advertisingPhotoHash, createAdDraftTransport, type AdDraftTransport } from "./serverDraftTransport";

type PhotoAttempt = {source: Blob; descriptor: AdDraftPhoto | null; sourceHash: string; started: boolean};
const conflict = () => new Error("editable_draft_conflict");
const unknown = () => new Error("advertising_draft_outcome_unknown");
const actorFields = (owner: AdvertisingDraftOwner) => ({expectedUserId: owner.userId, expectedIdentityId: owner.identityId});

function matches(record: AdDraftRecord | null, command: AdDraftSave) {
  if (!record || record.revision !== command.nextRevision) return false;
  if (command.draft === null) return record.draft === null;
  const actual = record.draft, expected = command.draft;
  return !!actual && actual.draftId === expected.draftId && actual.contentRevision === expected.contentRevision
    && actual.fields === expected.fields && (actual.photo?.id ?? null) === expected.photoId
    && (actual.mobilePhoto?.id ?? null) === (expected.mobilePhotoId ?? null);
}

/** One store belongs to one fixed owner lease. All access remains authenticated
 * and server-authorized. A failed write is read back, never blindly retried. */
export function createServerAdvertisingDraftStore(owner: AdvertisingDraftOwner, lease: AdvertisingDraftOwnerLease,
  options: Readonly<{transport?: AdDraftTransport; uuid?: () => string; preparePhoto?: (photo: Blob, signal: AbortSignal) => Promise<Blob>}> = {}): EditableDraftStore {
  const transport = options.transport ?? createAdDraftTransport();
  const photos = new Map<string, PhotoAttempt>();
  const check = () => {
    const actor = lease.getActor();
    if (!lease.current(owner) || !actor || actor.expectedUserId !== owner.userId || actor.expectedIdentityId !== owner.identityId || actor.signal.aborted)
      throw new AdDraftError("context_changed");
    return actor;
  };
  async function json(action: string, input: object) {
    const actor = check(), result = await transport.json(actor, action, {...actorFields(owner), ...input});
    check(); if (actor.signal.aborted) throw new AdDraftError("context_changed"); return result;
  }
  const readMetadata = async () => parseAdDraftRead(await json("owner-read", {})).record;
  const photoKey = (draftId: string, photoId: string) => `${draftId}:${photoId}`;
  function remember(key: string, value: PhotoAttempt) {
    if (photos.size >= 8 && !photos.has(key)) photos.delete(photos.keys().next().value!);
    photos.set(key, value);
  }
  async function editable(record: AdDraftRecord | null, submitted?: EditableDraftData | null): Promise<EditableDraftRecord | null> {
    if (!record) return null;
    if (!record.draft) return Object.freeze({revision: record.revision, savedAt: record.savedAt, draft: null});
    const draft = record.draft, editablePhotos: EditableDraftPhoto[] = [];
    for (const descriptor of [draft.photo, draft.mobilePhoto ?? null]) {
      if (!descriptor) continue;
      // The visible in-memory image remains available after a verified save.
      // A subsequent read downloads and verifies the server's normalized WebP.
      const local = submitted?.photos.find(photo => photo.id === descriptor.id);
      let photo: EditableDraftPhoto;
      if (local) photo = local;
      else {
        const actor = check(), bytes = await transport.photo(actor, record.revision, descriptor); check();
        if (actor.signal.aborted) throw new AdDraftError("context_changed");
        photo = Object.freeze({id: descriptor.id, name: descriptor.name, type: descriptor.type, lastModified: descriptor.lastModified, bytes});
      }
      remember(photoKey(draft.draftId, descriptor.id), {source: photo.bytes, descriptor, sourceHash: "", started: true});
      editablePhotos.push(photo);
    }
    return Object.freeze({revision: record.revision, savedAt: record.savedAt,
      draft: Object.freeze({draftId: draft.draftId, contentRevision: draft.contentRevision, fields: draft.fields, photos: Object.freeze(editablePhotos)})});
  }
  async function upload(expectedRevision: string | null, draftId: string, photo: EditableDraftPhoto) {
    const key = photoKey(draftId, photo.id), cached = photos.get(key);
    if (cached?.source !== undefined && cached.source !== photo.bytes) throw new AdDraftError("image_rejected");
    if (cached?.descriptor) return cached.descriptor;
    const actor = check();
    const prepared = cached ? null : await (options.preparePhoto ?? prepareAdvertisingPhoto)(photo.bytes, actor.signal); check();
    const sourceHash = cached?.sourceHash ?? await advertisingPhotoHash(prepared!); check();
    const attempt = cached ?? {source: photo.bytes, sourceHash, descriptor: null, started: false};
    remember(key, attempt);
    const parse = (value: unknown) => {
      const descriptor = parseAdDraftPhoto(adDraftRecord(value, ["photo"], "outcome_unknown").photo);
      if (descriptor.id !== photo.id) throw unknown(); return descriptor;
    };
    const verify = async () => parse(await json("verify-photo", {draftId, photoId: photo.id, sourceSha256: sourceHash}));
    if (attempt.started) {attempt.descriptor = await verify(); return attempt.descriptor;}
    const bytes = prepared!;
    const payload = {expectedRevision, draftId, photoId: photo.id,
      name: photo.name.replace(/[\u0000-\u001f\u007f-\u009f]/g, "").slice(0, 255), lastModified: photo.lastModified,
      sourceSha256: sourceHash, sourceBytes: bytes.size, sourceMime: bytes.type, imageBase64: advertisingBase64(new Uint8Array(await bytes.arrayBuffer()))};
    check(); attempt.started = true;
    try {
      attempt.descriptor = parse(await json("upload", payload));
    } catch (error) {
      check();
      if (error instanceof AdDraftError && ["input", "unauthorized", "context_changed", "conflict", "refused", "image_rejected"].includes(error.code)) throw error;
      attempt.descriptor = await verify();
    }
    return attempt.descriptor;
  }
  return Object.freeze({
    read: async () => editable(await readMetadata()),
    compareAndWrite: async (expectedRevision: string | null, draft: EditableDraftData | null) => {
      check();
      if (draft && (draft.photos.length > 2 || new Set(draft.photos.map(photo => photo.id)).size !== draft.photos.length)) throw new AdDraftError("input");
      for (const [index, photo] of draft?.photos.entries() ?? []) {
        try {await upload(expectedRevision, draft!.draftId, photo);}
        catch (error) {if (error instanceof AdDraftError && error.code === "context_changed") throw error;
          if (error instanceof AdDraftError && error.code === "conflict") throw conflict();
          throw new Error(index === 1 ? "advertising_mobile_image_save_failed" : "advertising_image_save_failed");}
      }
      const command: AdDraftSave = {...actorFields(owner), expectedRevision, nextRevision: (options.uuid ?? (() => crypto.randomUUID()))(),
        draft: draft ? {draftId: draft.draftId, contentRevision: draft.contentRevision, fields: draft.fields,
          photoId: draft.photos[0]?.id ?? null, mobilePhotoId: draft.photos[1]?.id ?? null} : null};
      let record: AdDraftRecord | null;
      try {
        const response = parseAdDraftSave(await json("save", command));
        if (response.outcome === "conflict") throw conflict();
        if (!matches(response.record, command)) throw unknown();
        record = response.record;
      } catch (error) {
        check();
        if (error instanceof Error && error.message === "editable_draft_conflict") throw error;
        if (error instanceof AdDraftError && ["input", "unauthorized", "context_changed", "refused"].includes(error.code)) throw error;
        try {record = await readMetadata();} catch {throw unknown();}
        if (!matches(record, command)) throw unknown();
      }
      return (await editable(record, draft))!;
    },
  });
}
