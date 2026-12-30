/**
 * The payoff of a commit: what you forecast beside what happened. Tick each effect you saw coming.
 * The ticks are the user's own judgement and stay with the session.
 */
"use client";

import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { causedByScene, effectsOf } from "../../lib/forecast";
import type { ForesightSession } from "../../types";

interface RealityCheckProps {
  session: ForesightSession;
  onMarkSeen: (index: number | null) => void;
  /** True while the report is being written, so a tick is not overwritten by it. */
  disabled: boolean;
}

export function RealityCheck({ session, onMarkSeen, disabled }: RealityCheckProps) {
  const { consequences, lastForecast, seen } = session;
  if (!consequences) return null;
  const effects = effectsOf(consequences);
  const marks = seen?.[causedByScene(session)];
  const later = consequences.immediate_effects.length;

  return (
    <Card className="border-primary/40">
      <CardContent className="space-y-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <h2 className="text-base font-semibold">What your decision caused</h2>
          <p role="status" className="text-sm text-muted-foreground">
            {marks ? `You saw ${marks.marked.length} of ${marks.total} coming` : "Tick what you saw coming"}
          </p>
        </div>

        <div className={cn("grid gap-3", lastForecast && "md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]")}>
          {lastForecast && (
            <div className="rounded-lg border border-dashed border-border p-3">
              <h3 className="text-xs font-semibold text-muted-foreground">You forecast</h3>
              <p className="mt-1 whitespace-pre-wrap break-words text-sm">{lastForecast}</p>
            </div>
          )}
          <div className="space-y-1.5">
            <ul className="space-y-1.5">
              {effects.map((effect, index) => {
                const ticked = marks?.marked.includes(index) ?? false;
                return (
                  <li key={index}>
                    <button
                      type="button"
                      aria-pressed={ticked}
                      disabled={disabled}
                      onClick={() => onMarkSeen(index)}
                      className={cn(
                        "flex min-h-11 w-full items-start gap-3 rounded-lg border p-3 text-left text-sm outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none",
                        ticked ? "border-primary bg-primary/10" : "border-border hover:bg-muted/50",
                      )}
                    >
                      <span
                        aria-hidden
                        className={cn(
                          "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded border",
                          ticked ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground",
                        )}
                      >
                        {ticked && <Check className="size-3.5" />}
                      </span>
                      <span className="min-w-0 break-words">
                        <span className="mr-1.5 font-semibold">{index < later ? "Right away:" : "Later:"}</span>
                        {effect}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={disabled}
              aria-pressed={marks !== undefined && marks.marked.length === 0}
              className="h-11 sm:h-11 lg:h-8"
              onClick={() => onMarkSeen(null)}
            >
              I saw none of these
            </Button>
          </div>
        </div>

        <dl className="grid gap-3 border-t border-border pt-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="font-semibold">What you could not see</dt>
            <dd className="break-words">{consequences.hidden_reveal}</dd>
          </div>
          <div>
            <dt className="font-semibold">New complication</dt>
            <dd className="break-words">{consequences.new_complication}</dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  );
}
