// src/features/learning/one-percent/components/TodayCard.tsx
/**
 * The daily action, up front, with a one-tap check-in. Getting to the top is repetition, so this
 * is the first thing a returning learner sees. It counts days without streak pressure.
 */
"use client";

import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { cn } from "@/lib/utils";
import { daysInLastWeek, lastSevenDays } from "../lib/practice";

interface TodayCardProps {
  action: string;
  days: readonly string[];
  /** The learner's local date, "YYYY-MM-DD". */
  today: string;
  saving: boolean;
  error: string | null;
  onToggle: (done: boolean) => void;
}

export function TodayCard({ action, days, today, saving, error, onToggle }: TodayCardProps) {
  const done = days.includes(today);
  const week = daysInLastWeek(days, today);
  const dots = lastSevenDays(days, today);

  return (
    <Card className="border-primary/40">
      <CardContent className="space-y-3 pt-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold">Today&apos;s practice</h2>
            <p role="status" className="text-xs text-muted-foreground">
              {done ? "Done for today. " : ""}
              {week} of the last 7 days · {days.length} in total
            </p>
            <div className="mt-2 flex gap-1.5" aria-hidden>
              {dots.map(({ day, done: practised }) => (
                <span
                  key={day}
                  className={cn(
                    "size-3 rounded-full",
                    practised ? "bg-primary" : "border border-border bg-muted",
                    day === today && "ring-2 ring-ring ring-offset-1 ring-offset-card",
                  )}
                />
              ))}
            </div>
          </div>
          <Button
            variant={done ? "outline" : "default"}
            aria-pressed={done}
            disabled={saving}
            onClick={() => onToggle(!done)}
            className="min-h-11 max-md:w-full"
          >
            {saving ? <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden /> : <Check aria-hidden />}
            {done ? "Done (tap to undo)" : "I did it today"}
          </Button>
        </div>
        <div className="max-w-3xl text-sm">
          <MarkdownContent content={action} listen={false} />
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
