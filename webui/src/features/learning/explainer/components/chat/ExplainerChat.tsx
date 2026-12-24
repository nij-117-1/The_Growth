// src/features/learning/explainer/components/chat/ExplainerChat.tsx
/**
 * Conversation layout for an Explainer tool: the thread of questions and answers in one box, and
 * the composer (the tool's form) in a separate box under it. Same shape as How to Be 1%, so a
 * learner moves between the two without learning a new layout.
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
  emptyTitle: string;
  emptyDescription: string;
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
  emptyTitle,
  emptyDescription,
  composer,
}: ExplainerChatProps) {
  const endRef = useRef<HTMLDivElement>(null);
  const [confirmingClear, setConfirmingClear] = useState(false);

  // Keep the newest message in view as the conversation grows.
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [turns.length, pending]);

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
          <p className="max-w-2xl text-sm text-muted-foreground">{description}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 empty:hidden sm:shrink-0 sm:justify-end">{headerAction}</div>
      </header>

      <Card className="flex min-h-[45dvh] flex-col">
        <CardContent className="flex flex-1 flex-col gap-4 pt-6">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-muted-foreground">
              {turns.length === 0 ? "Conversation" : `${turns.length} ${turns.length === 1 ? "exchange" : "exchanges"}`}
            </p>
            {turns.length > 0 && (
              <Button
                type="button"
                variant={confirmingClear ? "destructive" : "ghost"}
                size="sm"
                className="min-h-11 sm:min-h-8"
                onClick={handleClear}
                disabled={pending !== null}
              >
                <Trash2 aria-hidden />
                {confirmingClear ? "Tap again to clear" : "Clear conversation"}
              </Button>
            )}
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto" role="log" aria-label={`${title} conversation`}>
            {empty && (
              <div className="flex h-full min-h-40 flex-col items-center justify-center gap-1 text-center">
                <p className="text-sm font-medium">{emptyTitle}</p>
                <p className="max-w-sm text-sm text-muted-foreground">{emptyDescription}</p>
              </div>
            )}

            {turns.map((turn) => (
              <div key={turn.id} className="space-y-3">
                <QuestionBubble prompt={turn.prompt} details={turn.details} />
                <div className="w-full min-w-0">{turn.answer}</div>
              </div>
            ))}

            {pending && (
              <div className="space-y-3">
                <QuestionBubble prompt={pending.prompt} details={pending.details} />
                <div role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden />
                  {busyLabel}
                  <Button variant="ghost" size="sm" onClick={onStop} className="min-h-11">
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
            <div ref={endRef} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <p className="mb-4 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {turns.length === 0 ? "Ask" : "Ask a follow-up"}
          </p>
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
