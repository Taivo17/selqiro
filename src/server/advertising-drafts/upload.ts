import "server-only";
import {randomUUID} from "node:crypto";
import {adDraftFail, copyAdDraftPhotoVerify, copyAdDraftUpload,
  type AdDraftPhotoIdentity, type AdDraftUpload} from "../../entities/advertising-draft/model/protocol";
import {AD_DRAFT_BUCKET as BUCKET, adAssetPhoto, adPhotoArgs, parseAdDraftAsset, type AdDraftAsset} from "./bindings";
import {activeAdDraft as active, type AdDraftTransport} from "./transport";
import {adDraftHash, adDraftUploadBytes, canonicalAdDraftPhoto} from "./imageCodec";

/** Each immutable asset gets one durable write authorization. A retry or lost
 * acknowledgement only reads the bound object; it never overwrites a key. */
export function createAdDraftUploads(transport: AdDraftTransport, canonicalize = canonicalAdDraftPhoto) {
  async function finish(command: AdDraftPhotoIdentity, asset: AdDraftAsset, signal?: AbortSignal) {
    active(signal);
    if (asset.status === "retired") return adDraftFail("refused");
    if (asset.status === "reserved") return adDraftFail("outcome_unknown");
    const stored = await transport.readObject(BUCKET, asset.objectPath, asset.bytes!, signal); active(signal);
    if (stored.status !== 200 || stored.bytes.length !== asset.bytes || adDraftHash(stored.bytes) !== asset.sha256)
      return adDraftFail("outcome_unknown");
    const ready = parseAdDraftAsset(await transport.rpc("finish_advertising_draft_photo_v1", {...adPhotoArgs(command),
      p_sha256: asset.sha256, p_bytes: asset.bytes, p_width: asset.width, p_height: asset.height}, signal), command);
    active(signal);
    if (ready.status !== "ready" || ready.sha256 !== asset.sha256 || ready.bytes !== asset.bytes
      || ready.width !== asset.width || ready.height !== asset.height) return adDraftFail("outcome_unknown");
    return Object.freeze({photo: adAssetPhoto(ready)});
  }
  return Object.freeze({
    async upload(token: string, input: unknown, signal?: AbortSignal) {
      const command: AdDraftUpload = copyAdDraftUpload(input), bytes = adDraftUploadBytes(command);
      const verified = await transport.authenticate(token, command.expectedUserId, signal); active(signal);
      const reserved = parseAdDraftAsset(await transport.rpc("begin_my_advertising_draft_photo_v1", {...adPhotoArgs(command, verified),
        p_expected_revision: command.expectedRevision, p_name: command.name, p_last_modified: command.lastModified,
        p_source_sha256: command.sourceSha256, p_source_bytes: command.sourceBytes, p_source_mime: command.sourceMime}, signal), command);
      active(signal);
      if (reserved.sourceSha256 !== command.sourceSha256 || reserved.sourceBytes !== command.sourceBytes
        || reserved.name !== command.name || reserved.lastModified !== command.lastModified || reserved.sourceMime !== command.sourceMime)
        return adDraftFail("outcome_unknown");
      if (reserved.status !== "reserved") return finish(command, reserved, signal);
      const image = await canonicalize(bytes, command.sourceMime); active(signal);
      const own = new Uint8Array(image.buffer);
      if (own.length !== image.byteLength || adDraftHash(own) !== image.sha256) return adDraftFail("outcome_unknown");
      const prepared = parseAdDraftAsset(await transport.rpc("prepare_advertising_draft_photo_v1", {...adPhotoArgs(command, verified),
        p_source_sha256: command.sourceSha256, p_source_bytes: command.sourceBytes,
        p_sha256: image.sha256, p_bytes: own.length, p_width: image.width, p_height: image.height, p_write_token: randomUUID()}, signal), command, true);
      active(signal);
      if (prepared.sha256 !== image.sha256 || prepared.bytes !== own.length || prepared.width !== image.width || prepared.height !== image.height
        || prepared.sourceSha256 !== command.sourceSha256 || prepared.sourceBytes !== command.sourceBytes) return adDraftFail("outcome_unknown");
      if (prepared.writeAllowed) {
        try {await transport.writeObject(BUCKET, prepared.objectPath, own, signal);} catch {active(signal);}
      }
      active(signal); return finish(command, prepared, signal);
    },
    async verify(token: string, input: unknown, signal?: AbortSignal) {
      const command = copyAdDraftPhotoVerify(input);
      const verified = await transport.authenticate(token, command.expectedUserId, signal); active(signal);
      const asset = parseAdDraftAsset(await transport.rpc("get_my_advertising_draft_photo_v1", adPhotoArgs(command, verified), signal), command);
      active(signal);
      if (asset.sourceSha256 !== command.sourceSha256) return adDraftFail("refused");
      return finish(command, asset, signal);
    },
  });
}
