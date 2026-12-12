import "server-only";
import {AnnouncementError, announcementFail} from "../../entities/profile-announcement/model/protocol";
import {publicationRuntimeConfig, isHostedPublicationRuntime, type PublicationRuntimeConfig} from "../listing-publication/journey/integrationRuntime";
import {assertDisposableDatabase} from "../listing-publication/journey/localIntegration";
import type {MessageMediaFetch} from "../messaging-media/transport";

export const ANNOUNCEMENT_HEADERS = Object.freeze({"Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer", "Cross-Origin-Resource-Policy": "same-origin"});
export const announcementJson = (body: unknown, status = 200) => Response.json(body, {status, headers: ANNOUNCEMENT_HEADERS});
export async function assertAnnouncementEnvironment(config: PublicationRuntimeConfig, signal: AbortSignal, fetcher: MessageMediaFetch) {
  // Hosted config already binds this deployment to its project. New RPC grants
  // and SQL owner checks provide announcement authority, independent of the old
  // listing pilot allowlist. Local execution must prove a disposable database.
  if (!isHostedPublicationRuntime(config)) await assertDisposableDatabase(config, signal, fetcher);
}
export {publicationRuntimeConfig};
export function announcementHttpError(error: unknown): Response {
  const code = error instanceof AnnouncementError ? error.code : "outcome_unknown";
  return announcementJson({error: code}, code === "input" ? 400 : ["unauthorized", "context_changed"].includes(code) ? 403
    : code === "refused" ? 409 : 503);
}
export async function announcementJsonBody(request: Request, maximum: number, signal: AbortSignal): Promise<unknown> {
  if (signal.aborted) return announcementFail("aborted");
  if (!request.body || request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") return announcementFail("input");
  const declared = request.headers.get("content-length");
  if (declared !== null && (!/^\d+$/.test(declared) || Number(declared) > maximum)) return announcementFail("input");
  const reader = request.body.getReader(), chunks: Uint8Array[] = [];
  const abort = () => {void reader.cancel().catch(() => {});};
  signal.addEventListener("abort", abort, {once: true});
  let count = 0;
  try {
    while (true) {
      const part = await reader.read();
      if (signal.aborted) return announcementFail("aborted");
      if (part.done) break;
      count += part.value.byteLength;
      if (count > maximum) return announcementFail("input");
      chunks.push(part.value.slice());
    }
    if (declared !== null && count !== Number(declared)) return announcementFail("input");
    const bytes = new Uint8Array(count); let offset = 0;
    for (const chunk of chunks) {bytes.set(chunk, offset); offset += chunk.length;}
    return JSON.parse(new TextDecoder("utf-8", {fatal: true}).decode(bytes));
  } catch {return announcementFail(signal.aborted ? "aborted" : "input");}
  finally {signal.removeEventListener("abort", abort); void reader.cancel().catch(() => {});}
}
/** Deadline includes a stalled request body and every dependency, not merely
 * response headers. Every write also checks the cancellation signal. */
export async function withinAnnouncementRequest<T>(request: Request, milliseconds: number, operation: (signal: AbortSignal) => Promise<T>): Promise<T> {
  if (!Number.isSafeInteger(milliseconds) || milliseconds < 1 || milliseconds > 55000) return announcementFail("configuration");
  const controller = new AbortController();
  let rejectDeadline: (error: AnnouncementError) => void = () => {};
  const deadline = new Promise<never>((_, reject) => {rejectDeadline = reject;});
  const abort = () => {controller.abort(); rejectDeadline(new AnnouncementError("aborted"));};
  request.signal.addEventListener("abort", abort, {once: true});
  if (request.signal.aborted) abort();
  const timer = setTimeout(() => {controller.abort(); rejectDeadline(new AnnouncementError("outcome_unknown"));}, milliseconds);
  try {
    const result = await Promise.race([operation(controller.signal), deadline]);
    if (controller.signal.aborted) return announcementFail("aborted");
    return result;
  } finally {clearTimeout(timer); request.signal.removeEventListener("abort", abort); controller.abort();}
}
