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
 *
 * `layout="workspace"` is the standard for apps where the work matters more than the introduction:
 * - the page takes exactly the screen space left under the navbar (measured, so alerts and the phone
 *   keyboard are allowed for), with a title bar on top and the description behind an info button;
 * - before there is a result, the form is one centred column;
 * - a session switcher in that bar (wrap the page in <ToolSessions> without `picker`, so it opens
 *   straight on the last used session instead of a session list), with the draft controls beside it;
 * - with sessions, the form is only the start: once there is a result it goes, the result fills the
 *   screen under the bar, and "New <label>" in the bar starts a fresh session with an empty form.
 *   A chat result takes `h-full` and keeps its input as a footer; other results scroll.
 */
"use client";

import { useEffect, useId, useRef, useState, type ReactNode, type RefObject } from "react";
import { ArrowLeft, ArrowRight, Info, Loader2, Plus } from "lucide-react";
import { useSessions } from "@/features/sessions/components/tool-sessions";
import { SessionBar } from "@/features/sessions/components/session-bar";
import { DraftPlacement } from "./DraftStatus";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ExplainerPageShellProps {
  title: string;
  description: string;
  /** Classic layout: leaves out the title and description, for a page shown under a hub header. */
  hideHeading?: boolean;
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
  /** "workspace": slim title bar with sessions, and a form that is shown only at the start. */
  layout?: "classic" | "workspace";
  /**
   * Slim title bar under the navbar (title, info toggle, header controls, session selector), with the
   * classic two columns below: the form on the left, the result on the right.
   */
  titleBar?: boolean;
}

type Phase = "form" | "result";

const NARROW_QUERY = "(max-width: 1023.98px)";
const DESKTOP_QUERY = "(min-width: 1024px)";
const BOTTOM_GAP_PX = 16;
const MIN_FORM_HEIGHT_PX = 240;
const MIN_SCREEN_HEIGHT_PX = 320;
const STOP_NOTICE = "Stopped waiting. The server may still finish, and nothing new is shown.";
const FORM_ALERT_SELECTOR = '[data-form-actions] [role="alert"]';

export function ExplainerPageShell({
  title,
  description,
  hideHeading = false,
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
  layout = "classic",
  titleBar = false,
}: ExplainerPageShellProps) {
  const sessions = useSessions();
  const workspace = layout === "workspace";
  // The title bar is used with the classic columns, so only the header changes.
  const showBar = workspace || titleBar;
  const descriptionId = useId();
  const [infoOpen, setInfoOpen] = useState(false);
  // Without sessions there is no "New" to bring the form back, so it then stays beside the result.
  const focused = workspace && hasResult && sessions !== null;
  const atStart = workspace && !hasResult;
  const screenRef = useRef<HTMLDivElement>(null);
  const [screenHeight, setScreenHeight] = useState<number>();

  // The height left under whatever sits above the page. `visualViewport` shrinks with the phone
  // keyboard, so a chat's input stays in sight; `scale` cancels out pinch zoom.
  useEffect(() => {
    const node = screenRef.current;
    if (!workspace || !node || typeof ResizeObserver === "undefined") return;
    const viewport = window.visualViewport;
    const measure = () => {
      const visible = viewport ? viewport.height * viewport.scale : window.innerHeight;
      const top = node.getBoundingClientRect().top + window.scrollY;
      setScreenHeight(Math.max(MIN_SCREEN_HEIGHT_PX, Math.floor(visible - top)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    // An alert above the page grows the wrapper around <main>; dismissing it grows <main> again.
    const main = node.closest("main");
    if (main) observer.observe(main);
    observer.observe(main?.parentElement ?? document.body);
    window.addEventListener("resize", measure);
    viewport?.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
      viewport?.removeEventListener("resize", measure);
    };
  }, [workspace]);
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
  // A cleared workspace goes back to the form, also on phones.
  const onResultPage = phase === "result" && (!workspace || hasResult);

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

  const classicHeader = hideHeading ? (
    <div className="flex justify-end empty:hidden">{headerAction}</div>
  ) : (
    <header className="flex flex-col gap-3 border-border lg:flex-row lg:items-start lg:justify-between lg:border-b lg:pb-4">
      <div className="min-w-0 space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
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
  );

  // Full width and pulled up over the page padding, so it sits directly under the navbar.
  const workspaceHeader = (
    <header
      className="-mx-4 shrink-0 border-b border-border bg-muted/30 px-4 py-2 sm:-mx-6 sm:px-6 md:-mx-8 md:px-8 lg:-mx-12 lg:px-12"
    >
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {/* hideHeading: a frame above the page already has the title and the info button. */}
        {!hideHeading && (
          <>
            {/* Phones: the navbar already names the page, and the session name needs the room. */}
            <h1 className="min-w-0 truncate text-lg font-bold tracking-tight max-sm:sr-only">{title}</h1>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-11 lg:size-9"
              aria-label={`About ${title}`}
              aria-expanded={infoOpen}
              aria-controls={descriptionId}
              onClick={() => setInfoOpen((open) => !open)}
            >
              <Info className="size-4" aria-hidden />
            </Button>
          </>
        )}
        <div className="flex min-w-0 flex-1 basis-32 items-center justify-end gap-2">
          <DraftPlacement value={{ inline: true, focused }}>{headerAction}</DraftPlacement>
          <SessionBar inline />
          {focused && (
            <Button
              type="button"
              className="h-11 shrink-0 gap-1.5 max-sm:w-11 max-sm:px-0 lg:h-9"
              disabled={sessions.busy || busy}
              aria-label={`New ${sessions.label}`}
              onClick={() => sessions.create()}
            >
              <Plus className="size-4" aria-hidden />
              <span className="max-sm:hidden">New {sessions.label}</span>
            </Button>
          )}
        </div>
      </div>
      <p id={descriptionId} hidden={!infoOpen} className="max-w-3xl pb-1 text-sm text-muted-foreground">
        {description}
      </p>
    </header>
  );

  return (
    <div
      ref={screenRef}
      style={{ height: screenHeight }}
      className={cn(
        "w-full",
        titleBar && !workspace && "-mt-6 sm:-mt-8",
        workspace
          ? // Takes back the page padding; the CSS height is used until the space has been measured.
            "-mt-6 -mb-[max(1.5rem,env(safe-area-inset-bottom))] flex h-[calc(100dvh-var(--navbar-height,4rem)-1px)] flex-col sm:-mt-8 sm:-mb-8"
          : "space-y-4 lg:space-y-6"
      )}
    >
      {showBar && workspaceHeader}
      <div
        className={cn(
          workspace ? "-mx-4 min-h-0 flex-1 sm:-mx-6 md:-mx-8 lg:-mx-12" : "mx-auto w-full max-w-7xl space-y-4 lg:space-y-6",
          focused && "flex flex-col",
          workspace && !focused && "space-y-4 overflow-y-auto px-4 py-4 sm:px-6 sm:py-6 md:px-8 lg:px-12 [@media(max-height:760px)]:py-2"
        )}
      >
        {!showBar && classicHeader}

        {/* Always mounted (not inside a phone-hidden column) so the announcement is heard. */}
        <p role="status" className="sr-only">
          {!busy && hasResult ? "Result ready" : ""}
        </p>

        {sessions?.offline && (
          <p role="status" className={cn("rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs sm:text-sm", focused && "mx-4 mt-2")}>
            Can&apos;t reach the server, so this work is saved on this device only.
          </p>
        )}

        <div
          ref={gridRef}
          className={cn(
            focused
              ? "flex min-h-0 flex-1 flex-col"
              : atStart
                ? "mx-auto w-full max-w-2xl"
                : "grid gap-6 max-lg:scroll-mt-[var(--sticky-top,var(--navbar-height,4rem))] lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]"
          )}
        >
          <div
            ref={formRef}
            data-phase={phase}
            style={{ maxHeight: workspace ? undefined : formMaxHeight }}
            onSubmitCapture={revealInvalidFields}
            className={cn(
              "min-w-0 space-y-4 lg:sticky lg:top-[var(--sticky-top,calc(var(--navbar-height,4rem)_+_1.5rem))] lg:self-start lg:overflow-y-auto lg:pr-1",
              onResultPage && "max-lg:hidden",
              workspace && "lg:top-0",
              atStart &&
                "rounded-2xl border border-border bg-card p-3 sm:p-6 lg:static lg:overflow-visible lg:pr-6 [@media(max-height:760px)]:p-3 [@media(max-height:760px)]:[&_form]:space-y-3 [@media(max-height:760px)]:[&_p:has(kbd)]:hidden",
              focused && "hidden"
            )}
          >
            {busyNotice(atStart ? "" : "lg:hidden", formBusyRef)}
            {stopNotice && !busy && stopNoticeBox(atStart ? "" : "lg:hidden", stopNoticeFormRef)}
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
              focused
                ? // A chat marks itself `data-bleed` and runs edge to edge; anything else is a centred column.
                  "flex min-h-0 flex-1 flex-col space-y-0 overflow-y-auto *:not-data-bleed:mx-auto *:not-data-bleed:mt-3 *:not-data-bleed:w-full *:not-data-bleed:max-w-4xl *:not-data-bleed:px-4"
                : !onResultPage && "max-lg:hidden",
              atStart && "hidden"
            )}
          >
            <Button type="button" variant="ghost" className={cn("h-11 gap-2 px-2 sm:h-11 md:hidden", focused && "hidden")} onClick={() => goTo("form")} disabled={busy}>
              <ArrowLeft className="h-4 w-4" aria-hidden />
              {backLabel}
            </Button>
            {busyNotice("", resultBusyRef)}
            {stopNotice && !busy && stopNoticeBox("", stopNoticeRef)}
            {result}
            <Button
              type="button"
              variant="outline"
              className={cn("h-11 w-full gap-2 sm:h-11 md:h-8 lg:hidden", focused && "hidden")}
              onClick={() => goTo("form")}
              disabled={busy}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden />
              {backLabel}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
