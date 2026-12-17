// src/features/learning/explainer/components/ExplainerPageShell.tsx
/**
 * Two-column tool layout (per page_layout.md): form on the left, result on
 * the right. Below the `lg` breakpoint it becomes a phone layout built around
 * the thumb:
 *
 * - The session switcher and draft controls live in the navbar.
 * - The result gets the screen. The form lives in a bottom dock: the Generate
 *   button is its footer, and a handle folds the input fields open or closed.
 *   The dock closes itself when a run starts and opens again if validation
 *   fails, so an error is never hidden in a closed panel.
 * - Pages whose form has no `FormActions` keep the plain stacked layout.
 *
 * On desktop the form is sticky and capped to the visible height, so its
 * submit button stays reachable on a short laptop window.
 */
"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronUp, Loader2 } from "lucide-react";
import { SessionBar } from "@/features/sessions/components/session-bar";
import { useSessions } from "@/features/sessions/components/tool-sessions";
import { cn } from "@/lib/utils";

interface ExplainerPageShellProps {
  title: string;
  description: string;
  /** Rendered in the page header (e.g. <DraftStatus />). */
  headerAction?: ReactNode;
  /** Left column: the tool's form. Sticky on desktop, a bottom dock on phones. */
  form: ReactNode;
  /** Right column: the tool's result / output panel. */
  result: ReactNode;
  /** True while the tool is running. Closes the dock and shows the result on phones. */
  busy?: boolean;
  /** Optional loading text shown in the result panel while `busy` is true. */
  busyLabel?: string;
  /** Phones only: whether the input dock starts open. Pages pass `!result`, so first-time users see the inputs. */
  defaultDockOpen?: boolean;
}

const NARROW_QUERY = "(max-width: 1023.98px)";
const DESKTOP_QUERY = "(min-width: 1024px)";
const BOTTOM_GAP_PX = 16;
const MIN_FORM_HEIGHT_PX = 240;

// Written out in full on purpose: Tailwind only generates classes it can read as literal text.
const dockClasses = cn(
  "max-lg:data-[dock=on]:fixed max-lg:data-[dock=on]:inset-x-0 max-lg:data-[dock=on]:bottom-0 max-lg:data-[dock=on]:z-40",
  "max-lg:data-[dock=on]:max-h-[82dvh] max-lg:data-[dock=on]:overflow-y-auto max-lg:data-[dock=on]:overscroll-contain",
  "max-lg:data-[dock=on]:rounded-t-2xl max-lg:data-[dock=on]:border-t max-lg:data-[dock=on]:border-border max-lg:data-[dock=on]:bg-background",
  "max-lg:data-[dock=on]:px-4 max-lg:data-[dock=on]:pt-1 max-lg:data-[dock=on]:pb-[env(safe-area-inset-bottom)] max-lg:data-[dock=on]:shadow-[0_-10px_30px_-12px_rgb(0_0_0/0.25)]",
  // Closed dock: hide every direct child of the form except the action footer.
  "max-lg:data-[dock=on]:data-[open=false]:[&_form>:not([data-form-actions])]:hidden"
);

export function ExplainerPageShell({
  title,
  description,
  headerAction,
  form,
  result,
  busy = false,
  busyLabel,
  defaultDockOpen = false,
}: ExplainerPageShellProps) {
  const sessions = useSessions();
  const gridRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const wasBusy = useRef(false);
  const [formMaxHeight, setFormMaxHeight] = useState<number | undefined>(undefined);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [dockable, setDockable] = useState(false);
  const [dockOpen, setDockOpen] = useState(defaultDockOpen);
  // When the page goes back to "no result" (reset or clear), reopen the inputs. Adjusting state
  // during render, rather than in an effect, avoids an extra render pass.
  const [dockDefault, setDockDefault] = useState(defaultDockOpen);
  if (defaultDockOpen !== dockDefault) {
    setDockDefault(defaultDockOpen);
    if (defaultDockOpen) setDockOpen(true);
  }

  // Only forms with a FormActions footer can be docked.
  useEffect(() => {
    const found = !!formRef.current?.querySelector("[data-form-actions]");
    // Measuring rendered DOM after mount is a legitimate effect.
    setDockable(found);
  }, [form]);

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

  // Phones: when a run starts, close the dock and bring the result into view.
  useEffect(() => {
    const started = busy && !wasBusy.current;
    wasBusy.current = busy;
    if (started && window.matchMedia(NARROW_QUERY).matches) {
      // Collapse the input dock so the output is not covered.
      setDockOpen(false);
      resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [busy]);

  // Validation errors live inside the fields: reopen the dock so they are seen.
  function revealInvalidFields() {
    window.setTimeout(() => {
      const invalid = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
      if (!invalid) return;
      setDockOpen(true);
      window.setTimeout(() => invalid.focus({ preventScroll: false }), 60);
    }, 250);
  }

  return (
    <div className={cn("mx-auto w-full max-w-7xl space-y-4 lg:space-y-6", dockable && "max-lg:pb-40")}>
      {/* The session switcher lives in the navbar. */}
      <SessionBar />

      <header className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 space-y-1">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{title}</h1>
          <p
            className={cn(
              "max-w-2xl text-sm text-muted-foreground",
              !aboutOpen && "line-clamp-2 sm:line-clamp-none"
            )}
          >
            {description}
          </p>
          <button
            type="button"
            className="min-h-8 text-xs font-medium text-primary underline-offset-2 hover:underline sm:hidden"
            aria-expanded={aboutOpen}
            onClick={() => setAboutOpen((open) => !open)}
          >
            {aboutOpen ? "Show less" : "Read more"}
          </button>
        </div>
        {/* Empty (and hidden) when the action only portals into the navbar. */}
        <div className="flex flex-wrap items-center gap-2 empty:hidden lg:shrink-0 lg:justify-end">
          {headerAction}
        </div>
      </header>

      {sessions?.offline && (
        <p role="status" className="rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs sm:text-sm">
          Can&apos;t reach the server, so this work is saved on this device only.
        </p>
      )}

      <div ref={gridRef} className="grid gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
        <div
          ref={formRef}
          data-dock={dockable ? "on" : "off"}
          data-open={dockOpen}
          style={{ maxHeight: formMaxHeight }}
          onSubmitCapture={revealInvalidFields}
          className={cn(
            "min-w-0 space-y-4 lg:sticky lg:top-[var(--sticky-top,calc(var(--navbar-height,4rem)_+_1.5rem))] lg:self-start lg:overflow-y-auto lg:pr-1",
            dockClasses
          )}
        >
          {dockable && (
            <button
              type="button"
              className="flex h-11 w-full items-center justify-center gap-2 rounded-lg text-sm font-medium text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
              aria-expanded={dockOpen}
              onClick={() => setDockOpen((open) => !open)}
            >
              <ChevronUp className={cn("h-4 w-4 transition-transform", dockOpen && "rotate-180")} />
              {dockOpen ? "Hide inputs" : "Edit inputs"}
            </button>
          )}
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
