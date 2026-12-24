// src/features/learning/explainer/components/OptionalFields.tsx
/**
 * "More options" disclosure for optional form fields. Keeps long forms short
 * on phones: required fields stay visible, the rest open on demand. Children
 * stay mounted when closed, so react-hook-form values are never lost.
 */
"use client";

import { startTransition, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface OptionalFieldsProps {
  children: ReactNode;
  label?: string;
  /** Start open (e.g. when a saved draft already has optional values). */
  defaultOpen?: boolean;
}

/** Joined values of the fields inside `root`. Empty string when there are none. */
function readFieldValues(root: HTMLElement | null): string {
  if (!root) return "";
  const controls = root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(
    "input:not([type=checkbox]):not([type=radio]):not([type=hidden]), textarea, select"
  );
  return Array.from(controls, (control) => control.value).join("\u0001");
}

/** True when at least one field inside `root` holds a non-empty value. */
function hasFilledValue(root: HTMLElement | null): boolean {
  return readFieldValues(root).split("\u0001").some((value) => value.trim() !== "");
}

export function OptionalFields({ children, label = "More options", defaultOpen = false }: OptionalFieldsProps) {
  const [open, setOpen] = useState(defaultOpen);
  const contentRef = useRef<HTMLDivElement>(null);
  const baseline = useRef<string | null>(null);
  const autoOpened = useRef(false);
  const errorOpened = useRef(false);

  // Drafts are restored after mount, so the values can change after the first render. Open once
  // when a filled value shows up that was not already in the mount-time values (those are prefills).
  // No dependency list on purpose: a restored draft changes DOM values without changing any React
  // dependency, so the check has to run after each render. It only sets state once.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    // A validation error inside a closed group would block submit with nothing visible, so open it.
    // Opens once per error; closing it again is the user's choice.
    const hasError = Boolean(contentRef.current?.querySelector('[role="alert"], [aria-invalid="true"]'));
    if (!hasError) {
      errorOpened.current = false;
    } else if (!open && !errorOpened.current) {
      errorOpened.current = true;
      startTransition(() => setOpen(true));
      return;
    }
    if (baseline.current === null) {
      baseline.current = readFieldValues(contentRef.current);
      return;
    }
    if (open || autoOpened.current) return;
    const current = readFieldValues(contentRef.current);
    if (current !== baseline.current && hasFilledValue(contentRef.current)) {
      autoOpened.current = true;
      setOpen(true);
    }
  });

  return (
    <div className="rounded-lg border border-border/70">
      <button
        type="button"
        className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-3 text-left text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        {label}
        <ChevronDown className={cn("h-4 w-4 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      <div ref={contentRef} hidden={!open} className="space-y-4 border-t border-border/70 p-3">
        {children}
      </div>
    </div>
  );
}
