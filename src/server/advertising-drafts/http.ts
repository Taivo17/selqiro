import "server-only";
import {AdDraftError, adDraftFail} from "../../entities/advertising-draft/model/protocol";
import {isHostedPublicationRuntime, type PublicationRuntimeConfig} from "../listing-publication/journey/integrationRuntime";
import {assertDisposableDatabase} from "../listing-publication/journey/localIntegration";
import type {MessageMediaFetch} from "../messaging-media/transport";

export const AD_DRAFT_HEADERS = Object.freeze({"Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer", "Cross-Origin-Resource-Policy": "same-origin"});
export const adDraftJson = (body: unknown, status = 200) => Response.json(body, {status, headers: AD_DRAFT_HEADERS});
export function adDraftHttpError(error: unknown) {
  const code = error instanceof AdDraftError ? error.code : "outcome_unknown";
  return adDraftJson({error: code}, code === "input" ? 400 : code === "unauthorized" ? 401
    : code === "context_changed" ? 403 : ["conflict", "refused"].includes(code) ? 409 : 503);
}
export async function assertAdDraftEnvironment(config: PublicationRuntimeConfig, signal: AbortSignal, fetcher: MessageMediaFetch) {
  if (!isHostedPublicationRuntime(config)) await assertDisposableDatabase(config, signal, fetcher);
}
export async function adDraftJsonBody(request: Request, maximum: number, signal: AbortSignal) {
  if (signal.aborted) return adDraftFail("outcome_unknown");
  if (!request.body || request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") return adDraftFail("input");
  const declared = request.headers.get("content-length");
  if (declared !== null && (!/^\d+$/.test(declared) || Number(declared) > maximum)) return adDraftFail("input");
  const reader = request.body.getReader(), chunks: Uint8Array[] = [];
  const abort = () => {void reader.cancel().catch(() => {});};
  signal.addEventListener("abort", abort, {once: true}); let count = 0;
  try {
    while (true) {
      const part = await reader.read();
      if (signal.aborted) return adDraftFail("outcome_unknown");
      if (part.done) break;
      count += part.value.byteLength;
      if (count > maximum) return adDraftFail("input");
      chunks.push(part.value.slice());
    }
    if (declared !== null && count !== Number(declared)) return adDraftFail("input");
    const bytes = new Uint8Array(count); let offset = 0;
    for (const chunk of chunks) {bytes.set(chunk, offset); offset += chunk.length;}
    return JSON.parse(new TextDecoder("utf-8", {fatal: true}).decode(bytes)) as unknown;
  } catch (error) {if (error instanceof AdDraftError) throw error; return adDraftFail(signal.aborted ? "outcome_unknown" : "input");}
  finally {signal.removeEventListener("abort", abort); void reader.cancel().catch(() => {});}
}
export async function withinAdDraftRequest<T>(request: Request, milliseconds: number, operation: (signal: AbortSignal) => Promise<T>): Promise<T> {
  if (!Number.isSafeInteger(milliseconds) || milliseconds < 1 || milliseconds > 55000) return adDraftFail("unavailable");
  const controller = new AbortController(); let rejectDeadline: (error: AdDraftError) => void = () => {};
  const deadline = new Promise<never>((_, reject) => {rejectDeadline = reject;});
  const abort = () => {controller.abort(); rejectDeadline(new AdDraftError("outcome_unknown"));};
  request.signal.addEventListener("abort", abort, {once: true});
  if (request.signal.aborted) abort();
  const timer = setTimeout(abort, milliseconds);
  try {
    const result = await Promise.race([operation(controller.signal), deadline]);
    if (controller.signal.aborted) return adDraftFail("outcome_unknown");
    return result;
  } finally {clearTimeout(timer); request.signal.removeEventListener("abort", abort); controller.abort();}
}
