import { readDiscoveryPage } from "./readDiscoveryPage";


export type ScrollPageState<Page> = {
  key: string; page: Page | null; loading: boolean; loadingMore: boolean; error: boolean;
};
export const emptyScrollPage = <Page>(key = "", loading = true): ScrollPageState<Page> =>
  ({key, page: null, loading, loadingMore: false, error: false});

type Options<Page, Cursor> = {
  key: string; ready: boolean; initialCursor: Cursor; isCurrent: () => boolean;
  read: (cursor: Cursor, signal: AbortSignal, initial: boolean) => Promise<Page>;
  nextCursor: (page: Page) => Cursor | null;
  merge: (before: Page, after: Page) => Page;
  debounceMs?: number;
};

/** Each read remains a bounded server page. Only visited pages are retained.
 * Reset retires the previous sequence even when its transport ignores abort. */
export function createScrollPages<Page, Cursor>() {
  let state = emptyScrollPage<Page>(), options: Options<Page, Cursor> | null = null;
  let generation = 0, request: AbortController | null = null;
  let failed: {cursor: Cursor; initial: boolean} | null = null;
  let debounce: ReturnType<typeof setTimeout> | undefined;
  const listeners = new Set<() => void>();
  const emit = (value: ScrollPageState<Page>) => {state = value; for (const listener of listeners) listener();};
  function retire() {
    generation += 1; request?.abort(); request = null; failed = null;
    if (debounce) clearTimeout(debounce); debounce = undefined;
  }
  async function read(cursor: Cursor, initial: boolean) {
    const own = options, ticket = generation;
    if (!own?.ready || !own.isCurrent() || request) return;
    const abort = new AbortController(); request = abort;
    failed = null;
    const current = () => own === options && ticket === generation && own.isCurrent() && !abort.signal.aborted;
    const before = state.page;
    emit({...state, loading: initial, loadingMore: !initial, error: false});
    try {
      const page = await readDiscoveryPage(() => own.read(cursor, abort.signal, initial), abort.signal);
      if (!current()) return;
      const next = own.nextCursor(page);
      if (next !== null && JSON.stringify(next) === JSON.stringify(cursor)) throw new Error("discovery_cursor_did_not_advance");
      emit({key: own.key, page: !initial && before ? own.merge(before, page) : page,
        loading: false, loadingMore: false, error: false});
    } catch {
      if (current()) {failed = {cursor, initial}; emit({...state, loading: false, loadingMore: false, error: true});}
    } finally {
      abort.abort(); if (request === abort) request = null;
    }
  }
  function next() {
    if (!options?.ready || state.loading || state.loadingMore || !state.page) return;
    const cursor = options.nextCursor(state.page);
    if (cursor !== null) return read(cursor, false);
  }
  return {
    getSnapshot: () => state,
    subscribe(listener: () => void) {listeners.add(listener); return () => {listeners.delete(listener);};},
    reset(value: Options<Page, Cursor>) {
      retire(); options = value; emit(emptyScrollPage(value.key, value.ready));
      if (!value.ready) return;
      if (value.debounceMs) debounce = setTimeout(() => {debounce = undefined; void read(value.initialCursor, true);}, value.debounceMs);
      else void read(value.initialCursor, true);
    },
    loadMore: next,
    retry() {if (failed) return read(failed.cursor, failed.initial); if (state.page) return next(); if (options) return read(options.initialCursor, true);},
    revalidate() {if (options && !state.loading && !state.loadingMore) return read(options.initialCursor, true);},
    reload() {if (options) {retire(); emit(emptyScrollPage(options.key, options.ready)); return read(options.initialCursor, true);}},
    retire,
  };
}

export function appendUnique<Item>(before: readonly Item[], after: readonly Item[], id: (item: Item) => string): Item[] {
  const items = [...before], seen = new Set(before.map(id));
  for (const item of after) if (!seen.has(id(item))) {seen.add(id(item)); items.push(item);}
  return items;
}
