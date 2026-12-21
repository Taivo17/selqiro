import {AdDraftError} from "../../../entities/advertising-draft/model/protocol";
import {validAdReviewDecisionReason, type AdReview, type AdReviewDetail, type AdReviewQueue, type AdReviewReasonBundle} from "../../../entities/advertising-review/model/protocol";
import type {ConversationActorContext} from "../../listing-conversation/model/useConversationActor";
import type {AdvertisingReviewClient, ReviewDecision} from "./client";

export type AdminReviewState = Readonly<{phase: "loading" | "ready" | "opening" | "deciding" | "checking" | "blocked";
  queue: AdReviewQueue | null; detail: AdReviewDetail | null;
  error: "loadFailed" | "forbidden" | "detailFailed" | "decisionFailed" | "conflict" | "outcomeUnknown" | null}>;
type Options = Readonly<{client: Pick<AdvertisingReviewClient, "list" | "detail" | "decide">;
  actor: () => ConversationActorContext | null; current: () => boolean; uuid?: () => string}>;
const empty = (): AdminReviewState => Object.freeze({phase: "loading", queue: null, detail: null, error: null});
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
  load = async (cursor: AdReviewQueue["nextCursor"] = null) => {
    if (this.pending) {await this.check(); return;}
    const actor = this.readyActor(); if (!actor) return;
    const operation = ++this.operation;
    this.publish({phase: "loading", detail: null, queue: null, error: null});
    try {
      const queue = await this.options.client.list(actor, cursor);
      if (this.current(actor, operation)) this.publish({phase: "ready", queue, error: null});
    } catch (error) {
      if (this.current(actor, operation)) this.publish({phase: "blocked", queue: null, detail: null,
        error: error instanceof AdDraftError && ["refused", "unauthorized"].includes(error.code) ? "forbidden" : "loadFailed"});
    } finally {this.interrupted(actor, operation);}
  };
  open = async (reviewId: string) => {
    const actor = this.readyActor();
    if (!actor || this.pending || !this.state.queue?.items.some(item => item.review.id === reviewId)) return;
    const operation = ++this.operation; this.publish({phase: "opening", detail: null, error: null});
    try {
      const detail = await this.options.client.detail(actor, reviewId);
      if (this.current(actor, operation)) {
        if (detail.review.id !== reviewId) throw new AdDraftError("outcome_unknown");
        this.publish({phase: "ready", detail, error: null});
      }
    } catch (error) {
      if (this.current(actor, operation)) {
        const forbidden = error instanceof AdDraftError && ["refused", "unauthorized"].includes(error.code);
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
        const forbidden = error instanceof AdDraftError && ["refused", "unauthorized"].includes(error.code);
        this.publish({phase: "blocked", detail: null, error: forbidden ? "forbidden" : "detailFailed",
          ...(forbidden ? {queue: null} : {})});
      }
    } finally {this.interrupted(actor, operation);}
  };
  private acceptDecision(detail: AdReviewDetail) {
    const command = this.pending;
    if (!command || detail.review.id !== command.reviewId) throw new AdDraftError("outcome_unknown");
    if (decisionMatches(detail.review, command)) {
      this.pending = null;
      this.publish({phase: "ready", detail, error: null, queue: this.state.queue ? {...this.state.queue,
        items: this.state.queue.items.filter(item => item.review.id !== command.reviewId)} : null});
    } else if (detail.review.status !== "pending" || detail.review.version !== command.expectedVersion) {
      this.pending = null; this.publish({phase: "blocked", detail, error: "conflict"});
    } else this.publish({phase: "blocked", detail, error: "outcomeUnknown"});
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
          : ["refused", "unauthorized"].includes(error.code) ? "forbidden" : "decisionFailed",
          ...(["refused", "unauthorized"].includes(error.code) ? {detail: null, queue: null} : {})}); return;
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
      if (this.current(actor, operation)) this.acceptDecision(detail);
    } catch (error) {if (this.current(actor, operation)) this.readbackFailed(error);}
    finally {this.interrupted(actor, operation);}
  };
  private readbackFailed(error: unknown) {
    const forbidden = error instanceof AdDraftError && ["refused", "unauthorized"].includes(error.code);
    this.publish({phase: "blocked", error: forbidden ? "forbidden" : "outcomeUnknown",
      ...(forbidden ? {detail: null, queue: null} : {})});
  }
  private interrupted(actor: ConversationActorContext, operation: number) {
    if (!this.disposed && this.options.current() && operation === this.operation && !this.current(actor, operation))
      this.publish({phase: "blocked", error: this.pending ? "outcomeUnknown" : "loadFailed"});
  }
  dispose = () => {this.disposed = true; this.operation++; this.pending = null; this.state = empty(); this.listeners.clear();};
}
