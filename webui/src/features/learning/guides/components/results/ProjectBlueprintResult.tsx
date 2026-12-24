// src/features/learning/guides/components/results/ProjectBlueprintResult.tsx
/**
 * Renders the Project Blueprint output as a composed Markdown document: the
 * project name, industry context, problem statement, requirements, stretch
 * goals, and validation criteria.
 */
"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import type { ProjectArchitectResponse } from "../../types";
import { AiResultNotice } from "./AiResultNotice";

export function ProjectBlueprintResult({
  result,
  onRegenerate,
  busy = false,
  saved,
  saving,
  onSave,
}: {
  saved: boolean;
  saving: boolean;
  onSave: () => void;
  result: ProjectArchitectResponse;
  onRegenerate?: () => void;
  busy?: boolean;
}) {
  const sections: string[] = [];

  const meta: string[] = [];
  if (result.industry_context.trim()) meta.push(`**Industry:** ${result.industry_context}`);
  if (result.random_seed?.trim()) meta.push(`**Build seed:** \`${result.random_seed}\``);

  if (result.project_name.trim()) {
    sections.push(
      `# ${result.project_name}${meta.length ? `\n\n${meta.join(" · ")}` : ""}`
    );
  }
  if (result.problem_statement.trim()) {
    sections.push(`## Problem Statement\n\n${result.problem_statement}`);
  }
  if (result.technical_requirements.length > 0) {
    const requirements = result.technical_requirements
      .map((item) => `- ${item}`)
      .join("\n");
    sections.push(`## Technical Requirements\n\n${requirements}`);
  }
  if (result.stretch_goals.length > 0) {
    const goals = result.stretch_goals.map((goal) => `- ${goal}`).join("\n");
    sections.push(`## Stretch Goals\n\n${goals}`);
  }
  if (result.validation_criteria.trim()) {
    sections.push(`## Validation Criteria\n\n${result.validation_criteria}`);
  }

  const markdown = sections.join("\n\n---\n\n");

  return (
    <Card>
      <CardContent className="space-y-4 p-4 sm:p-5">
        <ResultActions getText={() => markdown} filename="project-blueprint" onRegenerate={onRegenerate} disabled={busy} />
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" className="h-11 sm:h-11 md:h-8 max-md:h-11 max-md:w-full" onClick={onSave} disabled={busy || saving || saved || !result.project_name.trim()}>
            {saved ? "Saved to My Projects" : saving ? "Saving…" : "Save to My Projects"}
          </Button>
          {saved && (
            <Link href="/learning/projects?tool=mine" className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline-offset-4 hover:underline">
              Open My Projects
            </Link>
          )}
        </div>
        <AiResultNotice />
        <MarkdownContent content={markdown} />
      </CardContent>
    </Card>
  );
}
