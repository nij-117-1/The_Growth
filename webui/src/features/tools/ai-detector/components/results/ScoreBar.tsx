/** 0 to 1 "reads like AI" meter. Higher is coloured as more AI-like. */
"use client";

import { cn } from "@/lib/utils";

function barColor(value: number): string {
  if (value >= 0.7) return "bg-destructive";
  if (value >= 0.4) return "bg-amber-500";
  return "bg-success";
}

export function ScoreBar({ value, label }: { value: number; label: string }) {
  const percent = Math.round(Math.min(1, Math.max(0, value)) * 100);

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        <span className="text-lg font-bold tabular-nums">{percent}%</span>
      </div>
      <div
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
        className="h-2 w-full overflow-hidden rounded-full bg-muted"
      >
        <div className={cn("h-full rounded-full", barColor(percent / 100))} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
