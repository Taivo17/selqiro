import {AdDraftError} from "../../../entities/advertising-draft/model/protocol";
import type {AdReview, AdReviewOwnerRead, AdReviewLanguage} from "../../../entities/advertising-review/model/protocol";
import type {AdvertisingSavedVersion} from "../../advertising-draft/model/draftSession";
import type {ConversationActorContext} from "../../listing-conversation/model/useConversationActor";
import type {AdvertisingReviewClient, ReviewSubmission} from "./client";

export type OwnerReviewState = Readonly<{phase: "loading" | "ready" | "sending" | "checking" | "blocked";
  review: AdReview | null; currentRevision: string | null; error: "loadFailed" | "submitFailed" | "outcomeUnknown" | "conflict" | null}>;
type Options = Readonly<{client: Pick<AdvertisingReviewClient, "ownerRead" | "submit">;
  actor: () => ConversationActorContext | null; current: () => boolean;
  saved: () => AdvertisingSavedVersion | null; canSubmit: () => boolean; uuid?: () => string}>;
const empty = (): OwnerReviewState => Object.freeze({phase: "loading", review: null, currentRevision: null, error: null});
export const reviewMatchesSaved = (review: AdReview | null, saved: AdvertisingSavedVersion | null): boolean => !!review && !!saved
  && review.draftRevision === saved.revision && review.draftId === saved.draftId && review.contentRevision === saved.contentRevision;

/** Submits one confirmed persisted version. A missing write reply permits a
 * status read only; it never sends the submission again. */
export class OwnerAdvertisingReviewSession {
  private state = empty();
  private listeners = new Set<() => void>();
  private operation = 0;
  private disposed = false;
  private pending: ReviewSubmission | null = null;
  constructor(private readonly options: Options) {}
  getState = () => this.state;
  subscribe = (fn: () => void) => {this.listeners.add(fn); return () => {this.listeners.delete(fn);};};
  private publish(patch: Partial<OwnerReviewState>) {this.state = Object.freeze({...this.state, ...patch}); this.listeners.forEach(fn => fn());}
  private current(actor: ConversationActorContext, operation: number) {
    return !this.disposed && this.options.current() && this.options.actor() === actor && !actor.signal.aborted && operation === this.operation;
  }
  private accept(result: AdReviewOwnerRead) {
    const pending = this.pending;
    if (pending && result.review?.status !== "stale" && result.currentRevision === pending.revision
      && reviewMatchesSaved(result.review, pending)) {
      this.pending = null;
      if ((result.review?.communicationLanguage ?? null) !== pending.communicationLanguage) {
        this.publish({review: result.review, currentRevision: result.currentRevision, phase: "blocked", error: "conflict"}); return;
      }
    }
    // A changed persisted revision cannot be served or approved by the old submission.
    if (pending && result.currentRevision !== pending.revision) this.pending = null;
    this.publish({review: result.review, currentRevision: result.currentRevision,
      phase: this.pending ? "blocked" : "ready", error: this.pending ? "outcomeUnknown" : null});
  }
  refresh = async () => {
    const actor = this.options.actor();
    if (this.disposed || !this.options.current() || !actor || ["sending", "checking"].includes(this.state.phase)) return;
    const operation = ++this.operation;
    this.publish({phase: this.pending ? "checking" : "loading", error: null});
    try {
      const result = await this.options.client.ownerRead(actor);
      if (this.current(actor, operation)) this.accept(result);
    } catch {if (this.current(actor, operation)) this.publish({phase: "blocked", error: this.pending ? "outcomeUnknown" : "loadFailed"});}
    finally {
      if (!this.disposed && this.options.current() && operation === this.operation && !this.current(actor, operation))
        this.publish({phase: "blocked", error: this.pending ? "outcomeUnknown" : "loadFailed"});
    }
  };
  submit = async (communicationLanguage: AdReviewLanguage | null = null) => {
    const actor = this.options.actor(), saved = this.options.saved();
    if (this.disposed || !this.options.current() || !actor || this.pending || this.state.phase !== "ready"
      || !saved || !this.options.canSubmit() || saved.revision !== this.state.currentRevision
      || reviewMatchesSaved(this.state.review, saved) && this.state.review?.status !== "stale") return;
    const request = Object.freeze({...saved, communicationLanguage, requestId: this.options.uuid?.() ?? crypto.randomUUID()});
    this.pending = request; const operation = ++this.operation;
    this.publish({phase: "sending", error: null});
    try {
      const result = await this.options.client.submit(actor, request);
      if (!this.current(actor, operation)) return;
      if (!reviewMatchesSaved(result.review, request) || result.outcome !== "existing" && result.review.id !== request.requestId)
        throw new AdDraftError("outcome_unknown");
      if ((result.review.communicationLanguage ?? null) !== request.communicationLanguage) throw new AdDraftError("conflict");
      this.pending = null; this.publish({phase: "ready", review: result.review, currentRevision: request.revision, error: null});
    } catch (error) {
      if (!this.current(actor, operation)) return;
      if (error instanceof AdDraftError && ["input", "refused", "unauthorized", "context_changed", "conflict"].includes(error.code)) {
        this.pending = null; this.publish({phase: "blocked", error: error.code === "conflict" ? "conflict" : "submitFailed"}); return;
      }
      this.publish({phase: "checking", error: null});
      try {
        const result = await this.options.client.ownerRead(actor);
        if (this.current(actor, operation)) this.accept(result);
      } catch {if (this.current(actor, operation)) this.publish({phase: "blocked", error: "outcomeUnknown"});}
    } finally {
      if (!this.disposed && this.options.current() && operation === this.operation && !this.current(actor, operation))
        this.publish({phase: "blocked", error: this.pending ? "outcomeUnknown" : "loadFailed"});
    }
  };
  dispose = () => {this.disposed = true; this.operation++; this.pending = null; this.state = empty(); this.listeners.clear();};
}
