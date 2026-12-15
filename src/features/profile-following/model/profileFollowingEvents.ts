/** Revision signals carry no account, target or content. Readers recheck their
 * own server-authorised scope; storage is never an authority for follows. */
const KEY = "selqiro:profile-following-version:v2";
let revision = 0;
const listeners = new Set<() => void>();
function emit() {revision += 1; for (const listener of listeners) listener();}
function storage(event: StorageEvent) {if (event.key === KEY || event.key === null) emit();}
export const profileFollowingRevision = () => revision;
export function notifyProfileFollowingChanged() {
  emit();
  if (typeof window !== "undefined") {
    try {window.localStorage.setItem(KEY, crypto.randomUUID());} catch { /* Focus still revalidates the actor. */ }
  }
}
export function subscribeProfileFollowingChanges(listener: () => void) {
  if (!listeners.size && typeof window !== "undefined") window.addEventListener("storage", storage);
  listeners.add(listener);
  return () => {listeners.delete(listener); if (!listeners.size && typeof window !== "undefined") window.removeEventListener("storage", storage);};
}
