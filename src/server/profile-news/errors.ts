import "server-only";

export type NewsReadErrorCode = "unauthorized" | "context_changed" | "snapshot_expired"
  | "snapshot_invalid" | "author_unavailable" | "release_unavailable" | "unavailable" | "aborted";
/** Only this small vocabulary crosses HTTP. Provider messages never do. */
export class NewsReadError extends Error {
  constructor(readonly code: NewsReadErrorCode) {super(code); this.name = "NewsReadError";}
}
export function newsReadFail(code: NewsReadErrorCode): never {throw new NewsReadError(code);}

