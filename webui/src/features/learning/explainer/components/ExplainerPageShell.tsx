// src/features/learning/explainer/components/ExplainerPageShell.tsx
/**
 * Tool layout: form and result.
 *
 * - Desktop (lg and up): two columns. The form is sticky on the left, the result on the right.
 * - Phones and tablets (below lg): two pages, one at a time, with no footer dock.
 *   1. Form page: the full form, with its own Generate button at the end.
 *   2. Result page: the output alone. "New query" at the bottom returns to the form, keeping the
 *      inputs so the next question is one edit away.
 *   A run keeps the user on the form page, so the inputs stay on screen while it works. The
 *   progress box (with "Stop waiting") shows above the form, and focus moves to it. When the run
 *   succeeds the user moves to the result page. If it fails, the user stays on the form so the error
 *   sits next to the button that caused it. A "View last result" button opens a result that was
 *   already generated.
 *
 * Pass `hasResult` (true when there is a result to show) so the phone pages know whether to offer it.
 */
"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import { useSessions } from "@/features/sessions/components/tool-sessions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ExplainerPageShellProps {
  title: string;
  description: string;
  /** Rendered in the page header (e.g. <DraftStatus />). */
  headerAction?: ReactNode;
  /** The tool's form. On phones this is the form page. */
  form: ReactNode;
  /** Optional saved-results list, shown under the form (on phones, on the form page). */
  history?: ReactNode;
  /** The tool's result panel. On phones this is the result page. */
  result: ReactNode;
  /** True while the tool is running. On phones this moves the user to the result page. */
  busy?: boolean;
  /** Optional loading text shown above the result while `busy` is true. */
  busyLabel?: string;
  /** True when there is a result to show. Enables "View last result" on phones. */
  hasResult?: boolean;
  /** Label for the phone button that returns to the form. Defaults to "New query". */
  backLabel?: string;
  /** Label for the phone button that opens the result page. Defaults to "View last result". */
  resultLabel?: string;
  /**
   * Stops waiting for the run in flight (pass the hook's `cancel`). Shows a "Stop waiting" button
   * while busy. The server action keeps running, but its result is discarded on the client.
   */
  onStop?: () => void;
  /** Change this value (for example a counter) to open the result, as when a saved item is reopened. */
  showResultKey?: number;
}

type Phase = "form" | "result";

const NARROW_QUERY = "(max-width: 1023.98px)";
const DESKTOP_QUERY = "(min-width: 1024px)";
const BOTTOM_GAP_PX = 16;
const MIN_FORM_HEIGHT_PX = 240;
const STOP_NOTICE = "Stopped waiting. The server may still finish, and nothing new is shown.";
const FORM_ALERT_SELECTOR = '[data-form-actions] [role="alert"]';

export function ExplainerPageShell({
  title,
  description,
  headerAction,
  form,
  history,
  result,
  busy = false,
  busyLabel,
  hasResult = false,
  backLabel = "New query",
  resultLabel = "View last result",
  onStop,
  showResultKey = 0,
}: ExplainerPageShellProps) {
  const sessions = useSessions();
  const gridRef = useRef<HTMLDivElement>(null);
  const descriptionRef = useRef<HTMLParagraphElement>(null);
  const [clamped, setClamped] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const stopNoticeRef = useRef<HTMLParagraphElement>(null);
  // Phones keep the form page during a run, so the notices exist in two places: above the form
  // (form page) and in the result column. Each one takes focus only when it is the one shown.
  const stopNoticeFormRef = useRef<HTMLParagraphElement>(null);
  const formBusyRef = useRef<HTMLDivElement>(null);
  const resultBusyRef = useRef<HTMLDivElement>(null);
  const wasBusy = useRef(false);
  const focusedRun = useRef(false);
  const [formMaxHeight, setFormMaxHeight] = useState<number | undefined>(undefined);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [phase, setPhase] = useState<Phase>("form");
  const [stopNotice, setStopNotice] = useState(false);
  const [shownKey, setShownKey] = useState(showResultKey);
  if (showResultKey !== shownKey) {
    setShownKey(showResultKey);
    setPhase("result");
  }
  const onResultPage = phase === "result";

  useEffect(() => {
    if (!showResultKey || !window.matchMedia(NARROW_QUERY).matches) return;
    resultRef.current?.scrollIntoView({ block: "start" });
    resultRef.current?.focus({ preventScroll: true });
  }, [showResultKey]);

  // Phones: offer "Read more" only when the two-line clamp really hides text. While open, the
  // last answer is kept, so "Show less" stays.
  useEffect(() => {
    const el = descriptionRef.current;
    if (!el || aboutOpen || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => setClamped(el.scrollHeight > el.clientHeight + 1));
    observer.observe(el);
    return () => observer.disconnect();
  }, [aboutOpen, description]);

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

  // Desktop: the submit bar is sticky, so a focused field can sit under it. Publish the bar's
  // height (plus a gap) as --form-bar-clearance; the fields use it as their scroll margin.
  useEffect(() => {
    const formEl = formRef.current;
    if (!formEl || typeof ResizeObserver === "undefined") return;
    const desktop = window.matchMedia(DESKTOP_QUERY);
    const observer = new ResizeObserver(() => apply());
    const observedBars = new Set<Element>();

    function apply() {
      const bar = formEl?.querySelector<HTMLElement>("[data-form-actions]");
      if (bar && !observedBars.has(bar)) {
        observedBars.add(bar);
        observer.observe(bar);
      }
      if (!desktop.matches || !bar) {
        formEl?.style.removeProperty("--form-bar-clearance");
        return;
      }
      const height = Math.ceil(bar.getBoundingClientRect().height) + BOTTOM_GAP_PX;
      formEl?.style.setProperty("--form-bar-clearance", `${height}px`);
    }

    observer.observe(formEl);
    apply();
    desktop.addEventListener("change", apply);
    return () => {
      observer.disconnect();
      desktop.removeEventListener("change", apply);
      formEl.style.removeProperty("--form-bar-clearance");
    };
  }, []);

  // Phones: a run starts on the form page, with its progress box above the inputs. When it ends: if
  // it failed, stay on the form so the error sits beside the Generate button (scrolled into view). If
  // it succeeded and there is a result, show the result. Otherwise show the form. A stopped run keeps
  // the previous result.
  useEffect(() => {
    const started = busy && !wasBusy.current;
    const finished = !busy && wasBusy.current;
    wasBusy.current = busy;
    if (started) setStopNotice(false);
    if (!window.matchMedia(NARROW_QUERY).matches) return;

    if (started) {
      // Stay on the form page: the inputs stay on screen while the run works. Focus the progress box.
      const shown = [formBusyRef.current, resultBusyRef.current].find((el) => el && el.offsetParent !== null);
      shown?.focus({ preventScroll: true });
    } else if (finished) {
      const failed = !!formRef.current?.querySelector(FORM_ALERT_SELECTOR);
      setPhase(hasResult && !failed ? "result" : "form");
      if (failed) {
        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.setTimeout(() => {
          formRef.current
            ?.querySelector<HTMLElement>(FORM_ALERT_SELECTOR)
            ?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
        }, 60);
      }
    }
  }, [busy, hasResult]);

  // After "Stop waiting", move focus to the notice: the Stop button unmounts when the run ends.
  useEffect(() => {
    if (!stopNotice || busy) return;
    const shown = [stopNoticeFormRef.current, stopNoticeRef.current].find((el) => el && el.offsetParent !== null);
    shown?.focus();
  }, [stopNotice, busy]);

  /** Narrow screens: switch page and show its start, not the old scroll position. */
  function goTo(next: Phase) {
    setPhase(next);
    window.requestAnimationFrame(() => gridRef.current?.scrollIntoView({ block: "start" }));
  }

  function stopWaiting() {
    setStopNotice(true);
    onStop?.();
  }

  // Phones: the Generate button leaves the screen when a run starts, so move focus to the result
  // page. Otherwise keyboard and screen-reader focus is lost to the body.
  useEffect(() => {
    if (!busy) {
      focusedRun.current = false;
      return;
    }
    if (phase !== "result" || focusedRun.current || !window.matchMedia(NARROW_QUERY).matches) return;
    focusedRun.current = true;
    // Scroll here, not when the run starts: until this render the result page was not displayed.
    resultRef.current?.scrollIntoView({ block: "start" });
    resultRef.current?.focus({ preventScroll: true });
  }, [busy, phase]);

  // Validation errors live inside the form: go back to it so they are seen.
  function revealInvalidFields() {
    window.setTimeout(() => {
      const invalid = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
      if (!invalid) return;
      setPhase("form");
      window.setTimeout(() => invalid.focus({ preventScroll: false }), 60);
    }, 250);
  }

  /** Progress box shown while a run works. `className` picks the column it sits in. */
  function busyNotice(className: string, target: RefObject<HTMLDivElement | null>) {
    if (!busy || !(busyLabel || onStop)) return null;
    return (
      <div
        ref={target}
        tabIndex={-1}
        role="status"
        aria-live="polite"
        className={cn("flex flex-wrap items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm font-medium outline-none", className)}
      >
        <Loader2 className="h-4 w-4 shrink-0 motion-safe:animate-spin text-primary" />
        <span className="min-w-0 flex-1">{busyLabel ?? "Working…"}</span>
        {onStop && (
          <Button type="button" variant="outline" size="sm" className="min-h-11 md:min-h-8" onClick={stopWaiting}>
            Stop waiting
          </Button>
        )}
      </div>
    );
  }

  function stopNoticeBox(className: string, target: RefObject<HTMLParagraphElement | null>) {
    return (
      <p
        ref={target}
        role="status"
        tabIndex={-1}
        className={cn("rounded-lg border border-border bg-muted/50 p-3 text-sm text-muted-foreground outline-none", className)}
      >
        {STOP_NOTICE}
      </p>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-4 lg:space-y-6">
      <header className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 space-y-1">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{title}</h1>
          <p
            ref={descriptionRef}
            className={cn(
              "max-w-2xl text-sm text-muted-foreground",
              !aboutOpen && "line-clamp-2 sm:line-clamp-none",
              onResultPage && "max-sm:hidden"
            )}
          >
            {description}
          </p>
          {(clamped || aboutOpen) && !onResultPage && (
            <button
              type="button"
              className="min-h-11 text-xs font-medium text-primary underline-offset-2 hover:underline sm:hidden"
              aria-expanded={aboutOpen}
              onClick={() => setAboutOpen((open) => !open)}
            >
              {aboutOpen ? "Show less" : "Read more"}
            </button>
          )}
        </div>
        {/* Empty (and hidden) when the action only portals into the navbar. */}
        <div className="flex flex-wrap items-center gap-2 empty:hidden lg:shrink-0 lg:justify-end">
          {headerAction}
        </div>
      </header>

      {/* Always mounted (not inside a phone-hidden column) so the announcement is heard. */}
      <p role="status" className="sr-only">
        {!busy && hasResult ? "Result ready" : ""}
      </p>

      {sessions?.offline && (
        <p role="status" className="rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs sm:text-sm">
          Can&apos;t reach the server, so this work is saved on this device only.
        </p>
      )}

      <div ref={gridRef} className="grid max-lg:scroll-mt-[var(--sticky-top,var(--navbar-height,4rem))] gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
        <div
          ref={formRef}
          data-phase={phase}
          style={{ maxHeight: formMaxHeight }}
          onSubmitCapture={revealInvalidFields}
          className={cn(
            "min-w-0 space-y-4 lg:sticky lg:top-[var(--sticky-top,calc(var(--navbar-height,4rem)_+_1.5rem))] lg:self-start lg:overflow-y-auto lg:pr-1",
            onResultPage && "max-lg:hidden"
          )}
        >
          {busyNotice("lg:hidden", formBusyRef)}
          {stopNotice && !busy && stopNoticeBox("lg:hidden", stopNoticeFormRef)}
          {hasResult && !onResultPage && (
            <Button
              type="button"
              variant="outline"
              className="h-11 w-full gap-2 sm:h-11 md:h-8 lg:hidden"
              onClick={() => goTo("result")}
            >
              {resultLabel}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Button>
          )}
          {form}
          {history}
        </div>

        <div
          ref={resultRef}
          data-phase={phase}
          tabIndex={-1}
          className={cn(
            "min-w-0 scroll-mt-(--sticky-top) space-y-4 outline-none max-lg:scroll-mt-[var(--sticky-top,var(--navbar-height,4rem))]",
            !onResultPage && "max-lg:hidden"
          )}
        >
          <Button type="button" variant="ghost" className="h-11 gap-2 px-2 sm:h-11 md:hidden" onClick={() => goTo("form")} disabled={busy}>
            <ArrowLeft className="h-4 w-4" aria-hidden />
            {backLabel}
          </Button>
          {busyNotice("", resultBusyRef)}
          {stopNotice && !busy && stopNoticeBox("", stopNoticeRef)}
          {result}
          <Button
            type="button"
            variant="outline"
            className="h-11 w-full gap-2 sm:h-11 md:h-8 lg:hidden"
            onClick={() => goTo("form")}
            disabled={busy}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            {backLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
