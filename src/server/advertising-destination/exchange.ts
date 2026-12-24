import "server-only";
import {request} from "node:https";
import type {ClientRequest, IncomingMessage} from "node:http";
import {checkServerIdentity, TLSSocket} from "node:tls";
import {reviewDestinationTarget} from "../../entities/advertising-draft/model/reviewDestination";
import {selectPublicAddress, type PinnedAddress} from "./network";
import {assessLandingPage, MAX_LANDING_BYTES} from "./landing";

// Decrypted HTTP bytes, including headers and chunk framing. The TLS
// handshake and bytes already buffered by the OS are outside this bound.
const MAX_HTTP_BYTES = 160 * 1024;
const MAX_HEADERS = 16384;
const MAX_REQUEST_PATH = 8192;
export type PageReply =
  | {kind: "redirect"; status: number; location: string}
  | {kind: "page"; assessment: ReturnType<typeof assessLandingPage>}
  | {kind: "rejected"};
type WireReply = Exclude<PageReply, {kind: "page"}> | {kind: "body"; bytes: Buffer};
export type IsolatedAssessment = (bytes: Uint8Array, signal: AbortSignal) =>
  Promise<ReturnType<typeof assessLandingPage> | null>;
const rejected = Object.freeze({kind: "rejected" as const});

function inspectResponse(response: IncomingMessage, finish: (reply: WireReply) => void) {
  const fail = () => finish(rejected);
  response.on("error", fail);
  response.once("aborted", fail);
  const headers = response.headersDistinct;
  const status = response.statusCode;
  // Do not merge ambiguous Location fields, honor refresh instructions or
  // accept a web download. Only Location is passed to the internal chain policy.
  if (!status || response.rawHeaders.length > 160 || headers.refresh || headers.trailer
    || headers.upgrade || headers["content-disposition"]) return fail();
  if (status !== 200) {
    const values = headers.location;
    if (status < 300 || status > 399 || values?.length !== 1 || !/^[!-~]+$/.test(values[0])) return fail();
    return finish({kind: "redirect", status, location: values[0]});
  }
  const type = headers["content-type"], coding = headers["content-encoding"];
  const length = headers["content-length"], transfer = headers["transfer-encoding"];
  if (headers.location || type?.length !== 1
    || !/^text\/html\s*;\s*charset\s*=\s*(?:"utf-8"|utf-8)$/i.test(type[0])
    || (coding && (coding.length !== 1 || coding[0].toLowerCase() !== "identity"))
    || (length ? transfer || length.length !== 1 || !/^[1-9][0-9]{0,5}$/.test(length[0])
      || Number(length[0]) > MAX_LANDING_BYTES : transfer?.length !== 1 || transfer[0].toLowerCase() !== "chunked"))
    return fail();
  const body = Buffer.alloc(MAX_LANDING_BYTES);
  let size = 0;
  response.once("close", () => body.fill(0));
  response.on("data", (chunk: Buffer) => {
    if (!Buffer.isBuffer(chunk) || size + chunk.length > MAX_LANDING_BYTES) return fail();
    size += chunk.copy(body, size);
  });
  response.once("end", () => {
    if (!response.complete || response.rawTrailers.length || !size || (length && size !== Number(length[0]))) return fail();
    try {finish({kind: "body", bytes: Buffer.from(body.subarray(0, size))});}
    catch {fail();}
    finally {body.fill(0);}
  });
}

/** Worker transport for a single authorized hop. No automatic follow, proxy,
 * shared agent, browser credentials, referrer, persistent cookie jar or retry.
 * Never call this adapter from the portal, including from Next server routes. */
async function receive(target: string, pin: PinnedAddress, signal: AbortSignal): Promise<WireReply> {
  const selected = selectPublicAddress([pin]);
  if (!selected || !reviewDestinationTarget(target) || signal.aborted) return rejected;
  const url = new URL(target);
  // URL.search loses a literal trailing '?'. Preserve it and omit only the
  // fragment, which is not part of an HTTP request target.
  const path = url.href.slice(url.origin.length).split("#", 1)[0];
  if (path.length > MAX_REQUEST_PATH || path.startsWith("//")) return rejected;
  return new Promise(resolve => {
    let req: ClientRequest | undefined;
    let settled = false;
    const finish = (result: WireReply) => {
      if (settled) {
        if (result.kind === "body") result.bytes.fill(0);
        return;
      }
      settled = true;
      clearTimeout(timer);
      signal.removeEventListener("abort", fail);
      req?.destroy();
      resolve(result);
    };
    const fail = () => finish(rejected);
    const timer = setTimeout(fail, 4000);
    signal.addEventListener("abort", fail, {once: true});
    try {
      // Dial only the validated literal. Host, SNI and certificate verification
      // refer to the URL name. Supplying a DNS name here would re-open rebinding.
      req = request({
        protocol: "https:", method: "GET", agent: false, hostname: selected.address,
        family: selected.family, port: 443, path, servername: url.hostname,
        minVersion: "TLSv1.2", rejectUnauthorized: true,
        checkServerIdentity: (_, cert) => checkServerIdentity(url.hostname, cert),
        maxHeaderSize: MAX_HEADERS, insecureHTTPParser: false,
        headers: {Host: url.hostname, Accept: "text/html", "Accept-Encoding": "identity",
          "User-Agent": "Selqiro-Advertisement-Review/1.0", Connection: "close"},
      });
      // Keep every header within the byte limit so duplicates never get truncated.
      req.maxHeadersCount = 0;
      req.once("socket", socket => {
        let remaining = MAX_HTTP_BYTES;
        socket.prependListener("data", (chunk: Buffer) => {
          if (!Buffer.isBuffer(chunk) || chunk.length > remaining) return fail();
          remaining -= chunk.length;
        });
      });
      req.on("error", fail);
      req.once("information", fail);
      req.once("upgrade", (_response, socket) => {socket.destroy(); fail();});
      req.once("response", response => {
        if (settled || signal.aborted || !(response.socket instanceof TLSSocket)
          || !response.socket.authorized || response.socket.remoteAddress !== selected.address) {
          response.destroy(); return fail();
        }
        try {inspectResponse(response, finish);} catch {fail();}
      });
      req.once("close", fail);
      req.end();
    } catch {fail();}
  });
}

/** The transport closes before content inspection. A failed isolated handoff
 * never falls back to running the HTML check in the gateway process. */
export async function exchangeForAnalyzer(target: string, pin: PinnedAddress, signal: AbortSignal,
  assess: IsolatedAssessment): Promise<PageReply> {
  if (typeof assess !== "function") return rejected;
  const reply = await receive(target, pin, signal);
  if (reply.kind !== "body") return reply;
  try {
    if (signal.aborted) return rejected;
    const assessment = await assess(reply.bytes, signal);
    if (signal.aborted || (assessment !== "manual_review_required" && assessment !== "invalid_html"
      && assessment !== "active_content" && assessment !== "html_redirect")) return rejected;
    return {kind: "page", assessment};
  } catch {return rejected;}
  finally {reply.bytes.fill(0);}
}

// Existing standalone adapter for the original offline transport exercises.
export function exchangePinnedPage(target: string, pin: PinnedAddress, signal: AbortSignal): Promise<PageReply> {
  return exchangeForAnalyzer(target, pin, signal, async bytes => assessLandingPage(bytes));
}
