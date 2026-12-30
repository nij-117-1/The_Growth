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
import { useMasterSubjects } from "@/features/master-subject/hooks/use-master-subjects";
import { cn } from "@/lib/utils";
import { useGenerateTasks, type DraftSaveStatus } from "../hooks/useGenerateTasks";
import { CURRENT_LEVELS } from "../lib/options";
import { CandidateRow } from "./CandidateRow";

const MAX_TASKS = 10;

// Adopted design (design-lab, 2026-12-30). Differs on purpose: the review of generated tasks is labelled AI-generated under its heading, with a line asking the person to check them before keeping any (the page's existing setup-form layout is unchanged).
export function GenerateTasksPage() {
  const router = useRouter();
  const state = useGenerateTasks((message) => {
    toast.success("Added to your list", { description: message });
    router.push("/learn/tasks");
  });
  const batchCount = state.batch?.tasks.length ?? 0;

  return (
    <ExplainerPageShell
      title="Generate Tasks"
      description="Turn your goal into concrete tasks. Review the suggestions and keep only the ones you want on your list."
      headerAction={
        <>
          <DraftLine status={state.draftSave} onRetry={state.retryDraftSave} />
          <Link href="/learn/tasks" className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "h-11 sm:h-11 md:h-7 max-md:h-11")}>
            <ArrowLeft />
            Learning Tasks
          </Link>
          {state.batch ? (
            <Button type="button" variant="ghost" size="icon" className="size-11 md:size-8 max-md:size-11" onClick={() => { if (window.confirm(`Discard these ${batchCount} generated tasks? They will not be added to your list.`)) state.discardBatch(); }} disabled={state.adding} aria-label="Discard these generated tasks">
              <Trash2 className="text-muted-foreground" />
            </Button>
          ) : (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-11 sm:h-11 md:h-7 max-md:h-11"
              onClick={() => {
                const hasInput = state.form.subject !== "" || state.form.goal !== "" || state.form.instructions !== "";
                if (!hasInput || window.confirm("Clear the form? Your subject, goal and instructions will be removed.")) state.reset();
              }}
              aria-label="Reset form"
            >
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

/** Visible autosave status for the draft. A failed save shows the reason and a retry. */
function DraftLine({ status, onRetry }: { status: DraftSaveStatus; onRetry: () => void }) {
  if (status.kind === "idle") return null;
  if (status.kind === "saving") return <span role="status" className="text-xs text-muted-foreground">Saving draft…</span>;
  if (status.kind === "saved") return <span role="status" className="text-xs text-muted-foreground">Draft saved</span>;
  return (
    <span role="alert" className="flex items-center gap-2 text-xs text-destructive">
      Draft not saved: {status.reason}
      <Button type="button" variant="outline" size="sm" className="h-11 md:h-6" onClick={onRetry}>
        Retry
      </Button>
    </span>
  );
}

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
  // Inputs stay locked until the saved draft has loaded, so typing cannot be replaced by the load.
  const locked = busy || !state.ready;
  const missingRequired = form.subject.trim() === "" || form.goal.trim() === "";
  const { state: subjects, loaded: subjectsLoaded } = useMasterSubjects();
  const activeSubject = subjects?.subjects.find((item) => item.id === subjects.activeId);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void state.generate();
      }}
      className="space-y-4"
    >
      {state.batch ? null : <Alerts state={state} />}
      {!state.ready && !state.loadFailed ? (
        <p role="status" className="text-xs text-muted-foreground">Loading your saved draft…</p>
      ) : null}
      {state.loadFailed ? (
        <Alert variant="destructive">
          <AlertDescription className="flex flex-wrap items-center gap-2">
            Could not load your saved draft.
            <Button type="button" variant="outline" size="sm" className="h-11 sm:h-11 md:h-7 max-md:h-11" onClick={state.retryLoad}>
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}
      {subjectsLoaded && !activeSubject ? (
        <Alert>
          <AlertDescription>
            <span>
              Tasks are saved under a master subject.{" "}
              <Link href="/learn" className="font-medium underline underline-offset-4">Choose one on the Learn page</Link>{" "}
              before adding tasks.
            </span>
          </AlertDescription>
        </Alert>
      ) : null}
      <Card>
        <CardContent className="space-y-4">
          <div className="grid gap-1.5">
            <Label htmlFor="lt-subject">Subject</Label>
            <VoiceInput
              id="lt-subject"
              className="h-11 sm:h-11 md:h-8 max-md:h-11"
              placeholder="e.g. FastAPI"
              value={form.subject}
              disabled={locked}
              maxLength={200}
              onChange={(event) => update("subject", event.target.value)}
            />
            {form.subject === "" && activeSubject ? (
              <Button type="button" variant="link" className="h-11 justify-self-start px-0 text-xs md:h-6" disabled={locked} onClick={() => update("subject", activeSubject.name)}>
                Use my master subject: {activeSubject.name}
              </Button>
            ) : null}
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="lt-goal">Your goal</Label>
            <VoiceTextarea
              id="lt-goal"
              placeholder="e.g. Build production-grade Python APIs"
              value={form.goal}
              disabled={locked}
              maxLength={500}
              onChange={(event) => update("goal", event.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-4">
          <div className="grid gap-1.5">
            <Label htmlFor="lt-level">Current level</Label>
            <Select value={form.currentLevel} onValueChange={(value) => update("currentLevel", value ?? "Beginner")} disabled={locked}>
              <SelectTrigger id="lt-level" className="h-11 sm:h-11 w-full md:h-8 max-md:h-11">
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
              disabled={locked}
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
                disabled={locked}
                maxLength={1000}
                onChange={(event) => update("instructions", event.target.value)}
              />
            </div>
          </OptionalFields>
        </CardContent>
      </Card>

      {missingRequired ? <p className="text-xs text-muted-foreground">Add a subject and a goal to generate tasks.</p> : null}
      <p className="text-xs text-muted-foreground">AI writes these tasks. Your subject, goal, level and instructions are sent to an AI model to create them.</p>
      <Button type="submit" className="h-11 sm:h-11 w-full md:h-9" disabled={locked || missingRequired}>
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
        <Card className="border-primary/30 bg-primary/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Lightbulb className="size-4" />
              Mentor feedback
              <span className="text-xs font-normal text-muted-foreground">AI-generated</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <MarkdownContent content={batch.mentorFeedback} />
          </CardContent>
        </Card>
      ) : null}

      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <ListChecks className="size-4" />
            New tasks
            <span className="text-xs font-normal text-muted-foreground">AI-generated</span>
          </h2>
          <div className="flex items-center gap-1">
            <ListenButton text={batch.tasks.map((task) => task.title).join("\n")} label="tasks" />
            <Button type="button" variant="ghost" size="sm" className="h-11 sm:h-11 md:h-7 max-md:h-11" onClick={() => state.setAllSelected(!allSelected)}>
              {allSelected ? "Clear all" : "Select all"}
            </Button>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">Check each one before you keep it. Only the kept tasks reach your list.</p>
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

      <div className="contents max-md:sticky max-md:bottom-0 max-md:z-10 max-md:block max-md:bg-background/95 max-md:py-2 max-md:pb-[max(0.5rem,env(safe-area-inset-bottom))] max-md:backdrop-blur">
        <Button type="button" className="h-11 sm:h-11 w-full md:h-9 max-md:h-12" onClick={() => void state.addSelected()} disabled={selectedCount === 0 || adding}>
          {adding ? <Loader2 className="animate-spin" /> : <Plus />}
          {label}
        </Button>
      </div>
    </>
  );
}
