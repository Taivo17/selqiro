"use client";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { JobEditableDraft, type JobEditableDraftView } from "./jobEditableDraft";
import type { JobSession } from "./jobSession";

const NONE: JobEditableDraftView = Object.freeze({ready: true, initial: null, status: "ready"});
const noSubscribe = () => () => {};
/** The form key remounts this controller after Next or an actor change. */
export function useJobEditableDraft(session: JobSession, enabled: boolean) {
  const ref = useRef<JobEditableDraft | null>(null);
  if (!ref.current && session.isCreate()) ref.current = new JobEditableDraft({actor: session.getActor(), canAct: () => session.canUseDraft(),
    ...(session.hasRecovery() ? {recoveryBinding: session.getEditorBinding() ?? null} : {})});
  const controller = ref.current;
  const view = useSyncExternalStore(controller?.subscribe ?? noSubscribe, controller?.getSnapshot ?? (() => NONE), () => NONE);
  useEffect(() => {controller?.activate(); return () => controller?.close();}, [controller]);
  useEffect(() => {if (enabled) void controller?.load();}, [controller, enabled]);
  useEffect(() => {
    if (!controller) return;
    const flush = () => {void controller.flush();};
    const visibility = () => {if (document.visibilityState === "hidden") flush();};
    window.addEventListener("pagehide", flush); document.addEventListener("visibilitychange", visibility);
    return () => {window.removeEventListener("pagehide", flush); document.removeEventListener("visibilitychange", visibility);};
  }, [controller]);
  return {controller, ...view};
}
