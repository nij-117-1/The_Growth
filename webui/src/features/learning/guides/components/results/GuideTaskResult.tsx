// src/features/learning/guides/components/results/GuideTaskResult.tsx
/**
 * Renders the Guide Tasks output: a short Summary (the mentor feedback), then one
 * collapsible card per task. The first task opens by default; the rest stay collapsed.
 */
"use client";

import { ChevronDown } from "lucide-react";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import type { GuideResponse } from "../../types";
import { AddToMyTasks } from "./AddToMyTasks";
import { AiResultNotice } from "./AiResultNotice";

export function GuideTaskResult({
  result,
  onRegenerate,
  busy = false,
}: {
  result: GuideResponse;
  onRegenerate?: () => void;
  busy?: boolean;
}) {
  const summary = result.mentor_feedback.trim();

  const tasksMarkdown = result.tasks
    .map((task, index) => {
      const meta: string[] = [];
      if (task.difficulty) meta.push(`**Difficulty:** ${task.difficulty}`);
      if (typeof task.estimated_hours === "number") {
        meta.push(`**Estimated:** ${task.estimated_hours}h`);
      }
      const outcomes = task.learning_outcomes.length
        ? `\n\n**Learning outcomes:** ${task.learning_outcomes.join(", ")}`
        : "";
      return `### ${index + 1}. ${task.title}\n\n${meta.join(" · ")}\n\n${task.description}${outcomes}`;
    })
    .join("\n\n");

  // Copy/download text keeps the full document, in the same order as the screen.
  const sections: string[] = [];
  if (summary) sections.push(`## Summary\n\n${summary}`);
  if (tasksMarkdown) sections.push(`## Your Tasks\n\n${tasksMarkdown}`);
  const markdown = sections.join("\n\n---\n\n");

  return (
    <Card>
      <CardContent className="space-y-4 p-4 sm:p-5">
        <ResultActions getText={() => markdown} filename="guide-tasks" onRegenerate={onRegenerate} disabled={busy} />
        <AddToMyTasks key={result.tasks.map((task) => task.title).join("|")} tasks={result.tasks} disabled={busy} />
        <AiResultNotice />
        {summary && (
          <section aria-labelledby="guide-summary-heading" className="space-y-2">
            <h2 id="guide-summary-heading" className="text-base font-semibold tracking-tight text-foreground">
              Summary
            </h2>
            <MarkdownContent content={summary} listen={false} />
          </section>
        )}
        {result.tasks.length > 0 ? (
          <section aria-labelledby="guide-tasks-heading" className="space-y-3">
            <h2 id="guide-tasks-heading" className="text-base font-semibold tracking-tight text-foreground">
              Your Tasks
            </h2>
            <ul className="space-y-3">
              {result.tasks.map((task, index) => {
                const meta: string[] = [];
                if (task.difficulty) meta.push(`Difficulty: ${task.difficulty}`);
                if (typeof task.estimated_hours === "number") meta.push(`Estimated: ${task.estimated_hours}h`);
                return (
                  <li key={`${index}-${task.title}`} className="min-w-0">
                    {/* First task open so the reader sees one example at once; the rest stay collapsed. */}
                    <details open={index === 0} className="group min-w-0 rounded-lg border border-border bg-card">
                      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 font-semibold text-foreground hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                        <span className="min-w-0 break-words text-left">
                          {index + 1}. {task.title}
                        </span>
                        <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
                      </summary>
                      <div className="min-w-0 space-y-2 px-4 pb-4 pt-1">
                        {meta.length > 0 && <p className="text-xs text-muted-foreground">{meta.join(" · ")}</p>}
                        <MarkdownContent content={task.description} listen={false} />
                        {task.learning_outcomes.length > 0 && (
                          <p className="text-sm">
                            <span className="font-medium">Learning outcomes:</span> {task.learning_outcomes.join(", ")}
                          </p>
                        )}
                      </div>
                    </details>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : (
          <p className="text-sm text-muted-foreground">No tasks were generated.</p>
        )}
      </CardContent>
    </Card>
  );
}
