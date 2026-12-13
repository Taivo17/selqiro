"use client";
import {useV2Translation} from "../../../shared/i18n/V2LanguageProvider";
import type {useOwnerCollectionRemoval} from "../model/useOwnerCollectionRemoval";
import {ownerCollectionRemovalMessages} from "../model/ownerCollectionRemovalMessages";
import OwnerDeleteConfirmation from "./OwnerDeleteConfirmation";

export default function OwnerCollectionRemoval({removal, reload}: {
  removal: ReturnType<typeof useOwnerCollectionRemoval>; reload: () => void;
}) {
  const {t} = useV2Translation(ownerCollectionRemovalMessages), {state} = removal;
  const button = "mt-3 min-h-11 rounded-full border border-neutral-300 bg-white px-5 py-3 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:opacity-50";
  return <>
    {state.preparingKey ? <p role="status" className="my-4 text-sm leading-6">{t("checking")}</p> : null}
    {state.feedback || state.recovery ? <div role={state.recovery || state.feedback === "prepareFailed" ? "alert" : "status"}
      className="my-4 rounded-2xl border border-neutral-200 bg-white p-4 text-sm leading-6">
      <p>{t(state.feedback ?? "uncertain")}</p>
      {state.recovery ? <button type="button" className={button} disabled={state.busy} onClick={removal.check}>{t(state.checking ? "checking" : "checkOutcome")}</button>
        : state.feedback === "prepareFailed" ? <button type="button" className={button} onClick={reload}>{t("reload")}</button> : null}
    </div> : null}
    {state.confirmation ? <OwnerDeleteConfirmation title={state.confirmation.title} busy={state.busy}
      onCancel={removal.cancel} onConfirm={removal.confirm} /> : null}
  </>;
}
