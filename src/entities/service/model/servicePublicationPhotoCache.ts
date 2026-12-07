import { bindFilePreparations } from "../../listing/model/publicationFilePreparation";
import type { ServicePublicationDeps, ServicePublicationJournal, ServicePublicationView } from "./servicePublicationSessionState";

/** Actor-local bytes are a recovery cache. The caller retains every immutable
 * journal check, digest proof and explicit publication decision. */
export class ServicePublicationPhotoCache {
  files = new Map<string, Blob>();
  requestKey: string | null = null;
  constructor(private readonly deps: Pick<ServicePublicationDeps, "digest" | "photoStore"> & {
    sameJournal: (journal: ServicePublicationJournal) => void; check: () => void;
    change: (patch: Partial<ServicePublicationView>) => void;
  }) {}
  views(j: ServicePublicationJournal) {
    return j.preparation.flatMap(proof => {
      const bytes = this.requestKey === j.requestKey ? this.files.get(proof.clientFileId) : undefined;
      return bytes ? [Object.freeze({clientFileId: proof.clientFileId, bytes})] : [];
    });
  }
  async restore(j: ServicePublicationJournal) {
    this.deps.sameJournal(j);
    if (this.requestKey !== j.requestKey) {this.files.clear(); this.requestKey = j.requestKey;}
    let unavailable = false;
    if (j.preparation.some(proof => !this.files.has(proof.clientFileId))) {
      try {
        if (!this.deps.photoStore) throw new Error("draft_photos_unavailable");
        const photos = await this.deps.photoStore.read(j.requestKey); this.deps.sameJournal(j);
        if (!Array.isArray(photos) || photos.length > 10) throw new Error("draft_photos_unavailable");
        for (const photo of photos) {
          const proof = bindFilePreparations([photo.preparation])[0];
          const expected = j.preparation.find(item => item.clientFileId === proof.clientFileId);
          if (!expected || JSON.stringify(proof) !== JSON.stringify(expected) || !(photo.bytes instanceof Blob)
            || photo.bytes.size !== expected.uploadBytes || this.files.has(proof.clientFileId)) continue;
          // IndexedDB is a recovery cache, never a proof of selected bytes.
          // The immutable journal hash binds every restored Blob again.
          const hash = await this.deps.digest(photo.bytes); this.deps.sameJournal(j);
          if (hash === expected.uploadSha256) this.files.set(proof.clientFileId, photo.bytes);
        }
      } catch {this.deps.sameJournal(j); unavailable = true;}
    }
    const restoredPhotos = this.views(j);
    this.deps.change({restoredPhotos, photoStorageUnavailable: unavailable || restoredPhotos.length < j.preparation.length});
  }
  async persist(j: ServicePublicationJournal) {
    this.deps.sameJournal(j);
    const photos = j.preparation.flatMap(preparation => {
      const bytes = this.requestKey === j.requestKey ? this.files.get(preparation.clientFileId) : undefined;
      return bytes ? [{preparation, bytes}] : [];
    });
    let unavailable = photos.length < j.preparation.length;
    if (photos.length) {
      try {
        if (!this.deps.photoStore) throw new Error("draft_photos_unavailable");
        await this.deps.photoStore.write(j.requestKey, photos);
      } catch {unavailable = true;}
    }
    this.deps.sameJournal(j); this.deps.change({restoredPhotos: this.views(j), photoStorageUnavailable: unavailable});
  }
  async forget(requestKey: string) {
    // Only the exact retired request is removed, never an identity's whole
    // cache. A local deletion failure cannot undo a proved server result.
    try {await this.deps.photoStore?.clear(requestKey);} catch { /* Later cache writes prune expired records. */ }
    this.deps.check();
  }
}
