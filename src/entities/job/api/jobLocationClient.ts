import { JobError, type JobFailure, type JobIntent } from "../model/types";
import { parseJobLocationMutation } from "../model/jobLocation";

const failures: readonly JobFailure[] = ["invalid", "forbidden", "conflict", "policy", "renewal", "profile", "selectionExpired", "unknown"];
/** A single HTTP dispatch. Pending intent reconciliation belongs to JobSession. */
export async function writeJobWithLocation(intent: JobIntent, signal: AbortSignal, token: string | null) {
  if (!token || !/^[A-Za-z0-9._-]{1,8192}$/.test(token) || signal.aborted) throw new JobError("forbidden");
  const controller = new AbortController(), abort = () => controller.abort(), timer = setTimeout(abort, 30000);
  signal.addEventListener("abort", abort, {once: true});
  try {
    const response = await fetch("/api/v2/job-location/save", {method: "POST", credentials: "same-origin", cache: "no-store",
      redirect: "error", signal: controller.signal, headers: {"Content-Type": "application/json", Accept: "application/json",
        Authorization: `Bearer ${token}`}, body: JSON.stringify(intent)});
    if (!response.body || response.redirected) throw new JobError("unknown");
    const declared = response.headers.get("content-length");
    if (declared !== null && (!/^\d+$/.test(declared) || Number(declared) > 262144)) throw new JobError("unknown");
    const reader = response.body.getReader(), chunks: Uint8Array[] = []; let length = 0;
    let value: unknown;
    try {
      while (true) {const part = await reader.read(); if (part.done) break;
        length += part.value.byteLength; if (length > 262144) throw new JobError("unknown"); chunks.push(part.value);}
      const bytes = new Uint8Array(length); let offset = 0;
      for (const chunk of chunks) {bytes.set(chunk, offset); offset += chunk.byteLength;}
      value = JSON.parse(new TextDecoder("utf-8", {fatal: true}).decode(bytes));
    } finally {void reader.cancel().catch(() => {});}
    if (signal.aborted || controller.signal.aborted) throw new JobError("unknown");
    if (!response.ok) {
      const error = value && typeof value === "object" && !Array.isArray(value) && Object.keys(value).length === 1
        ? (value as {error?: unknown}).error : null;
      throw new JobError(failures.includes(error as JobFailure) ? error as JobFailure : "unknown");
    }
    return parseJobLocationMutation(value, intent);
  } catch (error) {throw error instanceof JobError ? error : new JobError("unknown");}
  finally {clearTimeout(timer); signal.removeEventListener("abort", abort); controller.abort();}
}
