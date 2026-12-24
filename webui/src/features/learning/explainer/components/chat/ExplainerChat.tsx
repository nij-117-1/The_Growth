// src/features/learning/explainer/components/chat/ExplainerChat.tsx
/**
 * Conversation layout for an Explainer tool: the thread of questions and answers, then the
 * composer (the tool's form) under it. An empty conversation shows only the composer, so the first
 * thing on screen is the thing to do.
 */
"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { ExplainerPending, ExplainerTurn } from "../../hooks/useExplainerThread";

const CONFIRM_WINDOW_MS = 4000;
const STOP_NOTICE = "Stopped waiting. The server may still finish, and nothing new is shown.";

interface ExplainerChatProps {
  title: string;
  description: string;
  /** Rendered in the header, e.g. the draft status. */
  headerAction?: ReactNode;
  turns: ExplainerTurn[];
  pending: ExplainerPending | null;
  /** True after "Stop waiting" on the latest run. */
  stopped: boolean;
  busyLabel: string;
  onStop: () => void;
  onClear: () => void;
  /** One-tap starting points, shown above the form while the conversation is empty. */
  examples?: { label: string; onPick: () => void }[];
  /** A failed follow-up, shown in the thread with a retry. */
  askError?: string | null;
  onRetry?: () => void;
  /** The tool's form, shown in its own box under the thread. */
  composer: ReactNode;
}

export function ExplainerChat({
  title,
  description,
  headerAction,
  turns,
  pending,
  stopped,
  busyLabel,
  onStop,
  onClear,
  examples,
  askError,
  onRetry,
  composer,
}: ExplainerChatProps) {
  const pendingRef = useRef<HTMLDivElement>(null);
  const lastTurnRef = useRef<HTMLElement>(null);
  const wasPending = useRef(false);
  const [confirmingClear, setConfirmingClear] = useState(false);
  const isPending = pending !== null;

  // Follow a run: show the question when it starts, then the top of the new answer. A failed or
  // stopped run adds no answer, so the page stays where the message is. Opening a saved
  // conversation does not scroll. (The last id is used: the count stops growing at the limit.)
  const lastId = turns.at(-1)?.id;
  const idAtStart = useRef(lastId);
  useEffect(() => {
    if (isPending && !wasPending.current) {
      idAtStart.current = lastId;
      pendingRef.current?.scrollIntoView({ block: "nearest" });
    }
    if (!isPending && wasPending.current && lastId !== idAtStart.current) {
      lastTurnRef.current?.scrollIntoView({ block: "start" });
    }
    wasPending.current = isPending;
  }, [isPending, lastId]);

  // Clearing needs a second tap within a few seconds, like the other destructive actions here.
  useEffect(() => {
    if (!confirmingClear) return;
    const timer = setTimeout(() => setConfirmingClear(false), CONFIRM_WINDOW_MS);
    return () => clearTimeout(timer);
  }, [confirmingClear]);

  function handleClear() {
    if (!confirmingClear) {
      setConfirmingClear(true);
      return;
    }
    setConfirmingClear(false);
    onClear();
  }

  const empty = turns.length === 0 && !pending;

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h2 className="text-xl font-bold tracking-tight sm:text-2xl">{title}</h2>
          <p className={cn("max-w-2xl text-sm text-muted-foreground", turns.length > 0 && "max-md:hidden")}>{description}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 empty:hidden sm:shrink-0 sm:justify-end">{headerAction}</div>
      </header>

      {/* Short announcement instead of reading every answer aloud. */}
      <p role="status" className="sr-only">
        {!pending && turns.length > 0 ? "Answer ready" : ""}
      </p>

      {(!empty || stopped || askError) && (
        <section aria-label={`${title} conversation`} className="space-y-6">
          {turns.length > 0 && (
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground">
                {turns.length} {turns.length === 1 ? "exchange" : "exchanges"}
              </p>
              <Button
                type="button"
                variant={confirmingClear ? "destructive" : "ghost"}
                size="sm"
                className="min-h-11 md:min-h-8"
                onClick={handleClear}
                disabled={pending !== null}
              >
                <Trash2 aria-hidden />
                {confirmingClear ? "Tap again to clear" : "Clear conversation"}
              </Button>
            </div>
          )}

          {turns.map((turn, index) => (
            <article
              key={turn.id}
              ref={index === turns.length - 1 ? lastTurnRef : undefined}
              className="scroll-mt-(--sticky-top) space-y-3"
            >
              <QuestionBubble prompt={turn.prompt} details={turn.details} />
              <div className="w-full min-w-0">{turn.answer}</div>
            </article>
          ))}

          {pending && (
            <div ref={pendingRef} className="space-y-3">
              <QuestionBubble prompt={pending.prompt} details={pending.details} />
              <div role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden />
                {busyLabel}
                <Button type="button" variant="ghost" size="sm" onClick={onStop} className="min-h-11">
                  Stop waiting
                </Button>
              </div>
            </div>
          )}

          {stopped && !pending && (
            <p role="status" className="rounded-md bg-muted p-3 text-sm text-muted-foreground">
              {STOP_NOTICE}
            </p>
          )}

          {askError && !pending && (
            <div role="alert" className="flex flex-wrap items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
              <span className="min-w-0 flex-1">{askError}</span>
              <Button type="button" variant="outline" size="sm" className="min-h-11 md:min-h-8" onClick={onRetry}>
                Try again
              </Button>
            </div>
          )}
        </section>
      )}

      {/* The Card clips overflow, which keeps the submit button in place here: in this short form a
          stuck button would cover the first field. */}
      <Card>
        <CardContent className="space-y-4 pt-6 max-md:pt-2">
          {turns.length > 0 && (
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Ask something new</p>
          )}
          {empty && examples && (
            <div className="flex flex-wrap items-center gap-2 max-md:-mx-1 max-md:flex-nowrap max-md:overflow-x-auto max-md:p-1">
              <span className="text-sm text-muted-foreground">Try:</span>
              {examples.map((example) => (
                <Button
                  key={example.label}
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-auto min-h-11 whitespace-normal text-left max-md:shrink-0 max-md:whitespace-nowrap md:min-h-8"
                  onClick={example.onPick}
                >
                  {example.label}
                </Button>
              ))}
            </div>
          )}
          {composer}
        </CardContent>
      </Card>
    </div>
  );
}

function QuestionBubble({ prompt, details }: { prompt: string; details: string }) {
  return (
    <div className="flex justify-end">
      <div className={cn("max-w-[88%] rounded-2xl bg-primary px-4 py-2.5 text-sm text-primary-foreground")}>
        <p className="whitespace-pre-wrap break-words font-medium">{prompt}</p>
        {details && <p className="mt-0.5 text-xs opacity-80">{details}</p>}
      </div>
    </div>
  );
}
