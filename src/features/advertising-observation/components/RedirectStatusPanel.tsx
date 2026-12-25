"use client";

import {useEffect, useMemo, useSyncExternalStore} from "react";
import {statusCopy} from "../model/statusCopy";
import {createStatusStore, type StatusRead, type StatusState} from "../model/statusStore";
import styles from "./RedirectStatusPanel.module.css";

type Language = keyof typeof statusCopy;

function Stamp({value,language,zone}:{value:number;language:Language;zone?:string}) {
  const format = new Intl.DateTimeFormat(language === "et" ? "et-EE" : "en-GB", {
    day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit",second:"2-digit",
    timeZone:zone,timeZoneName:"short",
  });
  return <time dateTime={new Date(value).toISOString()}>{format.format(value)}</time>;
}

export function RedirectStatusView({state,onRefresh,language="et",zone}:{
  state:StatusState; onRefresh:() => void; language?:Language; zone?:string;
}) {
  const text = statusCopy[language];
  const loading = state.kind === "loading";
  return (
    <section className={styles.panel} lang={language} aria-label={text.title} aria-busy={loading}>
      <div className={styles.header}>
        <h3 className={styles.title}>
          <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
            <path d="M12 2 3.8 5v6c0 5 3.5 8.6 8.2 11 4.7-2.4 8.2-6 8.2-11V5L12 2Z" />
            <path d="M12 7.5v5m0 3h.01" />
          </svg>
          {text.title}
        </h3>
        {state.kind==="ready" && <span className={styles.badge}>{text.blocked}</span>}
      </div>
      <div aria-live="polite" aria-atomic="true" role="status">
        {state.kind==="ready" ? (
          <dl className={styles.facts}>
            <div>
              <dt>{text.reasonLabel}</dt>
              <dd>{text.reason[state.snapshot.reason]}</dd>
            </div>
            {state.snapshot.gate && state.snapshot.retryAt && (
              <div>
                <dt>{text.when}</dt>
                <dd><strong><Stamp value={state.snapshot.retryAt} language={language} zone={zone}/></strong>
                  <span className={styles.note}>{text.gate[state.snapshot.gate]}</span></dd>
              </div>
            )}
            <div className={styles.next}>
              <dt>{text.stepLabel}</dt>
              <dd>{text.next[state.snapshot.next]}</dd>
            </div>
          </dl>
        ) : <p className={styles.message}>{text[state.kind]}</p>}
      </div>
      <div className={styles.footer}>
        <button type="button" className={styles.refresh} onClick={onRefresh} disabled={loading}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
            <path d="M20 5v6h-6m6 0a8 8 0 1 0-1.6 6.1" />
          </svg>{text.refresh}
        </button>
        {state.kind==="ready" && <small>{text.asOf} <Stamp value={state.snapshot.asOf} language={language} zone={zone}/></small>}
      </div>
      <p className={styles.info}>{text.info}</p>
    </section>
  );
}

type Props = {scopeKey:string;read:StatusRead;language?:Language};

function BoundStatus({read,language}:Pick<Props,"read"|"language">) {
  const store = useMemo(() => createStatusStore(read),[read]);
  const state = useSyncExternalStore(store.subscribe,store.snapshot,store.initial);
  useEffect(() => store.mount(),[store]);
  return <RedirectStatusView state={state} onRefresh={store.refresh} language={language}/>;
}

// The parent binds a stable read to the authenticated review. Remount on
// any account, active identity, review or redirect context change.
export function RedirectStatusPanel({scopeKey,read,language}:Props) {
  return <BoundStatus key={scopeKey} read={read} language={language}/>;
}
