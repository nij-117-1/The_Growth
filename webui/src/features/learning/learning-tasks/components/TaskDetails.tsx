// src/features/learning/learning-tasks/components/TaskDetails.tsx
/** The expanded body of a task: difficulty, estimate, description, and learning outcomes. */
"use client";

import { Badge } from "@/components/ui/badge";
import { MarkdownContent } from "@/components/ui/markdown-content";
import type { GuideTask } from "../types";

export function TaskDetails({ task }: { task: GuideTask }) {
  const meta = [
    task.difficulty ? `Difficulty: ${task.difficulty}` : "",
    task.estimatedHours !== null ? `Estimated: ${task.estimatedHours}h` : "",
  ].filter(Boolean);

  return (
    <div className="space-y-3">
      {meta.length > 0 ? <p className="text-xs text-muted-foreground">{meta.join(" · ")}</p> : null}
      {task.description !== "" ? <MarkdownContent content={task.description} /> : null}
      {task.learningOutcomes.length > 0 ? (
        <div className="space-y-2">
          <h3 className="text-xs font-semibold text-muted-foreground">Learning outcomes</h3>
          <div className="flex flex-wrap gap-1.5">
            {task.learningOutcomes.map((outcome, index) => (
              <Badge key={`${outcome}-${index}`} variant="secondary">
                {outcome}
              </Badge>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
