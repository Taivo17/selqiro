"use client";

import {useEffect, useMemo, useSyncExternalStore} from "react";
import {createPairedReview, isCasePair, pairedLookup, type RecoveryCase} from "../model/pairedRecovery";
import {RedirectReviewView} from "./RedirectCaseReview";
import panel from "./RedirectStatusPanel.module.css";

const copy = {
  et:{
    title:"Reklaamijuhtumid", label:"Juhtum", both:"Kontrolli mõlemat kinnitust",
    unavailable:"Kahte eri juhtumit ei saanud tuvastada. Laadi juhtumid uuesti.",
  },
  en:{
    title:"Advertisement cases", label:"Case", both:"Check both confirmations",
    unavailable:"Two distinct cases could not be identified. Reload the cases.",
  },
};
type Language = keyof typeof copy;

function useReview({caseKey,reference,read,run,check}:RecoveryCase) {
  const store = useMemo(() => createPairedReview({caseKey,reference,read,run,check}),
    [caseKey,reference,read,run,check]);
  const state = useSyncExternalStore(store.subscribe,store.snapshot,store.initial);
  useEffect(() => store.mount(),[store]);
  return {caseKey,reference,store,state};
}

function BoundPair({cases,language}:{
  cases:readonly [RecoveryCase,RecoveryCase];language:Language;
}) {
  // Keep the two hook positions stable when the display order changes.
  const reverse = cases[0].caseKey>cases[1].caseKey;
  const first = useReview(reverse ? cases[1] : cases[0]);
  const second = useReview(reverse ? cases[0] : cases[1]);
  const lookup = pairedLookup(first,second);
  const text = copy[language];
  return (
    <section className={panel.panel} lang={language} aria-label={text.title}>
      <div className={panel.header}>
        <h2 className={panel.title}>{text.title}</h2>
        {lookup && <button className={panel.refresh} type="button" onClick={lookup}>{text.both}</button>}
      </div>
      {(reverse ? [second,first] : [first,second]).map(({caseKey,reference,store,state}) => (
        <article key={caseKey} aria-label={text.label+" "+reference}>
          {state.kind!=="ready" && state.kind!=="prompt" &&
            <p><strong>{text.label} · <bdi>{reference}</bdi></strong></p>}
          <RedirectReviewView state={state} language={language} onFind={store.refresh}
            onCheck={() => store.checkResult(state)} onAsk={() => store.ask(state)}
            onCancel={() => store.cancel(state)} onSubmit={() => store.submit(state)}/>
        </article>
      ))}
    </section>
  );
}

export function RedirectCasePair({cases,language="et"}:{
  cases:readonly RecoveryCase[];language?:Language;
}) {
  if (!isCasePair(cases)) return <p role="status" lang={language}>{copy[language].unavailable}</p>;
  return <BoundPair cases={cases} language={language}/>;
}
