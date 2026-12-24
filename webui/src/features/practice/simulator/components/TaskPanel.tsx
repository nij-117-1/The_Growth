"use client";

/** The current task, the latest goal-check feedback, and the check, hint, solution, and next-task actions. */
import { ArrowRight, BookOpen, CircleCheck, Lightbulb } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { TwoTapButton } from "@/features/practice/battleground/components/TwoTapButton";
import { cn } from "@/lib/utils";
import type { SimRun } from "../types";
import { ErrorNote } from "./ErrorNote";
import type { Pending } from "./SimulatorPage";

interface TaskPanelProps {
  run: SimRun;
  pending: Pending | null;
  hint: string | null;
  error: string | null;
  /** Layout placement only, for example putting the goal first on phones. */
  className?: string;
  onCheck: () => void;
  onHint: () => void;
  onDebrief: () => void;
  onNextTask: () => void;
}

export function TaskPanel({ run, pending, hint, error, className, onCheck, onHint, onDebrief, onNextTask }: TaskPanelProps) {
  const busy = pending !== null;
  const passed = run.taskDone && !run.revealed;
  return (
    <aside
      aria-label="Current task"
      className={cn("flex flex-col gap-3 rounded-xl border border-border bg-card p-4 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto", className)}
    >
      <div className="space-y-1">
        <p className="text-xs text-muted-foreground">
          Task {run.pastTasks.length} · <span className="capitalize">{run.difficulty}</span>
          {run.tasksPassed ? ` · ${run.tasksPassed} passed` : ""}
        </p>
        <h2 className="text-lg font-semibold">{run.task.title}</h2>
        <MarkdownContent content={run.task.goal} layout="prose" size="base" listen={false} className="prose-sm text-sm" />
      </div>

      {passed ? (
        <p role="status" className="flex items-center gap-2 rounded-md bg-success/10 p-3 text-sm font-medium text-success">
          <CircleCheck className="size-4 shrink-0" aria-hidden="true" /> Goal met.
        </p>
      ) : null}
      {run.revealed ? (
        <p role="status" className="rounded-md bg-muted p-3 text-sm">
          Solution shown. This task does not count as passed.
        </p>
      ) : null}

      {run.feedback && !run.revealed ? (
        <div className="rounded-md bg-muted/50 p-3 text-sm" role="status">
          <p className="mb-1 text-xs font-medium text-muted-foreground">
            {passed ? "Why it passed" : "Not met yet. Latest check:"}
          </p>
          <MarkdownContent content={run.feedback} layout="prose" size="base" listen={false} className="prose-sm text-sm" />
        </div>
      ) : null}

      {hint && !run.taskDone ? (
        <div className="rounded-md border border-border p-3 text-sm" role="status">
          <p className="mb-1 flex items-center gap-1 text-xs font-medium text-muted-foreground">
            <Lightbulb className="size-3.5" aria-hidden="true" /> Hint
          </p>
          <MarkdownContent content={hint} layout="prose" size="base" listen={false} className="prose-sm text-sm" />
        </div>
      ) : null}

      {error ? <ErrorNote message={error} /> : null}

      {run.taskDone ? (
        <div className="grid gap-2">
          <Button type="button" onClick={onNextTask} disabled={busy} className="min-h-11 sm:min-h-9">
            <ArrowRight aria-hidden="true" /> {pending === "next" ? "Writing the next task…" : "Next task"}
          </Button>
          {!run.debrief ? (
            <Button type="button" variant="outline" onClick={onDebrief} disabled={busy} className="min-h-11 sm:min-h-9">
              <BookOpen aria-hidden="true" /> {pending === "debrief" ? "Writing the debrief…" : "Compare with an expert"}
            </Button>
          ) : (
            <p className="text-xs text-muted-foreground">
              The debrief is below<span className="max-lg:hidden"> the session</span>.
            </p>
          )}
        </div>
      ) : (
        <div className="grid gap-2">
          <Button type="button" onClick={onCheck} disabled={busy || run.transcript.length === 0} className="min-h-11 sm:min-h-9">
            <CircleCheck aria-hidden="true" /> {pending === "check" ? "Checking your work…" : "Check goal"}
          </Button>
          {run.transcript.length === 0 ? (
            <p className="text-xs text-muted-foreground">Try something in the environment first, then check the goal.</p>
          ) : null}
          <Button type="button" variant="outline" onClick={onHint} disabled={busy} className="min-h-11 sm:min-h-9">
            <Lightbulb aria-hidden="true" /> {pending === "hint" ? "Thinking of a hint…" : "Hint"}
          </Button>
          {run.transcript.length > 0 || hint ? (
            <TwoTapButton
              label={pending === "debrief" ? "Writing the solution…" : "Stuck? Show solution"}
              armedLabel="Tap again: ends this task"
              onConfirm={onDebrief}
              disabled={busy}
              variant="ghost"
              className="h-11 sm:h-9"
            />
          ) : null}
        </div>
      )}
    </aside>
  );
}
