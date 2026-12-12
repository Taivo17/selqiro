import "server-only";
import {randomUUID} from "node:crypto";
import {announcementFail, type AnnouncementPhotoInput, type AnnouncementPhotoReceipt,
  type AnnouncementUploadInput} from "../../entities/profile-announcement/model/protocol";
import {copyAnnouncementPhoto, copyAnnouncementUpload} from "../../entities/profile-announcement/model/validation";
import type {MessageMediaTransport} from "../messaging-media/transport";
import {ANNOUNCEMENT_BUCKET as BUCKET, assertAnnouncementActive as active, parsePhotoBinding, photoArgs,
  type PhotoBinding} from "./bindings";
import {announcementHash, announcementUploadBytes, canonicalAnnouncementPhoto} from "./imageCodec";

function receipt(binding: PhotoBinding): AnnouncementPhotoReceipt {
  if (binding.status === "retired") return announcementFail("refused");
  return Object.freeze({assetId: binding.assetId, status: binding.status, width: binding.width, height: binding.height});
}
/** One server call can dispatch at most one immutable Storage write. Missing
 * acknowledgements are reconciled by reading; no path ever overwrites an asset. */
export function createAnnouncementUploads(transport: MessageMediaTransport, canonicalize = canonicalAnnouncementPhoto) {
  async function finish(c: AnnouncementPhotoInput, binding: PhotoBinding, signal?: AbortSignal): Promise<AnnouncementPhotoReceipt> {
    active(signal);
    if (binding.status === "reserved") return receipt(binding);
    if (binding.status === "retired") return announcementFail("refused");
    const stored = await transport.readObject(BUCKET, binding.objectPath, binding.bytes!, signal); active(signal);
    if (stored.status !== 200 || stored.bytes.length !== binding.bytes || announcementHash(stored.bytes) !== binding.sha256)
      return announcementFail("outcome_unknown");
    // Even ready records are read back before returning success. A former ready
    // result cannot conceal a missing/corrupt private object.
    const ready = parsePhotoBinding(await transport.rpc("finish_profile_announcement_photo_v1", {...photoArgs(c),
      p_sha256: binding.sha256, p_bytes: binding.bytes, p_width: binding.width, p_height: binding.height}, null, signal), c);
    active(signal);
    if (ready.status !== "ready" || ready.sha256 !== binding.sha256 || ready.bytes !== binding.bytes
      || ready.width !== binding.width || ready.height !== binding.height) return announcementFail("response");
    return receipt(ready);
  }
  return Object.freeze({
    async upload(token: string, input: unknown, signal?: AbortSignal) {
      const c: AnnouncementUploadInput = copyAnnouncementUpload(input), bytes = announcementUploadBytes(c);
      await transport.authenticate(token, c.expectedUserId, signal); active(signal);
      const reserved = parsePhotoBinding(await transport.rpc("begin_my_profile_announcement_photo_v1", {...photoArgs(c),
        p_expected_revision: c.expectedRevision, p_source_sha256: c.sourceSha256, p_source_bytes: c.sourceBytes}, token, signal), c);
      active(signal);
      if (reserved.sourceSha256 !== c.sourceSha256 || reserved.sourceBytes !== c.sourceBytes) return announcementFail("response");
      if (reserved.status !== "reserved") return finish(c, reserved, signal);
      const canonical = await canonicalize(bytes, c.sourceMime); active(signal);
      const own = new Uint8Array(canonical.buffer);
      if (own.length !== canonical.byteLength || announcementHash(own) !== canonical.sha256) return announcementFail("response");
      const prepared = parsePhotoBinding(await transport.rpc("prepare_profile_announcement_photo_v1", {...photoArgs(c),
        p_source_sha256: c.sourceSha256, p_source_bytes: c.sourceBytes, p_sha256: canonical.sha256,
        p_bytes: own.length, p_width: canonical.width, p_height: canonical.height, p_write_token: randomUUID()}, null, signal), c, true);
      active(signal);
      if (prepared.sha256 !== canonical.sha256 || prepared.bytes !== own.length || prepared.width !== canonical.width
        || prepared.height !== canonical.height || prepared.sourceSha256 !== c.sourceSha256 || prepared.sourceBytes !== c.sourceBytes)
        return announcementFail("response");
      if (prepared.writeAllowed) {
        try {await transport.writeObject(BUCKET, prepared.objectPath, own, signal);}
        catch {active(signal); /* An uncertain acknowledgement permits only an exact read. */}
      }
      active(signal);
      return finish(c, prepared, signal);
    },
    async verify(token: string, input: unknown, signal?: AbortSignal) {
      const c = copyAnnouncementPhoto(input);
      await transport.authenticate(token, c.expectedUserId, signal); active(signal);
      const binding = parsePhotoBinding(await transport.rpc("get_my_profile_announcement_photo_v1", photoArgs(c), token, signal), c);
      active(signal);
      return finish(c, binding, signal);
    },
  });
}
