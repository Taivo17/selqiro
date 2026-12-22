import {AdDraftError} from "../../../entities/advertising-draft/model/protocol";
import type {AdLinkSafetyRead} from "../../../entities/advertising-link-safety/model/protocol";
import type {ConversationActorContext} from "../../listing-conversation/model/useConversationActor";
import type {AdvertisingLinkSafetyClient, LinkSafetyBinding} from "./client";
import type {ReviewInvalidation} from "../../advertising-review/model/client";

export const LINK_CHECK_WAIT_MS = 60000;
export type LinkSafetySessionError = "loadFailed" | "checkFailed" | "unknown" | "stale" | "forbidden";
export type LinkSafetyState = Readonly<{phase: "loading" | "ready" | "checking"; value: AdLinkSafetyRead | null;
  error: LinkSafetySessionError | null; pending: boolean}>;
type Options = Readonly<{client: AdvertisingLinkSafetyClient; binding: LinkSafetyBinding;
  actor: () => ConversationActorContext | null; current: () => boolean; uuid?: () => string; now?: () => number;
  onInvalidated?: (failure: ReviewInvalidation) => void}>;
const empty = (): LinkSafetyState => Object.freeze({phase: "loading", value: null, error: null, pending: false});
const denied = (error: unknown) => error instanceof AdDraftError && ["unauthorized", "refused", "context_changed"].includes(error.code);
const failure = (error: unknown, fallback: LinkSafetySessionError): LinkSafetySessionError => denied(error) ? "forbidden"
  : error instanceof AdDraftError && error.code === "conflict" ? "stale" : fallback;

/** Mounting and refreshing only read a stored result. A missing check reply is
 * followed by a read; another provider operation always needs a deliberate action. */
export class AdvertisingLinkSafetySession {
  private state = empty();
  private listeners = new Set<() => void>();
  private operation = 0;
  private active = false;
  private disposed = false;
  private pendingRequest: string | null = null;
  private pendingStartedAt: number | null = null;
  constructor(private readonly options: Options) {}
  getState = () => this.state;
  subscribe = (fn: () => void) => {this.listeners.add(fn); return () => {this.listeners.delete(fn);};};
  private publish(patch: Partial<LinkSafetyState>) {this.state = Object.freeze({...this.state, ...patch}); this.listeners.forEach(fn => fn());}
  private current(actor: ConversationActorContext, operation: number) {
    return !this.disposed && this.options.current() && this.options.actor() === actor && !actor.signal.aborted && operation === this.operation;
  }
  private invalidate(actor: ConversationActorContext, error: unknown) {
    if (error instanceof AdDraftError && ["conflict", "unauthorized", "refused", "context_changed"].includes(error.code))
      this.options.onInvalidated?.({actor, reviewId: this.options.binding.reviewId,
        expectedVersion: this.options.binding.expectedVersion, code: error.code as ReviewInvalidation["code"]});
  }
  private accept(value: AdLinkSafetyRead, direct = false) {
    const binding = this.options.binding;
    if (value.reviewId !== binding.reviewId || value.reviewVersion !== binding.expectedVersion || value.draftRevision !== binding.draftRevision)
      throw new AdDraftError("conflict");
    if (value.check && (value.check.reviewId !== binding.reviewId || value.check.draftRevision !== binding.draftRevision))
      throw new AdDraftError("conflict");
    const now = this.options.now?.() ?? Date.now(), job = value.check;
    const readbackAllowsNewAction = !direct && this.pendingStartedAt !== null && now >= this.pendingStartedAt + LINK_CHECK_WAIT_MS
      && (!job || ["completed", "failed", "stale"].includes(job.state)
        || ["running", "unknown"].includes(job.state) && now >= job.createdAt + LINK_CHECK_WAIT_MS);
    const confirmedTerminal = !!job && job.id === this.pendingRequest && ["completed", "failed", "stale"].includes(job.state);
    if ((direct && (!value.configured || job)) || confirmedTerminal || readbackAllowsNewAction) {
      this.pendingRequest = null; this.pendingStartedAt = null;
    }
    this.publish({phase: "ready", value, pending: !!this.pendingRequest, error: this.pendingRequest ? "unknown" : null});
  }
  load = async () => {
    const actor = this.options.actor();
    if (this.disposed || !this.options.current() || !actor || this.active) return;
    this.active = true; const operation = ++this.operation;
    this.publish({phase: "loading", value: null, error: null});
    try {
      const value = await this.options.client.read(actor, this.options.binding);
      if (this.current(actor, operation)) this.accept(value);
    } catch (error) {
      if (this.current(actor, operation)) {
        this.publish({phase: "ready", value: null, error: failure(error, this.pendingRequest ? "unknown" : "loadFailed"), pending: !!this.pendingRequest});
        this.invalidate(actor, error);
      }
    } finally {this.finish(actor, operation);}
  };
  check = async () => {
    if (this.pendingRequest) {await this.load(); return;}
    const actor = this.options.actor(), job = this.state.value?.check;
    const now = this.options.now?.() ?? Date.now();
    if (this.disposed || !this.options.current() || !actor || this.active || this.state.phase !== "ready"
      || !this.state.value?.configured || this.state.error || job?.state === "stale"
      || job?.error === "invalid_url" || job?.retryAt !== null && job?.retryAt !== undefined && now < job.retryAt
      || job && ["running", "unknown"].includes(job.state) && now < job.createdAt + LINK_CHECK_WAIT_MS) return;
    this.active = true; const operation = ++this.operation;
    this.pendingRequest = this.options.uuid?.() ?? crypto.randomUUID();
    this.pendingStartedAt = now;
    this.publish({phase: "checking", pending: true, error: null});
    try {
      const value = await this.options.client.check(actor, {...this.options.binding, requestId: this.pendingRequest});
      if (this.current(actor, operation)) this.accept(value, true);
    } catch (error) {
      if (!this.current(actor, operation)) return;
      if (error instanceof AdDraftError && ["input", "unauthorized", "context_changed", "conflict", "refused"].includes(error.code)) {
        this.pendingRequest = null; this.pendingStartedAt = null;
        this.publish({phase: "ready", value: null, error: failure(error, "checkFailed"), pending: false}); this.invalidate(actor, error); return;
      }
      try {
        const value = await this.options.client.read(actor, this.options.binding);
        if (this.current(actor, operation)) this.accept(value);
      } catch (readError) {
        if (this.current(actor, operation)) {
          this.publish({phase: "ready", value: null, pending: true, error: failure(readError, "unknown")}); this.invalidate(actor, readError);
        }
      }
    } finally {this.finish(actor, operation);}
  };
  private finish(actor: ConversationActorContext, operation: number) {
    if (operation === this.operation) this.active = false;
    if (!this.disposed && this.options.current() && operation === this.operation && !this.current(actor, operation))
      this.publish({phase: "ready", value: null, error: "forbidden", pending: !!this.pendingRequest});
  }
  dispose = () => {this.disposed = true; this.operation++; this.pendingRequest = null; this.pendingStartedAt = null; this.state = empty(); this.listeners.clear();};
}
