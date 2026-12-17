// src/features/learning/learning-tasks/components/LearningTaskListPage.tsx
/** Learning Tasks home: the saved list. Adding is the Generate tasks button, or the one in the empty state. */
"use client";

import { useState } from "react";
import Link from "next/link";
import { ListChecks, Plus, Sparkles } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useLearningTaskList } from "../hooks/useLearningTaskList";
import { LearningTaskRow } from "./LearningTaskRow";

export function LearningTaskListPage() {
  const state = useLearningTaskList();
  const doneCount = state.tasks.filter((task) => task.done).length;
  const [filter, setFilter] = useState<"all" | "open" | "done">("all");
  const visibleTasks = state.tasks.filter((task) => (filter === "all" ? true : filter === "done" ? task.done : !task.done));
  if (state.noSubject) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-4 p-4 md:p-6">
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Learning Tasks</h1>
        <p className="text-sm text-muted-foreground">Choose a master subject on the Learning page.</p>
      </div>
    );
  }
  const generateLink = (
    <Link href="/learning/tasks/new" className={cn(buttonVariants({ variant: state.tasks.length > 0 ? "outline" : "default" }), "h-11 sm:h-8")}>
      {state.tasks.length > 0 ? <Plus /> : <Sparkles />}
      Generate tasks
    </Link>
  );

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 p-4 md:p-6">
      <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Learning Tasks</h1>
      {state.tasks.length > 0 ? (
        <div className="sticky top-[var(--navbar-height,4rem)] z-20 -mx-1 space-y-2 rounded-lg border bg-background/95 px-3 py-2 backdrop-blur">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-medium tabular-nums">
              {doneCount} of {state.tasks.length} done
            </p>
            {generateLink}
          </div>
          <Progress value={Math.round((doneCount / state.tasks.length) * 100)} aria-label="Task progress" />
          <div role="group" aria-label="Filter tasks" className="flex gap-2">
            {(["all", "open", "done"] as const).map((value) => (
              <Button
                key={value}
                type="button"
                size="sm"
                variant={filter === value ? "secondary" : "ghost"}
                className="h-11 flex-1 capitalize sm:h-7 sm:flex-none"
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
              >
                {value}
              </Button>
            ))}
          </div>
        </div>
      ) : null}

      {state.error ? <p role="alert" className="text-sm text-destructive">{state.error}</p> : null}
      {!state.loaded ? <p className="text-sm text-muted-foreground">Loading your tasks…</p> : null}

      {state.loaded && state.tasks.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted">
              <ListChecks className="size-5 text-muted-foreground" />
            </div>
            <div className="space-y-1">
              <h2 className="font-semibold">No tasks yet</h2>
              <p className="text-sm text-muted-foreground">
                Generate a few tasks toward your goal, then keep the ones you want.
              </p>
            </div>
            {generateLink}
          </CardContent>
        </Card>
      ) : null}

      {state.loaded && state.tasks.length > 0 && visibleTasks.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">No {filter} tasks.</p>
      ) : null}

      <div className="space-y-2">
        {visibleTasks.map((task) => (
          <LearningTaskRow
            key={task.id}
            task={task}
            onToggle={() => state.toggle(task.id)}
            onRemove={() => state.remove(task.id)}
          />
        ))}
      </div>
    </div>
  );
}
