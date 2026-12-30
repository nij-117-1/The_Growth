/** The session's three stations (review, learn, use) with where the learner is on them. */
import { Check, Minus } from "lucide-react";
import { cn } from "@/lib/utils";
import type { StepOutcome } from "../lib/session";

export interface TrackStation {
  id: string;
  label: string;
  /** Short status: "Up next", "Now", "Done", "Skipped". */
  status: string;
  outcome: StepOutcome;
  /** What this station holds, shown before the session starts. */
  detail?: string;
}

const DOT: Record<StepOutcome, string> = {
  current: "border-2 border-primary bg-card text-primary",
  done: "bg-primary text-primary-foreground",
  skipped: "bg-muted text-muted-foreground",
  upcoming: "border border-border bg-card text-muted-foreground",
};

interface SessionTrackProps {
  stations: TrackStation[];
  label?: string;
  /** One row of short stations, for use during a session. Details are left out. */
  compact?: boolean;
}

export function SessionTrack({ stations, label = "Session steps", compact = false }: SessionTrackProps) {
  return (
    <ol aria-label={label} className={cn("grid gap-2", compact ? "grid-cols-3" : "sm:grid-cols-3")}>
      {stations.map((station, index) => {
        const current = station.outcome === "current";
        return (
          <li
            key={station.id}
            aria-current={current ? "step" : undefined}
            className={cn(
              "flex min-w-0 gap-2 rounded-lg border",
              compact ? "items-center p-2 sm:gap-3 sm:p-3" : "items-start gap-3 p-3",
              current ? "border-primary/60 bg-primary/5" : "border-border bg-card",
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                DOT[station.outcome],
              )}
            >
              {station.outcome === "done" ? <Check className="size-4" /> : station.outcome === "skipped" ? <Minus className="size-4" /> : index + 1}
            </span>
            <div className="min-w-0 space-y-0.5">
              <p className="truncate text-sm font-semibold">{station.label}</p>
              <p className="text-xs text-muted-foreground">{station.status}</p>
              {!compact && station.detail && <p className="break-words text-sm text-muted-foreground">{station.detail}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
