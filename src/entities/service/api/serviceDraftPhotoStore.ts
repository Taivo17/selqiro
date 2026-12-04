import type { PublicationActor } from "../../listing/model/publicationJourney";
import { isUploadUuid } from "../../listing/model/privatePublicationUpload";
import { bindFilePreparations, type PublicationFilePreparation } from "../../listing/model/publicationFilePreparation";

export type ServiceDraftPhoto = Readonly<{preparation: PublicationFilePreparation; bytes: Blob}>;
/** Local recovery data only. The journal and server still authorize every write. */
export type ServiceDraftPhotoStore = Readonly<{
  read: (requestKey: string) => Promise<readonly ServiceDraftPhoto[]>;
  write: (requestKey: string, photos: readonly ServiceDraftPhoto[]) => Promise<void>;
  clear: (requestKey: string) => Promise<void>;
}>;

const database = "selqiro-service-draft-photos-v1", table = "prepared-photos";
const requestBytes = 100 * 1024 * 1024, totalBytes = 200 * 1024 * 1024, maxRecords = 8;
const lifetime = 7 * 24 * 60 * 60 * 1000, operationTimeout = 5000;
type PhotoRecord = {key: string; scope: string; requestKey: string; createdAt: number; expiresAt: number;
  byteLength: number; photos: readonly ServiceDraftPhoto[]};
const unavailable = () => new Error("draft_photos_unavailable");

function bindPhotos(value: unknown): readonly ServiceDraftPhoto[] {
  if (!Array.isArray(value) || value.length > 10) throw unavailable();
  const proofs = bindFilePreparations(value.map(item => item?.preparation));
  let bytes = 0;
  return value.map((item, index) => {
    if (!item || Object.keys(item).sort().join(",") !== "bytes,preparation"
      || !(item.bytes instanceof Blob) || item.bytes.size !== proofs[index].uploadBytes) throw unavailable();
    bytes += item.bytes.size;
    if (bytes > requestBytes) throw unavailable();
    return Object.freeze({preparation: proofs[index], bytes: item.bytes});
  });
}
function bindRecord(value: unknown): PhotoRecord {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw unavailable();
  const r = value as PhotoRecord;
  if (Object.keys(r).sort().join(",") !== "byteLength,createdAt,expiresAt,key,photos,requestKey,scope"
    || !isUploadUuid(r.requestKey) || typeof r.scope !== "string" || r.key !== `${r.scope}/${r.requestKey}`
    || !Number.isSafeInteger(r.createdAt) || !Number.isSafeInteger(r.expiresAt)
    || r.expiresAt !== r.createdAt + lifetime) throw unavailable();
  const photos = bindPhotos(r.photos);
  if (r.byteLength !== photos.reduce((n, photo) => n + photo.bytes.size, 0)) throw unavailable();
  return {...r, photos};
}

/** At most 8 unfinished requests / 200 MiB in this browser, and 100 MiB per
 * request. Expired records are pruned on writes; an unrelated live draft is
 * never evicted to make room. No filenames, credentials or upload URLs enter
 * this database. Failure is explicit to the caller, including browser quota,
 * unavailable/blocked IndexedDB and a bounded transaction deadline. */
export function createServiceDraftPhotoStore(actor: PublicationActor, serviceId: string | null, options: {
  canAct: () => boolean; factory?: IDBFactory; now?: () => number;
}): ServiceDraftPhotoStore {
  if (!isUploadUuid(actor.userId) || !isUploadUuid(actor.identityId) || serviceId !== null && !isUploadUuid(serviceId)) throw unavailable();
  const scope = `${actor.userId}/${actor.identityId}/${serviceId ?? "create"}`;
  const now = options.now ?? Date.now;
  const check = () => {if (!options.canAct()) throw new Error("context_changed");};
  const key = (requestKey: string) => {if (!isUploadUuid(requestKey)) throw unavailable(); return `${scope}/${requestKey}`;};

  function transact<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore, done: (value: T) => void, fail: () => void) => void): Promise<T> {
    return new Promise((resolve, reject) => {
      let db: IDBDatabase | undefined, transaction: IDBTransaction | undefined, settled = false, value: T;
      const finish = (error?: Error) => {
        if (settled) return; settled = true; clearTimeout(timer);
        if (error) {try {transaction?.abort();} catch { /* Already closed. */ }}
        db?.close(); if (error) reject(error); else resolve(value);
      };
      const timer = setTimeout(() => finish(unavailable()), operationTimeout);
      try {
        check();
        const factory = options.factory ?? (typeof indexedDB === "undefined" ? undefined : indexedDB);
        if (!factory) throw unavailable();
        const opening = factory.open(database, 1);
        opening.onblocked = () => finish(unavailable());
        opening.onerror = () => finish(unavailable());
        opening.onupgradeneeded = () => {
          if (settled) {opening.transaction?.abort(); return;}
          try {check(); if (!opening.result.objectStoreNames.contains(table)) opening.result.createObjectStore(table, {keyPath: "key"});}
          catch {opening.transaction?.abort(); finish(unavailable());}
        };
        opening.onsuccess = () => {
          db = opening.result;
          if (settled) {db.close(); return;}
          db.onversionchange = () => finish(unavailable());
          try {
            check(); transaction = db.transaction(table, mode);
            transaction.onabort = () => finish(unavailable());
            transaction.onerror = () => finish(unavailable());
            transaction.oncomplete = () => {try {check(); finish();} catch {finish(new Error("context_changed"));}};
            work(transaction.objectStore(table), result => {check(); value = result;}, () => finish(unavailable()));
          } catch {finish(unavailable());}
        };
      } catch {finish(unavailable());}
    });
  }
  return Object.freeze({
    read: async (requestKey: string) => {
      const recordKey = key(requestKey);
      return transact<readonly ServiceDraftPhoto[]>("readonly", (store, done, fail) => {
        const request = store.get(recordKey);
        request.onerror = fail;
        request.onsuccess = () => {
          try {
            check(); if (request.result === undefined) {done([]); return;}
            const record = bindRecord(request.result), time = now();
            if (record.key !== recordKey || record.scope !== scope || record.requestKey !== requestKey) throw unavailable();
            done(record.expiresAt <= time || record.createdAt > time + 60000 ? [] : record.photos);
          } catch {fail();}
        };
      });
    },
    write: async (requestKey: string, value: readonly ServiceDraftPhoto[]) => {
      const recordKey = key(requestKey), photos = bindPhotos(value), time = now(); check();
      const record: PhotoRecord = {key: recordKey, scope, requestKey, createdAt: time, expiresAt: time + lifetime,
        byteLength: photos.reduce((n, photo) => n + photo.bytes.size, 0), photos};
      return transact<void>("readwrite", (store, done, fail) => {
        const request = store.getAll(undefined, maxRecords + 1);
        request.onerror = fail;
        request.onsuccess = () => {
          try {
            check();
            // Read/limit/replace are one transaction, also across actor locks.
            const records = (request.result as unknown[]).map(bindRecord);
            if (records.length > maxRecords) throw unavailable();
            // A read may have failed before the owner reselected only one
            // original. Preserve other cached bytes of this immutable request
            // instead of replacing its complete record with that partial set.
            const previous = records.find(r => r.key === recordKey && r.expiresAt > time);
            const merged = new Map(previous?.photos.map(photo => [photo.preparation.clientFileId, photo]) ?? []);
            for (const photo of photos) {
              const prior = merged.get(photo.preparation.clientFileId);
              if (prior && JSON.stringify(prior.preparation) !== JSON.stringify(photo.preparation)) throw unavailable();
              merged.set(photo.preparation.clientFileId, photo);
            }
            const savedPhotos = bindPhotos([...merged.values()]);
            const saved = {...record, photos: savedPhotos, byteLength: savedPhotos.reduce((n, photo) => n + photo.bytes.size, 0)};
            const live = records.filter(r => r.expiresAt > time && r.key !== recordKey);
            if (live.length >= maxRecords || live.reduce((n, r) => n + r.byteLength, saved.byteLength) > totalBytes) throw unavailable();
            for (const expired of records.filter(r => r.expiresAt <= time)) store.delete(expired.key);
            store.put(saved); done(undefined);
          } catch {fail();}
        };
      });
    },
    clear: async (requestKey: string) => {
      const recordKey = key(requestKey);
      return transact<void>("readwrite", (store, done) => {check(); store.delete(recordKey); done(undefined);});
    },
  });
}
