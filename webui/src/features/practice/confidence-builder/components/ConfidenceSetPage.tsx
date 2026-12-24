"use client";
// One saved task set: its tasks, Start on each task, Create more tasks (reuses the set's form), and delete.
// Shows the task in progress, and suggests a higher comfort level once the ratings in this area are rising.
// Ported from the RN practice/confidence-builder/[id] screen and the TaskPicker and useConfidenceSet hooks.

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Lightbulb, ListChecks, Play, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  deleteConfidenceSetAction,
  getConfidenceSetAction,
  regenerateConfidenceSetAction,
} from "../actions";
import { useConfidenceLog } from "../hooks/useConfidenceLog";
import { focusLabelOf } from "../options";
import { trendsByFocus } from "../lib/log";
import type { ComfortLevel, ConfidenceSet, ConfidenceTask } from "../types";
import { NumberedSteps } from "./ActiveRound";
import { MarkdownContent } from "@/components/ui/markdown-content";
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
    getConfidenceSetAction(id).then((result) => {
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
    return <p className="text-sm text-muted-foreground">Loading this task set…</p>;
  }

  if (set === null) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-3 rounded-xl border border-dashed p-8 text-center">
        <p className="font-medium">This task set could not be found</p>
        {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
        <Link href="/practice/confidence-builder" className={cn(buttonVariants({ variant: "outline" }), "h-11 sm:h-9")}>
          Back to task sets
        </Link>
      </div>
    );
  }

  const busy = log.active !== null || !log.loaded;

  async function startTask(task: ConfidenceTask) {
    if (!set) return;
    const ok = await log.startTask(task, set.form.focus);
    if (ok) router.push("/practice/confidence-builder");
  }

  async function regenerate() {
    setRegenerating(true);
    setError(null);
    const result = await regenerateConfidenceSetAction(id);
    setRegenerating(false);
    if (result.ok) setSet(result.data);
    else setError(result.error);
  }

  async function remove() {
    const result = await deleteConfidenceSetAction(id);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    router.push("/practice/confidence-builder");
  }

  const coming = set.form.situation.trim();
  const hasCoachNote = set.result.coachNote.trim() !== "";
  const hasTasks = set.result.tasks.length > 0;

  // Progress in this area decides whether to suggest the next comfort level.
  const trend = log.loaded ? trendsByFocus(log.entries).find((item) => item.focus === set.form.focus) : undefined;
  const nextComfort = NEXT_COMFORT[set.form.comfort];

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold">{focusLabelOf(set.form.focus)}</h1>
          {coming !== "" ? <p className="text-sm text-muted-foreground">Coming up: {coming}</p> : null}
        </div>
        <TwoTapButton
          idleLabel="Delete set"
          confirmLabel={`Tap again to delete "${focusLabelOf(set.form.focus)}"`}
          icon={<Trash2 />}
          className="h-11 text-destructive sm:h-9"
          onConfirm={() => void remove()}
        />
      </div>

      {log.active ? (
        <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/40 p-3 text-sm">
          <span>
            You have a task in progress: <strong className="font-medium">{log.active.task.title}</strong>. Finish or drop it
            before you start another.
          </span>
          <Link href="/practice/confidence-builder" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "h-11 sm:h-8")}>
            Go to it
          </Link>
        </div>
      ) : null}

      {!log.loaded ? <p className="text-sm text-muted-foreground">Loading your progress…</p> : null}

      {trend && nextComfort && trend.count >= STEP_UP_MIN_TASKS && trend.averageGain >= STEP_UP_MIN_GAIN ? (
        <div role="status" className="flex flex-col gap-2 rounded-lg border border-success/40 bg-success/10 p-4 text-sm">
          <p>
            Your ratings in this area are rising: {trend.count} tasks finished, {trend.averageGain > 0 ? "+" : ""}
            {trend.averageGain.toFixed(1)} on average. Ready to aim a little higher?
          </p>
          <Link
            href={`/practice/confidence-builder/new?focus=${encodeURIComponent(set.form.focus)}&comfort=${nextComfort}`}
            className={cn(buttonVariants({ variant: "outline", size: "sm" }), "h-11 w-fit sm:h-8")}
          >
            <ArrowUpRight />
            Try {nextComfort} comfort
          </Link>
        </div>
      ) : null}

      {hasTasks ? (
        <p className="text-xs text-muted-foreground">
          AI-generated tasks. Check them before you act on them. The text you entered was sent to an AI model.
        </p>
      ) : null}

      {!hasTasks ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed p-8 text-center">
          <p className="font-medium">No tasks returned</p>
          <p className="text-sm text-muted-foreground">Create more tasks to try again.</p>
        </div>
      ) : (
        set.result.tasks.map((task, index) => (
          <TaskCard key={`${task.title}-${index}`} task={task} disabled={busy} onStart={() => void startTask(task)} />
        ))
      )}

      {hasCoachNote ? (
        <Card className="bg-success/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lightbulb className="size-4" />
              Coach note
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-base leading-7">{set.result.coachNote.trim()}</p>
          </CardContent>
        </Card>
      ) : null}

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {log.error ? (
        <p role="alert" className="text-sm text-destructive">
          {log.error}
        </p>
      ) : null}

      {regenerating ? (
        <p role="status" aria-live="polite" className="rounded-lg border bg-muted/40 p-3 text-sm">
          Writing new tasks for this set. This can take a little while, so stay on this page.
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <TwoTapButton
          idleLabel={regenerating ? "Creating tasks…" : "Create more tasks"}
          confirmLabel={`Tap again to replace the tasks in "${focusLabelOf(set.form.focus)}"`}
          icon={<ListChecks />}
          disabled={regenerating}
          className="h-11 sm:h-9"
          onConfirm={() => void regenerate()}
        />
        <Link href="/practice/confidence-builder" className={cn(buttonVariants({ variant: "outline" }), "max-sm:size-11 max-sm:px-0 sm:h-9")} aria-label="All task sets" title="All task sets">
          <ArrowLeft />
          <span className="max-sm:sr-only">All task sets</span>
        </Link>
      </div>
      {set.result.tasks.length > 0 ? (
        <p className="text-xs text-muted-foreground">Create more tasks replaces the current tasks in this set.</p>
      ) : null}
    </div>
  );
}

function TaskCard({ task, disabled, onStart }: { task: ConfidenceTask; disabled: boolean; onStart: () => void }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{task.title}</CardTitle>
        {task.why !== "" ? <CardDescription><MarkdownContent content={task.why} listen={false} className="text-sm" /></CardDescription> : null}
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {task.successSign !== "" ? (
          <div className="text-sm text-muted-foreground">
            <p className="font-medium">You will know it worked when:</p>
            <MarkdownContent content={task.successSign} listen={false} className="text-sm text-muted-foreground" />
          </div>
        ) : null}
        {task.steps.length > 0 ? (
          <details className="text-sm">
            <summary className="flex min-h-11 cursor-pointer items-center gap-2 font-medium sm:min-h-9">
              <ListChecks className="size-4" />
              Steps
              <span className="font-normal text-muted-foreground">{task.steps.length} steps</span>
            </summary>
            <div className="mt-3">
              <NumberedSteps items={task.steps} />
            </div>
          </details>
        ) : null}
        <div>
          <Button type="button" variant="outline" className="h-11 sm:h-9" disabled={disabled} onClick={onStart} aria-label={`Start "${task.title}"`}>
            <Play />
            Start
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
