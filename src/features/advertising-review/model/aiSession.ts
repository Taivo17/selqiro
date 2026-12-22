import {AdDraftError} from "../../../entities/advertising-draft/model/protocol";
import type {AdReviewAiRead} from "../../../entities/advertising-review-ai/model/protocol";
import type {ConversationActorContext} from "../../listing-conversation/model/useConversationActor";
import type {AdvertisingReviewAiClient, ReviewAiBinding} from "./aiClient";
import type {ReviewInvalidation} from "./client";

export type ReviewAiError = "aiFailed" | "aiStale" | "aiForbidden";
export type ReviewAiState = Readonly<{phase: "loading" | "ready" | "running"; value: AdReviewAiRead | null;
  error: ReviewAiError | null; pending: boolean}>;
type Options = Readonly<{client: Pick<AdvertisingReviewAiClient, "read" | "analyze">; binding: ReviewAiBinding;
  actor: () => ConversationActorContext | null; current: () => boolean; uuid?: () => string;
  onInvalidated?: (failure: ReviewInvalidation) => void}>;
const empty = (): ReviewAiState => Object.freeze({phase: "loading", value: null, error: null, pending: false});
const failure = (error: unknown): ReviewAiError => error instanceof AdDraftError && error.code === "conflict" ? "aiStale"
  : error instanceof AdDraftError && ["unauthorized", "refused", "context_changed"].includes(error.code) ? "aiForbidden" : "aiFailed";

/** AI assistance has its own lifecycle. It cannot change a human decision or
 * launch a second paid request to resolve an uncertain first response. */
export class AdvertisingReviewAiSession {
  private state = empty();
  private listeners = new Set<() => void>();
  private operation = 0;
  private active = false;
  private disposed = false;
  private pendingRequest: string | null = null;
  constructor(private readonly options: Options) {}
  getState = () => this.state;
  subscribe = (fn: () => void) => {this.listeners.add(fn); return () => {this.listeners.delete(fn);};};
  private publish(patch: Partial<ReviewAiState>) {this.state = Object.freeze({...this.state, ...patch}); this.listeners.forEach(fn => fn());}
  private current(actor: ConversationActorContext, operation: number) {
    return !this.disposed && this.options.current() && this.options.actor() === actor && !actor.signal.aborted && operation === this.operation;
  }
  private invalidate(actor: ConversationActorContext, error: unknown) {
    if (error instanceof AdDraftError && ["conflict", "unauthorized", "refused", "context_changed"].includes(error.code))
      this.options.onInvalidated?.({actor, ...this.options.binding, code: error.code as ReviewInvalidation["code"]});
  }
  private accept(value: AdReviewAiRead, direct = false) {
    if (value.reviewId !== this.options.binding.reviewId || value.reviewVersion !== this.options.binding.expectedVersion)
      throw new AdDraftError("conflict");
    const job = value.analysis;
    if (direct && !value.configured && !job) this.pendingRequest = null;
    const interrupted = job?.state === "failed" && job.error === "interrupted" && job.finishedAt === null;
    if (job?.state !== "running" && !interrupted && (!this.pendingRequest || job)) this.pendingRequest = null;
    this.publish({phase: "ready", value, error: null, pending: !!this.pendingRequest || job?.state === "running" || interrupted});
  }
  load = async () => {
    const actor = this.options.actor();
    if (this.disposed || !this.options.current() || !actor || this.active) return;
    this.active = true; const operation = ++this.operation;
    this.publish({phase: "loading", error: null});
    try {
      const value = await this.options.client.read(actor, this.options.binding);
      if (this.current(actor, operation)) this.accept(value);
    } catch (error) {
      if (this.current(actor, operation)) {this.publish({phase: "ready", error: failure(error), value: null}); this.invalidate(actor, error);}
    } finally {this.finish(actor, operation);}
  };
  analyze = async () => {
    if (this.pendingRequest || this.state.pending) {await this.load(); return;}
    const actor = this.options.actor();
    if (this.disposed || !this.options.current() || !actor || this.active || !this.state.value?.configured) return;
    this.active = true; const operation = ++this.operation;
    this.pendingRequest = this.options.uuid?.() ?? crypto.randomUUID();
    this.publish({phase: "running", pending: true, error: null});
    try {
      const value = await this.options.client.analyze(actor, {...this.options.binding, requestId: this.pendingRequest});
      if (this.current(actor, operation)) this.accept(value, true);
    } catch (error) {
      if (!this.current(actor, operation)) return;
      if (error instanceof AdDraftError && ["input", "unauthorized", "context_changed", "conflict", "refused"].includes(error.code)) {
        this.pendingRequest = null; this.publish({phase: "ready", pending: false, error: failure(error), value: null}); this.invalidate(actor, error); return;
      }
      try {
        const value = await this.options.client.read(actor, this.options.binding);
        if (this.current(actor, operation)) this.accept(value);
      } catch (readError) {
        if (this.current(actor, operation)) {this.publish({phase: "ready", pending: true, value: null, error: failure(readError)}); this.invalidate(actor, readError);}
      }
    } finally {this.finish(actor, operation);}
  };
  private finish(actor: ConversationActorContext, operation: number) {
    if (operation === this.operation) this.active = false;
    if (!this.disposed && this.options.current() && operation === this.operation && !this.current(actor, operation))
      this.publish({phase: "ready", value: null, error: "aiForbidden"});
  }
  dispose = () => {this.disposed = true; this.operation++; this.pendingRequest = null; this.state = empty(); this.listeners.clear();};
}
