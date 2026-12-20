// src/features/practice/interview/components/session/SessionHeader.tsx
/**
 * Session status bar: question counter, countdown, performance trend and the
 * always-available "End interview" control that jumps straight to the report.
 */
"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { TwoTapButton } from "@/features/practice/battleground/components/TwoTapButton";
import { Flag, Timer, TrendingDown, TrendingUp, Minus } from "lucide-react";
import { cn } from "@/lib/utils";
import type { InterviewSessionState, PerformanceTrend } from "../../types";

const TREND_META: Record<PerformanceTrend, { label: string; icon: typeof TrendingUp; className: string }> = {
  improving: { label: "Improving", icon: TrendingUp, className: "text-success" },
  stable: { label: "Stable", icon: Minus, className: "text-sky-500" },
  declining: { label: "Declining", icon: TrendingDown, className: "text-amber-500" },
};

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

export function SessionHeader({
  state,
  isPending,
  onEnd,
}: {
  state: InterviewSessionState;
  isPending: boolean;
  onEnd: () => void;
}) {
  const trend = TREND_META[state.performance_trend];
  const TrendIcon = trend.icon;
  const minutes = useMinutesLeft(state);

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card px-3 py-2">
      <Badge variant="secondary" className="tabular-nums">
        Question {Math.min(state.questions_asked + 1, state.setup.max_questions)} of{" "}
        {state.setup.max_questions}
      </Badge>
      <Badge variant="outline" className="gap-1 tabular-nums">
        <Timer className="h-3.5 w-3.5" />
        {minutes} min left
      </Badge>
      <Badge variant="outline" className={cn("gap-1", trend.className)}>
        <TrendIcon className="h-3.5 w-3.5" />
        {trend.label}
      </Badge>
      <span className="min-w-0 basis-full break-words text-xs sm:ml-auto sm:basis-auto sm:truncate text-muted-foreground">
        {state.setup.position_role} · {state.setup.position_level}
      </span>
      <TwoTapButton
        label="End interview"
        armedLabel="Tap again to end and see your report"
        icon={<Flag className="h-3.5 w-3.5" />}
        variant="outline"
        disabled={isPending}
        onConfirm={onEnd}
        className="h-11 w-full gap-1.5 sm:h-8 sm:w-auto"
      />
    </div>
  );
}
