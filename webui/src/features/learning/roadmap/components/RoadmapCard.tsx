// src/features/learning/roadmap/components/RoadmapCard.tsx
/**
 * Card for a single roadmap on the list page: subject, start→target levels,
 * progress, item counts, and open/delete actions.
 */
"use client";

import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowRight, MapPinned, Trash2 } from "lucide-react";
import type { Roadmap } from "../types";
import { computeProgress, nextOpenTitle } from "../lib/progress";
import { ProgressBar } from "./ProgressBar";

interface RoadmapCardProps {
  roadmap: Roadmap;
  onDelete: (roadmap: Roadmap) => void;
}

export function RoadmapCard({ roadmap, onDelete }: RoadmapCardProps) {
  const progress = computeProgress(roadmap);
  const subtopicCount = progress.total - roadmap.main_topics.length;
  const nextTitle = nextOpenTitle(roadmap);

  return (
    <Card className="transition-all motion-safe:hover:-translate-y-0.5 hover:ring-primary/40 max-md:relative">
      <CardContent className="flex h-full flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2 max-md:absolute max-md:right-2 max-md:top-2 max-md:z-10">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary max-md:hidden">
            <MapPinned className="h-5 w-5" />
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            className="size-11 md:size-7"
            aria-label={`Delete roadmap ${roadmap.subject}`}
            onClick={() => onDelete(roadmap)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>

        <div className="space-y-1">
          <h3 className="font-semibold leading-snug max-md:break-words max-md:pr-10">{roadmap.subject}</h3>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="secondary">{roadmap.start_level}</Badge>
            <span className="text-xs text-muted-foreground">→</span>
            <Badge variant="secondary">{roadmap.target_level}</Badge>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          {roadmap.main_topics.length} main point
          {roadmap.main_topics.length === 1 ? "" : "s"} · {subtopicCount} subpoint
          {subtopicCount === 1 ? "" : "s"}
        </p>

        <div className="mt-auto space-y-2">
          <ProgressBar done={progress.done} total={progress.total} percent={progress.percent} />
          {progress.total > 0 && (
            <p className="truncate text-xs text-muted-foreground">
              {nextTitle ? (
                <>
                  <span className="font-medium text-foreground">Next:</span> {nextTitle}
                </>
              ) : (
                "All points done"
              )}
            </p>
          )}
        </div>

        <Link
          href={`/learning/roadmap/${roadmap.id}`}
          className="mt-1 inline-flex min-h-11 items-center gap-1 rounded text-sm font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring max-md:after:absolute max-md:after:inset-0 md:min-h-8"
        >
          Open roadmap
          <ArrowRight className="h-4 w-4" />
        </Link>
      </CardContent>
    </Card>
  );
}
