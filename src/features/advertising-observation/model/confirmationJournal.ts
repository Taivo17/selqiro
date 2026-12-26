import {CONFIRMATION_WINDOW_MS as lifetime,isOperationId} from "../../../entities/advertising-observation/model/confirmation";

type Entry = Readonly<{operationId:string;expiresAt:number}>;
type Tab = Pick<Storage,"getItem"|"setItem"|"removeItem">;

function valid(value:unknown,now:number):value is Entry {
  if (!value || typeof value!=="object" || Reflect.ownKeys(value).length!==2 ||
      !Object.hasOwn(value,"operationId") || !Object.hasOwn(value,"expiresAt")) return false;
  const {operationId,expiresAt} = value as Entry;
  return isOperationId(operationId) && Number.isSafeInteger(expiresAt)
    && now<expiresAt && expiresAt<=now+lifetime;
}

// Only an opaque namespace created for this review session may reach tab
// storage. An unsupported scope or denied storage keeps recovery in memory.
// Never persist the prompt, proof, URL or the server response.
export function createConfirmationJournal(scopeKey="",tab?:Tab) {
  const key = /^[a-f0-9]{64}$/.test(scopeKey) ? "selqiro:confirmation:v1:"+scopeKey : null;
  let memory:Entry | null = null;
  let detached = !key;
  function storage() {return tab ?? window.sessionStorage;}

  function restore() {
    if (!key || detached) return;
    try {
      const raw = storage().getItem(key);
      memory = null;
      if (raw===null) return;
      let saved:unknown;
      try {saved = raw.length<=128 ? JSON.parse(raw) : null;} catch {saved = null;}
      if (valid(saved,Date.now())) memory = saved;
      else storage().removeItem(key);
    } catch {detached = true;}
  }

  function clear(operationId:string) {
    if (memory?.operationId!==operationId) return;
    const previous = memory;
    memory = null;
    if (!key || detached) return;
    try {
      const raw = storage().getItem(key);
      if (raw===JSON.stringify(previous)) storage().removeItem(key);
    } catch {detached = true;}
  }

  return {
    restore,
    clear,
    current() {
      if (memory && !valid(memory as unknown,Date.now())) clear(memory.operationId);
      return memory?.operationId ?? null;
    },
    begin() {
      let operationId:string;
      try {operationId = crypto.randomUUID();} catch {return null;}
      if (!isOperationId(operationId)) return null;
      memory = {operationId,expiresAt:Date.now()+lifetime};
      if (key && !detached) {
        try {
          storage().removeItem(key);
          storage().setItem(key,JSON.stringify(memory));
        } catch {detached = true;}
      }
      return operationId;
    },
  };
}

export type ConfirmationJournal = ReturnType<typeof createConfirmationJournal>;
