"use client";

import { useEffect, useRef, useState } from "react";
import type { PublicationActor } from "../../../entities/listing/model/publicationJourney";
import { listSaved, setSaved, type SavedItem } from "../api/savedListings";

type Request = { history: string[] };
type Page = {
  request: Request;
  items: SavedItem[];
  next: string | null;
  message?: "removed" | "loadError" | "removeError";
};

function liveItems(items: SavedItem[], now: number) {
  return items.filter(item => Date.parse(item.expiresAt) > now);
}

/** One mounted instance per verified account and identity. Keep only the current
 * page and opaque cursors in memory. An ambiguous removal is checked by reading. */
export function useSavedListings({ identityId, userId }: PublicationActor) {
  const [request, requestPage] = useState<Request>({ history: [] });
  const [page, setPage] = useState<Page | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const operation = useRef<AbortController | null>(null);
  const writePending = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    operation.current = controller;
    const cursor = request.history.at(-1) ?? null;
    void listSaved(identityId, cursor, controller.signal, userId).then(result => {
      if (controller.signal.aborted) return;
      setPage({request, items: liveItems(result.items, Date.now()), next: result.cursor});
    }).catch(() => {
      if (!controller.signal.aborted) setPage({request, items: [], next: null, message: "loadError"});
    });
    return () => { controller.abort(); };
  }, [identityId, userId, request]);

  const current = page?.request === request ? page : null;
  useEffect(() => {
    if (!current?.items.length) return;
    // The server returns the earlier of the saved deadline and the listing end.
    // Re-arm for long periods instead of overflowing the browser timer.
    const expiry = Math.min(...current.items.map(item => Date.parse(item.expiresAt)));
    const timer = setTimeout(() => {
      const now = Date.now();
      setPage(latest => latest?.request === request
        ? {...latest, items: liveItems(latest.items, now)} : latest);
    }, Math.max(0, Math.min(expiry - Date.now(), 86_400_000)));
    return () => clearTimeout(timer);
  }, [current, request]);

  async function remove(id: string) {
    const controller = operation.current;
    if (!controller || controller.signal.aborted || writePending.current ||
        !current?.items.some(item => item.listing.id === id)) return;
    writePending.current = true;
    setRemoving(id);
    try {
      const response = await setSaved(identityId, id, false, userId, controller.signal);
      if (controller.signal.aborted) return;
      if (response.saved) throw new Error("Removal unconfirmed");
      setPage(latest => latest?.request === request
        ? {...latest, items: latest.items.filter(item => item.listing.id !== id), message: "removed"}
        : latest);
    } catch {
      if (!controller.signal.aborted) setPage({request, items: [], next: null, message: "removeError"});
    } finally {
      writePending.current = false;
      if (!controller.signal.aborted) setRemoving(null);
    }
  }

  return {
    loading: !current, removing, remove, message: current?.message, items: current?.items ?? [],
    number: request.history.length + 1,
    retry: () => requestPage({history: request.history}),
    previous: request.history.length ? () => requestPage({history: request.history.slice(0, -1)}) : null,
    next: current?.next ? () => requestPage({history: [...request.history, current.next!]}) : null,
  };
}
