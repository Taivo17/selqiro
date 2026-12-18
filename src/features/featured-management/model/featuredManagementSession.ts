import { featuredOfferKey, parseFeaturedCommand, parseFeaturedStatusRequest,
  type FeaturedCommand, type FeaturedOfferRef, type FeaturedOperationResponse,
  type FeaturedStatusItem, type FeaturedStatusRequest, type FeaturedStatusResponse } from "../../../entities/featured-management/model/protocol";
import type { ConversationActorContext } from "../../listing-conversation/model/useConversationActor";
import { FeaturedRequestError } from "./featuredManagementClient";
import type { FeaturedPendingJournal } from "./featuredPendingJournal";

export type FeaturedOffer = FeaturedOfferRef & Readonly<{identityId: string; title: string; disabled?: boolean; eligible?: boolean}>;
export type FeaturedPeriod = Readonly<{days: 1 | 3 | 7; startsAt: string; endsAt: string}>;
export type FeaturedDialog = Readonly<{offer: FeaturedOffer; action: "grant" | "revoke";
  phase: "choose" | "saving" | "checking" | "unknown" | "success" | "error";
  period: FeaturedPeriod | null; item: FeaturedStatusItem | null;
  notice: "stalePeriod" | "unknown" | "notFound" | "refused" | "unavailable" | "storageError" | null;
  result: FeaturedOperationResponse | null}>;
export type FeaturedManagementState = Readonly<{
  canManage: boolean | null; loading: boolean; error: boolean; storageError: boolean;
  items: Readonly<Record<string, FeaturedStatusItem>>; pending: FeaturedCommand | null;
  dialog: FeaturedDialog | null; now: number;
}>;
export type FeaturedManagementDependencies = Readonly<{
  status: (actor: ConversationActorContext, request: FeaturedStatusRequest) => Promise<FeaturedStatusResponse>;
  mutate: (actor: ConversationActorContext, command: FeaturedCommand) => Promise<FeaturedOperationResponse>;
  operation: (actor: ConversationActorContext, command: FeaturedCommand) => Promise<FeaturedOperationResponse>;
  journal: FeaturedPendingJournal; now?: () => number; uuid?: () => string;
}>;
const empty = (now: number): FeaturedManagementState => ({canManage: null, loading: false, error: false,
  storageError: false, items: {}, pending: null, dialog: null, now});

/** One identity-bound controller for all four My Area offer kinds. Mutations
 * have one durable operation id and are never automatically sent a second time. */
export class FeaturedManagementSession {
  private actor: ConversationActorContext | null = null;
  private isCurrent: (actor: ConversationActorContext) => boolean = () => false;
  private state: FeaturedManagementState;
  private listeners = new Set<() => void>();
  private offers = new Map<string, {offer: FeaturedOffer; token: object}>();
  private generation = 0;
  private readVersion = 0;
  private scheduled: ReturnType<typeof setTimeout> | undefined;
  private clock: ReturnType<typeof setTimeout> | undefined;
  private abort = () => this.bind(null, () => false);
  constructor(private readonly deps: FeaturedManagementDependencies) { this.state = empty(this.now()); }
  private now = () => this.deps.now?.() ?? Date.now();
  subscribe = (fn: () => void) => {this.listeners.add(fn); return () => {this.listeners.delete(fn);};};
  getSnapshot = () => this.state;
  private update(patch: Partial<FeaturedManagementState>) {
    this.state = Object.freeze({...this.state, ...patch}); this.listeners.forEach(fn => fn());
  }
  private current(actor = this.actor): actor is ConversationActorContext {
    return !!actor && actor === this.actor && !actor.signal.aborted && this.isCurrent(actor);
  }
  bind(actor: ConversationActorContext | null, isCurrent: (actor: ConversationActorContext) => boolean) {
    this.isCurrent = isCurrent;
    if (actor === this.actor) return;
    this.actor?.signal.removeEventListener("abort", this.abort);
    this.actor = actor; this.generation += 1; this.readVersion += 1;
    this.checking = false;
    clearTimeout(this.scheduled); clearTimeout(this.clock);
    this.state = empty(this.now());
    if (this.current(actor)) {
      actor.signal.addEventListener("abort", this.abort, {once: true});
      try {this.state = {...this.state, pending: this.deps.journal.read(actor.expectedUserId, actor.expectedIdentityId)};}
      catch {this.state = {...this.state, storageError: true};}
      this.scheduleRead(); this.scheduleClock();
    }
    this.update({});
  }
  register(offer: FeaturedOffer) {
    const key = featuredOfferKey(offer), token = {}, previous = this.offers.get(key);
    this.offers.set(key, {offer: Object.freeze({...offer}), token});
    if (!previous || previous.offer.identityId !== offer.identityId || previous.offer.eligible !== offer.eligible) this.scheduleRead();
    return () => {
      if (this.offers.get(key)?.token === token) this.offers.delete(key);
    };
  }
  private scheduleRead() {
    clearTimeout(this.scheduled);
    if (this.current()) this.scheduled = setTimeout(() => {void this.refresh();}, 40);
  }
  private scheduleClock() {
    clearTimeout(this.clock);
    if (!this.current()) return;
    const now = this.now(), boundaries = Object.values(this.state.items).flatMap(item => [item.startsAt, item.endsAt])
      .filter((value): value is string => !!value).map(value => Date.parse(value)).filter(time => time > now);
    const wait = Math.max(100, Math.min(60000, ...boundaries.map(time => time - now + 30)));
    this.clock = setTimeout(() => {
      if (!this.current()) return;
      const next = this.now(); this.update({now: next});
      if (boundaries.some(time => time <= next)) void this.refresh();
      this.scheduleClock();
    }, wait);
  }
  refresh = async () => {
    const actor = this.actor;
    if (!this.current(actor)) return;
    clearTimeout(this.scheduled);
    const version = ++this.readVersion, generation = this.generation;
    const refs = [...this.offers.values()].map(row => row.offer).filter(offer => offer.identityId === actor.expectedIdentityId)
      .map(({kind, offerId}) => ({kind, offerId}));
    // The empty capability request is intentional when a profile has no offers.
    const chunks: FeaturedOfferRef[][] = [];
    for (let i = 0; i < refs.length; i += 60) chunks.push(refs.slice(i, i + 60));
    if (!chunks.length) chunks.push([]);
    this.update({loading: true, error: false});
    const valid = () => this.current(actor) && generation === this.generation && version === this.readVersion;
    try {
      const items: Record<string, FeaturedStatusItem> = {}; let canManage = true;
      for (const offers of chunks) {
        const request = parseFeaturedStatusRequest({expectedUserId: actor.expectedUserId, expectedIdentityId: actor.expectedIdentityId, offers});
        const result = await this.deps.status(actor, request);
        if (!valid()) return;
        if (!result.canManage) {canManage = false; break;}
        result.items.forEach(item => {items[featuredOfferKey(item)] = item;});
      }
      if (valid()) this.update({items: canManage ? items : {}, canManage, loading: false, error: false,
        now: this.now(), ...(!canManage ? {dialog: null} : {})});
      this.scheduleClock();
    } catch { if (valid()) this.update({loading: false, error: true}); }
  };
  open = (key: string, action: "grant" | "revoke") => {
    if (!this.current() || !this.state.canManage || this.state.loading || this.state.storageError) return;
    if (this.state.pending) {this.openPending(); return;}
    const offer = this.offers.get(key)?.offer, item = this.state.items[key];
    if (!offer || offer.disabled || offer.identityId !== this.actor!.expectedIdentityId || !item
      || (action === "grant" ? !item.canActivate || offer.eligible === false : !item.canRevoke)) return;
    this.update({dialog: {offer, action, phase: "choose", period: null, item, notice: null, result: null}});
  };
  choosePeriod = (days: 1 | 3 | 7) => {
    const dialog = this.state.dialog;
    if (!this.current() || !dialog || dialog.phase !== "choose" || dialog.action !== "grant" || ![1, 3, 7].includes(days)) return;
    const start = Math.floor(this.now() / 1000) * 1000;
    this.update({dialog: {...dialog, notice: null, period: {days, startsAt: new Date(start).toISOString(),
      endsAt: new Date(start + days * 86400000).toISOString()}}});
  };
  close = () => {
    if (["saving", "checking"].includes(this.state.dialog?.phase ?? "")) return;
    this.update({dialog: null});
  };
  openPending = () => {
    const command = this.state.pending;
    if (!command || !this.current() || !this.state.canManage) return;
    const offer = this.offers.get(featuredOfferKey(command))?.offer ?? {...command, identityId: command.expectedIdentityId, title: ""};
    this.update({dialog: {offer, action: command.action, phase: "unknown", period: null,
      item: this.state.items[featuredOfferKey(command)] ?? null, notice: "unknown", result: null}});
  };
  confirm = async () => {
    const actor = this.actor, dialog = this.state.dialog;
    if (!this.current(actor) || !this.state.canManage || this.state.pending || this.state.storageError
      || !dialog || dialog.phase !== "choose") return;
    const key = featuredOfferKey(dialog.offer), item = this.state.items[key], offer = this.offers.get(key)?.offer;
    if (!offer || offer.disabled || offer.identityId !== actor.expectedIdentityId || !item
      || (dialog.action === "grant" ? !item.canActivate || offer.eligible === false : !item.canRevoke || item.entitlementId !== dialog.item?.entitlementId)) {
      this.update({dialog: {...dialog, phase: "error", notice: "unavailable"}}); return;
    }
    if (dialog.action === "grant" && (!dialog.period || this.now() - Date.parse(dialog.period.startsAt) > 120000)) {
      this.update({dialog: {...dialog, period: null, notice: "stalePeriod"}}); return;
    }
    const common = {expectedUserId: actor.expectedUserId, expectedIdentityId: actor.expectedIdentityId,
      kind: offer.kind, offerId: offer.offerId, operationId: this.deps.uuid?.() ?? crypto.randomUUID()};
    const command = parseFeaturedCommand(dialog.action === "grant"
      ? {...common, action: "grant", startsAt: dialog.period!.startsAt, endsAt: dialog.period!.endsAt}
      : {...common, action: "revoke", entitlementId: item.entitlementId});
    try {this.deps.journal.write(command);} catch {
      this.update({dialog: {...dialog, phase: "error", notice: "storageError"}}); return;
    }
    this.update({pending: command, dialog: {...dialog, phase: "saving", notice: null}});
    const generation = this.generation;
    try {
      const result = await this.deps.mutate(actor, command);
      if (this.current(actor) && generation === this.generation) this.accept(command, result);
    } catch (error) {
      if (!this.current(actor) || generation !== this.generation) return;
      if (error instanceof FeaturedRequestError && error.kind === "refused") {
        try {this.deps.journal.clear(command);} catch {
          this.update({storageError: true, dialog: {...dialog, phase: "unknown", notice: "storageError"}}); return;
        }
        this.update({pending: null, dialog: {...dialog, phase: "error", notice: "refused"}});
        void this.refresh();
      } else {
        this.update({dialog: {...dialog, phase: "checking", notice: null}});
        // A lost write reply permits a read only, never a second write.
        await this.check();
      }
    }
  };
  check = async () => {
    const actor = this.actor, command = this.state.pending, dialog = this.state.dialog;
    if (!this.current(actor) || !command || !dialog || dialog.phase === "saving") return;
    if (dialog.phase === "checking" && this.checking) return;
    this.checking = true;
    const generation = this.generation;
    this.update({dialog: {...dialog, phase: "checking", notice: null}});
    try {
      const result = await this.deps.operation(actor, command);
      if (this.current(actor) && generation === this.generation) this.accept(command, result);
    } catch {
      if (this.current(actor) && generation === this.generation) this.update({dialog: {...dialog, phase: "unknown", notice: "unknown"}});
    } finally {if (generation === this.generation) this.checking = false;}
  };
  private checking = false;
  private accept(command: FeaturedCommand, result: FeaturedOperationResponse) {
    const dialog = this.state.dialog;
    if (!dialog || this.state.pending?.operationId !== command.operationId) return;
    if (!result.receipt || result.outcome === "not_found") {
      this.update({dialog: {...dialog, phase: "unknown", notice: "notFound"}}); return;
    }
    try {this.deps.journal.clear(command);} catch {
      this.update({dialog: {...dialog, phase: "unknown", notice: "storageError"}}); return;
    }
    const key = featuredOfferKey(command), previous = this.state.items[key], receipt = result.receipt;
    const live = receipt.state === "active" || receipt.state === "scheduled";
    const item: FeaturedStatusItem = {kind: command.kind, offerId: command.offerId, eligible: previous?.eligible ?? true,
      canActivate: !live && !!previous?.eligible, canRevoke: live,
      status: live ? receipt.state as "active" | "scheduled" : previous?.eligible ? "none" : "unavailable",
      entitlementId: live ? receipt.entitlementId : null, startsAt: live ? receipt.startsAt : null,
      endsAt: live ? receipt.endsAt : null, otherEntitlementCount: previous?.otherEntitlementCount ?? 0};
    this.update({pending: null, items: {...this.state.items, [key]: item}, now: this.now(),
      dialog: {...dialog, phase: "success", notice: null, result, item}});
    void this.refresh();
  }
}
