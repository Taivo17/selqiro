import "server-only";

export const MAX_LANDING_BYTES = 131072;
type LandingSignal = "manual_review_required" | "html_redirect" | "active_content" | "invalid_html";

const activeElements = new Set([
  "script", "iframe", "frame", "frameset", "object", "embed", "applet", "portal", "base",
  "form", "input", "select", "textarea", "button", "svg", "math", "template",
]);
const urlAttributes = new Set(["href", "xlink:href", "src", "action", "formaction", "poster", "background"]);

function activeUrl(value: string) {
  // Do not guess what an entity or escape in the scheme would decode to.
  const text = value.replace(/\s/g, "");
  return /^[^/?#]*[&%]/.test(text) || /^(?:javascript|vbscript|data|blob|file):/.test(text);
}

function documentShape(text: string) {
  // Require explicit document boundaries. A fragment or truncated prefix
  // cannot count as a complete observation even if it is valid UTF-8.
  const root = /^(?:<!doctype\s+html\s*>\s*)?<(html|head|body)(?=[\s>])/.exec(text);
  if (!root) return false;
  return root[1] === "html" ? /<\/html\s*>$/.test(text) : /<\/body\s*>$/.test(text);
}

/** Static hints only. The caller must enforce response limits while reading
 * and supply the complete, uncompressed UTF-8 HTML body. No parsing context
 * is trusted to hide active elements, so inert examples can be flagged too.
 * No result authorizes navigation, rendering, publication or another fetch. */
export function assessLandingPage(html: Uint8Array): LandingSignal {
  if (!(html instanceof Uint8Array) || !html.byteLength || html.byteLength > MAX_LANDING_BYTES)
    return "invalid_html";
  let text: string;
  try {
    text = new TextDecoder("utf-8", {fatal: true}).decode(html).trim().toLowerCase();
  } catch {return "invalid_html";}
  if (!documentShape(text)) return "invalid_html";
  for (const char of text) {
    const code = char.charCodeAt(0);
    if ((code < 32 && ![9, 10, 12, 13].includes(code)) || (code >= 127 && code <= 159)) return "invalid_html";
  }

  // Move forward through each start tag once. Sticky attributes consume a
  // quoted value as one unit, including any > inside it. Never follow a URL.
  const start = /<([a-z][a-z0-9:-]*)(?=[\s/>])/g;
  const attribute = /[\s/]*([^\s/=>"'<>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>]+)))?/y;
  const end = /[\s/]*>/y;
  let active = false;
  let tag: RegExpExecArray | null;
  while ((tag = start.exec(text))) {
    const name = tag[1];
    if (activeElements.has(name)) active = true;
    for (;;) {
      end.lastIndex = start.lastIndex;
      if (end.test(text)) {
        start.lastIndex = end.lastIndex;
        break;
      }
      attribute.lastIndex = start.lastIndex;
      const match = attribute.exec(text);
      if (!match) return active ? "active_content" : "invalid_html";
      start.lastIndex = attribute.lastIndex;
      const key = match[1], value = match[2] ?? match[3] ?? match[4] ?? "";
      if (name === "meta") {
        // An unfamiliar encoding may disguise a refresh. Stop even if a
        // script was already found or the delay / target is absent.
        if (key === "http-equiv") {
          if (value.replace(/\s/g, "").includes("refresh") || /[&%\\]/.test(value)) return "html_redirect";
          active = true;
        }
        if (key === "charset" && !/^utf-?8$/.test(value.trim())) return "invalid_html";
      }
      if (key.startsWith("on") || key === "srcdoc" || key === "formaction"
        || (urlAttributes.has(key) && activeUrl(value))) active = true;
    }
  }
  return active ? "active_content" : "manual_review_required";
}
