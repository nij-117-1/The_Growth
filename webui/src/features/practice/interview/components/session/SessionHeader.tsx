// src/features/practice/interview/components/session/SessionHeader.tsx
/** Session status bar: question counter, countdown, average so far, and "End interview". */
"use client";

import { useEffect, useState } from "react";
import { Flag, Timer } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { TwoTapButton } from "@/features/practice/battleground/components/TwoTapButton";
import type { InterviewSessionState } from "../../types";

const CLOCK_TICK_MS = 30_000;

/**
 * Minutes left, counted from the start time so the number keeps moving between questions.
 * The saved value is used until the first tick.
 */
function useMinutesLeft(state: InterviewSessionState): number {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const timer = window.setInterval(tick, CLOCK_TICK_MS);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, []);
  const started = Date.parse(state.started_at);
  if (now === null || !Number.isFinite(started)) return Math.max(0, state.time_remaining_minutes);
  const elapsedMinutes = Math.floor((now - started) / 60_000);
  return Math.max(0, state.setup.duration_minutes - elapsedMinutes);
}

export function SessionHeader({ state, onEnd }: { state: InterviewSessionState; onEnd: () => void }) {
  const minutes = useMinutesLeft(state);
  const scores = state.session_history.map((entry) => entry.review.overall_score);
  const average = scores.length ? scores.reduce((sum, score) => sum + score, 0) / scores.length : null;

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card px-3 py-2">
      <Badge variant="secondary" className="tabular-nums">
        Question {Math.min(state.questions_asked + 1, state.setup.max_questions)} of {state.setup.max_questions}
      </Badge>
      <Badge variant="outline" className="gap-1 tabular-nums">
        <Timer className="h-3.5 w-3.5" aria-hidden />
        {minutes > 0 ? `${minutes} min left` : "Time is up: last question"}
      </Badge>
      {average !== null ? (
        <Badge variant="outline" className="tabular-nums">
          Average {average.toFixed(1)}/10
        </Badge>
      ) : null}
      <TwoTapButton
        label="End interview"
        armedLabel={scores.length ? "Tap again to end and see your report" : "Tap again to close: nothing answered yet"}
        icon={<Flag className="h-3.5 w-3.5" aria-hidden />}
        variant="ghost"
        onConfirm={onEnd}
        className="ml-auto h-11 sm:h-11 w-auto max-w-full shrink gap-1.5 whitespace-normal lg:h-8"
      />
    </div>
  );
}
