// src/features/learning/projects/components/ErrorNote.tsx
/**
 * Error line for the Projects page. It scrolls itself into view when it appears:
 * on a phone the action that failed sits low on the page, so an error shown at
 * the top would be missed. Announced as an alert.
 */
"use client";

import { useEffect, useRef } from "react";

export function ErrorNote({ error }: { error: string | null }) {
  const ref = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (!error) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    ref.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "nearest" });
  }, [error]);

  if (!error) return null;
  return (
    <p ref={ref} role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
      {error}
    </p>
  );
}
