"use client";
import { useEffect, useState } from "react";
import { getJobCategories } from "../../../entities/job/api/jobClient";
import type { JobCategory } from "../../../entities/job/model/types";
import { jobLoadDiagnostic, type JobLoadDiagnostic } from "../../../entities/job/model/jobReadFailure";
export function useJobCategories() {
  const [state,setState] = useState<{items: readonly JobCategory[]; loading: boolean; error: boolean; detail: JobLoadDiagnostic | null}>({items: [],loading: true,error: false,detail: null});
  const [revision,setRevision] = useState(0);
  useEffect(() => {const abort = new AbortController(); setState({items: [], loading: true,error: false,detail: null});
    void getJobCategories(abort.signal).then(items => {if (!abort.signal.aborted) setState({items,loading: false,error: false,detail: null});},
      error => {if (!abort.signal.aborted) setState({items: [],loading: false,error: true,detail: jobLoadDiagnostic("categories", error)});});
    return () => abort.abort();
  },[revision]);
  return {...state,reload: () => setRevision(value => value + 1)};
}
