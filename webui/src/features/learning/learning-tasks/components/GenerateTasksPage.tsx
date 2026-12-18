// src/features/learning/learning-tasks/components/GenerateTasksPage.tsx
/**
 * Generate page. Setup: the fields and a Generate button. Review: the new tasks,
 * each with a checkbox to keep it. Only the kept tasks are added to the list.
 */
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Lightbulb, ListChecks, Loader2, Plus, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ListenButton, VoiceInput, VoiceTextarea } from "@/features/voice";
import { OptionalFields } from "@/features/learning/explainer/components/OptionalFields";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { Label } from "@/components/ui/label";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import { useGenerateTasks } from "../hooks/useGenerateTasks";
import { CURRENT_LEVELS } from "../lib/options";
import { CandidateRow } from "./CandidateRow";

const MAX_TASKS = 10;

export function GenerateTasksPage() {
  const router = useRouter();
  const state = useGenerateTasks((message) => {
    toast.success("Added to your list", { description: message });
    router.push("/learning/tasks");
  });

  return (
    <ExplainerPageShell
      title="Generate Tasks"
      description="Describe a subject and your goal. Review the tasks it suggests, then add the ones you keep to your list."
      headerAction={
        <>
          <Link href="/learning/tasks" className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "h-11 sm:h-7")}>
            <ArrowLeft />
            Learning Tasks
          </Link>
          {state.batch ? (
            <Button type="button" variant="ghost" size="icon" className="size-11 sm:size-8" onClick={() => { if (window.confirm("Discard these generated tasks?")) state.discardBatch(); }} disabled={state.adding} aria-label="Discard these tasks">
              <Trash2 className="text-muted-foreground" />
            </Button>
          ) : (
            <Button type="button" variant="ghost" size="sm" className="h-11 sm:h-7" onClick={state.reset} aria-label="Reset form">
              Reset
            </Button>
          )}
        </>
      }
      busy={state.busy}
      busyLabel="Generating tasks…"
      hasResult={Boolean(state.batch)}
      form={<SetupSection state={state} />}
      result={state.batch ? <ReviewSection state={state} /> : null}
    />
  );
}

type State = ReturnType<typeof useGenerateTasks>;

function Alerts({ state }: { state: State }) {
  return (
    <>
      {state.notice ? (
        <Alert>
          <AlertDescription>{state.notice}</AlertDescription>
        </Alert>
      ) : null}
      {state.error ? (
        <Alert variant="destructive">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      ) : null}
    </>
  );
}

function SetupSection({ state }: { state: State }) {
  const { form, busy, update } = state;
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void state.generate();
      }}
      className="space-y-4"
    >
      {state.batch ? null : <Alerts state={state} />}
      <Card>
        <CardContent className="space-y-4">
          <div className="grid gap-1.5">
            <Label htmlFor="lt-subject">Subject</Label>
            <VoiceInput
              id="lt-subject"
              className="h-11 sm:h-8"
              placeholder="e.g. FastAPI"
              value={form.subject}
              disabled={busy}
              maxLength={200}
              onChange={(event) => update("subject", event.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="lt-goal">Your goal</Label>
            <VoiceTextarea
              id="lt-goal"
              placeholder="e.g. Build production-grade Python APIs"
              value={form.goal}
              disabled={busy}
              maxLength={500}
              onChange={(event) => update("goal", event.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-4">
          <div className="grid gap-1.5">
            <Label>Current level</Label>
            <Select value={form.currentLevel} onValueChange={(value) => update("currentLevel", value ?? "Beginner")} disabled={busy}>
              <SelectTrigger className="h-11 w-full sm:h-8">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CURRENT_LEVELS.map((level) => (
                  <SelectItem key={level} value={level}>
                    {level}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <div className="flex items-center justify-between">
              <Label>Number of tasks</Label>
              <span className="text-sm tabular-nums text-muted-foreground">{form.count}</span>
            </div>
            <Slider
              min={1}
              max={MAX_TASKS}
              step={1}
              value={[form.count]}
              disabled={busy}
              onValueChange={(value) => update("count", Array.isArray(value) ? value[0] : value)}
              aria-label="Number of tasks"
            />
          </div>
          <OptionalFields>
            <div className="grid gap-1.5">
              <Label htmlFor="lt-instructions">Instructions (optional)</Label>
              <VoiceTextarea
                id="lt-instructions"
                placeholder="e.g. Clean folder structure"
                value={form.instructions}
                disabled={busy}
                maxLength={1000}
                onChange={(event) => update("instructions", event.target.value)}
              />
            </div>
          </OptionalFields>
        </CardContent>
      </Card>

      <Button type="submit" className="h-11 w-full sm:h-9" disabled={busy || !state.ready}>
        {busy ? <Loader2 className="animate-spin" /> : <Sparkles />}
        {busy ? "Generating tasks…" : "Generate tasks"}
      </Button>
    </form>
  );
}

function ReviewSection({ state }: { state: State }) {
  const { batch, selected, selectedCount, adding } = state;
  if (!batch) return null;
  const allSelected = selectedCount === batch.tasks.length;
  const label = adding
    ? "Adding…"
    : selectedCount === 0
      ? "Select tasks to add"
      : `Add ${selectedCount} ${selectedCount === 1 ? "task" : "tasks"}`;

  return (
    <>
      <Alerts state={state} />
      {batch.mentorFeedback !== "" ? (
        <Card className="border-sky-300 bg-sky-50 dark:bg-sky-950/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Lightbulb className="size-4" />
              Mentor feedback
            </CardTitle>
          </CardHeader>
          <CardContent>
            <MarkdownContent content={batch.mentorFeedback} />
          </CardContent>
        </Card>
      ) : null}

      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <ListChecks className="size-4" />
          New tasks
        </h2>
        <div className="flex items-center gap-1">
          <ListenButton text={batch.tasks.map((task) => task.title).join("\n")} label="tasks" />
          <Button type="button" variant="ghost" size="sm" className="h-11 sm:h-7" onClick={() => state.setAllSelected(!allSelected)}>
            {allSelected ? "Clear all" : "Select all"}
          </Button>
        </div>
      </div>

      <div className="space-y-2">
        {batch.tasks.map((task, index) => (
          <CandidateRow
            key={`${task.title}-${index}`}
            task={task}
            selected={selected[index] === true}
            onToggle={() => state.toggleSelected(index)}
          />
        ))}
      </div>

      <Button type="button" className="h-11 w-full sm:h-9" onClick={() => void state.addSelected()} disabled={selectedCount === 0 || adding}>
        {adding ? <Loader2 className="animate-spin" /> : <Plus />}
        {label}
      </Button>
    </>
  );
}
