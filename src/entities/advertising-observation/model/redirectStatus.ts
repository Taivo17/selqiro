// A snapshot of a held redirect. It never grants any operation.
const reasons = ["unverified", "threat", "failed", "interrupted", "checking", "renewed",
  "expired", "clear_recorded", "spent", "direct", "source_blocked"] as const;
const gates = ["window", "source", "provider", "observation", "daily"] as const;
const steps = ["wait", "check_source", "renew", "recheck", "confirm", "review"] as const;
const keys = ["blocked", "reason", "next", "gate", "retryAt", "asOf", "canNavigate", "publishable"] as const;
export type RedirectStatus = Readonly<{
  blocked: true;
  reason: typeof reasons[number];
  next: typeof steps[number];
  gate: typeof gates[number] | null;
  retryAt: number | null;
  asOf: number;
  canNavigate: false;
  publishable: false;
}>;

function time(n: unknown): n is number {
  return typeof n === "number" && Number.isSafeInteger(n) && n > 0 && n <= 8640000000000000;
}

export function readRedirectStatus(input: unknown): RedirectStatus | null {
  try {
    if (!input || typeof input !== "object" || Array.isArray(input) ||
        Reflect.ownKeys(input).length !== keys.length || keys.some(k => !Object.hasOwn(input,k))) return null;
    const {blocked,reason,next,gate,retryAt,asOf,canNavigate,publishable} = input as RedirectStatus;
    if (blocked !== true || canNavigate !== false || publishable !== false ||
        !reasons.includes(reason) || !steps.includes(next) || !time(asOf)) return null;
    if (next === "wait") {
      if (!gate || !gates.includes(gate) || !time(retryAt) || retryAt <= asOf ||
          ["direct","source_blocked","spent"].includes(reason) ||
          ["source","observation"].includes(gate) && reason !== "expired" ||
          reason === "clear_recorded" && gate !== "provider") return null;
    } else {
      if (gate !== null || retryAt !== null) return null;
      if (next === "confirm" && reason !== "clear_recorded" ||
          (next === "renew" || next === "check_source") && reason !== "expired" ||
          next === "review" && !["checking","interrupted","unverified","direct","source_blocked","spent"].includes(reason) ||
          next === "recheck" && !["unverified","failed","interrupted","renewed","threat"].includes(reason)) return null;
    }
    return Object.freeze({blocked,reason,next,gate,retryAt,asOf,canNavigate,publishable});
  } catch {return null;}
}
