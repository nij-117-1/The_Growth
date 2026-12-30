// src/features/learning/learning-tasks/components/LearningTaskListPage.tsx
/**
 * Learning Tasks home: the saved list. Add your own task in the box, or use Generate tasks.
 * Sorting only changes how the list is shown. Reordering changes the saved order, so it is offered only
 * when the list shows every task in saved order.
 */
"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Check, CircleCheck, ListChecks, Plus, Sparkles } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/features/common/components/states";
import { cn } from "@/lib/utils";
import { useLearningTaskList } from "../hooks/useLearningTaskList";
import { sortTasks, TASK_TITLE_MAX, validateTaskTitle, type TaskSortMode } from "../lib/learning-tasks";
import { LearningTaskRow } from "./LearningTaskRow";

const SAVE_FAILED_TEXT = "Your last change wasn't saved. The list was reloaded.";
const EXAMPLE_TASK = "Build a small REST API with FastAPI and a SQLite database.";

const FILTERS: ReadonlyArray<{ value: "all" | "open" | "done"; label: string }> = [
  { value: "all", label: "All" },
  { value: "open", label: "Open" },
  { value: "done", label: "Done" },
];

interface EditDraft {
  id: string;
  draft: string;
  error: string | null;
  saving: boolean;
}

// Adopted design (design-lab, 2026-12-30). Differs on purpose: one "Next up" task with a single Mark complete action sits above the add box; the all-done state points to generating the next set; the no-subject state is an empty state with a button to the Learn page; the empty list offers an example that fills the box without adding it.
export function LearningTaskListPage() {
  const state = useLearningTaskList();
  const doneCount = state.tasks.filter((task) => task.done).length;
  const [filter, setFilter] = useState<"all" | "open" | "done">("all");
  const [sort, setSort] = useState<TaskSortMode>("saved");
  const [edit, setEdit] = useState<EditDraft | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [addError, setAddError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const addInputRef = useRef<HTMLInputElement>(null);
  const visibleTasks = sortTasks(
    state.tasks.filter((task) => (filter === "all" ? true : filter === "done" ? task.done : !task.done)),
    sort,
  );
  if (state.noSubject) {
    return (
      <EmptyState
        icon={ListChecks}
        title="No master subject yet"
        action={
          <Link href="/learn" className={cn(buttonVariants({ size: "sm" }), "h-11 sm:h-11 md:h-8 max-md:h-11")}>
            Go to the Learn page
          </Link>
        }
      >
        <p>Choose a master subject on the Learn page first. Your tasks are saved under it, so each subject keeps its own list.</p>
      </EmptyState>
    );
  }
  const reorderOn = sort === "saved" && filter === "all";
  const editOrphaned = edit !== null && !state.tasks.some((task) => task.id === edit.id);
  // The first task still open, in saved order: the one to do next.
  const nextTask = state.tasks.find((task) => !task.done);
  const allDone = state.tasks.length > 0 && !nextTask;

  function fillExample() {
    setNewTitle(EXAMPLE_TASK);
    setAddError(null);
    addInputRef.current?.focus();
  }

  async function saveEdit() {
    if (!edit) return;
    const problem = validateTaskTitle(edit.draft, state.tasks, edit.id);
    if (problem) {
      setEdit({ ...edit, error: problem });
      return;
    }
    setEdit({ ...edit, error: null, saving: true });
    const saved = await state.rename(edit.id, edit.draft.trim());
    // On success the editor closes. On failure the text stays, so the user can try again.
    setEdit((current) => (current && current.id === edit.id ? (saved ? null : { ...current, saving: false }) : current));
  }

  async function addOwnTask() {
    setAdding(true);
    const problem = await state.add(newTitle);
    setAdding(false);
    setAddError(problem);
    if (problem) return;
    setNewTitle("");
    // A new task is open, so make sure the view shows it.
    setFilter((current) => (current === "done" ? "all" : current));
  }

  const generateLink = (
    <Link href="/learn/tasks/new" className={cn(buttonVariants({ variant: state.tasks.length > 0 ? "outline" : "default" }), "h-11 sm:h-11 md:h-8 max-md:h-11")}>
      {state.tasks.length > 0 ? <Plus /> : <Sparkles />}
      Generate tasks
    </Link>
  );

  return (
    <div className="w-full space-y-4">
      {state.tasks.length > 0 ? (
        <div className="space-y-2 rounded-lg border bg-background/95 px-3 py-2 backdrop-blur sm:sticky sm:top-[var(--navbar-height,4rem)] sm:z-20">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-medium tabular-nums">
              {doneCount} of {state.tasks.length} done
            </p>
            {generateLink}
          </div>
          <Progress value={Math.round((doneCount / state.tasks.length) * 100)} aria-label="Task progress" />
          <div className="flex flex-wrap items-center gap-2">
            <div role="group" aria-label="Filter tasks" className="flex min-w-0 flex-1 gap-2">
              {FILTERS.map(({ value, label }) => (
                <Button
                  key={value}
                  type="button"
                  size="sm"
                  variant={filter === value ? "secondary" : "ghost"}
                  className="h-11 sm:h-11 flex-1 md:h-7 sm:flex-none max-md:h-11"
                  aria-pressed={filter === value}
                  onClick={() => setFilter(value)}
                >
                  {label}
                </Button>
              ))}
            </div>
            <label className="flex shrink-0 items-center gap-2 text-sm text-muted-foreground">
              Sort
              <select
                aria-label="Sort tasks"
                value={sort}
                onChange={(event) => setSort(event.target.value as TaskSortMode)}
                className="h-11 sm:h-11 rounded-md border bg-background px-2 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring md:h-7 max-md:h-11 max-md:text-base"
              >
                <option value="saved">Saved order</option>
                <option value="open-first">Open first</option>
                <option value="newest">Newest first</option>
              </select>
            </label>
          </div>
        </div>
      ) : null}

      {nextTask && state.loaded && !state.error ? (
        <section aria-labelledby="next-task-heading" className="flex flex-wrap items-center gap-3 rounded-lg border border-primary/40 bg-primary/5 p-3">
          <div className="min-w-0 flex-1 space-y-0.5">
            <h2 id="next-task-heading" className="text-xs font-semibold uppercase tracking-wide text-foreground">
              Next up
            </h2>
            <p className="break-words text-sm font-semibold">{nextTask.title}</p>
          </div>
          <Button type="button" className="h-11 sm:h-11 md:h-8 max-md:h-11 max-md:w-full md:w-auto" onClick={() => void state.toggle(nextTask.id)}>
            <Check />
            Mark complete
          </Button>
        </section>
      ) : null}
      {allDone && state.loaded && !state.error ? (
        <section aria-labelledby="all-done-heading" role="status" className="flex flex-wrap items-center gap-3 rounded-lg border p-3">
          <CircleCheck className="size-5 shrink-0 text-primary" aria-hidden />
          <div className="min-w-0 flex-1 space-y-0.5">
            <h2 id="all-done-heading" className="text-sm font-semibold">
              All {state.tasks.length} tasks done
            </h2>
            <p className="text-sm text-muted-foreground">Ready for the next set? Generate tasks toward your goal.</p>
          </div>
          <Link href="/learn/tasks/new" className={cn(buttonVariants({ size: "sm" }), "h-11 sm:h-11 md:h-8 max-md:h-11 max-md:w-full md:w-auto")}>
            <Sparkles />
            Generate the next set
          </Link>
        </section>
      ) : null}

      {state.saveFailure ? (
        <div role="alert" className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-destructive/40 p-3 text-sm text-destructive">
          <div className="min-w-0 space-y-1">
            <p>{SAVE_FAILED_TEXT}</p>
            <p className="text-xs">{state.saveFailure}</p>
            {editOrphaned && edit ? (
              <p className="whitespace-pre-wrap break-words text-xs text-foreground">
                Your unsaved edit: {edit.draft}
              </p>
            ) : null}
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-11 sm:h-11 md:h-7 max-md:h-11"
            onClick={() => {
              state.dismissSaveFailure();
              if (editOrphaned) setEdit(null);
            }}
          >
            Dismiss
          </Button>
        </div>
      ) : null}

      {state.error ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/40 p-3 text-sm text-destructive">
          <span>{state.error}</span>
          <Button type="button" variant="outline" size="sm" className="h-11 sm:h-11 md:h-7 max-md:h-11" onClick={state.reload}>
            Try again
          </Button>
        </div>
      ) : null}
      {!state.loaded && !state.error ? (
        <div role="status" className="space-y-2">
          <span className="sr-only">Loading your tasks…</span>
          {[0, 1, 2].map((item) => (
            <Skeleton key={item} className="h-14 w-full rounded-lg" />
          ))}
        </div>
      ) : null}

      {state.loaded && !state.error ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (!adding) void addOwnTask();
          }}
          className="space-y-1"
        >
          <div className="flex gap-2">
            <Input
              ref={addInputRef}
              aria-label="Add your own task"
              placeholder="Add your own task"
              value={newTitle}
              maxLength={TASK_TITLE_MAX}
              aria-invalid={addError ? true : undefined}
              aria-describedby={addError ? "new-task-error" : undefined}
              enterKeyHint="done"
              className="h-11 sm:h-11 md:h-8 max-md:h-11"
              onChange={(event) => {
                setNewTitle(event.target.value);
                setAddError(null);
              }}
            />
            <Button type="submit" variant="outline" className="h-11 sm:h-11 md:h-8 max-md:h-11" disabled={adding || newTitle.trim() === ""}>
              {adding ? "Adding…" : "Add"}
            </Button>
          </div>
          {addError ? (
            <p id="new-task-error" role="alert" className="text-xs text-destructive">
              {addError}
            </p>
          ) : null}
        </form>
      ) : null}

      {state.loaded && !state.error && state.tasks.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted">
              <ListChecks className="size-5 text-muted-foreground" />
            </div>
            <div className="space-y-1">
              <h2 className="font-semibold">No tasks yet</h2>
              <p className="text-sm text-muted-foreground">
                Generate a few tasks toward your goal and keep the ones you want, or type your own above.
              </p>
            </div>
            <div className="flex flex-col items-center gap-2 rounded-lg bg-muted/50 px-3 py-2 text-sm">
              <p className="text-muted-foreground">Example: “{EXAMPLE_TASK}”</p>
              <Button type="button" variant="outline" size="sm" className="h-11 sm:h-11 md:h-7 max-md:h-11" onClick={fillExample}>
                Use this example
              </Button>
            </div>
            {generateLink}
          </CardContent>
        </Card>
      ) : null}

      {state.loaded && state.tasks.length > 1 && !reorderOn ? (
        <p className="text-xs text-muted-foreground">Moving tasks works with All tasks shown in Saved order.</p>
      ) : null}

      {state.loaded && state.tasks.length > 0 && visibleTasks.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">No {filter} tasks.</p>
      ) : null}

      <div className="space-y-2">
        {visibleTasks.map((task) => {
          const index = state.tasks.findIndex((item) => item.id === task.id);
          const rowEdit = edit && edit.id === task.id ? edit : null;
          return (
            <LearningTaskRow
              key={task.id}
              task={task}
              onToggle={() => state.toggle(task.id)}
              onRemove={() => state.remove(task.id)}
              onMove={(direction) => state.move(task.id, direction)}
              moveUpDisabled={!reorderOn || index <= 0}
              moveDownDisabled={!reorderOn || index < 0 || index >= state.tasks.length - 1}
              edit={rowEdit}
              onStartEdit={() => setEdit({ id: task.id, draft: task.title, error: null, saving: false })}
              onDraftChange={(text) => setEdit((current) => (current ? { ...current, draft: text, error: null } : current))}
              onSaveEdit={() => void saveEdit()}
              onCancelEdit={() => setEdit(null)}
            />
          );
        })}
      </div>
    </div>
  );
}
