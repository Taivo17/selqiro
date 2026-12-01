"use client";
import { useEffect, useRef, useState } from "react";
import { newOfferLocationDraft, offerLocationContextFailure, prefillOfferLocation, type OfferLocationDraft } from "../../../entities/location/model/offerLocation";
import { readOfferLocationDefault } from "../../../shared/location/offerLocationClient";
import type { JobSession, JobSessionView } from "./jobSession";
import { restoreJobLocationDraft } from "./jobLocationDraft";

/** This component instance is bound to one account, identity and editor scope. */
export function useJobOfferLocation(session: JobSession, view: JobSessionView, enabled: boolean) {
  const [draft, setDraft] = useState<OfferLocationDraft>(newOfferLocationDraft), [defaultError, setDefaultError] = useState(false);
  const [contextError, setContextError] = useState(false);
  const initialized = useRef(false), completed = useRef(view.completion), contextBlocked = useRef(false);
  useEffect(() => {
    if (!enabled) {
      // An actor/policy recheck must finish before this refused context can retry.
      if (contextBlocked.current) {contextBlocked.current = false; initialized.current = false;}
      return;
    }
    if (contextBlocked.current || initialized.current && completed.current === view.completion) return;
    const first = !initialized.current;
    if (first && session.canPrefillLocation()) {
      const request = new AbortController();
      void readOfferLocationDefault(session.getActor(), "job", request.signal).then(selection => {
        if (request.signal.aborted) return;
        initialized.current = true; completed.current = view.completion;
        setDraft(previous => prefillOfferLocation(previous, session.canPrefillLocation() ? selection : null));
        setContextError(false); setDefaultError(false);
      }).catch(error => {
        if (request.signal.aborted) return;
        initialized.current = true; completed.current = view.completion;
        if (offerLocationContextFailure(error)) {
          contextBlocked.current = true; setContextError(true); setDefaultError(false);
        } else {
          setDraft(previous => prefillOfferLocation(previous, null)); setDefaultError(true); setContextError(false);
        }
      });
      // Initialization commits only on completion or a manual choice. React's
      // effect replay can abort and restart this lookup without freezing empty.
      return () => {request.abort();};
    } else {
      initialized.current = true; completed.current = view.completion;
      setDraft(restoreJobLocationDraft(view.location ?? null, view.job?.content, first ? view.pending : null));
      setDefaultError(false); setContextError(false);
    }
  }, [enabled, session, view.completion, view.job, view.location, view.pending]);
  return {draft, defaultError, contextError, change: (next: OfferLocationDraft) => {
    if (!enabled || contextBlocked.current || contextError) return;
    initialized.current = true; setDraft(next); setDefaultError(false);
  }};
}
