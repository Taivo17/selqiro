import { PrivateUploadError } from "../../listing/model/privatePublicationUpload";
import type { ServicePublicationResult } from "./servicePublication";

/** Recognize the actual transport type/code in addition to the pre-existing
 * finite application errors. A provider's arbitrary message is not a retry rule. */
export function isUncertainServicePublish(error: unknown): boolean {
  if (error instanceof PrivateUploadError) return error.code === "outcome_unknown";
  return error instanceof Error && ["outcome_unknown", "aborted", "invalid_response"].includes(error.message);
}

/** The caller supplies its existing single bounded status read, still under
 * the same actor lock and immutable request. No write can occur here. */
export async function readServicePublicationAfterUnknown(error: unknown,
  read: () => Promise<ServicePublicationResult>, check: () => void): Promise<ServicePublicationResult> {
  let observed: ServicePublicationResult;
  try { observed = await read(); }
  catch (readError) {
    check();
    // A current actor refusal remains authoritative even if publish failed first.
    if (readError instanceof Error && readError.message === "context_changed") throw readError;
    throw error;
  }
  check();
  if (!["published", "cancelled"].includes(observed.state)) throw error;
  return observed;
}
