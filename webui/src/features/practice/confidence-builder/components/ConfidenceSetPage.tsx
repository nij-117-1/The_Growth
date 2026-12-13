"use client";
// One saved task set: its tasks, Start on each task, Create more tasks (reuses the set's form), and delete.
// Ported from the RN practice/confidence-builder/[id] screen and the TaskPicker and useConfidenceSet hooks.

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Lightbulb, ListChecks, Play, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  deleteConfidenceSetAction,
  getConfidenceSetAction,
  regenerateConfidenceSetAction,
} from "../actions";
import { useConfidenceLog } from "../hooks/useConfidenceLog";
import { focusLabelOf } from "../options";
import type { ConfidenceSet, ConfidenceTask } from "../types";
import { NumberedSteps } from "./ActiveRound";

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
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        <Link href="/practice/confidence-builder" className={buttonVariants({ variant: "outline" })}>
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
    if (!window.confirm("Delete this task set? It cannot be recovered.")) return;
    const result = await deleteConfidenceSetAction(id);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    router.push("/practice/confidence-builder");
  }

  const coming = set.form.situation.trim();
  const hasCoachNote = set.result.coachNote.trim() !== "";

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold">{focusLabelOf(set.form.focus)}</h1>
          {coming !== "" ? <p className="text-sm text-muted-foreground">Coming up: {coming}</p> : null}
        </div>
        <Button type="button" variant="ghost" size="icon" onClick={() => void remove()} aria-label="Delete task set" className="text-destructive">
          <Trash2 />
        </Button>
      </div>

      {busy ? (
        <p className="text-sm text-muted-foreground">
          {log.loaded ? "Finish or drop your current task before you start another one." : "Loading your progress…"}
        </p>
      ) : null}

      {set.result.tasks.length === 0 ? (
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
        <Card className="bg-emerald-50 dark:bg-emerald-950/30">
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

      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={() => void regenerate()} disabled={regenerating}>
          <ListChecks />
          {regenerating ? "Creating tasks…" : "Create more tasks"}
        </Button>
        <Link href="/practice/confidence-builder" className={buttonVariants({ variant: "outline" }) + " max-sm:size-11 max-sm:px-0"} aria-label="All task sets" title="All task sets">
          <ArrowLeft />
          <span className="max-sm:sr-only">All task sets</span>
        </Link>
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
      <CardContent className="flex flex-col gap-3">
        {task.successSign !== "" ? (
          <p className="text-sm text-muted-foreground">You will know it worked when: {task.successSign}</p>
        ) : null}
        {task.steps.length > 0 ? (
          <details className="text-sm">
            <summary className="flex cursor-pointer items-center gap-2 font-medium">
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
          <Button type="button" variant="outline" disabled={disabled} onClick={onStart} aria-label={`Start "${task.title}"`}>
            <Play />
            Start
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
