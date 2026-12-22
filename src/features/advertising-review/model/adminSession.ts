import {AdDraftError} from "../../../entities/advertising-draft/model/protocol";
import {validAdReviewDecisionReason, type AdReview, type AdReviewDetail, type AdReviewQueue, type AdReviewReasonBundle} from "../../../entities/advertising-review/model/protocol";
import type {ConversationActorContext} from "../../listing-conversation/model/useConversationActor";
import type {AdvertisingReviewClient, ReviewDecision, ReviewInvalidation} from "./client";

export type AdminReviewState = Readonly<{phase: "loading" | "ready" | "opening" | "deciding" | "checking" | "blocked";
  queue: AdReviewQueue | null; detail: AdReviewDetail | null;
  error: "loadFailed" | "forbidden" | "detailFailed" | "decisionFailed" | "conflict" | "reviewChanged" | "outcomeUnknown" | null}>;
type Options = Readonly<{client: Pick<AdvertisingReviewClient, "list" | "detail" | "decide">;
  actor: () => ConversationActorContext | null; current: () => boolean; uuid?: () => string}>;
const empty = (): AdminReviewState => Object.freeze({phase: "loading", queue: null, detail: null, error: null});
const denied = (error: unknown) => error instanceof AdDraftError && ["refused", "unauthorized", "context_changed"].includes(error.code);
export const sameReviewReasonBundle = (left: AdReviewReasonBundle | null | undefined, right: AdReviewReasonBundle | null | undefined) =>
  !left && !right || !!left && !!right && left.sourceText === right.sourceText && left.sourceLanguage === right.sourceLanguage
    && left.translatedText === right.translatedText && left.targetLanguage === right.targetLanguage;
export const decisionMatches = (review: AdReview, command: ReviewDecision) => review.id === command.reviewId
  && review.version === command.requestId && review.status === command.decision && review.reason === command.reason && sameReviewReasonBundle(review.reasonBundle, command.reasonBundle);

/** A human decision is bound to the exact reviewed revision and request id.
 * Unknown writes are observed through a private detail read, never retried. */
export class AdminAdvertisingReviewSession {
  private state = empty();
  private listeners = new Set<() => void>();
  private operation = 0;
  private disposed = false;
  private pending: ReviewDecision | null = null;
  private invalidation: ReviewInvalidation | null = null;
  constructor(private readonly options: Options) {}
  getState = () => this.state;
  subscribe = (fn: () => void) => {this.listeners.add(fn); return () => {this.listeners.delete(fn);};};
  private publish(patch: Partial<AdminReviewState>) {this.state = Object.freeze({...this.state, ...patch}); this.listeners.forEach(fn => fn());}
  private current(actor: ConversationActorContext, operation: number) {
    return !this.disposed && this.options.current() && this.options.actor() === actor && !actor.signal.aborted && operation === this.operation;
  }
  private readyActor() {
    if (this.disposed || !this.options.current() || ["opening", "deciding", "checking"].includes(this.state.phase)) return null;
    return this.options.actor();
  }
  /** A child photo/helper learned that this exact selected review is stale or
   * inaccessible. Retire the entire detail without replaying any old request.
   * An already-sent decision keeps its request id until its receipt/readback. */
  invalidate = (failure: ReviewInvalidation) => {
    const detail = this.state.detail;
    if (this.disposed || !this.options.current() || this.options.actor() !== failure.actor || failure.actor.signal.aborted) return;
    const selected = detail?.review.id === failure.reviewId && detail.review.version === failure.expectedVersion;
    const retired = this.invalidation?.actor === failure.actor && this.invalidation.reviewId === failure.reviewId
      && this.invalidation.expectedVersion === failure.expectedVersion;
    if (!selected && !retired) return;
    // Sibling reads can settle before React unmounts the detail. A later access
    // denial must still clear the queue; an old conflict cannot weaken a denial.
    if (retired && (failure.code === "conflict" || this.invalidation?.code !== "conflict")) return;
    this.invalidation = failure;
    const pendingReadOrWrite = !!this.pending && ["deciding", "checking"].includes(this.state.phase);
    if (!pendingReadOrWrite) this.operation++;
    this.publish({phase: pendingReadOrWrite ? this.state.phase : "blocked", detail: null,
      queue: failure.code === "conflict" && this.state.queue ? {...this.state.queue,
        items: this.state.queue.items.filter(item => item.review.id !== failure.reviewId)} : null,
      error: failure.code === "conflict" ? "reviewChanged" : "forbidden"});
  };
  /** Context revalidation may bootstrap an unused view, but a rejected version
   * always needs a deliberate refresh/open before private media can load again. */
  resume = async () => {
    if (this.invalidation || this.state.phase === "blocked") return;
    await this.refresh();
  };
  load = async (cursor: AdReviewQueue["nextCursor"] = null) => {
    if (this.pending) {await this.check(); return;}
    const actor = this.readyActor(); if (!actor) return;
    this.invalidation = null;
    const operation = ++this.operation;
    this.publish({phase: "loading", detail: null, queue: null, error: null});
    try {
      const queue = await this.options.client.list(actor, cursor);
      if (this.current(actor, operation)) this.publish({phase: "ready", queue, error: null});
    } catch (error) {
      if (this.current(actor, operation)) this.publish({phase: "blocked", queue: null, detail: null,
        error: denied(error) ? "forbidden" : "loadFailed"});
    } finally {this.interrupted(actor, operation);}
  };
  open = async (reviewId: string) => {
    const actor = this.readyActor();
    if (!actor || this.pending || !this.state.queue?.items.some(item => item.review.id === reviewId)) return;
    this.invalidation = null;
    const operation = ++this.operation; this.publish({phase: "opening", detail: null, error: null});
    try {
      const detail = await this.options.client.detail(actor, reviewId);
      if (this.current(actor, operation)) {
        if (detail.review.id !== reviewId) throw new AdDraftError("outcome_unknown");
        this.publish({phase: "ready", detail, error: null});
      }
    } catch (error) {
      if (this.current(actor, operation)) {
        const forbidden = denied(error);
        this.publish({phase: "blocked", detail: null, error: forbidden ? "forbidden" : "detailFailed",
          ...(forbidden ? {queue: null} : {})});
      }
    } finally {this.interrupted(actor, operation);}
  };
  refresh = async () => {
    if (this.pending) {await this.check(); return;}
    const reviewId = this.state.detail?.review.id;
    if (!reviewId) {await this.load(); return;}
    const actor = this.readyActor(); if (!actor) return;
    const operation = ++this.operation; this.publish({phase: "opening", error: null});
    try {
      const detail = await this.options.client.detail(actor, reviewId);
      if (this.current(actor, operation)) {
        if (detail.review.id !== reviewId) throw new AdDraftError("outcome_unknown");
        this.publish({phase: "ready", detail, error: null});
      }
    } catch (error) {
      if (this.current(actor, operation)) {
        const forbidden = denied(error);
        this.publish({phase: "blocked", detail: null, error: forbidden ? "forbidden" : "detailFailed",
          ...(forbidden ? {queue: null} : {})});
      }
    } finally {this.interrupted(actor, operation);}
  };
  private acceptDecision(detail: AdReviewDetail, explicitReadback = false) {
    const command = this.pending;
    if (!command || detail.review.id !== command.reviewId) throw new AdDraftError("outcome_unknown");
    if (decisionMatches(detail.review, command)) {
      this.pending = null;
      const invalidation = explicitReadback ? null : this.invalidation;
      if (explicitReadback) this.invalidation = null;
      this.publish({phase: invalidation ? "blocked" : "ready", detail: invalidation ? null : detail,
        error: invalidation ? invalidation.code === "conflict" ? "reviewChanged" : "forbidden" : null, queue: this.state.queue ? {...this.state.queue,
        items: this.state.queue.items.filter(item => item.review.id !== command.reviewId)} : null});
    } else if (detail.review.status !== "pending" || detail.review.version !== command.expectedVersion) {
      this.pending = null; this.publish({phase: "blocked", detail: null, error: "conflict"});
    } else this.publish({phase: "blocked", detail: this.invalidation ? null : detail, error: "outcomeUnknown"});
  }
  decide = async (decision: ReviewDecision["decision"], reason: string, imageReady: boolean, reasonBundle: AdReviewReasonBundle | null = null) => {
    const actor = this.readyActor(), detail = this.state.detail, trimmed = reason.trim();
    const text = decision === "approved" && !trimmed ? null : trimmed;
    if (!actor || this.pending || this.state.phase !== "ready" || !detail?.record?.draft || detail.review.status !== "pending"
      || !validAdReviewDecisionReason(decision, text) || decision === "approved" && !imageReady) return;
    const command: ReviewDecision = Object.freeze({reviewId: detail.review.id, expectedVersion: detail.review.version,
      decision, reason: text, reasonBundle: decision === "approved" ? null : reasonBundle, requestId: this.options.uuid?.() ?? crypto.randomUUID()});
    this.pending = command; const operation = ++this.operation;
    this.publish({phase: "deciding", error: null});
    try {
      const result = await this.options.client.decide(actor, command);
      if (!this.current(actor, operation)) return;
      if (!decisionMatches(result.review, command) || result.review.draftRevision !== detail.review.draftRevision)
        throw new AdDraftError("outcome_unknown");
      this.acceptDecision({...detail, review: result.review});
    } catch (error) {
      if (!this.current(actor, operation)) return;
      if (error instanceof AdDraftError && ["input", "refused", "unauthorized", "context_changed", "conflict"].includes(error.code)) {
        this.pending = null;
        this.publish({phase: "blocked", error: error.code === "conflict" ? "conflict"
          : denied(error) ? "forbidden" : "decisionFailed",
          ...(denied(error) ? {detail: null, queue: null} : error.code === "conflict" ? {detail: null} : {})}); return;
      }
      if (this.invalidation) {
        this.publish({phase: "blocked", detail: null, error: this.invalidation.code === "conflict" ? "outcomeUnknown" : "forbidden"}); return;
      }
      this.publish({phase: "checking", error: null});
      try {
        const result = await this.options.client.detail(actor, command.reviewId);
        if (this.current(actor, operation)) this.acceptDecision(result);
      } catch (error) {if (this.current(actor, operation)) this.readbackFailed(error);}
    } finally {this.interrupted(actor, operation);}
  };
  check = async () => {
    const actor = this.readyActor(), command = this.pending;
    if (!actor || !command) return;
    const operation = ++this.operation; this.publish({phase: "checking", error: null});
    try {
      const detail = await this.options.client.detail(actor, command.reviewId);
      if (this.current(actor, operation)) this.acceptDecision(detail, true);
    } catch (error) {if (this.current(actor, operation)) this.readbackFailed(error);}
    finally {this.interrupted(actor, operation);}
  };
  private readbackFailed(error: unknown) {
    const forbidden = denied(error);
    this.publish({phase: "blocked", error: forbidden ? "forbidden" : "outcomeUnknown",
      ...(forbidden ? {detail: null, queue: null} : {})});
  }
  private interrupted(actor: ConversationActorContext, operation: number) {
    if (!this.disposed && this.options.current() && operation === this.operation && !this.current(actor, operation))
      this.publish({phase: "blocked", error: this.pending ? "outcomeUnknown" : "loadFailed"});
  }
  dispose = () => {this.disposed = true; this.operation++; this.pending = null; this.invalidation = null; this.state = empty(); this.listeners.clear();};
}
