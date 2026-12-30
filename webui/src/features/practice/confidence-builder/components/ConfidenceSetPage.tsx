"use client";
// One saved task set: its tasks, Start on each task, Create more tasks (reuses the set's form), and delete.
// Shows the task in progress, and suggests a higher comfort level once the ratings in this area are rising.
// Ported from the RN practice/confidence-builder/[id] screen and the TaskPicker and useConfidenceSet hooks.

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Lightbulb, ListChecks, Play, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  deleteConfidenceSetAction,
  getConfidenceSetAction,
  regenerateConfidenceSetAction,
} from "../actions";
import { LoadingState } from "@/features/common/components/states";
import { useConfidenceLog } from "../hooks/useConfidenceLog";
import { focusLabelOf } from "../options";
import { trendsByFocus } from "../lib/log";
import type { ComfortLevel, ConfidenceSet, ConfidenceTask } from "../types";
import { NumberedSteps, SuccessSign } from "./ActiveRound";
import { TwoTapButton } from "./TwoTapButton";

/** The comfort level to try next, or null when the user is already at the top. */
const NEXT_COMFORT: Record<ComfortLevel, ComfortLevel | null> = { low: "medium", medium: "high", high: null };

/** Ratings count as rising after this many finished tasks in the area, with at least this average gain. */
const STEP_UP_MIN_TASKS = 3;
const STEP_UP_MIN_GAIN = 1;

export function ConfidenceSetPage({ id }: { id: string }) {
  const router = useRouter();
  const [set, setSet] = useState<ConfidenceSet | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [regenerating, setRegenerating] = useState(false);
  const log = useConfidenceLog();

  useEffect(() => {
    let active = true;
    getConfidenceSetAction(id)
      .catch(() => ({ ok: false as const, error: "Could not reach the server. Reload the page." }))
      .then((result) => {
      if (!active) return;
      if (result.ok) setSet(result.data);
      else {
        setSet(null);
        setError(result.error);
      }
    });
    return () => {
      active = false;
    };
  }, [id]);

  if (set === undefined) {
    return <LoadingState label="Loading this task set…" />;
  }

  if (set === null) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-3 rounded-xl border border-dashed p-8 text-center">
        <p className="font-medium">{error ? "This task set could not be loaded" : "This task set could not be found"}</p>
        {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
        <Link href="/communicate/confidence-builder" className={cn(buttonVariants({ variant: "outline" }), "h-11 sm:h-9")}>
          Back to task sets
        </Link>
      </div>
    );
  }

  const busy = log.active !== null || !log.loaded;

  async function startTask(task: ConfidenceTask) {
    if (!set) return;
    const ok = await log.startTask(task, set.form.focus);
    if (ok) router.push("/communicate/confidence-builder");
  }

  async function regenerate() {
    setRegenerating(true);
    setError(null);
    const result = await regenerateConfidenceSetAction(id).catch(() => null);
    setRegenerating(false);
    if (result?.ok) setSet(result.data);
    else setError(result?.error ?? "Could not reach the server. Your tasks are unchanged.");
  }

  async function remove() {
    const result = await deleteConfidenceSetAction(id).catch(() => null);
    if (!result?.ok) {
      toast.error(result?.error ?? "Could not reach the server. Nothing was deleted.");
      return;
    }
    router.push("/communicate/confidence-builder");
  }

  const coming = set.form.situation.trim();
  const hasCoachNote = set.result.coachNote.trim() !== "";
  const hasTasks = set.result.tasks.length > 0;

  // Progress in this area decides whether to suggest the next comfort level.
  const trend = log.loaded ? trendsByFocus(log.entries).find((item) => item.focus === set.form.focus) : undefined;
  const nextComfort = NEXT_COMFORT[set.form.comfort];

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <Link
        href="/communicate/confidence-builder"
        className="flex min-h-11 w-fit items-center gap-1.5 rounded-sm text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:min-h-6"
      >
        <ArrowLeft className="size-4" />
        Confidence Builder
      </Link>
      <div className="space-y-1">
        <h1 className="text-xl font-bold tracking-tight break-words sm:text-2xl">{focusLabelOf(set.form.focus)}</h1>
        <p className="text-sm text-muted-foreground">
          Small confidence tasks for one area. Start a task and rate your confidence before and after.
        </p>
        {coming !== "" ? <p className="text-sm break-words text-muted-foreground">Coming up: {coming}</p> : null}
        {hasTasks ? (
          <p className="text-sm text-muted-foreground">
            Start just one. These are AI-generated suggestions from the area, comfort level, and details you gave, so skip any that do not feel right.
          </p>
        ) : null}
      </div>

      {log.active ? (
        <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/40 p-3 text-sm">
          <span>
            Finish or drop <strong className="font-medium">{log.active.task.title}</strong> before you start another.
          </span>
          <Link href="/communicate/confidence-builder" className={cn(buttonVariants({ variant: "outline" }), "h-11 sm:h-9")}>
            Go to it
          </Link>
        </div>
      ) : null}

      {log.error ? (
        <p role="alert" className="text-sm text-destructive">
          {log.error}
        </p>
      ) : null}

      {trend && nextComfort && trend.count >= STEP_UP_MIN_TASKS && trend.averageGain >= STEP_UP_MIN_GAIN ? (
        <div className="flex flex-col gap-2 rounded-lg border border-success/40 bg-success/10 p-4 text-sm">
          <p>
            Your ratings in this area are rising: {trend.count} tasks finished, +{trend.averageGain.toFixed(1)} on
            average. Ready to aim a little higher?
          </p>
          <Link
            href={`/communicate/confidence-builder/new?focus=${encodeURIComponent(set.form.focus)}&comfort=${nextComfort}`}
            className={cn(buttonVariants({ variant: "outline" }), "h-11 w-fit sm:h-9")}
          >
            <ArrowUpRight />
            Try {nextComfort} comfort
          </Link>
        </div>
      ) : null}

      {!hasTasks ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed p-8 text-center">
          <p className="font-medium">No tasks returned</p>
          <p className="text-sm text-muted-foreground">
            Use Get different tasks below to try again. For example, under Speaking up, a task might be &quot;Ask one question in your next team meeting.&quot;
          </p>
        </div>
      ) : (
        set.result.tasks.map((task, index) => (
          <TaskCard key={`${task.title}-${index}`} task={task} disabled={busy} onStart={() => void startTask(task)} />
        ))
      )}

      {hasCoachNote ? (
        <div className="flex gap-3 rounded-lg bg-success/10 p-4 text-sm leading-6">
          <Lightbulb aria-hidden className="mt-1 size-4 shrink-0" />
          <p>
            <span className="font-medium">AI coach note: </span>
            {set.result.coachNote.trim()}
          </p>
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {regenerating ? (
        <p role="status" className="rounded-lg border bg-muted/40 p-3 text-sm">
          Writing new tasks. This can take a little while, so stay on this page.
        </p>
      ) : null}

      <div className="flex flex-col gap-2 border-t pt-4 sm:flex-row sm:justify-between">
        <TwoTapButton
          idleLabel={regenerating ? "Creating tasks…" : "Get different tasks"}
          confirmLabel="Tap again to replace these tasks"
          icon={<RefreshCw />}
          disabled={regenerating}
          className="h-11 sm:h-9"
          onConfirm={() => void regenerate()}
        />
        <TwoTapButton
          idleLabel="Delete set"
          confirmLabel={`Tap again to delete "${focusLabelOf(set.form.focus)}"`}
          icon={<Trash2 />}
          disabled={regenerating}
          className="h-11 text-destructive sm:h-9"
          onConfirm={() => void remove()}
        />
      </div>
    </div>
  );
}

function TaskCard({ task, disabled, onStart }: { task: ConfidenceTask; disabled: boolean; onStart: () => void }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{task.title}</CardTitle>
        {task.why !== "" ? <CardDescription>{task.why}</CardDescription> : null}
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        {task.steps.length > 0 || task.successSign !== "" ? (
          <details className="text-sm">
            <summary className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md font-medium focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:min-h-9">
              <ListChecks className="size-4" />
              How to do it
            </summary>
            <div className="mt-2 mb-2 flex flex-col gap-3">
              <NumberedSteps items={task.steps} />
              {task.successSign !== "" ? <SuccessSign text={task.successSign} /> : null}
            </div>
          </details>
        ) : null}
        <Button type="button" className="h-11 w-full sm:h-9 sm:w-fit" disabled={disabled} onClick={onStart} aria-label={`Start this task: ${task.title}`}>
          <Play />
          Start this task
        </Button>
      </CardContent>
    </Card>
  );
}
