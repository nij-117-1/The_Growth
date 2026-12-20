// src/features/learning/guides/components/results/SuggestProjectsResult.tsx
/**
 * Renders the project use-case suggestions as a composed Markdown document:
 * the brief strategy plus each project with its problem and key features.
 */
"use client";

import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import type { ProjectSuggestorResponse } from "../../types";
import { AiResultNotice } from "./AiResultNotice";

export function SuggestProjectsResult({
  result,
  onRegenerate,
  busy = false,
}: {
  result: ProjectSuggestorResponse;
  onRegenerate?: () => void;
  busy?: boolean;
}) {
  const projectsMarkdown = result.projects
    .map((project, index) => {
      const features = project.key_features.length
        ? `\n\n**Key features:**\n${project.key_features.map((feature) => `- ${feature}`).join("\n")}`
        : "";
      return `### ${index + 1}. ${project.title}\n\n${project.problem}${features}`;
    })
    .join("\n\n");

  const sections: string[] = [];
  if (result.brief_strategy.trim()) {
    sections.push(`## Strategy\n\n${result.brief_strategy}`);
  }
  sections.push(projectsMarkdown ? `## Project Use Cases\n\n${projectsMarkdown}` : "## Project Use Cases\n\n_No projects returned._");

  const markdown = sections.join("\n\n---\n\n");

  return (
    <Card>
      <CardContent className="space-y-4 p-4 sm:p-5">
        <ResultActions getText={() => markdown} filename="project-suggestions" onRegenerate={onRegenerate} disabled={busy} />
        <AiResultNotice />
        <MarkdownContent content={markdown} />
      </CardContent>
    </Card>
  );
}
