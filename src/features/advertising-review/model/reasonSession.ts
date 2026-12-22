import {AdDraftError} from "../../../entities/advertising-draft/model/protocol";
import {validAdReviewReason, type AdReviewLanguage, type AdReviewReasonBundle} from "../../../entities/advertising-review/model/protocol";
import {adReviewReasonTemplate, type AdReviewAiComposition, type AdReviewAiRead, type AdReviewAiReasonCode} from "../../../entities/advertising-review-ai/model/protocol";
import type {ConversationActorContext} from "../../listing-conversation/model/useConversationActor";
import type {AdvertisingReviewAiClient, ReviewAiBinding, ReviewAiCompose} from "./aiClient";
import type {ReviewInvalidation} from "./client";

type SourceLanguage = "et" | "en";
export type ReviewReasonState = Readonly<{phase: "ready" | "composing" | "checking"; reasonCode: AdReviewAiReasonCode;
  sourceText: string; sourceLanguage: SourceLanguage; outgoingText: string; origin: "ai" | "manual" | null;
  confirmed: boolean; pending: boolean; error: "reasonFailed" | "reasonChanged" | "reasonPending" | "aiStale" | null}>;
type Options = Readonly<{client: Pick<AdvertisingReviewAiClient, "read" | "compose">; binding: ReviewAiBinding;
  sourceLanguage: SourceLanguage; targetLanguage: AdReviewLanguage | null;
  actor: () => ConversationActorContext | null; current: () => boolean; uuid?: () => string;
  onInvalidated?: (failure: ReviewInvalidation) => void}>;
const initial = (language: SourceLanguage): ReviewReasonState => Object.freeze({phase: "ready", reasonCode: "other",
  sourceText: "", sourceLanguage: language, outgoingText: "", origin: null, confirmed: false, pending: false, error: null});
const valid = (text: string) => validAdReviewReason(text.trim());

/** A translated message belongs to the exact source the reviewer last checked.
 * Editing either side always revokes confirmation; editing the source discards
 * the old translation immediately, including when a provider call is in flight. */
export class AdvertisingReviewReasonSession {
  private state: ReviewReasonState;
  private listeners = new Set<() => void>();
  private revision = 0;
  private operation = 0;
  private active = false;
  private disposed = false;
  private pendingRequest: Readonly<{command: ReviewAiCompose; revision: number; jobId?: string}> | null = null;
  constructor(private readonly options: Options) {this.state = initial(options.sourceLanguage);}
  getState = () => this.state;
  subscribe = (fn: () => void) => {this.listeners.add(fn); return () => {this.listeners.delete(fn);};};
  private publish(patch: Partial<ReviewReasonState>) {this.state = Object.freeze({...this.state, ...patch}); this.listeners.forEach(fn => fn());}
  private current(actor: ConversationActorContext, operation: number) {
    return !this.disposed && this.options.current() && this.options.actor() === actor && !actor.signal.aborted && operation === this.operation;
  }
  private invalidate(actor: ConversationActorContext, error: unknown) {
    if (error instanceof AdDraftError && ["conflict", "unauthorized", "refused", "context_changed"].includes(error.code))
      this.options.onInvalidated?.({actor, ...this.options.binding, code: error.code as ReviewInvalidation["code"]});
  }
  private edited(patch: Partial<ReviewReasonState>) {
    if (this.disposed || !this.options.current()) return;
    this.revision++;
    const hadTranslation = !!this.state.outgoingText || this.state.pending;
    this.publish({...patch, outgoingText: "", origin: null, confirmed: false, error: hadTranslation ? "reasonChanged" : null});
  }
  setSource = (sourceText: string) => this.edited({sourceText});
  setSourceLanguage = (sourceLanguage: SourceLanguage) => this.edited({sourceLanguage});
  setCategory = (reasonCode: AdReviewAiReasonCode) => this.edited({reasonCode});
  useTemplate = () => {
    const text = adReviewReasonTemplate(this.state.reasonCode, this.state.sourceLanguage);
    if (text) this.edited({sourceText: text});
  };
  setOutgoing = (outgoingText: string) => {
    if (this.disposed || !this.options.current()) return;
    this.revision++;
    this.publish({outgoingText, origin: "manual", confirmed: false, error: null});
  };
  confirm = (confirmed: boolean) => {if (!this.disposed && this.options.current()) this.publish({confirmed});};
  getDecision = (): Readonly<{reason: string; reasonBundle: AdReviewReasonBundle | null}> | null => {
    if (this.disposed || !this.options.current() || !valid(this.state.sourceText)) return null;
    const sourceText = this.state.sourceText.trim(), sourceLanguage = this.state.sourceLanguage;
    const targetLanguage = this.options.targetLanguage;
    if (targetLanguage === null) return Object.freeze({reason: sourceText, reasonBundle: null});
    const sameLanguage = sourceLanguage === targetLanguage;
    const translatedText = sameLanguage ? sourceText : this.state.outgoingText.trim();
    if (!sameLanguage && (!valid(translatedText) || !this.state.confirmed)) return null;
    return Object.freeze({reason: translatedText, reasonBundle: Object.freeze({sourceText, sourceLanguage, translatedText, targetLanguage})});
  };
  private accept(value: AdReviewAiRead, direct = false) {
    const pending = this.pendingRequest;
    if (!pending) return;
    if (value.reviewId !== this.options.binding.reviewId || value.reviewVersion !== this.options.binding.expectedVersion)
      throw new AdDraftError("conflict");
    const job = value.composition;
    // Exact completed input can be reused by the server without a second paid
    // call. A different tab's running/failed request cannot confirm ours.
    const completed = job?.state === "completed" && job.result && "translatedText" in job.result ? job.result : null;
    const command = pending.command;
    const exact = completed && completed.sourceText === command.sourceText && completed.sourceLanguage === command.sourceLanguage
      && completed.targetLanguage === command.targetLanguage && completed.reasonCode === command.reasonCode;
    if (!job || job.id !== (pending.jobId ?? command.requestId) && !direct && !exact) {
      if (direct && !value.configured) {
        this.pendingRequest = null; this.publish({phase: "ready", pending: false, error: "reasonFailed"});
      } else this.publish({phase: "ready", pending: true, error: "reasonPending"});
      return;
    }
    if (direct) this.pendingRequest = Object.freeze({...pending, jobId: job.id});
    if (job.state === "running") {this.publish({phase: "ready", pending: true, error: null}); return;}
    if (job.state === "failed" && job.error === "interrupted" && job.finishedAt === null) {
      this.publish({phase: "ready", pending: true, error: "reasonPending"}); return;
    }
    this.pendingRequest = null;
    if (job.state !== "completed" || !job.result || !("translatedText" in job.result)) {
      this.publish({phase: "ready", pending: false, error: job.state === "stale" ? "aiStale" : "reasonFailed"}); return;
    }
    const result = job.result as AdReviewAiComposition;
    if (result.sourceText !== command.sourceText || result.sourceLanguage !== command.sourceLanguage
      || result.targetLanguage !== command.targetLanguage || result.reasonCode !== command.reasonCode
      || !valid(result.translatedText)) {
      this.publish({phase: "ready", pending: false, error: "reasonFailed"}); return;
    }
    if (this.revision !== pending.revision) {
      this.publish({phase: "ready", pending: false, error: this.state.outgoingText ? null : "reasonChanged"}); return;
    }
    this.publish({phase: "ready", pending: false, outgoingText: result.translatedText, origin: "ai", confirmed: false, error: null});
  }
  compose = async () => {
    if (this.pendingRequest) {await this.check(); return;}
    const actor = this.options.actor(), targetLanguage = this.options.targetLanguage;
    if (this.disposed || !this.options.current() || !actor || this.active || !targetLanguage || !valid(this.state.sourceText)) return;
    const command: ReviewAiCompose = Object.freeze({...this.options.binding, requestId: this.options.uuid?.() ?? crypto.randomUUID(),
      reasonCode: this.state.reasonCode, sourceText: this.state.sourceText.trim(), sourceLanguage: this.state.sourceLanguage, targetLanguage});
    this.pendingRequest = Object.freeze({command, revision: this.revision});
    this.active = true; const operation = ++this.operation;
    this.publish({phase: "composing", pending: true, error: null, confirmed: false});
    try {
      const value = await this.options.client.compose(actor, command);
      if (this.current(actor, operation)) this.accept(value, true);
    } catch (error) {
      if (!this.current(actor, operation)) return;
      if (error instanceof AdDraftError && ["input", "unauthorized", "context_changed", "conflict", "refused"].includes(error.code)) {
        this.pendingRequest = null; this.publish({phase: "ready", pending: false, error: error.code === "conflict" ? "aiStale" : "reasonFailed"});
        this.invalidate(actor, error); return;
      }
      await this.readResult(actor, operation);
    } finally {this.finish(actor, operation);}
  };
  check = async () => {
    const actor = this.options.actor();
    if (this.disposed || !this.options.current() || !actor || this.active || !this.pendingRequest) return;
    this.active = true; const operation = ++this.operation;
    this.publish({phase: "checking", error: null});
    try {await this.readResult(actor, operation);} finally {this.finish(actor, operation);}
  };
  private async readResult(actor: ConversationActorContext, operation: number) {
    try {
      const value = await this.options.client.read(actor, this.options.binding);
      if (this.current(actor, operation)) this.accept(value);
    } catch (error) {
      if (this.current(actor, operation)) {
        this.publish({phase: "ready", pending: true, error: error instanceof AdDraftError && error.code === "conflict" ? "aiStale" : "reasonPending"});
        this.invalidate(actor, error);
      }
    }
  }
  private finish(actor: ConversationActorContext, operation: number) {
    if (operation === this.operation) this.active = false;
    if (!this.disposed && this.options.current() && operation === this.operation && !this.current(actor, operation))
      this.publish({...initial(this.options.sourceLanguage), error: "reasonFailed"});
  }
  dispose = () => {this.disposed = true; this.operation++; this.pendingRequest = null; this.state = initial(this.options.sourceLanguage); this.listeners.clear();};
}
