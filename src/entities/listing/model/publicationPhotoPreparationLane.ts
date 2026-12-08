import type { PrepareListingPhoto } from "./publicationFilePreparation";

type Work = { run: () => Promise<void>; detach: () => void };

/** One create form owns this lane across ordinary/horse controllers and actor
 * changes. Aborting a native codec does not prove that it has stopped: the next
 * controller waits for that call to settle. Waiting aborted work is removed.
 * This owns only local codec execution, never bytes shared between sessions,
 * publication intent, transport, policy acceptance or recovery authority. */
export class PublicationPhotoPreparationLane {
  private readonly waiting = new Set<Work>();
  private active = false;
  constructor(private readonly prepare: PrepareListingPhoto) {}

  readonly preparePhoto: PrepareListingPhoto = (file, signal, observer, checkContext) => {
    if (signal?.aborted) return Promise.reject(new Error("context_changed"));
    return new Promise((resolve, reject) => {
      const cancel = () => {
        if (this.waiting.delete(work)) {
          work.detach(); reject(new Error("context_changed"));
        }
      };
      const work: Work = {
        detach: () => signal?.removeEventListener("abort", cancel),
        run: async () => {
          try {
            if (signal?.aborted) throw new Error("context_changed");
            checkContext?.();
            const result = await this.prepare(file, signal, observer, checkContext);
            if (signal?.aborted) throw new Error("context_changed");
            checkContext?.();
            resolve(result);
          } catch (error) { reject(error); }
        },
      };
      this.waiting.add(work); signal?.addEventListener("abort", cancel, {once: true});
      this.pump();
    });
  };

  private pump(): void {
    if (this.active) return;
    const work = this.waiting.values().next().value as Work | undefined;
    if (!work) return;
    this.waiting.delete(work); work.detach(); this.active = true;
    void work.run().finally(() => { this.active = false; this.pump(); });
  }
}
