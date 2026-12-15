export type HeaderScrollState = {
  position: number;
  maximum: number;
  direction: -1 | 0 | 1;
  travel: number;
  hidden: boolean;
};

type ScrollSample = { position: number; maximum: number; pinned?: boolean; hideAfter?: number; reclaimHeight?: number };

/** Direction requires deliberate travel, not a single noisy touch/resize event.
 * A changed scroll range is layout work (including chat resizing), not intent. */
export function advanceMobileHeader(previous: HeaderScrollState | null, sample: ScrollSample): HeaderScrollState {
  const maximum = Math.max(0, sample.maximum);
  const position = Math.min(maximum, Math.max(0, sample.position));
  const baseline: HeaderScrollState = { position, maximum, direction: 0, travel: 0, hidden: previous?.hidden ?? false };
  // A short chat must not hide, expand its history to scrollTop=0, then reveal
  // itself again. While hidden, restore the reclaimed height for this check.
  const reclaim = sample.reclaimHeight ?? 0;
  if (reclaim && maximum + (previous?.hidden ? reclaim : 0) <= reclaim + 8) return { ...baseline, hidden: false };
  if (sample.pinned || position <= 8) return { ...baseline, hidden: false };
  if (!previous || Math.abs(previous.maximum - maximum) > 1) return baseline;
  const delta = position - previous.position;
  if (Math.abs(delta) < 0.5) return { ...previous, position, maximum };
  const direction = delta > 0 ? 1 : -1;
  const travel = (previous.direction === direction ? previous.travel : 0) + Math.abs(delta);
  const hidden = direction === 1 && travel >= 24 && position > (sample.hideAfter ?? 64)
    ? true : direction === -1 && travel >= 12 ? false : previous.hidden;
  return { position, maximum, direction, travel, hidden };
}
