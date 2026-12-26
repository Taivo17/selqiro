"use client";

import {useEffect, useMemo, useSyncExternalStore} from "react";
import {createReviewStore, type CaseRun, type ReviewState} from "../model/reviewStore";
import type {StatusRead} from "../model/statusStore";
import {statusCopy} from "../model/statusCopy";
import {RedirectCaseView} from "./RedirectCaseFinder";
import panel from "./RedirectStatusPanel.module.css";
import styles from "./RedirectCaseReview.module.css";

const copy = {
  et:{
    recheck:"Alusta järelkontrolli", confirm:"Kinnita tulemus", cancel:"Loobu",
    recheckTitle:"Kas alustada sõltumatut järelkontrolli?",
    recheckInfo:"Kontroll kasutab üht päringut päevasest mahust. Sihtlehte ei avata. Ka ohuleiuta tulemuse korral jääb link kuni eraldi kinnitamiseni blokeerituks.",
    confirmTitle:"Kas kinnitada tulemus ja eemaldada blokeering?",
    confirmInfo:"Viimane järelkontroll ei leidnud teadaolevaid ohte. Server kontrollib tulemust ja õigusi uuesti. Kinnitamine ei ava linki ega avalda reklaami.",
    release:"Kinnita ja eemalda blokeering", checking:"Sihtaadressi järelkontroll on pooleli. Link jääb blokeerituks.",
    confirming:"Kontrollin salvestatud tulemust ja kinnitamisõigust…",
    uncertain:"Kinnituse tulemus jäi ebaselgeks. Värskenda olekut enne jätkamist.",
    confirmed:"Tulemus kinnitati ja blokeering eemaldati. Linki ei avatud ega reklaami avaldatud.",
  },
  en:{
    recheck:"Start follow-up check", confirm:"Confirm result", cancel:"Cancel",
    recheckTitle:"Start an independent follow-up check?",
    recheckInfo:"The check uses one request from the daily allowance. The page stays closed. Even if no threats are found, the link stays blocked until a separate confirmation.",
    confirmTitle:"Confirm the result and remove the block?",
    confirmInfo:"The latest check found no known threats. The server verifies the result and your permissions again. Confirmation does not open the link or publish the ad.",
    release:"Confirm and remove block", checking:"Follow-up check in progress. The link stays blocked.",
    confirming:"Verifying the saved result and your permissions…",
    uncertain:"Confirmation could not be verified. Refresh the status before continuing.",
    confirmed:"Result confirmed and block removed. The link was not opened and the ad was not published.",
  },
};
type Language = keyof typeof copy;
type Props = {scopeKey:string;read:StatusRead;run:CaseRun;language?:Language};

export function RedirectReviewView({state,onFind,onAsk,onCancel,onSubmit,language="et"}:{
  state:ReviewState; language?:Language;
  onFind:() => void; onAsk:() => void; onCancel:() => void; onSubmit:() => void;
}) {
  const text = copy[language];
  const status = statusCopy[language];
  if (state.kind==="running" || state.kind==="confirmed" || state.kind==="uncertain") {
    const message = state.kind==="running" ? text[state.action==="recheck" ? "checking" : "confirming"] : text[state.kind];
    return (
      <section className={panel.panel} lang={language} aria-label={status.title}>
        <h3 className={panel.title}>{status.title}</h3>
        <p role="status" className={panel.message}>{message}</p>
        {state.kind==="uncertain" && <button type="button" className={panel.refresh} onClick={onFind}>{status.refresh}</button>}
      </section>
    );
  }
  if (state.kind==="prompt" && state.action) {
    const recheck = state.action==="recheck";
    const title = recheck ? text.recheckTitle : text.confirmTitle;
    return (
      <section className={panel.panel} lang={language} aria-label={title}>
        <div className={panel.header}>
          <bdi>{state.snapshot.reference}</bdi>
          <span className={panel.badge}>{status.blocked}</span>
        </div>
        <div role="status">
          <h3 className={styles.question}>{title}</h3>
          <p>{recheck ? text.recheckInfo : text.confirmInfo}</p>
        </div>
        <div className={styles.controls}>
          <button type="button" className={panel.refresh} onClick={onCancel}>{text.cancel}</button>
          <button type="button" className={styles.primary} onClick={onSubmit}>
            {recheck ? text.recheck : text.release}
          </button>
        </div>
      </section>
    );
  }
  if (state.kind==="ready" || state.kind==="prompt") {
    return (
      <div lang={language}>
        <RedirectCaseView state={{kind:"ready",snapshot:state.snapshot}} onFind={onFind} language={language}/>
        {state.action && <div className={styles.controls}>
          <button type="button" className={styles.primary} onClick={onAsk}>{text[state.action]}</button>
        </div>}
      </div>
    );
  }
  return <RedirectCaseView state={{kind:state.kind}} onFind={onFind} language={language}/>;
}

function BoundReview({read,run,language}:Omit<Props,"scopeKey">) {
  const store = useMemo(() => createReviewStore(read,run),[read,run]);
  const state = useSyncExternalStore(store.subscribe,store.snapshot,store.initial);
  useEffect(() => store.mount(),[store]);
  return <RedirectReviewView state={state} onFind={store.refresh} language={language}
    onAsk={() => store.ask(state)} onCancel={() => store.cancel(state)} onSubmit={() => store.submit(state)}/>;
}

export function RedirectCaseReview({scopeKey,read,run,language}:Props) {
  return <BoundReview key={scopeKey} read={read} run={run} language={language}/>;
}
