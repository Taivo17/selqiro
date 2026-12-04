import { parseUploadCleanupReport, type UploadCleanupReport } from "../../listing/model/uploadCleanupReport";

/** A report is request-local support evidence, never authority to retry a write.
 * Read only an own data property; arbitrary provider errors are not exported. */
export function readServiceCleanupReport(value: unknown): UploadCleanupReport | null {
  try {
    if (!value || typeof value !== "object") return null;
    const field = Object.getOwnPropertyDescriptor(value, "cleanupReport");
    return field && "value" in field ? parseUploadCleanupReport(field.value) : null;
  } catch { return null; }
}

export function serviceCleanupFailure(message: string, value: unknown): Error {
  const error = new Error(message), cleanupReport = readServiceCleanupReport(value);
  if (cleanupReport) Object.defineProperty(error, "cleanupReport", { value: cleanupReport });
  return error;
}
