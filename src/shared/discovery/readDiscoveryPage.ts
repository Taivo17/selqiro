import { DISCOVERY_READ_TIMEOUT_MS } from "./discoveryConstants";

/** Stop waiting after cancellation or timeout, even if a transport ignores abort. */
export async function readDiscoveryPage<Page>(read: () => Promise<Page>, signal: AbortSignal): Promise<Page> {
  if (signal.aborted) throw new Error("discovery_cancelled");
  let timer: ReturnType<typeof setTimeout> | undefined, abortRead: (() => void) | undefined;
  try {
    return await Promise.race([read(), new Promise<never>((_, reject) => {
      abortRead = () => reject(new Error("discovery_cancelled"));
      signal.addEventListener("abort", abortRead, {once: true});
      timer = setTimeout(() => reject(new Error("discovery_timeout")), DISCOVERY_READ_TIMEOUT_MS);
    })]);
  } finally {
    if (timer) clearTimeout(timer);
    if (abortRead) signal.removeEventListener("abort", abortRead);
  }
}
