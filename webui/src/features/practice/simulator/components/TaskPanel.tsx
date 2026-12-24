"use client";

/** The current task, progress, the latest goal-check feedback, and the check, hint, next-task, and delete actions. */
import { ArrowRight, CircleCheck, Lightbulb } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { TwoTapButton } from "@/features/practice/battleground/components/TwoTapButton";
import { cn } from "@/lib/utils";
import type { SimRun } from "../types";

interface TaskPanelProps {
  run: SimRun;
  busy: boolean;
  hint: string | null;
  /** Layout placement only, for example putting the goal first on phones. */
  className?: string;
  onCheck: () => void;
  onHint: () => void;
  onNextTask: () => void;
  onDelete: () => void;
}

export function TaskPanel({ run, busy, hint, className, onCheck, onHint, onNextTask, onDelete }: TaskPanelProps) {
  return (
    <aside aria-label="Current task" className={cn("flex flex-col gap-4 rounded-xl border border-border bg-card p-4", className)}>
      <div className="space-y-1">
        <p className="text-xs text-muted-foreground">
          Task {run.pastTasks.length} · {run.tasksPassed} passed · {run.hintsUsed} hints · {run.goalChecks} checks
        </p>
        <h2 className="text-lg font-semibold">{run.task.title}</h2>
        <MarkdownContent content={run.task.goal} listen={false} className="text-sm text-muted-foreground" />
      </div>

      {run.taskDone ? (
        <p role="status" className="flex items-center gap-2 rounded-md bg-success/10 p-3 text-sm text-success">
          <CircleCheck className="size-4 shrink-0" aria-hidden="true" /> Goal met.
        </p>
      ) : null}

      {run.feedback ? (
        <div className="rounded-md bg-muted/50 p-3 text-sm" role="status">
          <p className="mb-1 text-xs font-medium text-muted-foreground">Latest goal check</p>
          <MarkdownContent content={run.feedback} listen={false} className="text-sm" />
        </div>
      ) : null}

      {hint ? (
        <div className="rounded-md border border-border p-3 text-sm">
          <p className="mb-1 flex items-center gap-1 text-xs font-medium text-muted-foreground">
            <Lightbulb className="size-3.5" aria-hidden="true" /> Hint
          </p>
          <MarkdownContent content={hint} listen={false} className="text-sm" />
        </div>
      ) : null}

      {run.taskDone ? (
        <Button type="button" onClick={onNextTask} disabled={busy} className="min-h-11 sm:min-h-9">
          <ArrowRight aria-hidden="true" /> Get next task
        </Button>
      ) : (
        <div className="grid gap-2">
          <Button type="button" onClick={onCheck} disabled={busy || run.transcript.length === 0} className="min-h-11 sm:min-h-9">
            <CircleCheck aria-hidden="true" /> Check goal
          </Button>
          <Button type="button" variant="outline" onClick={onHint} disabled={busy} className="min-h-11 sm:min-h-9">
            <Lightbulb aria-hidden="true" /> Hint
          </Button>
          {run.transcript.length === 0 ? (
            <p className="text-xs text-muted-foreground">Try something on the system first, then check the goal.</p>
          ) : null}
        </div>
      )}

      <div className="mt-auto border-t border-border pt-3">
        <TwoTapButton
          label="Delete this session"
          armedLabel={`Tap again to delete the ${run.simulator.name} session`}
          onConfirm={onDelete}
          disabled={busy}
        />
      </div>
    </aside>
  );
}
