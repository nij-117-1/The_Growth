// src/features/learning/guides/components/results/AddToMyTasks.tsx
/** Puts the Task Guide's suggestions on the saved task list, so they can be worked through. */
"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { addGeneratedTasks } from "@/features/learning/learning-tasks/actions";
import type { GuideTask } from "../../types";

export function AddToMyTasks({ tasks, disabled }: { tasks: GuideTask[]; disabled?: boolean }) {
  const [pending, startAdd] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (tasks.length === 0) return null;

  function add() {
    setError(null);
    startAdd(async () => {
      try {
        const response = await addGeneratedTasks(
          tasks.map((task) => ({
            title: task.title,
            description: task.description,
            difficulty: task.difficulty,
            learningOutcomes: task.learning_outcomes,
            estimatedHours: task.estimated_hours ?? null,
          })),
        );
        if (response.ok) setMessage(response.data.message);
        else setError(response.error);
      } catch {
        setError("Could not add the tasks. Check your connection and try again.");
      }
    });
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" className="h-11 sm:h-11 md:h-8 max-md:h-auto max-md:min-h-11 max-md:w-full max-md:whitespace-normal" onClick={add} disabled={disabled || pending || message !== null}>
          {pending ? "Adding…" : `Add ${tasks.length === 1 ? "this task" : `all ${tasks.length} tasks`} to My Tasks`}
        </Button>
        {message && (
          <Link href="/learning/tasks?tool=mine" className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline-offset-4 hover:underline">
            Open My Tasks
          </Link>
        )}
      </div>
      <p role="status" className="text-sm text-muted-foreground empty:hidden">{message}</p>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
