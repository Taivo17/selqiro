import { followsScope, isProfileFollowUuid, ProfileFollowingError, type ProfileFollowActor,
  type ProfileFollowingClient, type ProfileFollowState } from "./types";
import type { ProfileFollowingMessage } from "./messages";
import { notifyProfileFollowingChanged } from "./profileFollowingEvents";

export type ProfileFollowingView = Readonly<{
  phase: "idle" | "loading" | "ready" | "writing" | "uncertain" | "error" | "unavailable";
  state: ProfileFollowState | null;
  message: ProfileFollowingMessage | null;
}>;
export const EMPTY_PROFILE_FOLLOWING_VIEW: ProfileFollowingView = Object.freeze({phase: "idle", state: null, message: null});
type Attempt = Readonly<{desired: boolean; revision: string}>;
type Options = Readonly<{
  actor: ProfileFollowActor;
  targetIdentityId: string;
  isCurrent: () => boolean;
  client: ProfileFollowingClient;
  newRevision?: () => string;
}>;

/** An explicit desired state is sent once. A missing acknowledgement only permits
 * a read: neither a timer nor reconciliation can replay the previous write. */
export class ProfileFollowingSession {
  private view = EMPTY_PROFILE_FOLLOWING_VIEW;
  private listeners = new Set<() => void>();
  private requests = new Set<AbortController>();
  private retired = false;
  private sequence = 0;
  private attempt: Attempt | null = null;
  private readonly actor: ProfileFollowActor;
  private readonly target: string;
  constructor(private options: Options) {this.actor = options.actor; this.target = options.targetIdentityId;}
  getSnapshot = () => this.view;
  subscribe = (listener: () => void) => {this.listeners.add(listener); return () => {this.listeners.delete(listener);};};
  private current(ticket = this.sequence) {
    return !this.retired && ticket === this.sequence && !this.actor.signal.aborted && this.options.isCurrent();
  }
  private replace(fields: Partial<ProfileFollowingView>) {
    if (!this.current()) return;
    this.view = Object.freeze({...this.view, ...fields});
    for (const listener of this.listeners) listener();
  }
  private request() {
    const controller = new AbortController(), abort = () => controller.abort();
    this.actor.signal.addEventListener("abort", abort, {once: true});
    if (this.actor.signal.aborted) abort();
    this.requests.add(controller);
    return {signal: controller.signal, done: () => {
      this.actor.signal.removeEventListener("abort", abort); this.requests.delete(controller);
    }};
  }
  private accepts(state: ProfileFollowState) {
    return followsScope(state, this.actor, this.target);
  }
  private accept(state: ProfileFollowState, message: ProfileFollowingMessage | null) {
    this.attempt = null;
    this.replace({state, phase: state.available && state.canFollow ? "ready" : "unavailable", message});
  }
  async check() {
    if (!this.current() || ["loading", "writing"].includes(this.view.phase)) return;
    const ticket = ++this.sequence, attempt = this.attempt, request = this.request();
    this.replace({phase: "loading", message: null});
    try {
      const state = await this.options.client.read(this.actor, this.target, request.signal);
      if (!this.current(ticket)) return;
      if (!this.accepts(state)) throw new ProfileFollowingError("invalid_response");
      const confirmed = attempt && state.available && state.revision === attempt.revision && state.following === attempt.desired;
      this.accept(state, confirmed ? (attempt.desired ? "followed" : "unfollowed") : attempt ? "checked" : null);
      if (confirmed) notifyProfileFollowingChanged();
    } catch (error) {
      if (!this.current(ticket)) return;
      const unavailable = error instanceof ProfileFollowingError
        && ["release_unavailable", "configuration", "unauthorized", "context_changed", "refused"].includes(error.code);
      this.replace({state: unavailable ? null : this.view.state,
        phase: unavailable ? "unavailable" : attempt ? "uncertain" : "error", message: unavailable ? null : "readError"});
    } finally {request.done();}
  }
  async setFollowing(desired: boolean) {
    const before = this.view.state;
    if (!this.current() || this.view.phase !== "ready" || this.attempt || !before || !this.accepts(before)
      || !before.available || !before.canFollow || typeof desired !== "boolean" || desired === before.following) return;
    const revision = (this.options.newRevision ?? (() => crypto.randomUUID()))();
    if (!isProfileFollowUuid(revision) || revision === before.revision) return;
    const attempt = Object.freeze({desired, revision}), ticket = ++this.sequence, request = this.request();
    this.attempt = attempt;
    this.replace({phase: "writing", message: null});
    try {
      const state = await this.options.client.set(this.actor, before, desired, revision, request.signal);
      if (!this.current(ticket)) return;
      if (!this.accepts(state)) throw new ProfileFollowingError("outcome_unknown");
      if (state.outcome === "conflict") {this.accept(state, "conflict"); return;}
      if (!state.available || state.outcome === "unavailable") {this.accept(state, null); return;}
      if (state.following !== desired || state.revision !== revision
        || !["applied", "unchanged", "replayed"].includes(state.outcome)) throw new ProfileFollowingError("outcome_unknown");
      this.accept(state, desired ? "followed" : "unfollowed");
      notifyProfileFollowingChanged();
    } catch (error) {
      if (!this.current(ticket)) return;
      const code = error instanceof ProfileFollowingError ? error.code : "outcome_unknown";
      const unavailable = ["release_unavailable", "configuration", "unauthorized", "context_changed", "refused"].includes(code);
      const known = unavailable || ["input", "conflict"].includes(code);
      if (known) this.attempt = null;
      this.replace({state: unavailable ? null : before,
        phase: unavailable ? "unavailable" : known ? "error" : "uncertain",
        message: unavailable ? null : known ? "readError" : "unknown"});
    } finally {request.done();}
  }
  retire() {
    this.retired = true; this.sequence += 1;
    for (const request of this.requests) request.abort();
    this.requests.clear(); this.attempt = null; this.view = EMPTY_PROFILE_FOLLOWING_VIEW; this.listeners.clear();
  }
}
