// src/features/practice/hooks/useRevealOnPhone.ts
/**
 * Phones and tablets: scrolls an element into view when something new appears in it.
 * Used by the puzzle, riddle and joke practice results.
 */
"use client";

import { useEffect, useRef } from "react";

/** Attach the ref to the new content. It scrolls only when `signal` goes up, never on the first render. */
export function useRevealOnPhone<T extends HTMLElement>(signal: number) {
  const ref = useRef<T>(null);
  const seen = useRef(signal);

  useEffect(() => {
    const isNew = signal > seen.current;
    seen.current = signal;
    if (!isNew || !window.matchMedia("(max-width: 1023.98px)").matches) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    ref.current?.scrollIntoView({ block: "nearest", behavior: reduceMotion ? "auto" : "smooth" });
  }, [signal]);

  return ref;
}
