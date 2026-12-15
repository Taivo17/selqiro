import "server-only";
import {NewsError, parseNewsRequest} from "../../entities/news/model/protocol";
import {awaitBoundedRead} from "../../shared/async/awaitBoundedRead";
import {NewsReadError, newsReadFail} from "./errors";

export const NEWS_HEADERS = Object.freeze({"Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer", "Cross-Origin-Resource-Policy": "same-origin"});
export const newsJson = (value: unknown, status = 200) => Response.json(value, {status, headers: NEWS_HEADERS});
export function newsHttpError(error: unknown) {
  const code = error instanceof NewsError ? error.code === "input" ? "input" : "unavailable"
    : error instanceof NewsReadError ? error.code : "unavailable";
  return newsJson({error: code}, code === "input" ? 400 : code === "unauthorized" ? 401
    : code === "author_unavailable" ? 403 : ["context_changed", "snapshot_expired", "snapshot_invalid"].includes(code) ? 409 : 503);
}
export function withinNewsRequest<T>(request: Request, milliseconds: number, operation: (signal: AbortSignal) => Promise<T>) {
  if (!Number.isSafeInteger(milliseconds) || milliseconds < 1 || milliseconds > 15000) return newsReadFail("unavailable");
  return awaitBoundedRead(operation, request.signal, milliseconds,
    {timeout: () => new NewsReadError("unavailable"), aborted: () => new NewsReadError("aborted")});
}

/** The deadline covers a stalled request body as well as auth/RPC response
 * bodies. Cursors and scope metadata fit in 8 KiB; content is not accepted. */
export async function readNewsBody(request: Request, signal: AbortSignal) {
  const invalid = () => {throw new NewsError("input");};
  if (!request.body || request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") return invalid();
  const declared = request.headers.get("content-length");
  if (declared !== null && (!/^\d+$/.test(declared) || Number(declared) > 8192)) return invalid();
  const reader = request.body.getReader(), chunks: Uint8Array[] = [];
  const cancel = () => {void reader.cancel().catch(() => {});};
  signal.addEventListener("abort", cancel, {once: true});
  let total = 0;
  try {
    for (;;) {
      if (signal.aborted) return newsReadFail("aborted");
      const part = await reader.read();
      if (signal.aborted) return newsReadFail("aborted");
      if (part.done) break;
      total += part.value.byteLength;
      if (total > 8192) return invalid();
      chunks.push(part.value.slice());
    }
    if (declared !== null && total !== Number(declared)) return invalid();
    const bytes = new Uint8Array(total); let offset = 0;
    for (const chunk of chunks) {bytes.set(chunk, offset); offset += chunk.length;}
    let value: unknown;
    try {value = JSON.parse(new TextDecoder("utf-8", {fatal: true}).decode(bytes));} catch {return invalid();}
    return parseNewsRequest(value);
  } finally {signal.removeEventListener("abort", cancel); cancel();}
}

