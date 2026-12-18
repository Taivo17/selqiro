"use client";
import { JOB_EMPLOYMENT_TYPES, JOB_WORKING_TIMES, JOB_WORKPLACES, type JobSearch } from "../../../entities/job/model/types";
import { useV2Translation } from "../../../shared/i18n/V2LanguageProvider";
import { discoveryMessages } from "../../../shared/discovery/discoveryMessages";
import { jobMessages } from "../model/jobMessages";
import { changeJobSearchPurpose, changeJobSearchWorkingTime, jobSearchPurpose, type JobSearchPurpose } from "../model/jobSearchPurpose";
import type { useJobCategories } from "../model/useJobCategories";
import { jobField } from "./jobStyles";

type Props = {value: JobSearch; view: "local" | "remote"; categories: ReturnType<typeof useJobCategories>;
  onChange: (value: JobSearch) => void; onView: (view: "local" | "remote") => void};

/** Choices use the same canonical URL as results; there is no second filter draft. */
export default function JobDiscoveryFilters({value, view, categories, onChange, onView}: Props) {
  const {language, t} = useV2Translation(jobMessages), {t: d} = useV2Translation(discoveryMessages), purpose = jobSearchPurpose(value);
  return <div className="min-w-0 space-y-5">
    <label className="block text-sm font-bold">{t("workplace")}
      <select className={jobField} value={view} onChange={event => onView(event.target.value as Props["view"])}>
        <option value="local">{d("local")}</option><option value="remote">{d("remote")}</option>
      </select>
    </label>
    <label className="block text-sm font-bold">{t("searchPurpose")}
      <select className={jobField} value={purpose} onChange={event => onChange(changeJobSearchPurpose(value, event.target.value as JobSearchPurpose))}>
        <option value="all">{t("allOffers")}</option><option value="employment">{t("lookForEmployment")}</option><option value="task">{t("lookForTasks")}</option>
      </select>
    </label>
    <label className="block text-sm font-bold">{t("category")}
      <select className={jobField} value={value.category ?? ""} disabled={categories.loading || categories.error}
        onChange={event => onChange({...value, category: event.target.value as JobSearch["category"] || null})}>
        <option value="">{t("allCategories")}</option>
        {categories.items.map(category => <option key={category.code} value={category.code}>{category.labels[language === "et" ? "et" : "en"]}</option>)}
      </select>
    </label>
    {categories.error ? <p role="status" className="text-sm text-neutral-700">{t("categoriesLoadError")} <button type="button" className="min-h-11 font-bold underline" onClick={categories.reload}>{t("retry")}</button></p> : null}
    {view === "local" ? <label className="block text-sm font-bold">{t("workplaceDetail")}
      <select className={jobField} value={value.workplaceType ?? ""} onChange={event => onChange({...value, workplaceType: event.target.value as JobSearch["workplaceType"] || null})}>
        <option value="">{t("allWorkplaces")}</option>
        {JOB_WORKPLACES.filter(item => item !== "remote").map(item => <option key={item} value={item}>{t(item)}</option>)}
      </select>
    </label> : null}
    {purpose === "employment" ? <>
      <label className="block text-sm font-bold">{t("employment")}
        <select className={jobField} value={value.employmentType ?? "employment"} onChange={event => onChange({...value, employmentType: event.target.value as JobSearch["employmentType"]})}>
          <option value="employment">{t("allPositions")}</option>
          {JOB_EMPLOYMENT_TYPES.filter(item => item !== "task").map(item => <option key={item} value={item}>{t(item)}</option>)}
        </select>
      </label>
      <label className="block text-sm font-bold">{t("workingTime")}
        <select className={jobField} value={value.workingTime ?? ""} onChange={event => onChange(changeJobSearchWorkingTime(value, event.target.value as JobSearch["workingTime"] || null))}>
          <option value="">{t("anyWorkingTime")}</option>
          {JOB_WORKING_TIMES.map(item => <option key={item} value={item}>{t(item)}</option>)}
        </select>
      </label>
    </> : null}
  </div>;
}
