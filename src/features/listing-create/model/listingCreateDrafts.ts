import { checkedHorseLocationSelection, horseLocationFields, clearHorseLocation } from "../../../entities/horse-offer/model/verifiedLocation";
import type { PublicationActor } from "../../../entities/listing/model/publicationJourney";
import { HorseDraftSession, type HorseDraftSessionApi } from "./horseDraftSession";
import { createListingCreateDraft, type ListingCreateDraft } from "./listingCreateDraft";
import { prefillOfferLocation, restoredOfferLocationDraft, selectOfferLocation, type OfferLocationDraft } from "../../../entities/location/model/offerLocation";
import type { LocationSuggestion } from "../../../entities/location/model/location";
import { getListingCurrency } from "../../../shared/currency/listingCurrencies.generated";
import { bindEditableDraftBinding, type EditableDraftBinding, type EditableDraftData, type EditableDraftStore,
  type EditableDraftSubmission } from "../../../shared/drafts/editableDraftStore";
import { captureOrdinaryEditableDraft, restoreOrdinaryEditableDraft, sameEditableDraftBinding } from "./ordinaryEditableDraft";
import { getHorseOfferLocationBranch, type HorseOfferLocationBranch } from "./horseOfferLocationFields";
import { parseHorseOfferLocationDefault, type HorseOfferLocationDefault } from "../../../entities/horse-offer/model/horseOfferLocationDefault";

export type LocalDraftState = "loading" | "idle" | "saving" | "saved" | "unavailable" | "conflict";
type Snapshot = Readonly<{ value: ListingCreateDraft; generation: number; submittedRequestKey: string | null;
  localDraftState: LocalDraftState }>;
export type ListingDraftPersistence = Readonly<{
  store: (actor: PublicationActor, canAct: () => boolean) => EditableDraftStore;
  uuid?: () => string;
  /** Small exact-revision retirement fallback if IndexedDB becomes unavailable. */
  storage?: Pick<Storage, "getItem" | "setItem"> & Partial<Pick<Storage, "removeItem">>;
}>;

export class ListingCreateDraftEntry {
  private snapshot: Snapshot = { value: createListingCreateDraft(), generation: 0, submittedRequestKey: null, localDraftState: "idle" };
  private listeners = new Set<() => void>();
  private closed = false;
  private submittedValue: ListingCreateDraft | null = null;
  private currencyInitialized = false;
  private horseLocationInitialized = {specific: false, wanted: false};
  private readonly store: EditableDraftStore | null;
  private binding: EditableDraftBinding | null = null;
  private revision: string | null = null;
  private loaded = false;
  private restoring: Promise<void> | null = null;
  private saving: Promise<void> | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private saveSequence = 0;
  private pending: {sequence: number; data: EditableDraftData | null} | null = null;
  private photoIds = new WeakMap<File, string>();
  private retiredBinding: EditableDraftBinding | null = null;
  readonly horseSession: HorseDraftSession;
  constructor(readonly actor: PublicationActor, api: HorseDraftSessionApi, private readonly persistence?: ListingDraftPersistence) {
    this.horseSession = new HorseDraftSession(actor.userId, api, actor.identityId);
    this.store = persistence?.store(actor, () => !this.closed) ?? null;
    if (this.store) this.snapshot = {...this.snapshot, localDraftState: "loading"};
  }
  getSnapshot = () => this.snapshot;
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; };
  private set(snapshot: Snapshot) {
    if (this.closed) return;
    this.snapshot = snapshot;
    for (const listener of this.listeners) listener();
  }
  private localState(localDraftState: LocalDraftState) { this.set({...this.snapshot, localDraftState}); }
  private uuid() { return (this.persistence?.uuid ?? (() => crypto.randomUUID()))(); }
  private retirementKey(binding: EditableDraftBinding) {
    // Independent exact-revision keys avoid two tabs overwriting one another's
    // marker, and a second reset cannot revive a still-retained older revision.
    return `selqiro-ordinary-draft-retired-v1/${this.actor.userId}/${this.actor.identityId}/${binding.draftId}/${binding.contentRevision}`;
  }
  private storage() { return this.persistence?.storage ?? (typeof localStorage === "undefined" ? null : localStorage); }
  private readRetired(binding: EditableDraftBinding): EditableDraftBinding | null {
    const raw = this.storage()?.getItem(this.retirementKey(binding));
    return raw ? bindEditableDraftBinding(JSON.parse(raw)) : null;
  }
  /** Mount waits for this read. A delayed read is never allowed to replace a
   * value edited in the meantime, including after a failed-storage retry. */
  restoreLocalDraft = (): Promise<void> => {
    if (!this.store || this.closed || this.loaded) return Promise.resolve();
    if (this.restoring) return this.restoring;
    const before = this.snapshot.value, hadEdits = this.saveSequence > 0;
    const work = (async () => {
      try {
        const record = await this.store!.read(); if (this.closed) return;
        const data = record?.draft, retired = data ? this.readRetired(data) : null;
        const changed = hadEdits || this.snapshot.value !== before;
        if (data && !sameEditableDraftBinding(data, retired) && changed) {
          this.localState("conflict"); return;
        }
        this.revision = record?.revision ?? null; this.loaded = true;
        if (data && !sameEditableDraftBinding(data, retired)) {
          const value = restoreOrdinaryEditableDraft(data, this.photoIds);
          this.binding = {draftId: data.draftId, contentRevision: data.contentRevision};
          this.currencyInitialized = true;
          this.set({...this.snapshot, value, localDraftState: "saved"});
        } else {
          this.binding ??= {draftId: this.uuid(), contentRevision: this.uuid()};
          this.localState("idle");
          if (changed) {if (this.pending) await this.flushLocalDraft(); else this.saveOrdinary(true);}
          else if (data) {this.retiredBinding = data; this.pending = {sequence: ++this.saveSequence, data: null}; await this.flushLocalDraft();}
        }
      } catch {
        if (!this.closed) {this.loaded = false; this.localState("unavailable");}
      }
    })();
    this.restoring = work.finally(() => {this.restoring = null;}); return this.restoring;
  };
  private saveOrdinary(immediate = false) {
    if (!this.store || this.closed || this.snapshot.value.contentType !== "listing") return;
    const sequence = ++this.saveSequence;
    try {
      this.binding = {draftId: this.binding?.draftId ?? this.uuid(), contentRevision: this.uuid()};
      const data = captureOrdinaryEditableDraft(this.snapshot.value, this.binding, this.photoIds, () => this.uuid());
      this.pending = {sequence, data};
      if (!this.loaded || this.snapshot.localDraftState === "conflict") return;
      this.localState("saving");
      if (this.timer) clearTimeout(this.timer);
      if (immediate) void this.flushLocalDraft();
      else this.timer = setTimeout(() => {this.timer = null; void this.flushLocalDraft();}, 300);
    } catch {this.pending = null; this.localState("unavailable");}
  }
  /** Writes are serialized. A reset/new draft queued during a slow write wins
   * next; its status cannot be marked saved by the older acknowledgement. */
  flushLocalDraft = (): Promise<void> => {
    if (this.timer) {clearTimeout(this.timer); this.timer = null;}
    if (!this.store || !this.loaded || this.closed || this.snapshot.localDraftState === "conflict") return Promise.resolve();
    if (this.saving) return this.saving;
    const work = (async () => {
      while (this.pending && !this.closed) {
        const job = this.pending; this.pending = null;
        try {
          const saved = await this.store!.compareAndWrite(this.revision, job.data);
          if (this.closed) return;
          this.revision = saved.revision;
          if (job.sequence === this.saveSequence) {
            this.localState(job.data ? "saved" : "idle");
            if (this.retiredBinding) {
              // The committed CAS revision now fences all older writers.
              try {this.storage()?.removeItem?.(this.retirementKey(this.retiredBinding));} catch { /* A retained marker is harmless. */ }
              this.retiredBinding = null;
            }
          }
        } catch (error) {
          if (this.closed) return;
          this.pending ??= job;
          this.localState(error instanceof Error && error.message === "editable_draft_conflict" ? "conflict" : "unavailable");
          return;
        }
      }
    })();
    this.saving = work.finally(() => {this.saving = null;}); return this.saving;
  };
  retryLocalDraft = async () => {
    if (!this.loaded) await this.restoreLocalDraft();
    if (this.snapshot.localDraftState !== "conflict") await this.flushLocalDraft();
  };
  change<K extends keyof ListingCreateDraft>(generation: number, key: K,
    value: ListingCreateDraft[K] | ((current: ListingCreateDraft[K]) => ListingCreateDraft[K])) {
    if (this.closed || generation !== this.snapshot.generation) return;
    const current = this.snapshot.value;
    const next = typeof value === "function" ? value(current[key]) : value;
    let ordinaryLocation = current.ordinaryLocation;
    let horseLocations = current.horseLocations;
    if (key === "ordinaryFields") {
      const fields = next as ListingCreateDraft["ordinaryFields"];
      if (fields.currencyInput !== current.ordinaryFields.currencyInput || fields.priceKind !== current.ordinaryFields.priceKind)
        this.currencyInitialized = true;
      if (fields.country !== current.ordinaryFields.country || fields.city !== current.ordinaryFields.city)
        ordinaryLocation = restoredOfferLocationDraft(null, {country: fields.country, city: fields.city});
    }
    if (key === "horseOfferLocationFields") {
      const location = next as ListingCreateDraft["horseOfferLocationFields"];
      for (const branch of ["specific", "wanted"] as const)
        if (location[branch] !== current.horseOfferLocationFields[branch]) {
          this.horseLocationInitialized[branch] = true;
          horseLocations = {...horseLocations, [branch]: restoredOfferLocationDraft(null,
            {country: "Eesti", countryCode: "EE", city: location[branch].cityOrMunicipality})};
        }
    }
    this.set({ ...this.snapshot, value: { ...current, ordinaryLocation, horseLocations, [key]: next } });
    if (next !== current[key]) this.saveOrdinary(key === "files");
  }
  prefillOrdinaryCurrency(generation: number, currency: string) {
    if (this.closed || generation !== this.snapshot.generation || this.currencyInitialized) return;
    this.currencyInitialized = true;
    const current = this.snapshot.value;
    if (this.snapshot.submittedRequestKey || current.ordinaryFields.currencyInput
      || current.ordinaryFields.priceKind !== "fixed" || !getListingCurrency(currency)) return;
    this.set({...this.snapshot, value: {...current,
      ordinaryFields: {...current.ordinaryFields, currencyInput: currency}}});
    this.saveOrdinary();
  }
  /** Only the owning session's verified rejection may unlock its exact submitted draft. */
  chooseOrdinaryCurrency(generation: number, currency: string, rejectedRequestKey: string | null = null): boolean {
    if (this.closed || generation !== this.snapshot.generation
      || (this.snapshot.submittedRequestKey !== null && this.snapshot.submittedRequestKey !== rejectedRequestKey)
      || this.snapshot.value.ordinaryFields.priceKind !== "fixed"
      || (currency !== "" && !getListingCurrency(currency))) return false;
    this.currencyInitialized = true;
    const current = this.snapshot.value;
    this.set({...this.snapshot, value: {...current,
      ordinaryFields: {...current.ordinaryFields, currencyInput: currency}}});
    this.saveOrdinary();
    return true;
  }
  changeOrdinaryLocation(generation: number, location: OfferLocationDraft) {
    if (this.closed || generation !== this.snapshot.generation) return;
    const current = this.snapshot.value;
    this.set({...this.snapshot, value: {...current, ordinaryLocation: location,
      ordinaryFields: {...current.ordinaryFields, country: location.countryQuery, city: location.placeQuery}}});
    this.saveOrdinary();
  }
  prefillOrdinaryLocation(generation: number, suggestion: LocationSuggestion | null) {
    if (this.closed || generation !== this.snapshot.generation || this.snapshot.submittedRequestKey !== null
      || this.snapshot.value.ordinaryLocation.initialized) return;
    const current = this.snapshot.value;
    if (current.ordinaryFields.country || current.ordinaryFields.city) {
      this.suppressOrdinaryLocationPrefill(generation); return;
    }
    this.changeOrdinaryLocation(generation, prefillOfferLocation(current.ordinaryLocation, suggestion));
  }
  suppressOrdinaryLocationPrefill(generation: number) {
    if (this.closed || generation !== this.snapshot.generation || this.snapshot.submittedRequestKey !== null
      || this.snapshot.value.ordinaryLocation.initialized) return;
    const fields = this.snapshot.value.ordinaryFields;
    this.changeOrdinaryLocation(generation, restoredOfferLocationDraft(null, {country: fields.country, city: fields.city}));
  }
  changeHorseLocation(generation: number, branch: HorseOfferLocationBranch, draft: OfferLocationDraft) {
    if (this.closed || generation !== this.snapshot.generation || this.snapshot.submittedRequestKey !== null) return;
    if (draft.countryCode !== "EE") throw new Error("horse_location_country");
    const current = this.snapshot.value;
    this.horseLocationInitialized[branch] = true;
    this.set({...this.snapshot, value: {...current,
      horseLocations: {...current.horseLocations, [branch]: draft},
      horseOfferLocationFields: {...current.horseOfferLocationFields, [branch]: horseLocationFields(draft)}}});
  }
  prefillHorseSelection(generation: number, branch: HorseOfferLocationBranch, selection: LocationSuggestion | null) {
    if (!this.canPrefillHorseLocation(generation, branch)) return;
    const draft = this.snapshot.value.horseLocations[branch];
    this.changeHorseLocation(generation, branch, selection
      ? selectOfferLocation(draft, checkedHorseLocationSelection(selection)) : clearHorseLocation(draft));
  }
  canPrefillHorseLocation(generation: number, branch: HorseOfferLocationBranch): boolean {
    const current = this.snapshot.value, location = current.horseOfferLocationFields[branch];
    return !this.closed && generation === this.snapshot.generation && this.snapshot.submittedRequestKey === null
      && current.contentType === "horse_offer" && !!current.horseOfferType
      && getHorseOfferLocationBranch(current.horseOfferType) === branch && !this.horseLocationInitialized[branch]
      && !location.cityOrMunicipality && !location.region;
  }
  /** Manual edits/clears and other draft generations always precede a late
   * profile hint. The two horse branches retain independent choices. */
  prefillHorseLocation(generation: number, branch: HorseOfferLocationBranch, value: HorseOfferLocationDefault | null) {
    if (!this.canPrefillHorseLocation(generation, branch)) return;
    const location = parseHorseOfferLocationDefault(value);
    this.horseLocationInitialized[branch] = true;
    if (!location) return;
    const current = this.snapshot.value;
    this.set({...this.snapshot, value: {...current,
      horseOfferLocationFields: {...current.horseOfferLocationFields, [branch]: {...location}}}});
  }
  markSubmitted(requestKey: string, value = this.snapshot.value) {
    if (this.closed) return;
    this.submittedValue = value;
    this.set({ ...this.snapshot, submittedRequestKey: requestKey });
  }
  captureSubmission(): EditableDraftSubmission {
    const value = this.snapshot.value;
    const callback: EditableDraftSubmission = (requestKey: string) => this.markSubmitted(requestKey, value);
    return Object.assign(callback, value.contentType === "listing" && this.binding ? {editorBinding: {...this.binding}} : {});
  }
  finishOrdinary(requestKey: string, editorBinding?: EditableDraftBinding) {
    // A restored older journal (or another tab's attempt) does not own this draft.
    const bound = sameEditableDraftBinding(editorBinding, this.binding);
    if (this.snapshot.submittedRequestKey !== requestKey && !bound) return false;
    const ordinary = this.snapshot.value.contentType === "listing"
      && (editorBinding ? bound : this.snapshot.value === this.submittedValue);
    this.submittedValue = null;
    const fresh = createListingCreateDraft();
    if (ordinary) {
      this.currencyInitialized = false;
      if (this.store) {
        this.binding = {draftId: this.uuid(), contentRevision: this.uuid()};
        this.pending = {sequence: ++this.saveSequence, data: null};
      }
    }
    this.set({ ...this.snapshot, submittedRequestKey: null, generation: this.snapshot.generation + 1,
      value: ordinary ? { ...this.snapshot.value, title: fresh.title, description: fresh.description,
        files: fresh.files, ordinaryFields: fresh.ordinaryFields, ordinaryLocation: fresh.ordinaryLocation } : this.snapshot.value });
    if (ordinary && this.store) {
      this.localState(!this.loaded ? "unavailable" : this.snapshot.localDraftState === "conflict" ? "conflict" : "saving");
      void this.flushLocalDraft();
    }
    return true;
  }
  /** Reset only a confirmed publication's exact editable revision. A small
   * synchronous marker protects that revision if the async browser database
   * cannot commit retirement before a reload. It never suppresses newer work. */
  finishOrdinaryAndPersist = async (requestKey: string, editorBinding?: EditableDraftBinding) => {
    const own = this.snapshot.value.contentType === "listing" && sameEditableDraftBinding(editorBinding, this.binding);
    let marked = false;
    if (own && editorBinding && this.store) {
      this.retiredBinding = editorBinding;
      try {const storage = this.storage(); if (storage) {storage.setItem(this.retirementKey(editorBinding), JSON.stringify(editorBinding)); marked = true;}} catch { /* IndexedDB retirement can still succeed. */ }
    }
    this.finishOrdinary(requestKey, editorBinding);
    await this.flushLocalDraft();
    if (this.retiredBinding && !marked && ["unavailable", "conflict", "loading"].includes(this.snapshot.localDraftState)) {
      if (!sameEditableDraftBinding(this.retiredBinding, this.readRetired(this.retiredBinding))) throw new Error("editable_draft_unavailable");
    }
  };
  finishHorse(requestKey: string, published: boolean) {
    if (this.snapshot.submittedRequestKey !== requestKey) return false;
    const owned = this.snapshot.value.contentType === "horse_offer" && this.snapshot.value === this.submittedValue;
    this.submittedValue = null;
    const fresh = createListingCreateDraft();
    if (published && owned) {
      this.currencyInitialized = false;
      this.horseLocationInitialized = {specific: false, wanted: false};
    }
    this.set({...this.snapshot, submittedRequestKey: null, generation: this.snapshot.generation + 1,
      value: published && owned ? {...fresh, contentType: "horse_offer", horseOfferType: this.snapshot.value.horseOfferType} : this.snapshot.value});
    return true;
  }
  close() { this.closed = true; if (this.timer) clearTimeout(this.timer);
    this.horseSession.authChanged(null); this.horseSession.deactivate(); this.listeners.clear(); }
}

/** Lives only as long as the account's open create page. A saved horse session
 * remains the same object so a late create acknowledgement retains its ID. */
export class ListingCreateDrafts {
  private entries = new Map<string, ListingCreateDraftEntry>();
  private closed = false;
  constructor(readonly userId: string, private readonly horseApi: HorseDraftSessionApi, private readonly persistence?: ListingDraftPersistence) {}
  forActor(actor: PublicationActor) {
    if (this.closed || actor.userId !== this.userId) throw new Error("context_changed");
    let entry = this.entries.get(actor.identityId);
    if (!entry) { entry = new ListingCreateDraftEntry(Object.freeze({ ...actor }), this.horseApi, this.persistence); this.entries.set(actor.identityId, entry); }
    return entry;
  }
  suspend = () => { for (const entry of this.entries.values()) entry.horseSession.suspend(); };
  close = () => { this.closed = true; for (const entry of this.entries.values()) entry.close(); this.entries.clear(); };
}
