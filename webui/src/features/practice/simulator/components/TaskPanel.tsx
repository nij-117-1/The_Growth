"use client";

/** The current task, progress, the latest feedback, and the hint, next-task, and delete actions. */
import { Lightbulb, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TwoTapButton } from "@/features/practice/battleground/components/TwoTapButton";
import type { SimRun } from "../types";

interface TaskPanelProps {
  run: SimRun;
  busy: boolean;
  hint: string | null;
  onHint: () => void;
  onNextTask: () => void;
  onDelete: () => void;
}

export function TaskPanel({ run, busy, hint, onHint, onNextTask, onDelete }: TaskPanelProps) {
  return (
    <aside aria-label="Current task" className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4">
      <div className="space-y-1">
        <p className="text-xs text-muted-foreground">
          Task {run.pastTasks.length} · {run.tasksPassed} passed · {run.hintsUsed} hints
        </p>
        <h2 className="text-lg font-semibold">{run.task.title}</h2>
        <p className="text-sm text-muted-foreground">{run.task.goal}</p>
      </div>

      {run.feedback ? (
        <div className="rounded-md bg-muted/50 p-3 text-sm" role="status">
          <p className="mb-1 text-xs font-medium text-muted-foreground">Latest feedback</p>
          {run.feedback}
        </div>
      ) : null}

      {hint ? (
        <div className="rounded-md border border-border p-3 text-sm">
          <p className="mb-1 flex items-center gap-1 text-xs font-medium text-muted-foreground">
            <Lightbulb className="size-3.5" aria-hidden="true" /> Hint
          </p>
          {hint}
        </div>
      ) : null}

      {run.taskDone ? (
        <Button type="button" onClick={onNextTask} disabled={busy} className="min-h-11 sm:min-h-9">
          <ArrowRight aria-hidden="true" /> Get next task
        </Button>
      ) : (
        <Button
          type="button"
          variant="outline"
          onClick={onHint}
          disabled={busy}
          className="min-h-11 sm:min-h-9"
        >
          <Lightbulb aria-hidden="true" /> Hint
        </Button>
      )}

      <div className="mt-auto border-t border-border pt-3">
        <TwoTapButton
          label="Delete this simulation"
          armedLabel="Tap again to delete"
          onConfirm={onDelete}
          disabled={busy}
        />
      </div>
    </aside>
  );
}
