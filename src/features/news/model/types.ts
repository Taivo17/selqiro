import type { NewsCollectionKind, NewsResponse } from "../../../entities/news/model/protocol";
import type { ConversationActorContext } from "../../listing-conversation/model/useConversationActor";

export type NewsActor = ConversationActorContext;
export type NewsQuery = Readonly<{
  mode: "groups" | "publisher" | "refresh-check";
  snapshot?: string;
  anchorSnapshot?: string;
  periodOffset?: number;
  cursor?: string | null;
  publisherIdentityId?: string;
  kind?: NewsCollectionKind;
}>;
export type NewsClient = Readonly<{read(actor: NewsActor, query: NewsQuery, signal?: AbortSignal): Promise<NewsResponse>}>;
export type NewsErrorCode = "input" | "unauthorized" | "context_changed" | "view_expired" | "unavailable" | "response" | "aborted";
export class NewsError extends Error {
  constructor(readonly code: NewsErrorCode) {super(code); this.name = "NewsError";}
}
export function newsUuid(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(value)
    && value !== "00000000-0000-0000-0000-000000000000";
}
