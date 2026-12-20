/** Same-browser editable drafts. These records are never publication authority. */
export type EditableDraftNamespace = "ordinary" | "service-create" | "job-create" | "advertising-create";
export type EditableDraftPhoto = Readonly<{id: string; name: string; type: string; lastModified: number; bytes: Blob}>;
/** Opaque content revisions also distinguish two tabs editing the same base. */
export type EditableDraftBinding = Readonly<{draftId: string; contentRevision: string}>;
export type EditableDraftSubmission = ((requestKey: string) => void) & {readonly editorBinding?: EditableDraftBinding};
export type EditableDraftData = EditableDraftBinding & Readonly<{fields: string; photos: readonly EditableDraftPhoto[]}>;
export type EditableDraftRecord = Readonly<{revision: string; savedAt: number; draft: EditableDraftData | null}>;
export type EditableDraftStore = Readonly<{
  read: () => Promise<EditableDraftRecord | null>;
  compareAndWrite: (expectedRevision: string | null, draft: EditableDraftData | null) => Promise<EditableDraftRecord>;
}>;
export const EDITABLE_DRAFT_LIMITS = Object.freeze({photoBytes: 25 * 1024 * 1024,
  draftBytes: 100 * 1024 * 1024, totalBytes: 200 * 1024 * 1024, photos: 10, records: 8, fieldsChars: 131072});
const database = "selqiro-editable-drafts-v1", table = "drafts", operationTimeout = 5000;
const uuid = (value: unknown): value is string => typeof value === "string"
  && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(value)
  && value !== "00000000-0000-0000-0000-000000000000";
const unavailable = () => new Error("editable_draft_unavailable");
const conflict = () => new Error("editable_draft_conflict");
const exact = (value: unknown, keys: readonly string[]): value is Record<string, unknown> => !!value
  && typeof value === "object" && !Array.isArray(value) && Object.keys(value).length === keys.length
  && Object.keys(value).every(key => keys.includes(key));

export function bindEditableDraftBinding(value: unknown): EditableDraftBinding {
  if (!exact(value, ["draftId", "contentRevision"]) || !uuid(value.draftId)
    || !uuid(value.contentRevision)) throw unavailable();
  return Object.freeze({draftId: value.draftId, contentRevision: value.contentRevision});
}
function bindDraft(value: unknown): EditableDraftData | null {
  if (value === null) return null;
  if (!exact(value, ["draftId", "contentRevision", "fields", "photos"]) || typeof value.fields !== "string"
    || value.fields.length > EDITABLE_DRAFT_LIMITS.fieldsChars || !Array.isArray(value.photos)
    || value.photos.length > EDITABLE_DRAFT_LIMITS.photos) throw unavailable();
  const binding = bindEditableDraftBinding({draftId: value.draftId, contentRevision: value.contentRevision});
  // The domain parses its versioned JSON. The shared store only bounds it.
  JSON.parse(value.fields);
  const seen = new Set<string>(); let bytes = 0;
  const photos = value.photos.map(photo => {
    if (!exact(photo, ["id", "name", "type", "lastModified", "bytes"]) || !uuid(photo.id) || seen.has(photo.id)
      || typeof photo.name !== "string" || photo.name.length > 1024 || typeof photo.type !== "string" || photo.type.length > 128
      || !Number.isSafeInteger(photo.lastModified) || Number(photo.lastModified) < 0
      || !(photo.bytes instanceof Blob) || photo.bytes.size < 1 || photo.bytes.size > EDITABLE_DRAFT_LIMITS.photoBytes) throw unavailable();
    seen.add(photo.id); bytes += photo.bytes.size;
    return Object.freeze({id: photo.id, name: photo.name, type: photo.type, lastModified: Number(photo.lastModified), bytes: photo.bytes});
  });
  if (bytes > EDITABLE_DRAFT_LIMITS.draftBytes) throw unavailable();
  return Object.freeze({...binding, fields: value.fields, photos});
}
type Stored = EditableDraftRecord & Readonly<{key: string; version: 1; byteLength: number}>;
function bindStored(value: unknown): Stored {
  if (!exact(value, ["key", "version", "revision", "savedAt", "draft", "byteLength"]) || value.version !== 1
    || typeof value.key !== "string" || !/^(?:ordinary|service-create|job-create|advertising-create)\/[0-9a-f-]{36}\/[0-9a-f-]{36}$/.test(value.key)
    || !uuid(value.revision) || !Number.isSafeInteger(value.savedAt) || Number(value.savedAt) < 0) throw unavailable();
  const draft = bindDraft(value.draft), byteLength = draft?.photos.reduce((sum, photo) => sum + photo.bytes.size, 0) ?? 0;
  if (value.byteLength !== byteLength) throw unavailable();
  return {...value, draft, byteLength} as Stored;
}

/** A read-modify-write transaction compares a revision across tabs. Empty records
 * are tombstones, so a delayed pre-reset writer cannot recreate a discarded
 * draft (the ABA problem). No other draft is evicted to satisfy these bounds. */
export function createEditableDraftStore(actor: Readonly<{userId: string; identityId: string}>, options: {
  canAct: () => boolean; factory?: IDBFactory; now?: () => number; uuid?: () => string;
  namespace?: EditableDraftNamespace;
}): EditableDraftStore {
  if (!uuid(actor.userId) || !uuid(actor.identityId)) throw unavailable();
  const namespace = options.namespace ?? "ordinary";
  if (!["ordinary", "service-create", "job-create", "advertising-create"].includes(namespace)) throw unavailable();
  // Keep the new draft kind outside the existing database so an already-open
  // older listing editor never encounters a record shape it cannot recognize.
  const databaseName = namespace === "advertising-create" ? "selqiro-advertising-drafts-v1" : database;
  const key = `${namespace}/${actor.userId}/${actor.identityId}`, now = options.now ?? Date.now;
  const nextId = options.uuid ?? (() => crypto.randomUUID());
  const check = () => {if (!options.canAct()) throw new Error("context_changed");};
  function transact<T>(mode: IDBTransactionMode,
    work: (store: IDBObjectStore, done: (value: T) => void, fail: (error?: Error) => void) => void): Promise<T> {
    return new Promise((resolve, reject) => {
      let db: IDBDatabase | undefined, transaction: IDBTransaction | undefined, settled = false, value: T;
      const finish = (error?: Error) => {
        if (settled) return; settled = true; clearTimeout(timer);
        if (error) {try {transaction?.abort();} catch { /* Already complete. */ }}
        db?.close(); if (error) reject(error); else resolve(value);
      };
      const fail = (error = unavailable()) => finish(error);
      const timer = setTimeout(() => fail(), operationTimeout);
      try {
        check(); const factory = options.factory ?? (typeof indexedDB === "undefined" ? undefined : indexedDB);
        if (!factory) throw unavailable();
        const opening = factory.open(databaseName, 1);
        opening.onblocked = () => fail(); opening.onerror = () => fail();
        opening.onupgradeneeded = () => {
          if (settled) {opening.transaction?.abort(); return;}
          try {check(); if (!opening.result.objectStoreNames.contains(table)) opening.result.createObjectStore(table, {keyPath: "key"});}
          catch {opening.transaction?.abort(); fail();}
        };
        opening.onsuccess = () => {
          db = opening.result; if (settled) {db.close(); return;}
          db.onversionchange = () => fail();
          try {
            check(); transaction = db.transaction(table, mode);
            transaction.onabort = () => fail(); transaction.onerror = () => fail();
            transaction.oncomplete = () => {try {check(); finish();} catch {fail(new Error("context_changed"));}};
            work(transaction.objectStore(table), result => {check(); value = result;}, fail);
          } catch {fail();}
        };
      } catch {fail();}
    });
  }
  return Object.freeze({
    read: () => transact<EditableDraftRecord | null>("readonly", (store, done, fail) => {
      const request = store.get(key); request.onerror = () => fail();
      request.onsuccess = () => {try {
        check(); if (request.result === undefined) {done(null); return;}
        const record = bindStored(request.result); if (record.key !== key) throw unavailable();
        done({revision: record.revision, savedAt: record.savedAt, draft: record.draft});
      } catch {fail();}};
    }),
    compareAndWrite: (expectedRevision, draft) => {
      const captured = bindDraft(draft), revision = nextId(), savedAt = now();
      if (expectedRevision !== null && !uuid(expectedRevision) || !uuid(revision)) return Promise.reject(unavailable());
      return transact<EditableDraftRecord>("readwrite", (store, done, fail) => {
        const request = store.getAll(undefined, EDITABLE_DRAFT_LIMITS.records + 1); request.onerror = () => fail();
        request.onsuccess = () => {try {
          check(); const records = (request.result as unknown[]).map(bindStored);
          if (records.length > EDITABLE_DRAFT_LIMITS.records) throw unavailable();
          const previous = records.find(record => record.key === key);
          if ((previous?.revision ?? null) !== expectedRevision) {fail(conflict()); return;}
          const byteLength = captured?.photos.reduce((sum, photo) => sum + photo.bytes.size, 0) ?? 0;
          const others = records.filter(record => record.key !== key);
          if (others.length >= EDITABLE_DRAFT_LIMITS.records
            || others.reduce((sum, record) => sum + record.byteLength, byteLength) > EDITABLE_DRAFT_LIMITS.totalBytes) throw unavailable();
          const record: Stored = {key, version: 1, revision, savedAt, byteLength, draft: captured};
          store.put(record); done({revision, savedAt, draft: captured});
        } catch {fail();}};
      });
    },
  });
}
