"use client";
import { useEffect, useLayoutEffect, useState } from "react";
import type { HorseEditorPhoto } from "../components/OwnerHorseGalleryEditor";
import { LISTING_CREATE_IMAGE_LIMIT, validateListingCreateImage } from "../../listing-create/model/imageSelection";

/** A focus read may suspend readiness without changing the owner. Hard owner
 * changes and reloads permanently revoke the captured permission. */
export type HorsePhotoSelectionPermission = () => "ready" | "pending" | "revoked";
type SelectionSession = {getSnapshot: () => {phase: string}; subscribe: (listener: () => void) => () => void};
export type HorsePhotoSelectionScope = Readonly<{
  session: SelectionSession | null; allowed: boolean;
  capture: () => HorsePhotoSelectionPermission | null;
}>;
type Options = {
  photos: readonly HorseEditorPhoto[]; disabled: boolean; scope: HorsePhotoSelectionScope;
  onChange: (photos: HorseEditorPhoto[]) => void;
};
type Pending = {
  permission: HorsePhotoSelectionPermission; session: SelectionSession;
  capture: HorsePhotoSelectionScope["capture"];
  files: File[] | null; unsubscribe: () => void;
};

/** One native picker opening owns one in-memory selection. This controller
 * never uploads, writes a journal, or reuses a revoked opening. */
export class OwnerHorsePhotoSelection {
  private pending: Pending | null = null;
  constructor(private options: Options, private readonly reportError: (error: boolean) => void) {}
  update = (options: Options) => {this.options = options; this.settle();};
  cancel = () => {const previous = this.pending; this.pending = null; previous?.unsubscribe();};
  open = (): boolean => {
    this.cancel();
    const current = this.options, session = current.scope.session;
    if (current.disabled || !current.scope.allowed || !session || session.getSnapshot().phase !== "editing"
      || current.photos.length >= LISTING_CREATE_IMAGE_LIMIT) return false;
    const permission = current.scope.capture();
    if (!permission || permission() !== "ready") return false;
    const pending: Pending = {permission, session, capture: current.scope.capture, files: null, unsubscribe: () => {}};
    this.pending = pending;
    pending.unsubscribe = session.subscribe(() => {
      if (this.pending === pending && session.getSnapshot().phase !== "editing") this.cancel();
    });
    this.reportError(false);
    this.settle();
    return this.pending === pending;
  };
  select = (files: readonly File[]) => {
    if (!files.length) {this.cancel(); return;}
    if (!this.pending) return;
    this.pending.files = [...files];
    this.settle();
  };
  settle = () => {
    const pending = this.pending;
    if (!pending) return;
    const current = this.options, permission = pending.permission();
    if (permission === "revoked" || current.scope.capture !== pending.capture || !current.scope.allowed || current.scope.session !== pending.session
      || pending.session.getSnapshot().phase !== "editing") {this.cancel(); return;}
    if (permission === "pending" || current.disabled || !pending.files) return;
    const files = pending.files;
    this.cancel();
    const valid = files.filter(file => !validateListingCreateImage(file) && file.size > 0);
    const available = Math.max(0, LISTING_CREATE_IMAGE_LIMIT - current.photos.length);
    this.reportError(valid.length !== files.length || valid.length > available);
    const additions = valid.slice(0, available).map((file, index) => ({
      key: crypto.randomUUID(), file, isPrimary: current.photos.length === 0 && index === 0,
    }));
    if (additions.length) current.onChange([...current.photos, ...additions]);
  };
}

export function useOwnerHorsePhotoSelection(options: Options) {
  const [error, setError] = useState(false);
  const [selection] = useState(() => new OwnerHorsePhotoSelection(options, setError));
  useLayoutEffect(() => {selection.update(options);}, [selection, options]);
  useEffect(() => () => selection.cancel(), [selection]);
  return {open: selection.open, select: selection.select, cancel: selection.cancel, error};
}
