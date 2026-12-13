// src/features/learning/learning-tasks/components/LearningTaskListPage.tsx
/** Learning Tasks home: the saved list. Adding is the Generate tasks button, or the one in the empty state. */
"use client";

import Link from "next/link";
import { ListChecks, Plus, Sparkles } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useLearningTaskList } from "../hooks/useLearningTaskList";
import { LearningTaskRow } from "./LearningTaskRow";

export function LearningTaskListPage() {
  const state = useLearningTaskList();
  const doneCount = state.tasks.filter((task) => task.done).length;
  const generateLink = (
    <Link href="/learning/tasks/new" className={cn(buttonVariants({ variant: state.tasks.length > 0 ? "outline" : "default" }))}>
      {state.tasks.length > 0 ? <Plus /> : <Sparkles />}
      Generate tasks
    </Link>
  );

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 p-4 md:p-6">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {state.tasks.length > 0 ? `${doneCount} of ${state.tasks.length} done` : ""}
        </p>
        {state.tasks.length > 0 ? generateLink : null}
      </div>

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

      <div className="space-y-2">
        {state.tasks.map((task) => (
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
