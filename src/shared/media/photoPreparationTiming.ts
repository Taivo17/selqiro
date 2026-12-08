export const PHOTO_PREPARATION_PHASES = Object.freeze([
  "prepare", "header", "decode_bitmap", "decode_fallback", "encode",
] as const);
export type PhotoPreparationPhase = typeof PHOTO_PREPARATION_PHASES[number];
export type PhotoPreparationObserver = Readonly<{begin: (phase: PhotoPreparationPhase) => () => void}>;
export const PHOTO_PREPARATION_MAX_SPANS = 32;
type Span = {phase: PhotoPreparationPhase; started: number | null; ended: number | null; completed: boolean};
export type PhotoPreparationMark = Readonly<{count: number; active: readonly number[]}>;

const noop = () => {};
export function photoPreparationTime(clock: () => number): number | null {
  try { const value = clock(); return Number.isFinite(value) && value >= 0 ? value : null; }
  catch { return null; }
}
/** Observations cannot replace results, swallow errors, or repeat codec work.
 * Unobserved callers keep their original promise and allocate no trace. */
export function timePhotoPreparationTask<T>(observer: PhotoPreparationObserver | undefined,
  phase: PhotoPreparationPhase, work: () => Promise<T>): Promise<T> {
  if (!observer) return work();
  let finish = noop;
  try { const end = observer.begin(phase); if (typeof end === "function") finish = end; } catch { /* Optional evidence. */ }
  const end = () => { try { finish(); } catch { /* Preserve the operation. */ } };
  try { return work().then(value => { end(); return value; }, error => { end(); throw error; }); }
  catch (error) { end(); throw error; }
}

/** One local preparation job. Only observed service sessions create these.
 * No Blob, content, filename, URL or actor identifier is retained here. Raw
 * monotonic marks stay in memory and are never part of a downloadable report. */
export class PhotoPreparationTrace implements PhotoPreparationObserver {
  private spans: Span[] = [];
  private limited = false;
  constructor(private readonly clock: () => number = () => performance.now()) {}
  begin = (phase: PhotoPreparationPhase): (() => void) => {
    if (!PHOTO_PREPARATION_PHASES.includes(phase)) return noop;
    if (this.spans.length >= PHOTO_PREPARATION_MAX_SPANS) { this.limited = true; return noop; }
    const span: Span = {phase, started: photoPreparationTime(this.clock), ended: null, completed: false};
    this.spans.push(span);
    return () => { if (!span.completed) { span.ended = photoPreparationTime(this.clock); span.completed = true; } };
  };
  mark(): PhotoPreparationMark {
    return Object.freeze({count: this.spans.length,
      active: Object.freeze(this.spans.flatMap((span, index) => span.completed ? [] : [index]))});
  }
  snapshot() {
    return Object.freeze({limited: this.limited,
      spans: Object.freeze(this.spans.map(span => Object.freeze({...span})))});
  }
}

export type PhotoPreparationReadiness = Readonly<{
  selected: number; ready: number; working: number; queued: number; failed: number; untracked: number;
}>;
