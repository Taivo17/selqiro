import "server-only";
import {adDraftFail, adDraftObjectPath, adDraftRecord, adDraftUuid} from "../../entities/advertising-draft/model/protocol";
import {parseAdDraftPhoto, parseAdDraftRead} from "../../entities/advertising-draft/model/readParsers";
import {copyAdReviewRead, copyAdReviewSubmit, copyAdReviewList, copyAdReviewDetail, copyAdReviewDecision,
  copyAdReviewPhoto, type AdReviewPhotoRequest} from "../../entities/advertising-review/model/protocol";
import {parseAdReviewOwnerRead, parseAdReviewMutation, parseAdReviewQueue, parseAdReviewDetail} from "../../entities/advertising-review/model/readers";
import {adReviewSubmissionReady} from "../../entities/advertising-review/model/completeness";
import {AD_DRAFT_BUCKET, adActorArgs} from "../advertising-drafts/bindings";
import {activeAdDraft as active, executeAdDraft} from "../advertising-drafts/transport";
import {adDraftHash} from "../advertising-drafts/imageCodec";
import type {MessageMediaConfig, MessageMediaFetch} from "../messaging-media/transport";
import {createAdReviewTransport, type AdReviewTransport} from "./transport";

function parsePhotoBinding(value: unknown, command: AdReviewPhotoRequest) {
  const r = adDraftRecord(value, ["reviewId", "version", "identityId", "photo", "objectPath"], "outcome_unknown");
  const photo = parseAdDraftPhoto(r.photo);
  if (r.reviewId !== command.reviewId || r.version !== command.expectedVersion || photo.id !== command.photoId
    || !adDraftUuid(r.identityId) || r.objectPath !== adDraftObjectPath(r.identityId, photo.id)) return adDraftFail("outcome_unknown");
  return Object.freeze({reviewId: r.reviewId, version: r.version, identityId: r.identityId, photo, objectPath: r.objectPath as string});
}
export function createAdReviewService(config: MessageMediaConfig, options: {fetcher?: MessageMediaFetch; transport?: AdReviewTransport} = {}) {
  const transport = options.transport ?? createAdReviewTransport(config, options.fetcher);
  return Object.freeze({
    ownerRead(token: string, input: unknown, signal?: AbortSignal) {return executeAdDraft(async () => {
      const command = copyAdReviewRead(input), user = await transport.authenticate(token, command.expectedUserId, signal); active(signal);
      const response = await transport.rpc("get_my_advertising_review_v2", adActorArgs(command, user), signal); active(signal);
      return parseAdReviewOwnerRead(response);
    });},
    submit(token: string, input: unknown, signal?: AbortSignal) {return executeAdDraft(async () => {
      const command = copyAdReviewSubmit(input), user = await transport.authenticate(token, command.expectedUserId, signal); active(signal);
      const args = adActorArgs(command, user);
      const {record} = parseAdDraftRead(await transport.readDraft(args, signal)); active(signal);
      if (!record?.draft || record.revision !== command.revision || record.draft.draftId !== command.draftId
        || record.draft.contentRevision !== command.contentRevision) return adDraftFail("conflict");
      if (!adReviewSubmissionReady(record)) return adDraftFail("input");
      const result = parseAdReviewMutation(await transport.rpc("submit_my_advertising_review_v2", {...args,
        p_expected_revision: command.revision, p_draft_id: command.draftId, p_content_revision: command.contentRevision,
        p_request_id: command.requestId, p_communication_language: command.communicationLanguage ?? null}, signal)); active(signal);
      const review = result.review;
      if (review.draftRevision !== command.revision || review.draftId !== command.draftId || review.contentRevision !== command.contentRevision
        || command.communicationLanguage != null && review.communicationLanguage !== command.communicationLanguage
        || review.status === "stale" || (result.outcome === "applied" && (review.id !== command.requestId
          || review.version !== command.requestId || review.status !== "pending"))) return adDraftFail("outcome_unknown");
      return result;
    });},
    adminList(token: string, input: unknown, signal?: AbortSignal) {return executeAdDraft(async () => {
      const command = copyAdReviewList(input), user = await transport.authenticate(token, command.expectedUserId, signal); active(signal);
      const result = parseAdReviewQueue(await transport.rpc("get_advertising_review_queue_v2", {...adActorArgs(command, user),
        p_after_submitted_at: command.cursor?.submittedAt ?? null, p_after_id: command.cursor?.id ?? null}, signal)); active(signal);
      if (command.cursor && result.items.some(item => item.review.submittedAt < command.cursor!.submittedAt
        || item.review.submittedAt === command.cursor!.submittedAt && item.review.id <= command.cursor!.id)) return adDraftFail("outcome_unknown");
      return result;
    });},
    adminDetail(token: string, input: unknown, signal?: AbortSignal) {return executeAdDraft(async () => {
      const command = copyAdReviewDetail(input), user = await transport.authenticate(token, command.expectedUserId, signal); active(signal);
      const result = parseAdReviewDetail(await transport.rpc("get_advertising_review_detail_v2", {...adActorArgs(command, user),
        p_review_id: command.reviewId}, signal)); active(signal);
      if (result.review.id !== command.reviewId) return adDraftFail("outcome_unknown");
      return result;
    });},
    adminDecide(token: string, input: unknown, signal?: AbortSignal) {return executeAdDraft(async () => {
      const command = copyAdReviewDecision(input), user = await transport.authenticate(token, command.expectedUserId, signal); active(signal);
      const result = parseAdReviewMutation(await transport.rpc("decide_advertising_review_v2", {...adActorArgs(command, user),
        p_review_id: command.reviewId, p_expected_version: command.expectedVersion, p_decision: command.decision,
        p_reason: command.reason, p_request_id: command.requestId, p_reason_bundle: command.reasonBundle ?? null}, signal)); active(signal);
      if (result.outcome === "existing" || result.review.id !== command.reviewId || result.review.version !== command.requestId
        || result.review.status !== command.decision || result.review.reason !== command.reason
        || JSON.stringify(result.review.reasonBundle) !== JSON.stringify(command.reasonBundle ?? null)) return adDraftFail("outcome_unknown");
      return result;
    });},
    adminPhoto(token: string, input: unknown, signal?: AbortSignal) {return executeAdDraft(async () => {
      const command = copyAdReviewPhoto(input), user = await transport.authenticate(token, command.expectedUserId, signal); active(signal);
      const args = {...adActorArgs(command, user), p_review_id: command.reviewId, p_expected_version: command.expectedVersion, p_photo_id: command.photoId};
      const binding = async () => {const result = await transport.rpc("get_advertising_review_photo_v1", args, signal); active(signal); return parsePhotoBinding(result, command);};
      const before = await binding();
      const object = await transport.readObject(AD_DRAFT_BUCKET, before.objectPath, before.photo.byteLength, signal); active(signal);
      if (object.status !== 200 || object.bytes.byteLength !== before.photo.byteLength || adDraftHash(object.bytes) !== before.photo.sha256)
        return adDraftFail("outcome_unknown");
      const after = await binding();
      if (JSON.stringify(before) !== JSON.stringify(after)) return adDraftFail("refused");
      return object.bytes;
    });},
  });
}
