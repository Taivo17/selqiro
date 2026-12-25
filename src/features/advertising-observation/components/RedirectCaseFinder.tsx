"use client";

import {useEffect, useMemo, useSyncExternalStore} from "react";
import {statusCopy} from "../model/statusCopy";
import {createCaseStore, type CaseState, type StatusRead} from "../model/statusStore";
import {RedirectStatusView} from "./RedirectStatusPanel";
import styles from "./RedirectStatusPanel.module.css";

const labels = {
  et:{
    find:"Leia blokeeritud juhtum", reference:"Juhtum",
    info:"Otsing loeb salvestatud olekut. See ei ava linki ega alusta uut kontrolli.",
  },
  en:{
    find:"Find blocked case", reference:"Case",
    info:"The search reads the saved status. It never opens the link or starts a check.",
  },
};

type Props = {scopeKey:string; read:StatusRead; language?:keyof typeof labels};

export function RedirectCaseView({state,onFind,language="et"}:{
  state:CaseState; onFind:() => void; language?:keyof typeof labels;
}) {
  const title = statusCopy[language].title;
  const text = labels[language];
  if (state.kind==="idle") {
    return (
      <section className={styles.panel} lang={language} aria-label={title}>
        <div className={styles.header}>
          <h3 className={styles.title}>{title}</h3>
          <button type="button" className={styles.refresh} onClick={onFind}>{text.find}</button>
        </div>
        <p className={styles.info}>{text.info}</p>
      </section>
    );
  }
  return (
    <div lang={language}>
      {state.kind==="ready" && (
        <p role="status"><strong>{text.reference} · <bdi>{state.snapshot.reference}</bdi></strong></p>
      )}
      <RedirectStatusView language={language} onRefresh={onFind}
        state={state.kind==="ready" ? {kind:"ready",snapshot:state.snapshot.status} : state}/>
    </div>
  );
}

function BoundFinder({read,language}:Pick<Props,"read"|"language">) {
  const store = useMemo(() => createCaseStore(read),[read]);
  const state = useSyncExternalStore(store.subscribe,store.snapshot,store.initial);
  useEffect(() => store.mount(),[store]);
  return <RedirectCaseView language={language} state={state} onFind={store.refresh}/>;
}

// The parent changes scope on session or profile changes. The displayed
// reference never becomes a lookup parameter or an authorization credential.
export function RedirectCaseFinder({scopeKey,read,language}:Props) {
  return <BoundFinder key={scopeKey} read={read} language={language}/>;
}
