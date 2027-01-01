import type { ListingDetailsApi } from "../../../entities/listing/api/listingDetailsEditClient";
import { classifyListingDetailsError, type ListingDetailsSnapshot,
  type ListingDetailsProblem } from "../../../entities/listing/model/listingDetailsEdit";
import { validateListingEditKey, type ListingEditActor, type ListingEditKey } from "../../../entities/listing/model/listingEditSnapshot";
import { validOfferLocationDraft } from "../../../entities/location/model/offerLocation";
import { listingDetailsCommand, listingDetailsDirty, listingDetailsDraft, type ListingDetailsDraft } from "./listingDetailsDraft";

export type ListingDetailsState = Readonly<{
  snapshot: ListingDetailsSnapshot | null; draft: ListingDetailsDraft | null; reviewed: ListingDetailsSnapshot | null;
  work: "idle" | "loading" | "saving" | "reviewing"; closed: boolean; ready: boolean;
  problem: ListingDetailsProblem | "loadFailed" | null; message: "saved" | "reviewed" | "usingReviewed" | "readFailed" | null;
}>;
/** A mounted actor/listing owns one draft. Unknown writes require a read-only
 * review; neither refresh nor a later identity response rebases local edits. */
export class ListingDetailsSession {
  readonly key: ListingEditKey;
  private state: ListingDetailsState = Object.freeze({snapshot: null, draft: null, reviewed: null,
    work: "idle", closed: false, ready: false, problem: null, message: null});
  private epoch = 0;
  private controller: AbortController | null = null;
  private listeners = new Set<() => void>();
  constructor(key: ListingEditKey, private api: ListingDetailsApi, private newKey: () => string = () => crypto.randomUUID()) {
    validateListingEditKey(key); this.key = Object.freeze({...key});
  }
  getSnapshot = () => this.state;
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; };
  private set(patch: Partial<ListingDetailsState>) { this.state = Object.freeze({...this.state, ...patch}); for (const listener of this.listeners) listener(); }
  private current(epoch: number) { return !this.state.closed && this.state.ready && epoch === this.epoch; }
  setContext(actor: ListingEditActor | null) {
    if (this.state.closed) return;
    if (!actor || actor.userId !== this.key.userId || actor.identityId !== this.key.identityId) {
      this.epoch++; this.controller?.abort();
      this.set({closed: true, ready: false, snapshot: null, draft: null, reviewed: null, work: "idle", problem: "context", message: null});
    } else this.set({ready: true});
  }
  dispose() { this.listeners.clear(); this.setContext(null); }
  isDirty() { return !!this.state.snapshot && !!this.state.draft && listingDetailsDirty(this.state.snapshot, this.state.draft); }
  canEdit() { return this.state.ready && !this.state.closed && this.state.work === "idle" && !!this.state.draft; }
  canSave() { return this.canEdit() && this.isDirty() && !!this.state.draft && validOfferLocationDraft(this.state.draft.location)
    && !["unknown", "conflict", "forbidden", "unavailable", "context"].includes(this.state.problem ?? ""); }
  change(draft: ListingDetailsDraft) {
    if (!this.canEdit()) return;
    this.set({draft: Object.freeze({...draft, fields: Object.freeze({...draft.fields})}), reviewed: null, message: null,
      ...(["invalid", "selectionExpired"].includes(this.state.problem ?? "") ? {problem: null} : {})});
  }
  async load() { if (!this.state.snapshot) await this.read(false); }
  async reviewSaved() { if (this.state.snapshot) await this.read(true); }
  private async read(review: boolean) {
    if (!this.state.ready || this.state.closed || this.state.work !== "idle") return;
    const epoch = this.epoch; const controller = new AbortController(); this.controller = controller;
    this.set({work: review ? "reviewing" : "loading", message: null, ...(review ? {} : {problem: null})});
    try {
      const snapshot = await this.api.read(this.key, controller.signal);
      if (!this.current(epoch)) return;
      if (review) this.set({reviewed: snapshot, message: "reviewed"});
      else this.set({snapshot, draft: listingDetailsDraft(snapshot), problem: null});
    } catch (error) {
      if (!this.current(epoch)) return;
      // Only a review can have a local draft or an unresolved save to preserve.
      if (review) this.set({message: "readFailed"});
      else {
        const code = classifyListingDetailsError(error).code;
        this.set({problem: code === "context" || code === "forbidden" || code === "unavailable" ? code : "loadFailed"});
      }
    } finally { if (this.current(epoch)) { this.controller = null; this.set({work: "idle"}); } }
  }
  useReviewed() {
    if (!this.canEdit() || !this.state.reviewed) return;
    const snapshot = this.state.reviewed;
    this.set({snapshot, draft: listingDetailsDraft(snapshot), reviewed: null, problem: null, message: "usingReviewed"});
  }
  async save() {
    if (!this.canSave() || !this.state.snapshot || !this.state.draft) return;
    let command;
    try { command = listingDetailsCommand(this.key, this.state.snapshot, this.state.draft, this.newKey()); }
    catch { this.set({problem: "invalid", message: null}); return; }
    const epoch = this.epoch; const controller = new AbortController(); this.controller = controller;
    this.set({work: "saving", reviewed: null, problem: null, message: null});
    try {
      const snapshot = await this.api.save(command, controller.signal);
      if (this.current(epoch)) this.set({snapshot, draft: listingDetailsDraft(snapshot), problem: null, message: "saved"});
    } catch (error) {
      if (this.current(epoch)) this.set({problem: classifyListingDetailsError(error).code});
    } finally { if (this.current(epoch)) { this.controller = null; this.set({work: "idle"}); } }
  }
}
