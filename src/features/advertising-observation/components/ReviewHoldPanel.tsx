"use client";
import {useEffect,useMemo,useSyncExternalStore} from "react";
import {createReviewHoldStore,type HoldBinding} from "../model/reviewHold";
import {RedirectStatusView} from "./RedirectStatusPanel";

type Props = HoldBinding & {ready:boolean; language:"et"|"en"};
const noActor = () => null;

export function ReviewHoldPanel({detail,owner,lease,read,onInvalidated,ready,language}:Props) {
  const actor = useSyncExternalStore(lease.subscribe,lease.getActor,noActor);
  const store = useMemo(() => ready && actor && lease.current(owner)
    ? createReviewHoldStore({detail,owner,lease,read,onInvalidated},actor) : null,
    [ready,actor,detail,owner,lease,read,onInvalidated]);
  return store ? <Bound store={store} language={language}/> : null;
}

function Bound({store,language}:{store:ReturnType<typeof createReviewHoldStore>;language:Props["language"]}) {
  const state = useSyncExternalStore(store.subscribe,store.snapshot,store.initial);
  useEffect(() => {
    const stop = store.mount();
    window.addEventListener("offline",store.disconnect);
    return () => {
      window.removeEventListener("offline",store.disconnect);
      stop();
    };
  },[store]);
  return <RedirectStatusView state={state} onRefresh={store.refresh} language={language}/>;
}
