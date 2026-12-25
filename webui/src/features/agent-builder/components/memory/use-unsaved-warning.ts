/** Guards unsaved memory edits: the text being edited, and the browser's leave-page warning. */
"use client";

import { useEffect } from "react";

/** An edit in progress. `base` is the saved text it started from. */
export interface Draft {
  base: string;
  text: string;
}

export function isDirty(draft: Draft | null): boolean {
  return draft !== null && draft.text !== draft.base;
}

/** True when it is fine to drop the edit: there is none, or the user agrees. */
export function confirmDiscard(draft: Draft | null): boolean {
  return !isDirty(draft) || window.confirm("Discard your unsaved changes?");
}

export function useUnsavedWarning(draft: Draft | null) {
  const dirty = isDirty(draft);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
}
