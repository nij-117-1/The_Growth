"use client";
/** Small pieces used by every part of the check-in. */
import { useEffect, useState } from "react";

export const focusOnMount = (node: HTMLElement | null) => node?.focus();

export const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];

// Fixed locale and zone, so server and client render the same text.
const DAY = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
export const formatDay = (iso: string) => DAY.format(new Date(iso));

export function PartHeading({ children }: { children: React.ReactNode }) {
  return (
    <h2 ref={focusOnMount} tabIndex={-1} className="text-lg font-semibold outline-none">
      {children}
    </h2>
  );
}

const GAP_MS = 250;

/** Shows the items one at a time after a short "Get ready". `items` must keep the same identity. */
export function Flash({ items, ms, onDone }: { items: readonly string[]; ms: number; onDone: () => void }) {
  const [step, setStep] = useState({ index: -1, visible: true });
  useEffect(() => {
    const delay = step.index < 0 ? 1500 : step.visible ? ms - GAP_MS : GAP_MS;
    const timer = window.setTimeout(() => {
      if (step.index >= 0 && step.visible) setStep({ index: step.index, visible: false });
      else if (step.index + 1 < items.length) setStep({ index: step.index + 1, visible: true });
      else onDone();
    }, delay);
    return () => window.clearTimeout(timer);
  }, [step, items, ms, onDone]);
  return (
    <p role="status" aria-live="assertive" className="flex min-h-32 items-center justify-center text-4xl font-bold tracking-wide">
      {step.index < 0 ? <span className="text-xl font-medium text-muted-foreground">Get ready…</span> : step.visible ? items[step.index] : ""}
    </p>
  );
}
