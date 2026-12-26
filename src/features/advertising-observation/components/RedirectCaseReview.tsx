"use client";

import {useEffect, useMemo, useSyncExternalStore} from "react";
import {createReviewStore, type CaseCheck, type CaseRun, type ReviewState} from "../model/reviewStore";
import {createConfirmationJournal} from "../model/confirmationJournal";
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
    uncertain:"Kinnituse tulemus jäi ebaselgeks.",
    unknown:"Kinnituse jõustumist ei õnnestunud tõendada. Juhtumi puudumisest üksi ei piisa.",
    notSent:"Kinnituse tunnust ei saanud luua. Kinnitust ei saadetud.",
    checkResult:"Kontrolli kinnituse tulemust", checkingResult:"Loen kinnituse tulemust…",
    readOnly:"Loeme ainult varasema kinnituse andmeid. Uut Google’i päringut ei tehta ja eemaldamist ei korrata.",
    removed:"Kinnitus jõustus ja toonane blokeering eemaldati. See ei tõenda lingi praegust ohutust.",
    reblocked:"Kinnitus jõustus. Aadressil on uus blokeering, mis jääb kehtima.",
    when:"Kinnitatud",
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
    uncertain:"The outcome of the confirmation is unclear.",
    unknown:"The confirmation could not be verified. A missing case alone cannot prove it took effect.",
    notSent:"The confirmation ID could not be created. No confirmation was sent.",
    checkResult:"Check confirmation result", checkingResult:"Reading confirmation result…",
    readOnly:"This only reads the previous confirmation. It does not contact Google or try to remove the block again.",
    removed:"The confirmation took effect and the original block was removed. This does not establish that the link is safe now.",
    reblocked:"The confirmation took effect. A new block is in force and remains in place.",
    when:"Confirmed",
    confirmed:"Result confirmed and block removed. The link was not opened and the ad was not published.",
  },
};
type Language = keyof typeof copy;
type Props = {scopeKey:string;read:StatusRead;run:CaseRun;check?:CaseCheck;language?:Language};

export function RedirectReviewView({state,onFind,onAsk,onCancel,onSubmit,onCheck,language="et"}:{
  state:ReviewState; language?:Language;
  onFind:() => void; onAsk:() => void; onCancel:() => void; onSubmit:() => void; onCheck?:() => void;
}) {
  const text = copy[language];
  const status = statusCopy[language];
  const lookup = "canCheck" in state && state.canCheck && onCheck ? (
    <button type="button" className={styles.primary} onClick={onCheck}>{text.checkResult}</button>
  ) : null;
  if (state.kind==="receipt") {
    const format = new Intl.DateTimeFormat(language==="et" ? "et-EE" : "en-GB",{
      day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit",second:"2-digit",timeZoneName:"short",
    });
    const stamp = (value:number) => <time dateTime={new Date(value).toISOString()}>{format.format(value)}</time>;
    return (
      <section className={panel.panel} lang={language} aria-label={status.title}>
        <div className={panel.header}>
          <h3 className={panel.title}>{status.title}</h3>
          {state.outcome==="reblocked" && <span className={panel.badge}>{status.blocked}</span>}
        </div>
        <div role="status">
          <p className={panel.message}>{text[state.outcome]}</p>
          <dl className={panel.facts}>
            <div><dt>{text.when}</dt><dd>{stamp(state.confirmedAt)}</dd></div>
            <div><dt>{status.asOf}</dt><dd>{stamp(state.asOf)}</dd></div>
          </dl>
        </div>
        <button type="button" className={panel.refresh} onClick={onFind}>{status.refresh}</button>
      </section>
    );
  }
  if (state.kind==="running" || state.kind==="confirmed" || state.kind==="uncertain" ||
      state.kind==="checkingResult" || state.kind==="unknown" || state.kind==="notSent") {
    const message = state.kind==="running" ? text[state.action==="recheck" ? "checking" : "confirming"] : text[state.kind];
    const canRefresh = state.kind==="uncertain" || state.kind==="unknown" || state.kind==="notSent";
    return (
      <section className={panel.panel} lang={language} aria-label={status.title}>
        <h3 className={panel.title}>{status.title}</h3>
        <p role="status" className={panel.message}>{message}</p>
        {lookup && <p className={panel.info}>{text.readOnly}</p>}
        {canRefresh && <div className={styles.controls}>
          {lookup}
          <button type="button" className={panel.refresh} onClick={onFind}>{status.refresh}</button>
        </div>}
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
  const current = state.kind==="ready" || state.kind==="prompt";
  const view = <RedirectCaseView language={language} onFind={onFind}
    state={current ? {kind:"ready",snapshot:state.snapshot} : {kind:state.kind}}/>;
  if (!current && !lookup) return view;
  return (
    <div lang={language}>
      {view}
      {lookup && <p className={panel.info}>{text.readOnly}</p>}
      <div className={styles.controls}>
        {lookup}
        {current && state.action && <button type="button" className={styles.primary} onClick={onAsk}>{text[state.action]}</button>}
      </div>
    </div>
  );
}

function BoundReview({scopeKey,read,run,check,language}:Props) {
  const store = useMemo(() => createReviewStore(read,run,check,
    check ? createConfirmationJournal(scopeKey) : undefined),[scopeKey,read,run,check]);
  const state = useSyncExternalStore(store.subscribe,store.snapshot,store.initial);
  useEffect(() => store.mount(),[store]);
  return <RedirectReviewView state={state} onFind={store.refresh} language={language}
    onCheck={() => store.checkResult(state)} onAsk={() => store.ask(state)}
    onCancel={() => store.cancel(state)} onSubmit={() => store.submit(state)}/>;
}

export function RedirectCaseReview(props:Props) {
  return <BoundReview key={props.scopeKey} {...props}/>;
}
