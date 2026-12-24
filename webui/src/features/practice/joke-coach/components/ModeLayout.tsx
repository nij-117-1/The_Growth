// src/features/practice/joke-coach/components/ModeLayout.tsx
/**
 * Two-column layout for a single Joke Coach mode: form (left) + result (right),
 * with a draft status header and a plain AI notice under the form.
 * `resultFirst` puts the result above the form on phones once there is something to act on.
 */
"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { AiNotice } from "./AiNotice";

interface ModeLayoutProps {
  status: "idle" | "saving" | "saved";
  onReset: () => void;
  onClear: () => void;
  /** True while a request is running. Disables the draft controls and shows the Stop button. */
  disabled: boolean;
  /** Stops waiting for the running request. The server call itself is not aborted. */
  onCancel?: () => void;
  /** Screen-reader status line, e.g. "Joke ready." Empty string when there is nothing new. */
  announce?: string;
  /** Changes when a fresh result arrives. On phones the result is scrolled into view (it sits below the form). */
  resultVersion?: unknown;
  form: ReactNode;
  result: ReactNode;
  resultFirst?: boolean;
}

export function ModeLayout({
  status,
  onReset,
  onClear,
  disabled,
  onCancel,
  announce = "",
  resultVersion,
  form,
  result,
  resultFirst = false,
}: ModeLayoutProps) {
  const resultRef = useRef<HTMLDivElement>(null);
  const seenVersion = useRef(resultVersion);

  // Only a change scrolls, not the first render, so a restored draft does not jump the page.
  useEffect(() => {
    if (seenVersion.current === resultVersion) return;
    seenVersion.current = resultVersion;
    if (resultVersion == null || !window.matchMedia("(max-width: 1023px)").matches) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    resultRef.current?.scrollIntoView({ block: "start", behavior: reduceMotion ? "auto" : "smooth" });
  }, [resultVersion]);

  return (
    <div className="space-y-4">
      <DraftStatus status={status} onReset={onReset} onClear={onClear} disabled={disabled} />
      <p role="status" className="sr-only">
        {announce}
      </p>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3">
          {form}
          {disabled && onCancel && (
            <div className="flex flex-wrap items-center gap-3">
              <Button type="button" variant="outline" className="h-11 sm:h-11 lg:h-9" onClick={onCancel}>
                Stop waiting
              </Button>
              <p className="text-xs text-muted-foreground">The AI may still finish, but its result will not be shown.</p>
            </div>
          )}
          <AiNotice />
        </div>
        <div ref={resultRef} className={`scroll-mt-20 ${resultFirst ? "order-first lg:order-none" : ""}`}>
          {result}
        </div>
      </div>
    </div>
  );
}
