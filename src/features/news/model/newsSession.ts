import type { NewsCollectionKind, NewsGroupsPage, NewsPublisherPage } from "../../../entities/news/model/protocol";
import { EMPTY_NEWS_VIEW, NEWS_RETURN_HISTORY_LIMIT, newsResume, type NewsResume, type NewsView } from "./newsState";
import { NewsError, type NewsActor, type NewsClient, type NewsQuery } from "./types";

type Options = Readonly<{actor: NewsActor; isCurrent: () => boolean; client: NewsClient}>;
/** Canonical public content stays in this live actor lifetime only. Saved return
 * state contains view/page metadata, never these content arrays. */
export class NewsSession {
  private view = EMPTY_NEWS_VIEW;
  private retired = false;
  private sequence = 0;
  private listeners = new Set<() => void>();
  private requests = new Set<AbortController>();
  private periods = new Map<number, NewsResume>();
  private retryAction: (() => Promise<void>) | null = null;
  constructor(private options: Options) {}
  getSnapshot = () => this.view;
  subscribe = (listener: () => void) => {this.listeners.add(listener); return () => {this.listeners.delete(listener);};};
  private current(ticket = this.sequence) {
    return !this.retired && ticket === this.sequence && !this.options.actor.signal.aborted && this.options.isCurrent();
  }
  private replace(fields: Partial<NewsView>) {
    if (!this.current()) return;
    this.view = Object.freeze({...this.view, ...fields});
    for (const listener of this.listeners) listener();
  }
  private cancel() {this.sequence += 1; for (const request of this.requests) request.abort(); this.requests.clear();}
  private async read(query: NewsQuery, ticket: number) {
    const controller = new AbortController(); this.requests.add(controller);
    try {
      const page = await this.options.client.read(this.options.actor, query, controller.signal);
      if (!this.current(ticket)) throw new NewsError("aborted");
      if (page.mode !== query.mode || page.actorUserId !== this.options.actor.expectedUserId
        || page.actorIdentityId !== this.options.actor.expectedIdentityId || query.snapshot && page.snapshot !== query.snapshot
        || page.mode !== "refresh-check" && page.periodOffset !== (query.periodOffset ?? 0)) throw new NewsError("response");
      return page;
    } finally {this.requests.delete(controller);}
  }
  private failure(error: unknown, ticket: number) {
    if (!this.current(ticket)) return;
    if (error instanceof NewsError && ["context_changed", "view_expired", "unauthorized"].includes(error.code)) {
      this.cancel(); this.periods.clear();
      this.replace({...EMPTY_NEWS_VIEW, phase: "stale"});
    } else this.replace({phase: this.view.page ? "ready" : "error", busy: null, checking: false, error: true});
  }
  private sameWindow(page: NewsGroupsPage | NewsPublisherPage) {
    const original = this.view.page;
    if (!original || original.snapshot !== page.snapshot || original.periodOffset !== page.periodOffset
      || original.windowStart !== page.windowStart || original.windowEnd !== page.windowEnd
      || original.expiresAt !== page.expiresAt) throw new NewsError("response");
  }
  private async groupPage(cursor: string | null, ticket: number) {
    const before = this.view.page;
    if (!before) throw new NewsError("response");
    const page = await this.read({mode: "groups", snapshot: before.snapshot, periodOffset: before.periodOffset, cursor}, ticket);
    if (page.mode !== "groups") throw new NewsError("response");
    this.sameWindow(page);
    if (cursor && page.nextCursor === cursor) throw new NewsError("response");
    this.replace({page, groupCursor: cursor});
  }
  private async publisherPage(publisherIdentityId: string, kind: NewsCollectionKind, cursor: string | null, ticket: number) {
    const before = this.view.page;
    if (!before) throw new NewsError("response");
    const page = await this.read({mode: "publisher", snapshot: before.snapshot, periodOffset: before.periodOffset,
      publisherIdentityId, kind, cursor}, ticket);
    if (page.mode !== "publisher" || page.publisher.identityId !== publisherIdentityId || page.kind !== kind) throw new NewsError("response");
    this.sameWindow(page);
    if (cursor && page.nextCursor === cursor) throw new NewsError("response");
    this.replace({collection: page, collectionCursor: cursor});
  }
  async start(resume?: NewsResume, periodOffset = 0, anchorSnapshot?: string) {
    if (!this.current()) return;
    this.cancel(); const ticket = this.sequence;
    this.replace({...EMPTY_NEWS_VIEW, phase: "loading"});
    try {
      const page = await this.read({mode: "groups", periodOffset: resume?.periodOffset ?? periodOffset,
        ...(resume ? {snapshot: resume.snapshot} : anchorSnapshot ? {anchorSnapshot} : {}), cursor: resume?.groupCursor ?? null}, ticket);
      if (page.mode !== "groups") throw new NewsError("response");
      this.replace({page, groupCursor: resume?.groupCursor ?? null,
        previousGroupCursors: resume?.previousGroupCursors.slice(-NEWS_RETURN_HISTORY_LIMIT) ?? []});
      if (resume?.collection) {
        await this.publisherPage(resume.collection.publisherIdentityId, resume.collection.kind, resume.collection.cursor, ticket);
        this.replace({previousCollectionCursors: resume.collection.previousCursors.slice(-NEWS_RETURN_HISTORY_LIMIT)});
      }
      this.retryAction = null; this.replace({phase: "ready", error: false});
    } catch (error) {this.failure(error, ticket); if (this.current(ticket)) this.retryAction = () => this.start(resume, periodOffset, anchorSnapshot);}
  }
  async loadMore() {
    if (!this.current() || this.view.phase !== "ready" || this.view.busy) return;
    const ticket = this.sequence, collection = this.view.collection;
    if (collection ? !collection.nextCursor : !this.view.page?.nextCursor) return;
    const history = collection ? [...this.view.previousCollectionCursors, this.view.collectionCursor]
      : [...this.view.previousGroupCursors, this.view.groupCursor];
    if (history.includes(collection?.nextCursor ?? this.view.page!.nextCursor)) {this.replace({error: true}); return;}
    this.replace({busy: collection ? "publisher" : "groups", error: false});
    try {
      if (collection) await this.publisherPage(collection.publisher.identityId, collection.kind, collection.nextCursor!, ticket);
      else await this.groupPage(this.view.page!.nextCursor!, ticket);
      this.retryAction = null; this.replace({busy: null, ...(collection ? {previousCollectionCursors: history.slice(-NEWS_RETURN_HISTORY_LIMIT)}
        : {previousGroupCursors: history.slice(-NEWS_RETURN_HISTORY_LIMIT)})});
    } catch (error) {this.failure(error, ticket); if (this.current(ticket)) this.retryAction = () => this.loadMore();}
  }
  async openCollection(publisherIdentityId: string, kind: NewsCollectionKind) {
    if (!this.current() || this.view.phase !== "ready" || this.view.busy
      || !this.view.page?.groups.some(group => group.publisher.identityId === publisherIdentityId)) return;
    const ticket = this.sequence;
    this.replace({busy: "publisher", error: false});
    try {await this.publisherPage(publisherIdentityId, kind, null, ticket); this.retryAction = null; this.replace({busy: null, previousCollectionCursors: []});}
    catch (error) {this.failure(error, ticket); if (this.current(ticket)) this.retryAction = () => this.openCollection(publisherIdentityId, kind);}
  }
  async closeCollection() {
    if (!this.current() || this.view.phase !== "ready" || this.view.busy) return;
    const ticket = this.sequence;
    this.replace({busy: "groups", error: false});
    try {await this.groupPage(this.view.groupCursor, ticket); this.retryAction = null; this.replace({busy: null, collection: null, collectionCursor: null, previousCollectionCursors: []});}
    catch (error) {this.failure(error, ticket); if (this.current(ticket)) this.retryAction = () => this.closeCollection();}
  }
  async previous(first = false) {
    if (!this.current() || this.view.phase !== "ready" || this.view.busy) return;
    const collection = this.view.collection, history = [...(collection ? this.view.previousCollectionCursors : this.view.previousGroupCursors)];
    const cursor = first ? null : history.pop();
    if (cursor === undefined) return;
    const ticket = this.sequence;
    this.replace({busy: collection ? "publisher" : "groups", error: false});
    try {
      if (collection) await this.publisherPage(collection.publisher.identityId, collection.kind, cursor, ticket);
      else await this.groupPage(cursor, ticket);
      this.retryAction = null; this.replace({busy: null, ...(collection ? {previousCollectionCursors: first ? [] : history} : {previousGroupCursors: first ? [] : history})});
    } catch (error) {this.failure(error, ticket); if (this.current(ticket)) this.retryAction = () => this.previous(first);}
  }
  retry() {
    if (!this.current()) return;
    return this.retryAction ? this.retryAction() : this.start(newsResume(this.view) ?? undefined);
  }
  changePeriod(periodOffset: number) {
    if (!this.current() || this.view.phase !== "ready" || this.view.busy || !Number.isInteger(periodOffset) || periodOffset < 0 || periodOffset > 5200) return;
    const saved = newsResume(this.view);
    if (saved) {this.periods.set(saved.periodOffset, saved); if (this.periods.size > 24) this.periods.delete(this.periods.keys().next().value!);}
    return this.start(this.periods.get(periodOffset), periodOffset, saved?.snapshot);
  }
  refresh() {if (this.current()) {this.periods.clear(); return this.start();}}
  async checkNew() {
    if (!this.current() || this.view.phase !== "ready" || !this.view.page || this.view.checking || this.view.hasNew) return;
    const ticket = this.sequence;
    this.replace({checking: true, checkError: false});
    try {
      const page = await this.read({mode: "refresh-check", snapshot: this.view.page.snapshot}, ticket);
      if (page.mode !== "refresh-check") throw new NewsError("response");
      this.replace({checking: false, hasNew: page.hasNew});
    } catch (error) {
      if (!this.current(ticket)) return;
      if (error instanceof NewsError && ["context_changed", "view_expired", "unauthorized"].includes(error.code)) this.failure(error, ticket);
      else this.replace({checking: false, checkError: true});
    }
  }
  retire() {this.retired = true; this.cancel(); this.periods.clear(); this.retryAction = null; this.view = EMPTY_NEWS_VIEW; this.listeners.clear();}
}
