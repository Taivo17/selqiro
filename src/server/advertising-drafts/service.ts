import "server-only";
import {adDraftFail, adDraftUuid, copyAdDraftRead, copyAdDraftSave, copyAdDraftPhotoRead} from "../../entities/advertising-draft/model/protocol";
import {parseAdDraftRead, parseAdDraftSave} from "../../entities/advertising-draft/model/readParsers";
import type {MessageMediaConfig, MessageMediaFetch} from "../messaging-media/transport";
import {AD_DRAFT_BUCKET as BUCKET, adActorArgs, parseAdDraftAsset} from "./bindings";
import {activeAdDraft as active, createAdDraftTransport, executeAdDraft, type AdDraftTransport} from "./transport";
import {adDraftHash, canonicalAdDraftPhoto} from "./imageCodec";
import {createAdDraftUploads} from "./upload";

export function createAdDraftService(config: MessageMediaConfig, options: {
  fetcher?: MessageMediaFetch; transport?: AdDraftTransport; canonicalize?: typeof canonicalAdDraftPhoto} = {}) {
  const transport = options.transport ?? createAdDraftTransport(config, options.fetcher);
  const uploads = createAdDraftUploads(transport, options.canonicalize);
  return Object.freeze({
    ownerRead(token: string, input: unknown, signal?: AbortSignal) {return executeAdDraft(async () => {
      const command = copyAdDraftRead(input), verified = await transport.authenticate(token, command.expectedUserId, signal); active(signal);
      const response = await transport.rpc("get_my_advertising_draft_v1", adActorArgs(command, verified), signal);
      active(signal); return parseAdDraftRead(response);
    });},
    save(token: string, input: unknown, signal?: AbortSignal) {return executeAdDraft(async () => {
      const command = copyAdDraftSave(input), verified = await transport.authenticate(token, command.expectedUserId, signal); active(signal);
      const response = await transport.rpc("save_my_advertising_draft_v1", {...adActorArgs(command, verified),
        p_expected_revision: command.expectedRevision, p_next_revision: command.nextRevision, p_draft: command.draft}, signal);
      active(signal); const result = parseAdDraftSave(response);
      if (result.outcome !== "conflict") {
        if (result.record?.revision !== command.nextRevision) return adDraftFail("outcome_unknown");
        const saved = result.record.draft;
        if (command.draft === null ? saved !== null : !saved || saved.draftId !== command.draft.draftId
          || saved.contentRevision !== command.draft.contentRevision || saved.fields !== command.draft.fields
          || (saved.photo?.id ?? null) !== command.draft.photoId
          || (Object.hasOwn(command.draft, "mobilePhotoId")
            && (saved.mobilePhoto?.id ?? null) !== command.draft.mobilePhotoId)) return adDraftFail("outcome_unknown");
      }
      return result;
    });},
    upload(token: string, input: unknown, signal?: AbortSignal) {return executeAdDraft(() => uploads.upload(token, input, signal));},
    verifyPhoto(token: string, input: unknown, signal?: AbortSignal) {return executeAdDraft(() => uploads.verify(token, input, signal));},
    ownerPhoto(token: string, input: unknown, signal?: AbortSignal) {return executeAdDraft(async () => {
      const command = copyAdDraftPhotoRead(input), verified = await transport.authenticate(token, command.expectedUserId, signal); active(signal);
      const args = {...adActorArgs(command, verified), p_revision: command.revision, p_photo_id: command.photoId};
      async function binding() {
        const raw = await transport.rpc("get_my_advertising_draft_media_v1", args, signal); active(signal);
        if (!raw || typeof raw !== "object" || !("draftId" in raw) || !adDraftUuid(raw.draftId)) return adDraftFail("refused");
        const asset = parseAdDraftAsset(raw, {...command, draftId: raw.draftId});
        if (asset.status !== "ready") return adDraftFail("refused");
        return asset;
      }
      const before = await binding();
      const object = await transport.readObject(BUCKET, before.objectPath, before.bytes!, signal); active(signal);
      if (object.status !== 200 || object.bytes.length !== before.bytes || adDraftHash(object.bytes) !== before.sha256)
        return adDraftFail("outcome_unknown");
      const after = await binding();
      if (JSON.stringify(before) !== JSON.stringify(after)) return adDraftFail("refused");
      return object.bytes;
    });},
  });
}
