import type { PublicationActor } from "../../listing/model/publicationJourney";
import { uploadRecord } from "../../listing/model/privatePublicationUpload";
import { parseSelectedLocation, sameSelectedLocation, type SelectedLocation } from "../../location/model/location";
import { parseOfferLocationCommand, type OfferLocationCommand } from "../../location/model/offerLocation";
import { bindServiceOwnerSnapshot, bindServicePrepare, type ServiceOwnerSnapshot, type ServicePrepareCommand } from "./servicePublication";

/** A separate command branch preserves the exact legacy publication content and receipts. */
export type ServicePrepareWithLocationCommand = ServicePrepareCommand & Readonly<{location: OfferLocationCommand}>;
export type ServicePublicationIntent = ServicePrepareCommand | ServicePrepareWithLocationCommand;
export function hasServiceOfferLocation(command: ServicePublicationIntent): command is ServicePrepareWithLocationCommand {
  return Object.hasOwn(command, "location");
}
export function bindServicePrepareWithLocation(value: unknown, actor: PublicationActor,
  scope: string | null): ServicePrepareWithLocationCommand {
  const r = uploadRecord(value, ["expectedUserId", "expectedIdentityId", "requestKey", "serviceId", "expectedRevision",
    "content", "gallery", "policySnapshot", "location"]);
  const {location, ...legacy} = r;
  return Object.freeze({...bindServicePrepare(legacy, actor, scope), location: parseOfferLocationCommand(location)});
}
export function bindServicePublicationIntent(value: unknown, actor: PublicationActor, scope: string | null): ServicePublicationIntent {
  const r = uploadRecord(value);
  return Object.hasOwn(r, "location") ? bindServicePrepareWithLocation(r, actor, scope) : bindServicePrepare(r, actor, scope);
}
export function bindServiceExpectedLocation(command: ServicePublicationIntent, value: unknown): SelectedLocation | null {
  if (!hasServiceOfferLocation(command)) throw new Error("journal_missing");
  const location = value === null ? null : parseSelectedLocation(value);
  if (value !== null && !location || command.location.action === "clear" && location !== null
    || command.location.action === "select" && !sameSelectedLocation(command.location.selection.location, location))
    throw new Error("journal_missing");
  return location;
}
/** The v1 snapshot remains unchanged inside this explicitly versioned RPC envelope. */
export function bindServiceOwnerLocationEnvelope(value: unknown, actor: PublicationActor,
  serviceId: string): ServiceOwnerSnapshot | null {
  const r = uploadRecord(value, ["snapshot", "location"]);
  const snapshot = bindServiceOwnerSnapshot(r.snapshot, actor, serviceId);
  const location = r.location === null ? null : parseSelectedLocation(r.location);
  if (r.location !== null && !location || !snapshot && location !== null) throw new Error("response");
  if (!snapshot) return null;
  if (location && (snapshot.service.country !== location.country_name || snapshot.service.city !== location.place_name))
    throw new Error("response");
  return Object.freeze({...snapshot, location});
}
