"use client";
import {useId} from "react";
import type {AdLinkSafetyThreatType} from "../../../entities/advertising-link-safety/model/protocol";
import {useV2Translation} from "../../../shared/i18n/V2LanguageProvider";
import {reviewButton, reviewDate} from "../../advertising-review/components/ReviewStatus";
import {advertisingLinkSafetyMessages, type LinkSafetyMessageKey} from "../model/messages";
import {linkSafetyPresentation} from "../model/presentation";
import {useLinkSafety, useLinkSafetyClock, type LinkSafetyProps} from "../model/useLinkSafety";

const help: Record<AdLinkSafetyThreatType, Readonly<{label: LinkSafetyMessageKey; href: string}>> = {
  MALWARE: {label: "malware", href: "https://developers.google.com/search/docs/monitor-debug/security/malware"},
  SOCIAL_ENGINEERING: {label: "socialEngineering", href: "https://www.antiphishing.org/"},
  UNWANTED_SOFTWARE: {label: "unwantedSoftware", href: "https://www.google.com/about/unwanted-software-policy.html"},
};
const linkStyle = "font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700";

export function AdvertisingLinkSafetySubmissionNotice() {
  const {t} = useV2Translation(advertisingLinkSafetyMessages);
  return <p className="mt-3 text-xs leading-5 text-neutral-600">{t("submissionPrivacy")}</p>;
}

export default function AdvertisingLinkSafety(props: LinkSafetyProps) {
  const {language, t} = useV2Translation(advertisingLinkSafetyMessages), headingId = useId();
  const binding = useLinkSafety(props), state = binding?.state;
  const now = useLinkSafetyClock(state?.value?.check), view = linkSafetyPresentation(state ?? null, now);
  const busy = !state || state.phase !== "ready";
  const warning = view.notice === "threat";
  return <section className="min-w-0 space-y-3 rounded-2xl border border-neutral-200 bg-white p-4 sm:p-5" aria-labelledby={headingId}>
    <h3 id={headingId} className="text-base font-black text-neutral-950">{t("title")}</h3>
    <div role="status" aria-live="polite" className={`min-w-0 rounded-xl p-3 ${warning ? "bg-amber-50 text-amber-950" : "bg-neutral-50 text-neutral-800"}`}>
      <p className="text-sm font-bold leading-6">{t(view.notice)}</p>
      {view.result ? <p className="mt-1 text-xs leading-5">{t("checkedAt", {time: reviewDate(view.result.checkedAt, language)})}</p> : null}
      {warning && view.result ? <>
        <ul className="mt-2 space-y-2 text-sm leading-6">{view.result.threatTypes.map(threat => <li key={threat}>
          <span>{t(help[threat].label)}. </span>
          <a className={linkStyle} href={help[threat].href} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">{t("moreInformation")}</a>
        </li>)}</ul>
        <p className="mt-3 text-xs leading-5"><a className={linkStyle} href="https://docs.cloud.google.com/web-risk/docs/advisory"
          target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">Advisory provided by Google</a></p>
      </> : null}
    </div>
    <p className="text-xs leading-5 text-neutral-600">{t("scope")}</p>
    <p className="text-xs leading-5 text-neutral-600">{t("privacy")} {t("accuracy")}</p>
    <div className="flex flex-wrap gap-3">
      {view.canCheck ? <button type="button" className={reviewButton} disabled={!props.ready || !binding || busy}
        onClick={() => void binding?.session.check()}>{t(view.recheck ? "recheck" : "check")}</button> : null}
      <button type="button" className={reviewButton} disabled={!props.ready || !binding || busy}
        onClick={() => void binding?.session.load()}>{t("refresh")}</button>
    </div>
  </section>;
}
