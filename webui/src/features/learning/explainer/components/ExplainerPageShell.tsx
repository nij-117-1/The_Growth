// src/features/learning/explainer/components/ExplainerPageShell.tsx
/**
 * Two-column tool layout (per page_layout.md): sticky form sidebar on the
 * left, result/output panel on the right. Stacks to a single column below
 * the `lg` breakpoint.
 *
 * - On desktop, the sticky form is capped to the height that is actually
 *   visible below it (measured, since the page header pushes it down before
 *   it sticks). A tall form scrolls inside its own box, so its submit button
 *   stays reachable on short laptop windows.
 * - When `busy` turns on below `lg`, the result panel scrolls into view so
 *   a phone user sees the output (or its loading state) after pressing submit.
 * - `busyLabel` shows a loading banner at the top of the result panel.
 */
"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Loader2 } from "lucide-react";

interface ExplainerPageShellProps {
  title: string;
  description: string;
  /** Rendered in the page header (e.g. <DraftStatus />). */
  headerAction?: ReactNode;
  /** Left column: the tool's form. Sticky on desktop. */
  form: ReactNode;
  /** Right column: the tool's result / output panel. */
  result: ReactNode;
  /** True while the tool is running. Scrolls the result into view on small screens. */
  busy?: boolean;
  /** Optional loading text shown in the result panel while `busy` is true. */
  busyLabel?: string;
}

const NARROW_QUERY = "(max-width: 1023.98px)";
const DESKTOP_QUERY = "(min-width: 1024px)";
const BOTTOM_GAP_PX = 16;
const MIN_FORM_HEIGHT_PX = 240;

export function ExplainerPageShell({
  title,
  description,
  headerAction,
  form,
  result,
  busy = false,
  busyLabel,
}: ExplainerPageShellProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const wasBusy = useRef(false);
  const [formMaxHeight, setFormMaxHeight] = useState<number | undefined>(undefined);

  // Desktop: cap the sticky form to the space visible below it.
  useEffect(() => {
    const gridEl = gridRef.current;
    const formEl = formRef.current;
    if (!gridEl || !formEl) return;
    const desktop = window.matchMedia(DESKTOP_QUERY);

    const measure = () => {
      if (!desktop.matches) {
        setFormMaxHeight(undefined);
        return;
      }
      // Where the form sits now: its natural top, or its sticky top once stuck.
      const stickyTop = parseFloat(getComputedStyle(formEl).top) || 0;
      const visibleTop = Math.max(gridEl.getBoundingClientRect().top, stickyTop);
      setFormMaxHeight(Math.max(MIN_FORM_HEIGHT_PX, window.innerHeight - visibleTop - BOTTOM_GAP_PX));
    };

    measure();
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    desktop.addEventListener("change", measure);
    return () => {
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
      desktop.removeEventListener("change", measure);
    };
  }, []);

  // Phones: bring the result into view when a run starts.
  useEffect(() => {
    const started = busy && !wasBusy.current;
    wasBusy.current = busy;
    if (started && window.matchMedia(NARROW_QUERY).matches) {
      resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [busy]);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">{description}</p>
        </div>
        {headerAction}
      </header>

      <div ref={gridRef} className="grid gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
        <div
          ref={formRef}
          style={{ maxHeight: formMaxHeight }}
          className="min-w-0 space-y-4 lg:sticky lg:top-[var(--sticky-top,calc(var(--navbar-height,4rem)_+_1.5rem))] lg:self-start lg:overflow-y-auto lg:pr-1"
        >
          {form}
        </div>
        <div ref={resultRef} className="min-w-0 scroll-mt-(--sticky-top) space-y-4">
          {busy && busyLabel && (
            <div
              role="status"
              aria-live="polite"
              className="flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm font-medium"
            >
              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-primary" />
              {busyLabel}
            </div>
          )}
          {result}
        </div>
      </div>
    </div>
  );
}
