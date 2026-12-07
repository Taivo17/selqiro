import type { ServicePrepareCommand, ServicePublicationResult, ServicePublicationContent, ServiceOwnerSnapshot } from "./servicePublication";

const normalized = (value: unknown) => typeof value === "string" ? value.trim() || null : value;

/** An editable saved snapshot must match the committed content and gallery.
 * Publication itself is already proved by the separately bound atomic receipt. */
export function servicePublicationReadbackMatches(command: ServicePrepareCommand, result: ServicePublicationResult,
  snapshot: ServiceOwnerSnapshot): boolean {
  const statusMatches = command.serviceId === null ? snapshot.service.status === "published"
    : ["published", "archived"].includes(snapshot.service.status);
  if (!statusMatches || snapshot.service.id !== result.service_id || snapshot.editRevision !== result.edit_revision) return false;
  const actual = snapshot.service;
  for (const key of Object.keys(command.content) as (keyof ServicePublicationContent)[]) {
    if (key !== "serviceId" && normalized(actual[key]) !== normalized(command.content[key])) return false;
  }
  const images = snapshot.images;
  if (images.length !== command.gallery.length) return false;
  return command.gallery.every((expected, ordinal) => {
    const image = images[ordinal];
    if (!image || image.sortOrder !== ordinal || image.isPrimary !== expected.isPrimary) return false;
    if ("imageId" in expected) return image.id === expected.imageId;
    try {
      const path = new URL(image.url, "https://selqiro.invalid").pathname;
      return path === `/api/v2/service-owner-media/${result.attempt_id}/${ordinal}`
        || path === `/api/v2/service-media/${result.attempt_id}/${ordinal}`;
    } catch { return false; }
  });
}

