// src/features/learning/roadmap/components/NextUpCard.tsx
/**
 * "Up next": the first open point of a roadmap, with its milestone ("done when") and one clear action.
 * On a roadmap it offers Mark done and Go to it. On the list it names the roadmap and links to it.
 * With nothing left it says so, so the page never ends on an empty box.
 */
"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, Flag, ListChecks } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { NextOpenNode } from "../lib/progress";

interface NextUpCardProps {
  /** The first open point, or null when nothing is left. */
  next: NextOpenNode | null;
  /** Points in the roadmap at every depth. Tells "all done" apart from "no points yet". */
  total?: number;
  /** Names the roadmap, used on the list. */
  roadmapSubject?: string;
  /** Roadmap page: tick the point off. */
  onMarkDone?: () => void;
  /** Roadmap page: jump to the point in the list. */
  onShow?: () => void;
  /** List: link to the roadmap instead of acting on it here. */
  href?: string;
  className?: string;
}

export function NextUpCard({ next, total = 0, roadmapSubject, onMarkDone, onShow, href, className }: NextUpCardProps) {
  if (!next) {
    return (
      <Card className={cn("border-dashed", className)}>
        <CardContent role="status" className="space-y-1 p-4 sm:p-5">
          <p className="font-semibold">{total === 0 ? "No points yet" : "Everything here is done"}</p>
          <p className="text-sm text-muted-foreground">
            {total === 0
              ? "Add a main point below to start the path."
              : "Add a main point below to set the next goal."}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={cn("border-primary/40 bg-primary/5", className)}>
      <CardContent className="space-y-3 p-4 sm:p-5">
        <p className="flex min-w-0 items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          <ListChecks className="size-4 shrink-0 text-primary" aria-hidden />
          <span className="truncate">Up next{roadmapSubject ? ` · ${roadmapSubject}` : ""}</span>
        </p>

        <div aria-live="polite" className="min-w-0 space-y-1">
          <p className="break-words text-lg font-semibold leading-snug">{next.title}</p>
          {next.mainTitle && <p className="break-words text-sm text-muted-foreground">Part of {next.mainTitle}</p>}
          {next.milestone && (
            <p className="flex items-start gap-2 break-words text-sm">
              <Flag className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
              <span>
                <span className="font-medium">Done when:</span> {next.milestone}
              </span>
            </p>
          )}
        </div>

        {href ? (
          <Button asChild className="h-11 gap-2 sm:h-9">
            <Link href={href}>
              Open roadmap
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </Button>
        ) : (
          <div className="flex flex-wrap gap-2">
            {onMarkDone && (
              <Button type="button" className="h-11 gap-2 sm:h-9" onClick={onMarkDone}>
                <CheckCircle2 className="size-4" aria-hidden />
                Mark done
              </Button>
            )}
            {onShow && (
              <Button type="button" variant="outline" className="h-11 gap-2 sm:h-9" onClick={onShow}>
                Go to it
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
