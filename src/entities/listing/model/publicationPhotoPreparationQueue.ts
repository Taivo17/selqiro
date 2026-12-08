import {PRIVATE_UPLOAD} from "./privatePublicationUpload";
import {preparePublicationFile, type PhotoPreparationContext, type PhotoPreparationDeps,
  type PreparedListingPhoto} from "./publicationFilePreparation";
import {timePhotoPreparationTask, type PhotoPreparationTrace, type PhotoPreparationReadiness} from "../../../shared/media/photoPreparationTiming";

type Entry = {
  selected: Blob; original: Blob; abort: AbortController;
  state: "queued" | "working" | "done" | "failed";
  result: Promise<PreparedListingPhoto>;
  resolve: (value: PreparedListingPhoto) => void; reject: (error: unknown) => void;
  finished: Promise<void>; finish: () => void;
  trace?: PhotoPreparationTrace;
};

/** Local preparation belongs to one form/session. It has no transport or journal
 * access. The same immutable snapshot is used at selection and at Publish;
 * only decoding/encoding is reused, and the normal byte/hash proof still runs
 * before any server request. At most one photo is decoded at a time. */
export class PublicationPhotoPreparationQueue {
  private aliases = new WeakMap<Blob, Entry>();
  private entries = new Set<Entry>();
  private working = false;
  private active: Entry | null = null;
  constructor(private readonly deps: PhotoPreparationDeps,
    private readonly observations?: Readonly<{createTrace: () => PhotoPreparationTrace}>,
    private readonly permitted?: (selected: Blob) => boolean) {}

  /** Read synchronously before explicit capture can enqueue or retry anything.
   * Counts describe selected slots; a shared Blob has one preparation trace. */
  inspect(selected: readonly Blob[]): Readonly<{atStart: PhotoPreparationReadiness; traces: readonly PhotoPreparationTrace[]; limited: boolean}> {
    const atStart = {selected: selected.length, ready: 0, working: 0, queued: 0, failed: 0, untracked: 0};
    const traces = new Set<PhotoPreparationTrace>();
    let limited = false;
    for (const file of selected) {
      const entry = this.aliases.get(file);
      if (!entry || entry.abort.signal.aborted) atStart.untracked++;
      else {
        atStart[entry.state === "done" ? "ready" : entry.state]++;
        if (entry.trace) traces.add(entry.trace);
        else limited = true;
      }
    }
    return Object.freeze({atStart: Object.freeze(atStart), traces: Object.freeze(Array.from(traces)), limited});
  }

  capture(selected: readonly Blob[], observe?: (trace: PhotoPreparationTrace | undefined) => void): Blob[] {
    return this.retain(selected, true, observe);
  }

  private retain(selected: readonly Blob[], retryFailed: boolean, observe?: (trace: PhotoPreparationTrace | undefined) => void): Blob[] {
    const values = Array.from(selected);
    if (values.length > 10 || values.some(file => !(file instanceof Blob)
      || file.size < 1 || file.size > PRIVATE_UPLOAD.maxSourceBytes)
      || values.reduce((total, file) => total + file.size, 0) > 100 * 1024 * 1024)
      throw new Error("images_invalid");
    const retained = new Set<Entry>();
    const snapshots = values.map(file => {
      let entry = this.aliases.get(file);
      // An optional warm-up failure must not permanently poison a selected file.
      // The next explicit capture may try local preparation again.
      if (!entry || entry.abort.signal.aborted || (retryFailed && entry.state === "failed")) entry = this.create(file);
      try { observe?.(entry.trace); } catch { /* Optional evidence cannot change preparation. */ }
      retained.add(entry);
      return entry.original;
    });
    for (const entry of this.entries) if (!retained.has(entry)) this.remove(entry);
    this.pump();
    return snapshots;
  }

  warm(selected: readonly Blob[]): void {
    // Selection validation remains visible through the existing form/Publish
    // path. Optional early preparation must never create an unhandled rejection.
    try { this.retain(selected, false); } catch { /* Publish validates the same set. */ }
  }

  async prepare(original: Blob, clientFileId: string, context: PhotoPreparationContext) {
    context.checkContext();
    const entry = this.aliases.get(original);
    // Only this queue's captured snapshots can reuse its work. A separate path
    // here could decode in parallel with an unfinished preparation job.
    if (!entry) throw new Error("photo_preparation_invalid");
    if (entry.abort.signal.aborted) throw new Error("context_changed");
    return preparePublicationFile(original, clientFileId, {...this.deps,
      preparePhoto: async () => {
        const prepared = await entry.result;
        context.checkContext();
        if (context.signal.aborted || entry.abort.signal.aborted) throw new Error("context_changed");
        return prepared;
      },
    }, context);
  }

  clear(): void { for (const entry of this.entries) this.remove(entry); }

  /** Browser codecs may complete after abort. An explicit recovery operation
   * drains that one job before using its separate exact-recipe recovery path. */
  async waitForIdle(context: PhotoPreparationContext): Promise<void> {
    context.checkContext();
    if (context.signal.aborted) throw new Error("context_changed");
    const active = this.active;
    if (!active) return;
    let abort!: () => void;
    const cancelled = new Promise<never>((_, reject) => {
      abort = () => reject(new Error("context_changed"));
      context.signal.addEventListener("abort", abort, {once: true});
    });
    try { await Promise.race([active.finished, cancelled]); context.checkContext(); }
    finally { context.signal.removeEventListener("abort", abort); }
  }

  private create(selected: Blob): Entry {
    const original = selected.slice(0, selected.size, "application/octet-stream");
    let resolve!: Entry["resolve"], reject!: Entry["reject"];
    const result = new Promise<PreparedListingPhoto>((yes, no) => { resolve = yes; reject = no; });
    let finish!: () => void;
    const finished = new Promise<void>(yes => { finish = yes; });
    // A user may remove a file or leave the form before ever awaiting it.
    void result.catch(() => {});
    const entry: Entry = {selected, original, abort: new AbortController(), state: "queued", result, resolve, reject, finished, finish};
    try { if (this.observations) entry.trace = this.observations.createTrace(); } catch { /* Optional evidence. */ }
    this.aliases.set(selected, entry); this.aliases.set(original, entry); this.entries.add(entry);
    return entry;
  }

  private remove(entry: Entry): void {
    entry.abort.abort();
    entry.reject(new Error("context_changed"));
    if (entry !== this.active) entry.finish();
    if (this.aliases.get(entry.selected) === entry) this.aliases.delete(entry.selected);
    if (this.aliases.get(entry.original) === entry) this.aliases.delete(entry.original);
    this.entries.delete(entry);
  }

  private pump(): void {
    if (this.working) return;
    const entry = Array.from(this.entries).find(value => value.state === "queued");
    if (!entry) return;
    this.working = true; this.active = entry; entry.state = "working";
    void (async () => {
      const checkContext = () => {
        if (entry.abort.signal.aborted || (this.permitted && !this.permitted(entry.selected))) throw new Error("context_changed");
      };
      try {
        checkContext();
        const prepared = this.deps.preparePhoto
          ? await timePhotoPreparationTask(entry.trace, "prepare",
            () => this.deps.preparePhoto!(entry.original, entry.abort.signal, entry.trace, checkContext))
          : {bytes: entry.original, recipe: "original-v1" as const};
        checkContext();
        entry.state = "done"; entry.resolve(prepared);
      } catch (error) { entry.state = "failed"; entry.reject(error); }
      finally { entry.finish(); this.active = null; this.working = false; this.pump(); }
    })();
  }
}
