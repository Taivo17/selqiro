import "server-only";
import {reviewDestinationTarget} from "../../entities/advertising-draft/model/reviewDestination";
import {randomUUID} from "node:crypto";
import {AdDraftError, adDraftFail, copyAdDraftRead, parseAdDraftEnvelope, type AdDraftActor, type AdDraftRecord} from "../../entities/advertising-draft/model/protocol";
import {reviewText} from "../../entities/advertising-review/model/content";
import type {AdReview, AdReviewDetail} from "../../entities/advertising-review/model/protocol";
import {AD_REVIEW_AI_POLICY_VERSION, AD_REVIEW_AI_COMPOSITION_POLICY_VERSION,
  adReviewReasonTemplate, copyAdReviewAiRead, copyAdReviewAiAnalyze, copyAdReviewAiCompose,
  parseAdReviewAiStoredRead, parseAdReviewAiClaim, parseAdReviewAiJob, parseAdReviewAiAnalysis, parseAdReviewAiComposition,
  type AdReviewAiReadRequest, type AdReviewAiAnalyze, type AdReviewAiCompose, type AdReviewAiInput, type AdReviewAiJob,
  type AdReviewAiRead, type AdReviewAiUsage, type AdReviewAiError} from "../../entities/advertising-review-ai/model/protocol";
import {adActorArgs} from "../advertising-drafts/bindings";
import {activeAdDraft as active, executeAdDraft} from "../advertising-drafts/transport";
import {createAdDraftService} from "../advertising-drafts/service";
import {createAdReviewService} from "../advertising-review/service";
import type {MessageMediaConfig, MessageMediaFetch} from "../messaging-media/transport";
import {adReviewAiConfig, type AdReviewAiConfig} from "./config";
import {createAdReviewAiTransport, type AdReviewAiTransport} from "./transport";
import {createAdReviewAiProvider, AdReviewAiProviderError, type AdReviewAiProvider} from "./provider";
import {renderAdReviewAiImages} from "./images";

type Mode = "owner" | "admin";
type Options = Readonly<{fetcher?: MessageMediaFetch; transport?: AdReviewAiTransport; aiConfig?: AdReviewAiConfig | null;
  provider?: AdReviewAiProvider; reviews?: ReturnType<typeof createAdReviewService>; drafts?: ReturnType<typeof createAdDraftService>;
  renderImages?: typeof renderAdReviewAiImages; nextId?: () => string}>;
const args = (c: AdReviewAiReadRequest) => ({...adActorArgs(c), p_review_id: c.reviewId, p_expected_version: c.expectedVersion});
const actor = (c: AdDraftActor) => ({expectedUserId: c.expectedUserId, expectedIdentityId: c.expectedIdentityId});
const binding = (c: AdReviewAiReadRequest, review: AdReview, record: AdDraftRecord | null) => {
  if (review.id !== c.reviewId || review.version !== c.expectedVersion || review.status !== "pending" || !record?.draft?.photo
    || record.revision !== review.draftRevision || record.draft.draftId !== review.draftId || record.draft.contentRevision !== review.contentRevision)
    return adDraftFail("conflict");
  return record as AdDraftRecord & {draft: NonNullable<AdDraftRecord["draft"]> & {photo: NonNullable<NonNullable<AdDraftRecord["draft"]>["photo"]>}};
};
const zeroUsage = (): AdReviewAiUsage => ({inputTokens: 0, outputTokens: 0, totalTokens: 0, durationMs: 0});

export function createAdReviewAiService(config: MessageMediaConfig, options: Options = {}) {
  const transport = options.transport ?? createAdReviewAiTransport(config, options.fetcher);
  const ai = options.aiConfig === undefined ? adReviewAiConfig() : options.aiConfig;
  const provider = ai ? options.provider ?? createAdReviewAiProvider(ai) : null;
  const reviews = options.reviews ?? createAdReviewService(config, {fetcher: options.fetcher});
  const drafts = options.drafts ?? createAdDraftService(config, {fetcher: options.fetcher});
  const renderImages = options.renderImages ?? renderAdReviewAiImages;
  async function authenticate(token: string, c: AdDraftActor, signal?: AbortSignal) {
    const verified = await transport.authenticate(token, c.expectedUserId, signal); active(signal);
    if (verified !== c.expectedUserId) return adDraftFail("context_changed");
  }
  async function read(c: AdReviewAiReadRequest, signal?: AbortSignal): Promise<AdReviewAiRead> {
    const stored = parseAdReviewAiStoredRead(await transport.rpc("read_advertising_review_ai_v1", args(c), signal)); active(signal);
    if (stored.reviewId !== c.reviewId || stored.reviewVersion !== c.expectedVersion) return adDraftFail("outcome_unknown");
    // Older summaries can include a private card description or confuse ad
    // delivery with service coverage. A read never schedules a replacement.
    const job = stored.analysis;
    const analysis = job?.state === "completed" && job.policyVersion !== AD_REVIEW_AI_POLICY_VERSION ? null : job;
    return Object.freeze({...stored, analysis, configured: !!provider});
  }
  async function claim(c: AdReviewAiAnalyze, mode: Mode, kind: AdReviewAiJob["kind"], input: AdReviewAiInput | null, signal?: AbortSignal) {
    if (!ai || !provider) return null;
    const policy = kind === "analysis" ? AD_REVIEW_AI_POLICY_VERSION : AD_REVIEW_AI_COMPOSITION_POLICY_VERSION;
    const claimed = parseAdReviewAiClaim(await transport.rpc("claim_advertising_review_ai_v1", {...args(c),
      p_actor_mode: mode, p_request_id: c.requestId, p_kind: kind, p_policy_version: policy,
      p_model: ai.model, p_input: input}, signal)); active(signal);
    const job = claimed.job;
    if (job && (job.reviewId !== c.reviewId || job.reviewVersion !== c.expectedVersion || job.kind !== kind)
      || claimed.outcome === "claimed" && (!job || job.id !== c.requestId || job.model !== ai.model || job.policyVersion !== policy))
      return adDraftFail("outcome_unknown");
    if (claimed.outcome === "limited") return adDraftFail("unavailable");
    return claimed.outcome === "claimed" ? job : null;
  }
  async function saved(token: string, c: AdReviewAiReadRequest, mode: Mode, signal?: AbortSignal): Promise<AdReviewDetail> {
    if (mode === "admin") {
      const detail = await reviews.adminDetail(token, {...actor(c), reviewId: c.reviewId}, signal);
      binding(c, detail.review, detail.record); return detail;
    }
    const owner = await reviews.ownerRead(token, actor(c), signal), current = await drafts.ownerRead(token, actor(c), signal);
    active(signal);
    if (!owner.review) return adDraftFail("conflict");
    binding(c, owner.review, current.record);
    return {review: owner.review, record: current.record, identityId: c.expectedIdentityId};
  }
  async function run(token: string, c: AdReviewAiAnalyze, mode: Mode, job: AdReviewAiJob, input: AdReviewAiInput | null, signal?: AbortSignal) {
    if (!provider) return;
    let result: AdReviewAiJob["result"] = null, error: AdReviewAiError | null = null, usage = zeroUsage();
    const started = Date.now();
    try {
      const detail = await saved(token, c, mode, signal), record = binding(c, detail.review, detail.record);
      active(signal);
      if (job.kind === "analysis") {
        // Older submissions may predate the current disclosure guard.
        const {fields: f, presentation} = parseAdDraftEnvelope(record.draft.fields);
        if (!reviewDestinationTarget(f.destinationUrl)) return adDraftFail("refused");
        const photo = record.draft.photo, mobilePhoto = record.draft.mobilePhoto;
        const readPhoto = (photoId: string) => mode === "admin"
          ? reviews.adminPhoto(token, {...actor(c), reviewId: c.reviewId, expectedVersion: c.expectedVersion, photoId}, signal)
          : drafts.ownerPhoto(token, {...actor(c), revision: record.revision, photoId}, signal);
        const bytes = await readPhoto(photo.id);
        active(signal);
        const mobile = mobilePhoto ? {photo: mobilePhoto, bytes: await readPhoto(mobilePhoto.id)} : null;
        active(signal);
        const images = await renderImages(bytes, record.draft.fields, photo, signal, mobile); active(signal);
        // Final current-version read before sending private bytes to the provider.
        const current = await saved(token, c, mode, signal);
        if (JSON.stringify(current.record) !== JSON.stringify(record)) return adDraftFail("conflict");
        const fields = {...reviewText(presentation.format, f), advertiserName: f.advertiserName, destinationUrl: f.destinationUrl,
          communicationLanguage: detail.review.communicationLanguage, mobileUsesSeparateImage: !!mobile,
          imageViewsPresented: images.map(image => image.view)};
        const generated = await provider.analyze(fields, images, signal); usage = generated.usage;
        result = parseAdReviewAiAnalysis(generated.result);
        if (result.findings.some(finding => finding.view !== "text" && !images.some(image => image.view === finding.view)))
          throw new AdReviewAiProviderError("invalid_result");
      } else {
        if (!input || detail.review.communicationLanguage !== null && detail.review.communicationLanguage !== input.targetLanguage) return adDraftFail("input");
        if (input.sourceLanguage === input.targetLanguage) result = parseAdReviewAiComposition({...input, translatedText: input.sourceText});
        else {
          const generated = await provider.compose(input, signal); usage = generated.usage;
          result = parseAdReviewAiComposition(generated.result);
        }
        if (result.sourceText !== input.sourceText || result.sourceLanguage !== input.sourceLanguage || result.targetLanguage !== input.targetLanguage
          || result.reasonCode !== input.reasonCode) throw new AdReviewAiProviderError("invalid_result");
      }
    } catch (caught) {
      active(signal); // Unknown interrupted external work keeps its reservation.
      if (caught instanceof AdReviewAiProviderError && caught.uncertain) {
        await authenticate(token, c, signal); return;
      }
      result = null;
      error = caught instanceof AdReviewAiProviderError ? caught.code
        : caught instanceof AdDraftError && ["conflict", "refused", "context_changed", "unauthorized"].includes(caught.code)
          ? "interrupted" : "provider_failed";
    }
    active(signal);
    // The database rechecks account/profile authority; Auth also needs to recheck
    // the captured bearer after external work, since a session may be revoked.
    await authenticate(token, c, signal);
    usage = {...usage, durationMs: Math.min(60000, Math.max(0, Date.now() - started))};
    const finished = parseAdReviewAiJob(await transport.rpc("finish_advertising_review_ai_v1", {...args(c), p_actor_mode: mode,
      p_job_id: job.id, p_result: result, p_error: error, p_usage: usage}, signal)); active(signal);
    if (finished.id !== job.id || finished.reviewId !== c.reviewId || finished.reviewVersion !== c.expectedVersion
      || finished.kind !== job.kind || finished.state === "running" || finished.model !== job.model || finished.policyVersion !== job.policyVersion
      || finished.state !== "stale" && (JSON.stringify(finished.result) !== JSON.stringify(result) || finished.error !== error))
      return adDraftFail("outcome_unknown");
    // No decision RPC, destination request, publication or Energy operation.
  }
  return Object.freeze({
    read(token: string, value: unknown, signal?: AbortSignal) {return executeAdDraft(async () => {
      const c = copyAdReviewAiRead(value); await authenticate(token, c, signal); return read(c, signal);
    });},
    analyze(token: string, value: unknown, signal?: AbortSignal) {return executeAdDraft(async () => {
      const c = copyAdReviewAiAnalyze(value); await authenticate(token, c, signal);
      if (!provider) return read(c, signal);
      const job = await claim(c, "admin", "analysis", null, signal);
      if (job) await run(token, c, "admin", job, null, signal);
      return read(c, signal);
    });},
    compose(token: string, value: unknown, signal?: AbortSignal) {return executeAdDraft(async () => {
      const c: AdReviewAiCompose = copyAdReviewAiCompose(value); await authenticate(token, c, signal);
      if (!provider) return read(c, signal);
      const input = Object.freeze({reasonCode: c.reasonCode, sourceText: c.sourceText || adReviewReasonTemplate(c.reasonCode, c.sourceLanguage),
        sourceLanguage: c.sourceLanguage, targetLanguage: c.targetLanguage});
      parseAdReviewAiComposition({...input, translatedText: input.sourceText});
      const job = await claim(c, "admin", "composition", input, signal);
      if (job) await run(token, c, "admin", job, input, signal);
      return read(c, signal);
    });},
    prepareAutomatic(token: string, value: unknown, review: AdReview, signal?: AbortSignal) {return executeAdDraft(async () => {
      if (!provider) return null;
      const a = copyAdDraftRead(value);
      const c = copyAdReviewAiAnalyze({...a, reviewId: review.id, expectedVersion: review.version, requestId: (options.nextId ?? randomUUID)()});
      if (review.status !== "pending") return null;
      await authenticate(token, c, signal);
      const job = await claim(c, "owner", "analysis", null, signal);
      return job ? Object.freeze({run: (workSignal?: AbortSignal) => run(token, c, "owner", job, null, workSignal)}) : null;
    });},
  });
}
export type AdReviewAiService = ReturnType<typeof createAdReviewAiService>;
