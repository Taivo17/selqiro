import V2Shell from "../../../components/v2/layout/V2Shell";
import V2ServicesPage from "../../../components/v2/services/V2ServicesPage";
import { Suspense } from "react";

export default function V2ServicesRoute() {
  return (
    <V2Shell>
      <Suspense fallback={<div className="min-h-64 animate-pulse rounded-3xl bg-white" />}><V2ServicesPage /></Suspense>
    </V2Shell>
  );
}
