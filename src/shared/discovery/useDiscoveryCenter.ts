"use client";
import { useEffect, useState } from "react";
import { DiscoveryLocationError, resolveDiscoveryCenter } from "./discoveryLocationClient";
import type { DiscoveryCenter, DiscoveryLocationRead } from "./discoveryLocation";

export function useDiscoveryCenter(read: DiscoveryLocationRead) {
  const [retryNumber, setRetryNumber] = useState(0);
  const key = `${read.value.countryCode}:${read.value.centerId ?? ""}:${read.error ?? ""}:${retryNumber}`;
  const [state, setState] = useState<{key: string; center: DiscoveryCenter | null; pending: boolean; error: "missing" | "unavailable" | null}>(
    {key: "", center: null, pending: false, error: null});
  useEffect(() => {
    if (read.error || !read.value.centerId) return;
    const controller = new AbortController();
    void resolveDiscoveryCenter(read.value.countryCode, read.value.centerId, controller.signal).then(center => {
      if (!controller.signal.aborted) setState({key, center, pending: false, error: null});
    }).catch(error => {if (!controller.signal.aborted) setState({key, center: null, pending: false,
      error: error instanceof DiscoveryLocationError && (error.kind === "missing" || error.kind === "invalid") ? "missing" : "unavailable"});});
    return () => controller.abort();
  }, [key, read.error, read.value.countryCode, read.value.centerId, retryNumber]);
  const required = !read.error && !!read.value.centerId;
  const current = state.key === key ? state : {key, center: null, pending: required, error: null};
  return {center: required ? current.center : null, pending: required && current.pending,
    error: read.error ?? (required ? current.error : null),
    ready: !read.error && (!required || !!current.center && !current.pending && !current.error),
    retry: () => setRetryNumber(value => value + 1)};
}
