"use client";
import { useEffect, useState } from "react";
import { readFeaturedDetailReturn, type FeaturedReturn } from "./featuredDiscoveryReturn";

export function useFeaturedDetailReturn(id: string): FeaturedReturn | null {
  const [saved, setSaved] = useState<{id: string; context: FeaturedReturn | null} | null>(null);
  useEffect(() => {
    const read = () => setSaved({id, context: readFeaturedDetailReturn(id)});
    read(); window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, [id]);
  return saved?.id === id ? saved.context : null;
}
