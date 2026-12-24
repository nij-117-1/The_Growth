// src/features/learning/memory-questions/components/QuizStates.tsx
/**
 * Quiz panels shown when there is no question to ask: caught up (nothing due), early
 * practice finished, and the session summary. Presentation only; state lives in QuizPage.
 */
import Link from "next/link";
import { Check, Clock, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { QuizSessionCounts } from "../lib/quiz-session";

function formatWhen(iso: string): string {
  return new Date(iso).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

export function CaughtUpPanel({ nextDueAt, disabled, onPractise }: { nextDueAt: string; disabled: boolean; onPractise: () => void }) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
        <Check className="h-8 w-8 text-primary" aria-hidden />
        <p className="text-base font-semibold">You&apos;re caught up</p>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Clock className="h-4 w-4" aria-hidden />
          Next review: <time dateTime={nextDueAt}>{formatWhen(nextDueAt)}</time>
        </p>
        <div className="flex w-full flex-col gap-2 pt-2 sm:w-auto sm:flex-row">
          <Button type="button" className="h-11 sm:h-11 md:h-9" disabled={disabled} onClick={onPractise}>
            Practise early
          </Button>
          <Button asChild variant="outline" className="h-11 sm:h-11 md:h-9">
            <Link href="/learning/memory-questions">Question Bank</Link>
          </Button>
        </div>
        <p className="max-w-sm text-xs text-muted-foreground">
          Early practice uses questions that are not due yet. A correct answer does not move their next review.
        </p>
      </CardContent>
    </Card>
  );
}

export function EarlyDonePanel({ disabled, onBack }: { disabled: boolean; onBack: () => void }) {
  return (
    <Card className="border-dashed">
      <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
        <Check className="h-8 w-8 text-primary" aria-hidden />
        <p className="text-base font-semibold">No more questions to practise early</p>
        <p className="max-w-sm text-sm text-muted-foreground">
          Every question that is not due yet has been shown in this practice run.
        </p>
        <Button type="button" className="h-11 sm:h-11 md:h-9" disabled={disabled} onClick={onBack}>
          Back to due questions
        </Button>
      </CardContent>
    </Card>
  );
}

function Count({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-lg border bg-muted/30 p-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-xl font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

/** Knew, missed and skipped for this tab's session. Hidden until something has happened. */
export function SessionSummary({ counts, disabled, onReset }: { counts: QuizSessionCounts; disabled: boolean; onReset: () => void }) {
  const total = counts.knew + counts.missed + counts.skipped;
  if (total === 0) return null;
  const answered = counts.knew + counts.missed;
  const rate = answered > 0 ? Math.round((counts.knew / answered) * 100) : null;
  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold">This session</h2>
          {rate !== null && (
            <p className="text-sm text-muted-foreground">
              Recalled {rate}% of {answered} answered
            </p>
          )}
        </div>
        <dl className="grid grid-cols-3 gap-2">
          <Count label="Knew" value={counts.knew} />
          <Count label="Missed" value={counts.missed} />
          <Count label="Skipped" value={counts.skipped} />
        </dl>
        <Button type="button" variant="ghost" className="h-11 gap-2 sm:h-11 md:h-9" disabled={disabled} onClick={onReset}>
          <RotateCcw className="h-4 w-4" aria-hidden />
          Start a new session
        </Button>
      </CardContent>
    </Card>
  );
}
