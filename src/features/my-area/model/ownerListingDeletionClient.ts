import { publicationJourneyRequest } from "../../../entities/listing/api/publicationJourneyClient";
import { uploadRecord } from "../../../entities/listing/model/privatePublicationUpload";
import { receipt, type FinalReceipt } from "../../../server/listing-publication/final/finalContract";
import { horsePublicationRequest } from "../../../entities/horse-offer/api/horsePublicationClient";
import { horseActivityMatchesRow, parseHorseActivitySnapshot } from "../../../entities/horse-offer/model/horseActivity";
import { ownerContentRemovalInput } from "../../../entities/owner-content-removal/model/contract";
import { readOwnerContentRemoval, removeOwnerContent } from "../../../entities/owner-content-removal/api/client";
import { prepareLegacyListingRemoval, readLegacyListingRemoval, removeLegacyListing } from "../../../entities/legacy-listing-removal/api/client";
import { copyLegacyListingRemovalCommand } from "../../../entities/legacy-listing-removal/model/contract";
import type { ListingActivityActor } from "../../../entities/listing/model/listingRenewal";
import type { OwnerDeleteResult } from "../../my-area-management/model/ownerContentDeletionSession";
import type { MyAreaMarketplaceItemRow } from "./myAreaMarketplaceItemRow";
import { validateListingDeleteRow, type OwnerListingDeleteTarget } from "./ownerListingDeletion";

const scope = (target: Pick<OwnerListingDeleteTarget, "actor" | "contentId">) => ({ expectedUserId: target.actor.userId,
  expectedIdentityId: target.actor.identityId, listingId: target.contentId });

async function readOrdinary(target: Pick<OwnerListingDeleteTarget, "actor" | "contentId">, signal: AbortSignal): Promise<FinalReceipt | null> {
  const result = uploadRecord(await publicationJourneyRequest(target.actor, "owner-status", scope(target), signal),
    ["receipt", "activity", "images"]);
  if (result.receipt === null) return null;
  const final = receipt(result.receipt, { identityId: target.actor.identityId, listingId: target.contentId });
  if (final.content_deleted && (result.activity !== null || !Array.isArray(result.images) || result.images.length !== 0))
    throw new Error("listing_deletion_unconfirmed");
  return final;
}
async function bounded<T>(run: (signal: AbortSignal) => Promise<T>, ms = 25_000): Promise<T> {
  const controller = new AbortController(), timer = setTimeout(() => controller.abort(), ms);
  try { return await run(controller.signal); } finally { clearTimeout(timer); }
}

/** Read the displayed item's canonical revision before asking for confirmation.
 * Ordinary listings keep their existing finalization contract; horse UUIDs never
 * enter the ordinary numeric listing endpoint. */
export async function prepareOwnerListingDeletion(row: MyAreaMarketplaceItemRow, actor: ListingActivityActor): Promise<OwnerListingDeleteTarget> {
  validateListingDeleteRow(row, actor);
  const base = { key: row.key, title: row.title, contentType: row.contentType, contentId: row.contentId,
    actor: Object.freeze({ ...actor }) };
  if (row.contentType === "listing") {
    const final = await bounded(signal => readOrdinary(base, signal));
    if (final) return Object.freeze({ ...base, ordinaryReceipt: final, removal: null, legacyRemoval: null });
    // Only an explicit unmanaged owner read enters this separate capability.
    // A managed deletion failure can never switch to a different write path.
    const snapshot = await bounded(signal => prepareLegacyListingRemoval(scope(base), signal));
    return Object.freeze({ ...base, title: snapshot.title || `#${row.contentId}`, ordinaryReceipt: null, removal: null,
      legacyRemoval: copyLegacyListingRemovalCommand({ ...scope(base), expectedRevision: snapshot.revisionHash, requestKey: crypto.randomUUID() }) });
  }
  const before = await bounded(async signal => parseHorseActivitySnapshot(await horsePublicationRequest(actor, "owner-activity", {
    expectedUserId: actor.userId, expectedIdentityId: actor.identityId, offerId: row.contentId,
  }, signal), actor, row.contentId));
  if (before.changed || !horseActivityMatchesRow(before, { offerId: row.contentId, expectedActor: actor,
    expectedStatus: row.sourceStatus, expectedActiveUntil: row.activeUntil })) throw new Error("listing_deletion_stale");
  return Object.freeze({ ...base, ordinaryReceipt: null, legacyRemoval: null, removal: ownerContentRemovalInput({ actor, contentType: "horse_offer",
    contentId: row.contentId, expectedRevision: before.editRevision, requestKey: crypto.randomUUID() }) });
}

export async function removeOwnerListing(target: OwnerListingDeleteTarget): Promise<OwnerDeleteResult> {
  if (target.contentType === "horse_offer") {
    if (!target.removal) throw new Error("listing_deletion_context");
    const result = await removeOwnerContent(target.removal);
    return { deleted: result.state === "removed", filesRemaining: result.filesRemaining };
  }
  if (target.legacyRemoval && !target.ordinaryReceipt) {
    const result = await removeLegacyListing(target.legacyRemoval);
    return { deleted: result.state === "removed", filesRemaining: result.filesRemaining };
  }
  const before = target.ordinaryReceipt;
  if (!before) throw new Error("listing_deletion_context");
  if (before.content_deleted) return { deleted: true, filesRemaining: before.files_remaining };
  return bounded(async signal => {
    const final = receipt(await publicationJourneyRequest(target.actor, "remove", scope(target), signal), {
      identityId: target.actor.identityId, listingId: target.contentId, attemptId: before.attempt_id, requestKey: before.request_key,
    });
    return { deleted: final.content_deleted, filesRemaining: final.files_remaining };
  }, 130_000);
}

/** Only an exact durable receipt can confirm removal. Filtered list absence is
 * never treated as proof; a failed write is never silently dispatched again. */
export async function readOwnerListingDeletion(target: OwnerListingDeleteTarget): Promise<OwnerDeleteResult> {
  if (target.contentType === "horse_offer") {
    if (!target.removal) throw new Error("listing_deletion_context");
    const result = await readOwnerContentRemoval(target.removal);
    return { deleted: result.state === "removed", filesRemaining: result.filesRemaining };
  }
  if (target.legacyRemoval && !target.ordinaryReceipt) {
    const result = await readLegacyListingRemoval(target.legacyRemoval);
    return { deleted: result.state === "removed", filesRemaining: result.filesRemaining };
  }
  const before = target.ordinaryReceipt;
  if (!before) throw new Error("listing_deletion_context");
  return bounded(async signal => {
    const final = await readOrdinary(target, signal);
    if (!final || final.attempt_id !== before.attempt_id || final.request_key !== before.request_key)
      throw new Error("listing_deletion_unconfirmed");
    return { deleted: final.content_deleted, filesRemaining: final.files_remaining };
  });
}
