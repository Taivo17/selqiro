import "server-only";
import {randomUUID} from "node:crypto";
import {adDraftFail, copyAdDraftRead, parseAdDraftFields, type AdDraftActor, type AdDraftRecord} from "../../entities/advertising-draft/model/protocol";
import type {AdReview} from "../../entities/advertising-review/model/protocol";
import {AD_LINK_SAFETY_POLICY_VERSION, copyAdLinkSafetyRead, copyAdLinkSafetyCheck, parseAdLinkSafetyStoredRead,
  parseAdLinkSafetyClaim, parseAdLinkSafetyJob, parseAdLinkSafetyResult, type AdLinkSafetyReadRequest,
  type AdLinkSafetyCheck, type AdLinkSafetyJob, type AdLinkSafetyResult, type AdLinkSafetyRead,
  type AdLinkSafetyMode, type AdLinkSafetyError} from "../../entities/advertising-link-safety/model/protocol";
import {adActorArgs} from "../advertising-drafts/bindings";
import {activeAdDraft as active, executeAdDraft} from "../advertising-drafts/transport";
import {createAdDraftService} from "../advertising-drafts/service";
import {createAdReviewService} from "../advertising-review/service";
import type {MessageMediaConfig, MessageMediaFetch} from "../messaging-media/transport";
import {adLinkSafetyConfig, type AdLinkSafetyConfig} from "./config";
import {createAdLinkSafetyTransport, type AdLinkSafetyTransport} from "./transport";
import {createAdLinkSafetyProvider, AdLinkSafetyProviderError} from "./provider";
import {adLinkSafetyTarget} from "./target";

type Options = Readonly<{fetcher?: MessageMediaFetch; transport?: AdLinkSafetyTransport; linkConfig?: AdLinkSafetyConfig | null;
  provider?: ReturnType<typeof createAdLinkSafetyProvider>; reviews?: ReturnType<typeof createAdReviewService>;
  drafts?: ReturnType<typeof createAdDraftService>; nextId?: () => string; now?: () => number}>;
const actor = (c: AdDraftActor) => ({expectedUserId: c.expectedUserId, expectedIdentityId: c.expectedIdentityId});
const args = (c: AdLinkSafetyReadRequest, mode: AdLinkSafetyMode) => ({...adActorArgs(c), p_actor_mode: mode,
  p_review_id: c.reviewId, p_expected_version: c.expectedVersion});
function savedBinding(c: AdLinkSafetyReadRequest, job: AdLinkSafetyJob, review: AdReview, record: AdDraftRecord | null) {
  // A content approval changes review.version but not the saved creative. The
  // database claim and finish bind the original version and immutable snapshot.
  if (review.id !== c.reviewId || !["pending", "approved"].includes(review.status) || !record?.draft?.photo
    || job.reviewId !== review.id || job.draftRevision !== review.draftRevision || record.revision !== review.draftRevision
    || record.draft.draftId !== review.draftId || record.draft.contentRevision !== review.contentRevision)
    return adDraftFail("conflict");
  return record.draft;
}
export function createAdLinkSafetyService(config: MessageMediaConfig, options: Options = {}) {
  const transport = options.transport ?? createAdLinkSafetyTransport(config, options.fetcher);
  const settings = options.linkConfig === undefined ? adLinkSafetyConfig() : options.linkConfig;
  const provider = settings ? options.provider ?? createAdLinkSafetyProvider(settings) : null;
  const reviews = options.reviews ?? createAdReviewService(config, {fetcher: options.fetcher});
  const drafts = options.drafts ?? createAdDraftService(config, {fetcher: options.fetcher});
  const now = options.now ?? Date.now;
  async function authenticate(token: string, c: AdDraftActor, signal?: AbortSignal) {
    const verified = await transport.authenticate(token, c.expectedUserId, signal); active(signal);
    if (verified !== c.expectedUserId) return adDraftFail("context_changed");
  }
  async function read(c: AdLinkSafetyReadRequest, mode: AdLinkSafetyMode, signal?: AbortSignal): Promise<AdLinkSafetyRead> {
    const stored = parseAdLinkSafetyStoredRead(await transport.rpc("read_advertising_link_safety_v1", args(c, mode), signal)); active(signal);
    if (stored.reviewId !== c.reviewId || stored.reviewVersion !== c.expectedVersion) return adDraftFail("outcome_unknown");
    return Object.freeze({...stored, configured: !!provider});
  }
  async function claim(c: AdLinkSafetyCheck, mode: AdLinkSafetyMode, signal?: AbortSignal) {
    if (!provider) return null;
    const claimed = parseAdLinkSafetyClaim(await transport.rpc("claim_advertising_link_safety_v1", {...args(c, mode),
      p_request_id: c.requestId, p_policy_version: AD_LINK_SAFETY_POLICY_VERSION}, signal)); active(signal);
    if (claimed.job && claimed.job.reviewId !== c.reviewId || claimed.outcome === "claimed" && claimed.job!.id !== c.requestId)
      return adDraftFail("outcome_unknown");
    if (claimed.outcome === "limited") return adDraftFail("unavailable");
    return claimed.outcome === "claimed" ? claimed.job : null;
  }
  async function savedTarget(token: string, c: AdLinkSafetyReadRequest, mode: AdLinkSafetyMode, job: AdLinkSafetyJob, signal?: AbortSignal) {
    let review: AdReview, record: AdDraftRecord | null;
    if (mode === "admin") {
      const detail = await reviews.adminDetail(token, {...actor(c), reviewId: c.reviewId}, signal);
      review = detail.review; record = detail.record;
    } else {
      const owner = await reviews.ownerRead(token, actor(c), signal);
      if (!owner.review) return adDraftFail("conflict");
      review = owner.review; record = (await drafts.ownerRead(token, actor(c), signal)).record;
    }
    active(signal);
    const draft = savedBinding(c, job, review, record);
    return adLinkSafetyTarget(parseAdDraftFields(draft.fields).destinationUrl);
  }
  async function run(token: string, c: AdLinkSafetyCheck, mode: AdLinkSafetyMode, job: AdLinkSafetyJob, signal?: AbortSignal) {
    if (!provider) return;
    let result: AdLinkSafetyResult | null = null, error: AdLinkSafetyError | null = null, retryAfterMs = 60000, providerAttempted = false;
    try {
      const target = await savedTarget(token, c, mode, job, signal); active(signal);
      if (!target) error = "invalid_url";
      else {
        providerAttempted = true;
        result = parseAdLinkSafetyResult(await provider.lookup(target, signal)); active(signal);
        if (result.expiresAt <= now() || result.checkedAt > now() + 30000) throw new AdLinkSafetyProviderError("invalid_result", true);
      }
    } catch (caught) {
      active(signal); // An aborted request keeps its durable, counted reservation.
      result = null;
      // Saved-context failures precede Google I/O and must not impose a shared
      // provider backoff. The durable reservation remains counted either way.
      if (!providerAttempted) error = "interrupted";
      else if (caught instanceof AdLinkSafetyProviderError) {
        error = caught.code;
        retryAfterMs = caught.retryAfterMs;
      } else error = "invalid_result";
    }
    active(signal);
    // A logout/revocation during the provider request must not write or expose
    // a result. The RPC independently checks active identity and saved snapshot.
    await authenticate(token, c, signal);
    const finished = parseAdLinkSafetyJob(await transport.rpc("finish_advertising_link_safety_v1", {...args(c, mode),
      p_job_id: job.id, p_result: result, p_error: error, p_retry_after_ms: retryAfterMs}, signal)); active(signal);
    if (finished.id !== job.id || finished.reviewId !== job.reviewId || finished.draftRevision !== job.draftRevision
      || finished.policyVersion !== job.policyVersion || finished.source !== "lookup" || finished.state === "running"
      || finished.state !== "stale" && (JSON.stringify(finished.result) !== JSON.stringify(result) || finished.error !== error))
      return adDraftFail("outcome_unknown");
    // No target webpage fetch, redirect following, content approval, public
    // activation or Energy operation belongs to this provider-only service.
  }
  async function readAction(token: string, input: unknown, mode: AdLinkSafetyMode, signal?: AbortSignal) {
    return executeAdDraft(async () => {
      const c = copyAdLinkSafetyRead(input); await authenticate(token, c, signal); return read(c, mode, signal);
    });
  }
  async function checkAction(token: string, input: unknown, mode: AdLinkSafetyMode, signal?: AbortSignal) {
    return executeAdDraft(async () => {
      const c = copyAdLinkSafetyCheck(input); await authenticate(token, c, signal);
      const job = await claim(c, mode, signal);
      if (job) await run(token, c, mode, job, signal);
      return read(c, mode, signal);
    });
  }
  return Object.freeze({
    ownerRead: (token: string, input: unknown, signal?: AbortSignal) => readAction(token, input, "owner", signal),
    adminRead: (token: string, input: unknown, signal?: AbortSignal) => readAction(token, input, "admin", signal),
    ownerCheck: (token: string, input: unknown, signal?: AbortSignal) => checkAction(token, input, "owner", signal),
    adminCheck: (token: string, input: unknown, signal?: AbortSignal) => checkAction(token, input, "admin", signal),
    prepareAutomatic(token: string, value: unknown, review: AdReview, signal?: AbortSignal) {return executeAdDraft(async () => {
      if (!provider || review.status !== "pending") return null;
      const a = copyAdDraftRead(value);
      const c = copyAdLinkSafetyCheck({...a, reviewId: review.id, expectedVersion: review.version, requestId: (options.nextId ?? randomUUID)()});
      await authenticate(token, c, signal);
      const job = await claim(c, "owner", signal);
      return job ? Object.freeze({run: (workSignal?: AbortSignal) => run(token, c, "owner", job, workSignal)}) : null;
    });},
  });
}
export type AdLinkSafetyService = ReturnType<typeof createAdLinkSafetyService>;
