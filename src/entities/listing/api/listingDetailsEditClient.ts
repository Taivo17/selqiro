import { getListingActivityActor } from "./getListingActivityActor";
import { publicationJourneyRequest } from "./publicationJourneyClient";
import { validateListingEditKey, type ListingEditActor, type ListingEditKey } from "../model/listingEditSnapshot";
import { bindListingDetailsCommand, classifyListingDetailsError, ListingDetailsError, listingDetailsArguments,
  parseListingDetailsRead, parseListingDetailsSaved, type ListingDetailsCommand,
  type ListingDetailsSnapshot } from "../model/listingDetailsEdit";

export type ListingDetailsTransport = (action: "owner-edit-details-read" | "owner-edit-details-save",
  key: ListingEditKey, args: Record<string, unknown>, signal: AbortSignal) => Promise<unknown>;
export type ListingDetailsApi = {
  read(key: ListingEditKey, signal?: AbortSignal): Promise<ListingDetailsSnapshot>;
  save(command: ListingDetailsCommand, signal?: AbortSignal): Promise<ListingDetailsSnapshot>;
};
export function createListingDetailsApi(send: ListingDetailsTransport,
  currentActor: () => Promise<ListingEditActor>): ListingDetailsApi {
  async function checked(key: ListingEditKey, writing: boolean,
    work: (signal: AbortSignal) => Promise<ListingDetailsSnapshot>, signal?: AbortSignal) {
    validateListingEditKey(key);
    const controller = new AbortController(); let dispatched = false;
    let cancel = () => {}; let timer: ReturnType<typeof setTimeout> | undefined;
    const matches = (actor: ListingEditActor) => actor.userId === key.userId && actor.identityId === key.identityId;
    const operation = async () => {
      try {
        if (!matches(await currentActor()) || controller.signal.aborted) throw new ListingDetailsError("context");
        dispatched = true;
        const snapshot = await work(controller.signal);
        let confirmed: ListingEditActor;
        try { confirmed = await currentActor(); }
        catch { throw new ListingDetailsError(writing ? "unknown" : "context"); }
        if (!matches(confirmed) || controller.signal.aborted)
          throw new ListingDetailsError(writing ? "unknown" : "context");
        return snapshot;
      } catch (error) {
        if (!dispatched) throw new ListingDetailsError("context");
        throw classifyListingDetailsError(error);
      }
    };
    if (signal?.aborted) throw new ListingDetailsError("context");
    try {
      const deadline = new Promise<never>((_, reject) => {
        cancel = () => { controller.abort(); reject(new ListingDetailsError(dispatched && writing ? "unknown" : "context")); };
        signal?.addEventListener("abort", cancel, {once: true});
        timer = setTimeout(cancel, 30_000);
      });
      return await Promise.race([operation(), deadline]);
    } finally { if (timer !== undefined) clearTimeout(timer); signal?.removeEventListener("abort", cancel); }
  }
  return {
    read(key, signal) {
      const bound = Object.freeze({...key});
      return checked(bound, false, async abort => parseListingDetailsRead(await send("owner-edit-details-read", bound,
        {p_listing_id: bound.listingId, p_expected_identity_id: bound.identityId, p_expected_actor_id: bound.userId}, abort), bound), signal);
    },
    save(command, signal) {
      const bound = bindListingDetailsCommand(command), args = listingDetailsArguments(bound);
      return checked(bound.key, true, async abort => parseListingDetailsSaved(
        await send("owner-edit-details-save", bound.key, args, abort), bound), signal);
    },
  };
}
export const listingDetailsApi = createListingDetailsApi(
  (action, actor, args, signal) => publicationJourneyRequest(actor, action, args, signal), getListingActivityActor);
