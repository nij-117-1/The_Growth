"use client";
// src/features/learning/pareto-topics/components/CoverageBar.tsx
/** A bar split into one segment per topic: kept topics filled, the rest muted. Widths come from barSegments. */
import { cn } from "@/lib/utils";
import { barSegments } from "../lib/coverage";
import type { ParetoTopic } from "../types";

export function CoverageBar({ topics, className }: { topics: ParetoTopic[]; className?: string }) {
  const segments = barSegments(topics);
  if (segments.length === 0) return null;
  const keptTotal = segments.filter((segment) => segment.kept).reduce((sum, segment) => sum + segment.width, 0);
  const label = `${Math.round(keptTotal)}% of the work is in kept topics`;

  return (
    <div role="img" aria-label={label} className={cn("flex h-3 w-full gap-0.5 overflow-hidden rounded-full bg-muted", className)}>
      {segments.map((segment, index) => (
        <span
          key={`${segment.title}-${index}`}
          title={`${segment.title}: ${segment.kept ? "kept" : "not kept"}`}
          className={cn("h-full min-w-1 first:rounded-l-full last:rounded-r-full", segment.kept ? "bg-primary" : "bg-muted-foreground/35")}
          style={{ width: `${segment.width}%` }}
        />
      ))}
    </div>
  );
}
