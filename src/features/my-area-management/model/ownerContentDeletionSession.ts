import type { PublicationActor } from "../../../entities/listing/model/publicationJourney";

export type OwnerDeleteCandidate = Readonly<{ key: string; title: string }>;
export type OwnerDeleteTarget = OwnerDeleteCandidate & Readonly<{ actor: Readonly<PublicationActor> }>;
export type OwnerDeleteResult = Readonly<{ deleted: boolean; filesRemaining: number }>;
export type OwnerDeleteFeedback = "deleted" | "cleanupPending" | "present" | "uncertain" | "prepareFailed";
export type OwnerContentDeletionState<T extends OwnerDeleteTarget> = Readonly<{
  confirmation: T | null; recovery: T | null; busy: boolean; checking: boolean;
  preparingKey: string | null; feedback: OwnerDeleteFeedback | null;
}>;
export type OwnerContentDeletionDependencies<C extends OwnerDeleteCandidate, T extends OwnerDeleteTarget> = {
  context: () => PublicationActor | null;
  actor: () => Promise<PublicationActor>;
  canAct?: () => boolean;
  prepare: (candidate: C, actor: PublicationActor) => Promise<T>;
  remove: (target: T) => Promise<OwnerDeleteResult>;
  read: (target: T) => Promise<OwnerDeleteResult>;
  removed: (target: T, result: OwnerDeleteResult) => void;
  refresh?: () => void | Promise<void>;
};
const same = (a: PublicationActor | null, b: PublicationActor | null) => !!a && !!b
  && a.userId === b.userId && a.identityId === b.identityId;
const scope = (actor: PublicationActor) => `${actor.userId}/${actor.identityId}`;
const initial = <T extends OwnerDeleteTarget>(): OwnerContentDeletionState<T> => ({
  confirmation: null, recovery: null, busy: false, checking: false, preparingKey: null, feedback: null,
});
function checked(result: OwnerDeleteResult) {
  if (!result || typeof result.deleted !== "boolean" || !Number.isSafeInteger(result.filesRemaining)
    || result.filesRemaining < 0 || result.filesRemaining > 2147483647) throw new Error("removal_unconfirmed");
  return result;
}

/** One confirmed command followed by an authoritative read. An uncertain target
 * survives focus/filter reloads; only an explicit outcome read unlocks a retry. */
export class OwnerContentDeletionSession<C extends OwnerDeleteCandidate, T extends OwnerDeleteTarget> {
  private state = initial<T>();
  private listeners = new Set<() => void>();
  private pending = new Map<string, T>();
  private alive = false;
  private epoch = 0;
  private locked = false;
  private actorScope = "";
  constructor(private readonly deps: OwnerContentDeletionDependencies<C, T>) {}
  getSnapshot = () => this.state;
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; };
  private set(value: Partial<OwnerContentDeletionState<T>>) {
    this.state = { ...this.state, ...value }; for (const listener of this.listeners) listener();
  }
  activate() { this.alive = true; this.syncContext(); }
  deactivate() { this.alive = false; this.epoch++; }
  invalidate() {
    this.epoch++; this.actorScope = "";
    this.set({ ...initial<T>(), busy: this.locked });
  }
  /** Call after the owning section has loaded its current actor. */
  syncContext() {
    if (!this.alive) return;
    const actor = this.deps.context(), key = actor ? scope(actor) : "";
    if (key !== this.actorScope) {
      this.epoch++; this.actorScope = key;
      this.set({ ...initial<T>(), busy: this.locked, recovery: actor ? this.pending.get(key) ?? null : null });
    } else if (actor && !this.locked && this.state.recovery !== (this.pending.get(key) ?? null)) {
      this.set({ recovery: this.pending.get(key) ?? null });
    }
  }
  isBlocking() { return this.locked || !!this.state.confirmation || !!this.state.recovery; }
  private current(epoch: number, actor: PublicationActor) {
    return this.alive && epoch === this.epoch && same(actor, this.deps.context());
  }
  private canAct() { return this.alive && !this.locked && (this.deps.canAct?.() ?? true); }
  private async actorStillCurrent(epoch: number, actor: PublicationActor) {
    const observed = await this.deps.actor();
    if (!this.current(epoch, actor)) return false;
    if (same(actor, observed)) return true;
    this.invalidate();
    await this.deps.refresh?.();
    return false;
  }
  async request(candidate: C): Promise<void> {
    this.syncContext();
    const actor = this.deps.context();
    if (!actor || !this.canAct() || this.state.confirmation || this.pending.has(scope(actor))) return;
    const epoch = this.epoch;
    this.locked = true; this.set({ busy: true, preparingKey: candidate.key, feedback: null });
    try {
      if (!await this.actorStillCurrent(epoch, actor)) return;
      const target = await this.deps.prepare(candidate, Object.freeze({ ...actor }));
      if (!this.current(epoch, actor)) return;
      if (target.key !== candidate.key || typeof target.title !== "string" || !target.title || target.title.length > 4096 || !same(target.actor, actor))
        throw new Error("removal_context");
      if (!await this.actorStillCurrent(epoch, actor)) return;
      this.set({ confirmation: Object.freeze({ ...target, actor: Object.freeze({ ...actor }) }) as T });
    } catch { if (this.current(epoch, actor)) this.set({ feedback: "prepareFailed" }); }
    finally { this.locked = false; if (this.alive) this.set({ busy: false, preparingKey: null }); }
  }
  cancel() { if (!this.locked) this.set({ confirmation: null }); }
  async confirm(expected: T | null = this.state.confirmation): Promise<void> {
    const target = this.state.confirmation;
    if (!target || target !== expected || !this.canAct() || !same(target.actor, this.deps.context())) return;
    const epoch = this.epoch, key = scope(target.actor);
    this.locked = true; this.set({ busy: true, feedback: null });
    try {
      if (!await this.actorStillCurrent(epoch, target.actor)) return;
      this.pending.set(key, target);
      const acknowledgement = checked(await this.deps.remove(target));
      if (!acknowledgement.deleted) throw new Error("removal_unconfirmed");
      if (!this.current(epoch, target.actor)) return;
      const result = checked(await this.deps.read(target));
      if (!result.deleted) throw new Error("removal_unconfirmed");
      this.pending.delete(key);
      if (!await this.actorStillCurrent(epoch, target.actor)) return;
      this.deps.removed(target, result);
      this.set({ confirmation: null, recovery: null, feedback: result.filesRemaining ? "cleanupPending" : "deleted" });
    } catch {
      if (this.current(epoch, target.actor)) this.set({ confirmation: null,
        recovery: this.pending.get(key) ?? null, feedback: "uncertain" });
    } finally { this.locked = false; if (this.alive) { this.set({ busy: false }); this.syncContext(); } }
  }
  async check(expected: T | null = this.state.recovery): Promise<void> {
    const target = this.state.recovery;
    if (!target || target !== expected || !this.canAct() || !same(target.actor, this.deps.context())) return;
    const epoch = this.epoch, key = scope(target.actor);
    this.locked = true; this.set({ busy: true, checking: true, feedback: null });
    try {
      if (!await this.actorStillCurrent(epoch, target.actor)) return;
      const result = checked(await this.deps.read(target));
      if (!await this.actorStillCurrent(epoch, target.actor)) return;
      this.pending.delete(key);
      if (result.deleted) this.deps.removed(target, result);
      else await this.deps.refresh?.();
      if (!this.current(epoch, target.actor)) return;
      this.set({ confirmation: null, recovery: null,
        feedback: result.deleted ? result.filesRemaining ? "cleanupPending" : "deleted" : "present" });
    } catch { if (this.current(epoch, target.actor)) this.set({ recovery: target, feedback: "uncertain" }); }
    finally { this.locked = false; if (this.alive) { this.set({ busy: false, checking: false }); this.syncContext(); } }
  }
}
