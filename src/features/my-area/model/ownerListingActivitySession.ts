import { uiMessage } from "../../../../lib/i18n/interfaceMessage";
import { getListingActivity, isRenewableListingId } from "../../../entities/listing/model/listingActivity";
import { ListingRenewalError, listingRenewalError, sameListingActor,
  type ListingActivityActor, type RenewListingActivityInput, type RenewListingActivityResult } from "../../../entities/listing/model/listingRenewal";
import type { ListingStatus, UpdateListingStatusInput } from "../../../entities/listing/api/updateListingStatus";
import { horseActivityStatus, type HorseActivityInput, type HorseActivitySnapshot, type HorseStatusInput } from "../../../entities/horse-offer/model/horseActivity";
import { isUploadUuid } from "../../../entities/listing/model/privatePublicationUpload";
import type { MyAreaMarketplaceItemRow } from "./myAreaMarketplaceItemRow";
import { ownerListingsFilterKey, type MyAreaListingsFilters } from "./myAreaListingsFilters";

export type ListingRenewalConfirmation =
  | { key: string; title: string; contentType?: "listing"; input: RenewListingActivityInput }
  | { key: string; title: string; contentType: "horse_offer"; input: Omit<HorseActivityInput, "expectedActor"> };
export type OwnerListingActivityState = {
  listings: MyAreaMarketplaceItemRow[]; loading: boolean; error: string | null;
  actor: ListingActivityActor | null; filterKey: string; confirmation: ListingRenewalConfirmation | null;
  busyKey: string | null; problem: string | null; notice: string | null; needsReload: boolean;
};
export type OwnerListingActivityDependencies = {
  actor: () => Promise<ListingActivityActor>;
  read: (filters: MyAreaListingsFilters) => Promise<MyAreaMarketplaceItemRow[]>;
  renew: (input: RenewListingActivityInput) => Promise<RenewListingActivityResult>;
  status: (input: UpdateListingStatusInput) => Promise<void>;
  horseRenew?: (input: HorseActivityInput) => Promise<HorseActivitySnapshot>;
  horseStatus?: (input: HorseStatusInput) => Promise<HorseActivitySnapshot>;
  now?: () => number;
};
const initial = (): OwnerListingActivityState => ({ listings: [], loading: true, error: null,
  actor: null, filterKey: "", confirmation: null, busyKey: null, problem: null, notice: null, needsReload: false });

function statusProblem(error: unknown, failure: ListingRenewalError): string {
  if (failure.kind === "forbidden") return failure.message;
  if (failure.kind === "conflict" || (error && typeof error === "object" && "code" in error && "message" in error
    && error.code === "40001" && error.message === "listing_status_conflict")) {
    return uiMessage("the_listing_s_status_has_changed_reload_the_list_and_check_its_current_stat");
  }
  return uiMessage("the_status_change_has_not_been_confirmed_reload_the_list_and_check_the_list");
}

/** One mounted owner-list controller. No transport/UI code or automatic mutation retries. */
export class OwnerListingActivitySession {
  private state = initial();
  private listeners = new Set<() => void>();
  private alive = false;
  private epoch = 0;
  private filters: MyAreaListingsFilters = {};
  private locked = false;
  private pendingRead = false;
  private deletionBlocked: () => boolean = () => false;
  constructor(private readonly deps: OwnerListingActivityDependencies) {}
  getSnapshot = () => this.state;
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; };
  private set(next: Partial<OwnerListingActivityState>) {
    this.state = { ...this.state, ...next };
    for (const listener of this.listeners) listener();
  }
  activate() { this.alive = true; }
  setDeletionGuard(guard: (() => boolean) | null) { this.deletionBlocked = guard ?? (() => false); }
  removeConfirmed(key: string, actor: ListingActivityActor) {
    if (!this.alive || !sameListingActor(actor, this.state.actor)) return;
    this.set({ listings: this.state.listings.filter(row => row.key !== key), confirmation: null,
      notice: null, problem: null });
  }
  deactivate() { this.alive = false; this.epoch++; }
  private current(epoch: number) { return this.alive && epoch === this.epoch; }

  /** Synchronous invalidation is safe inside auth callbacks; caller schedules the read later. */
  invalidate() {
    this.epoch++;
    this.set({ listings: [], actor: null, confirmation: null, loading: true, error: null,
      problem: null, notice: null, needsReload: true });
  }
  authChanged(userId: string | null): boolean {
    if (this.state.actor?.userId === userId) return false;
    this.invalidate();
    return true;
  }
  async load(filters: MyAreaListingsFilters): Promise<void> {
    this.filters = { ...filters };
    await this.reload();
  }
  async reload(): Promise<void> {
    if (!this.alive) return;
    this.invalidate();
    this.set({ filterKey: ownerListingsFilterKey(this.filters) });
    if (this.locked) { this.pendingRead = true; return; }
    const epoch = this.epoch;
    try {
      const actor = await this.deps.actor();
      if (!this.current(epoch)) return;
      await this.readSnapshot(epoch, actor, null);
    } catch {
      if (this.current(epoch)) this.set({ loading: false, error: uiMessage("could_not_load_listings_check_your_sign_in_and_active_identity_then_try_aga"), needsReload: true });
    }
  }
  private async readSnapshot(epoch: number, actor: ListingActivityActor, notice: string | null) {
    const listings = await this.deps.read({ ...this.filters });
    if (!this.current(epoch)) return;
    const confirmed = await this.deps.actor();
    if (!this.current(epoch)) return;
    if (!sameListingActor(actor, confirmed) || listings.some(row => row.identityId
      ? row.identityId !== actor.identityId : row.ownerUserId !== actor.userId)) {
      throw new ListingRenewalError("forbidden");
    }
    this.set({ listings, actor, loading: false, error: null, confirmation: null,
      problem: null, notice, needsReload: false, filterKey: ownerListingsFilterKey(this.filters) });
  }
  private actionable(key: string): MyAreaMarketplaceItemRow | null {
    const row = this.state.listings.find(item => item.key === key);
    return row?.canChangeStatus ? row : null;
  }
  private statusOf(row: MyAreaMarketplaceItemRow): string | null {
    return row.contentType === "horse_offer" ? horseActivityStatus(row.sourceStatus) : row.status;
  }
  private canAct() {
    return this.alive && !this.locked && !this.deletionBlocked() && !this.state.loading && !this.state.needsReload && !!this.state.actor;
  }
  requestRenewal(key: string) {
    if (!this.canAct()) return;
    const row = this.actionable(key);
    if (!row || row.identityId !== this.state.actor?.identityId
      || !getListingActivity(this.statusOf(row) ?? "unknown", row.activeUntil, this.deps.now?.()).canRenew) return;
    if (row.contentType === "horse_offer") {
      if (!this.deps.horseRenew || !isUploadUuid(row.contentId)) return;
      this.set({ confirmation: { key, title: row.title, contentType: "horse_offer", input: {
        offerId: row.contentId, expectedStatus: row.sourceStatus, expectedActiveUntil: row.activeUntil,
      } }, notice: null, problem: null });
      return;
    }
    if (!isRenewableListingId(row.id)) return;
    this.set({ confirmation: { key, title: row.title, input: { listingId: row.id, expectedActiveUntil: row.activeUntil } },
      notice: null, problem: null });
  }
  cancelRenewal() { if (!this.locked) this.set({ confirmation: null }); }
  async confirmRenewal(expected = this.state.confirmation): Promise<void> {
    const confirmation = this.state.confirmation;
    if (!confirmation || confirmation !== expected || !this.canAct()) return;
    const row = this.actionable(confirmation.key);
    if (!row || this.statusOf(row) !== "active" || row.activeUntil !== confirmation.input.expectedActiveUntil
      || row.contentType !== (confirmation.contentType ?? "listing")) return;
    if (confirmation.contentType === "horse_offer" && (row.contentId !== confirmation.input.offerId
      || row.sourceStatus !== confirmation.input.expectedStatus || !this.deps.horseRenew)) return;
    await this.mutate(confirmation.key, "renewal", async () => {
      const actor = this.state.actor;
      if (!actor) throw new ListingRenewalError("forbidden");
      const result = confirmation.contentType === "horse_offer"
        ? await this.deps.horseRenew!({ ...confirmation.input, expectedActor: { ...actor } })
        : await this.deps.renew({ ...confirmation.input, expectedActor: { ...actor } });
      return result.changed ? uiMessage("the_listing_s_expiry_has_been_renewed_its_content_and_position_are_unchange")
        : uiMessage("the_existing_expiry_was_retained_no_extension_was_needed");
    });
  }
  async changeStatus(key: string, status: ListingStatus): Promise<void> {
    if (!this.canAct() || this.state.confirmation || !["active", "paused", "sold"].includes(status)) return;
    const row = this.actionable(key);
    if (!row || !["active", "paused", "sold"].includes(this.statusOf(row) ?? "") || this.statusOf(row) === status) return;
    if (row.contentType === "horse_offer" && (!this.deps.horseStatus || !isUploadUuid(row.contentId)
      || row.identityId !== this.state.actor?.identityId)) return;
    await this.mutate(key, "status", async () => {
      const actor = this.state.actor;
      if (!actor) throw new ListingRenewalError("forbidden");
      if (row.contentType === "horse_offer") {
        await this.deps.horseStatus!({ offerId: row.contentId, status, expectedStatus: row.sourceStatus,
          expectedActiveUntil: row.activeUntil, expectedActor: { ...actor } });
      } else {
        await this.deps.status({ listingId: row.id, status, expectedStatus: row.status, expectedActor: { ...actor } });
      }
      return uiMessage("status_changed_the_listing_s_expiry_was_not_extended");
    });
  }
  private async mutate(key: string, operation: "renewal" | "status", action: () => Promise<string>) {
    const actor = this.state.actor;
    if (!actor) return;
    const epoch = this.epoch;
    // Ref-like synchronous lock survives renders, invalidations and pending promises.
    this.locked = true;
    this.set({ busyKey: key, problem: null, notice: null });
    let acknowledged = false;
    try {
      const before = await this.deps.actor();
      if (!this.current(epoch)) return;
      if (!sameListingActor(actor, before)) throw new ListingRenewalError("forbidden");
      const notice = await action();
      acknowledged = true;
      if (!this.current(epoch)) return;
      const after = await this.deps.actor();
      if (!this.current(epoch)) return;
      if (!sameListingActor(actor, after)) throw new ListingRenewalError("forbidden");
      this.set({ confirmation: null, loading: true, notice });
      await this.readSnapshot(epoch, actor, notice);
    } catch (error) {
      if (!this.current(epoch)) return;
      const failure = listingRenewalError(error);
      const contextChanged = failure.kind === "forbidden";
      this.set({ confirmation: null, loading: false, needsReload: true,
        ...(contextChanged ? { listings: [], actor: null } : {}),
        problem: acknowledged && !contextChanged
          ? uiMessage("the_server_confirmed_the_action_but_the_list_could_not_be_refreshed_reload_")
          : operation === "status" ? statusProblem(error, failure) : failure.message });
    } finally {
      this.locked = false;
      // An obsolete completion never restores an old actor, row, dialog or success message.
      if (this.alive) this.set({ busyKey: null });
      if (this.pendingRead && this.alive) { this.pendingRead = false; await this.reload(); }
    }
  }
}
