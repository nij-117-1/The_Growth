// src/features/promise-land/components/DrawHat.tsx
/**
 * "Draw from the hat": picks one open goal or promise at random. The result is keyed by the
 * draw count so each draw animates in again (only when motion is allowed).
 */
"use client";

import { Dices, CircleCheck, ListPlus, SkipForward } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { KIND_LABELS } from "../lib/promises";
import type { PromiseItem } from "../types";

interface DrawHatProps {
  openCount: number;
  drawn: PromiseItem | null;
  drawCount: number;
  onDraw: () => void;
  onSkip: () => void;
  onComplete: (id: string) => void;
  onMakeTask: (item: PromiseItem) => void;
}

export function DrawHat({ openCount, drawn, drawCount, onDraw, onSkip, onComplete, onMakeTask }: DrawHatProps) {
  return (
    <section
      aria-labelledby="draw-hat-heading"
      className="space-y-4 rounded-2xl border border-border bg-card p-4 sm:p-5 @3xl:sticky @3xl:top-[calc(var(--navbar-height)+1rem)]"
    >
      <div className="space-y-1">
        <h2 id="draw-hat-heading" className="flex items-center gap-2 text-base font-semibold">
          <Dices className="size-5 text-primary" aria-hidden="true" />
          Draw from the hat
        </h2>
        <p className="hidden text-sm text-muted-foreground sm:block">
          Pick one open goal or promise at random and focus on that one.
        </p>
      </div>

      <Button variant="outline" className="min-h-11 w-full" onClick={onDraw} disabled={openCount === 0}>
        <Dices aria-hidden="true" />
        {drawn ? "Draw again" : "Draw one"}
      </Button>

      {openCount === 0 ? (
        <p className="text-sm text-muted-foreground">No open goals or promises. Add one to draw from it.</p>
      ) : drawn ? (
        <div
          key={drawCount}
          role="status"
          className="space-y-3 rounded-xl border border-primary/30 bg-primary/5 p-4 motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95"
        >
          <Badge variant={drawn.kind === "promise" ? "secondary" : "outline"}>{KIND_LABELS[drawn.kind]}</Badge>
          <p className="break-words text-base font-medium leading-snug">{drawn.text}</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="min-h-11 sm:min-h-8" onClick={() => onMakeTask(drawn)}>
              <ListPlus aria-hidden="true" />
              Make a task
            </Button>
            <Button size="sm" className="min-h-11 sm:min-h-8" onClick={() => onComplete(drawn.id)}>
              <CircleCheck aria-hidden="true" />
              Mark done
            </Button>
            {openCount > 1 && (
              <Button variant="ghost" size="sm" className="min-h-11 sm:min-h-8" onClick={onSkip}>
                <SkipForward aria-hidden="true" />
                Not this one
              </Button>
            )}
          </div>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Press “Draw one” to see which one you focus on.</p>
      )}
    </section>
  );
}
