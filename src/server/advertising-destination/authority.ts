import "server-only";
import {adDraftRecord, adDraftUuid} from "../../entities/advertising-draft/model/protocol";
import {reviewDestinationTarget} from "../../entities/advertising-draft/model/reviewDestination";
import {AD_LINK_SAFETY_POLICY_VERSION, parseAdLinkSafetyRead, parseAdLinkSafetyResult,
  type AdLinkSafetyRead, type AdLinkSafetyResult} from "../../entities/advertising-link-safety/model/protocol";
import {AD_DESTINATION_POLICY, assessAdDestination, MAX_AD_REDIRECTS, MAX_TRACE_AGE_MS,
  type SavedAdDestination} from "./policy";

type RedirectEvidence = Readonly<{
  checkId: string; fromCheckId: string; policyVersion: string;
  destinationUrl: string; result: AdLinkSafetyResult;
}>;
export type ObservationLease = Readonly<{
  policy: typeof AD_DESTINATION_POLICY; reservationId: string; issuedAt: number; expiresAt: number;
  saved: SavedAdDestination; checkedDestinationUrl: string; lookup: AdLinkSafetyRead;
  redirects: readonly RedirectEvidence[];
}>;

/** Private adapter contract only. Never accept a browser-supplied snapshot.
 * take() must atomically consume one undispatched reservation and return null
 * to every other claimant. read() reauthorizes the same active reservation.
 * The issuer must bind each checked URL to its exact, budgeted server result.
 * Neither call may initiate a new reputation lookup. No live issuer is wired. */
export type ObservationAuthority = Readonly<{
  take(signal: AbortSignal): Promise<ObservationLease | null>;
  read(reservationId: string, signal: AbortSignal): Promise<ObservationLease | null>;
}>;

function validTime(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

/** Copy a bounded, current plan. The checked URL is supplied independently
 * from the saved draft because a public Lookup projection contains no URL. */
export function currentLease(value: unknown, now: number): ObservationLease | null {
  try {
    const row = adDraftRecord(value, ["policy", "reservationId", "issuedAt", "expiresAt", "saved",
      "checkedDestinationUrl", "lookup", "redirects"]);
    if (row.policy !== AD_DESTINATION_POLICY || !adDraftUuid(row.reservationId)
      || !validTime(now) || !validTime(row.issuedAt) || !validTime(row.expiresAt)
      || row.issuedAt > now || row.expiresAt <= now || row.expiresAt - row.issuedAt > MAX_TRACE_AGE_MS
      || !Array.isArray(row.redirects) || row.redirects.length > MAX_AD_REDIRECTS) return null;
    const source = adDraftRecord(row.saved, ["reviewId", "reviewVersion", "draftRevision", "destinationUrl"]);
    const target = reviewDestinationTarget(source.destinationUrl);
    if (!target || target !== row.checkedDestinationUrl || !adDraftUuid(source.reviewId)
      || !adDraftUuid(source.reviewVersion) || !adDraftUuid(source.draftRevision)) return null;
    const saved = Object.freeze({reviewId: source.reviewId, reviewVersion: source.reviewVersion,
      draftRevision: source.draftRevision, destinationUrl: target});
    const lookup = parseAdLinkSafetyRead(row.lookup);
    if (assessAdDestination(saved, lookup, null, now).reason !== "trace_required"
      || !lookup.check || lookup.check.finishedAt === null || lookup.check.finishedAt > row.issuedAt
      || !lookup.check.result || lookup.check.result.checkedAt > row.issuedAt) return null;
    // Do not infer redirect permission from the initial check. Require an
    // unbroken chain of distinct, independently bound results in this lease.
    let previous = lookup.check.id;
    const ids = new Set([previous]);
    const redirects: RedirectEvidence[] = [];
    for (const raw of row.redirects) {
      const item = adDraftRecord(raw, ["checkId", "fromCheckId", "policyVersion", "destinationUrl", "result"]);
      const result = parseAdLinkSafetyResult(item.result);
      const destinationUrl = reviewDestinationTarget(item.destinationUrl);
      if (!destinationUrl || !adDraftUuid(item.checkId) || ids.has(item.checkId) || item.fromCheckId !== previous
        || item.policyVersion !== AD_LINK_SAFETY_POLICY_VERSION || result.verdict !== "no_known_threats"
        || result.checkedAt > row.issuedAt || result.expiresAt <= now) return null;
      redirects.push(Object.freeze({checkId: item.checkId, fromCheckId: previous,
        policyVersion: item.policyVersion, destinationUrl, result}));
      ids.add(item.checkId);
      previous = item.checkId;
    }
    return Object.freeze({policy: AD_DESTINATION_POLICY, reservationId: row.reservationId, issuedAt: row.issuedAt,
      expiresAt: row.expiresAt, saved, checkedDestinationUrl: target, lookup, redirects: Object.freeze(redirects)});
  } catch {return null;}
}
