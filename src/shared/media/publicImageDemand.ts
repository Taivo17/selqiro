export type PublicImageDemandScheduler = Readonly<{
  acquire: (start: (release: () => void) => void, unavailable: () => void) => () => void;
}>;

/** Limits background reads, not access. Every granted image still uses its
 * original authorized route; the scheduler retains no responses or image bytes. */
export function createPublicImageDemandScheduler(
  limits: { concurrent?: number; queued?: number } = {},
): PublicImageDemandScheduler {
  const concurrent = limits.concurrent ?? 3;
  const queued = limits.queued ?? 128;
  if (!Number.isInteger(concurrent) || concurrent < 1 || !Number.isInteger(queued) || queued < 0) {
    throw new Error("invalid_public_image_demand_limits");
  }
  type Demand = { start: (release: () => void) => void; active: boolean; ended: boolean };
  const waiting: Demand[] = [];
  let active = 0;
  let draining = false;

  function finish(demand: Demand) {
    if (demand.ended) return;
    demand.ended = true;
    if (demand.active) active -= 1;
    else {
      const index = waiting.indexOf(demand);
      if (index >= 0) waiting.splice(index, 1);
    }
    drain();
  }

  function drain() {
    if (draining) return;
    draining = true;
    try {
      while (active < concurrent && waiting.length) {
        const demand = waiting.shift()!;
        if (demand.ended) continue;
        demand.active = true;
        active += 1;
        demand.start(() => finish(demand));
      }
    } finally { draining = false; }
  }

  return {
    acquire(start, unavailable) {
      if (active >= concurrent && waiting.length >= queued) {
        unavailable();
        return () => {};
      }
      const demand: Demand = { start, active: false, ended: false };
      waiting.push(demand);
      drain();
      return () => finish(demand);
    },
  };
}

// Nearby cards and visible gallery thumbnails share one small background lane.
// The selected gallery image and open viewer never enter this queue.
export const publicImageDemand = createPublicImageDemandScheduler();
