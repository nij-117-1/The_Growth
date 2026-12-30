/** The one thing to do next on this path: the next open checkpoint, or the move to the next stage. */
"use client";

import { ArrowRight, Check, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Stage } from "../../types";
import { openCheckpoint, percentDone } from "../lib/stages";

const PANEL = "rounded-xl border-2 border-primary/40 bg-card p-4 sm:p-5";

export function NextStep({
  current,
  position,
  next,
  done,
  total,
  pending,
  onTick,
  onMove,
  onEdit,
}: {
  current: Stage | undefined;
  /** 1-based position of the current stage. */
  position: number;
  next: Stage | undefined;
  done: number;
  total: number;
  pending: boolean;
  onTick: (checkpointId: string, done: boolean) => void;
  onMove: (stageId: string) => void;
  onEdit: () => void;
}) {
  const open = openCheckpoint(current);
  const stageLabel = current ? `Stage ${position}: ${current.title}` : "No stage yet";
  const percent = percentDone(done, total);

  return (
    <section aria-labelledby="next-step" className={cn(PANEL, "space-y-4")}>
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div className="min-w-0 space-y-1">
          <h2 id="next-step" className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <span aria-hidden="true" className="size-2 rounded-full bg-primary" />
            Your next step
          </h2>
          <p className="break-words text-sm text-muted-foreground">{stageLabel}</p>
        </div>
        <div className="w-full min-w-0 space-y-1 sm:w-56">
          <div
            role="progressbar"
            aria-label="Path progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            aria-valuetext={total ? `${done} of ${total} checkpoints ticked` : "No checkpoints yet"}
            className="h-2 w-full overflow-hidden rounded-full bg-muted"
          >
            <div className="h-full rounded-full bg-primary motion-safe:transition-[width] motion-safe:duration-300" style={{ width: `${percent}%` }} />
          </div>
          <p role="status" className="text-xs font-medium text-muted-foreground">
            {total ? `${done} of ${total} checkpoints ticked` : "No checkpoints yet"}
          </p>
        </div>
      </div>

      {!current ? (
        // With no stages, the empty-state block under this card says what to do.
        null
      ) : open ? (
        <div className="space-y-3">
          <p className="break-words text-base font-medium leading-6">{open.text}</p>
          {/* A button, not a checkbox: once it is done the next checkpoint takes its place and keeps keyboard focus. */}
          <Button type="button" className="min-h-11 w-full sm:w-auto" disabled={pending} onClick={() => onTick(open.id, true)}>
            <Check aria-hidden /> Mark this done
          </Button>
        </div>
      ) : current.checkpoints.length === 0 ? (
        <div className="space-y-2">
          <p className="text-sm">This stage has no checkpoints yet. Add one so there is something to tick.</p>
          <Button type="button" variant="outline" className="min-h-11" onClick={onEdit}>
            <Pencil aria-hidden /> Edit stages
          </Button>
        </div>
      ) : next ? (
        <div className="space-y-3">
          <p role="status" className="flex items-center gap-2 text-sm font-medium">
            <Check className="size-4 shrink-0 text-primary" aria-hidden />
            Everything in this stage is ticked.
          </p>
          <Button
            type="button"
            className="h-auto min-h-11 w-full max-w-full justify-between whitespace-normal text-left sm:w-auto"
            disabled={pending}
            onClick={() => onMove(next.id)}
          >
            <span className="min-w-0 break-words">Move to: {next.title}</span>
            <ArrowRight aria-hidden />
          </Button>
        </div>
      ) : (
        <p role="status" className="flex items-center gap-2 text-sm font-medium">
          <Check className="size-4 shrink-0 text-primary" aria-hidden />
          Every checkpoint on this path is ticked. Add more stages if the path goes on.
        </p>
      )}
    </section>
  );
}
