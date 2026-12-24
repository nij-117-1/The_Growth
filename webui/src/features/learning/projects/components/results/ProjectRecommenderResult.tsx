// src/features/learning/projects/components/results/ProjectRecommenderResult.tsx
/**
 * Renders generated projects as a stack of cards. Each card has a Save button
 * (disabled when a project with the same title is already saved). Sections
 * like key concepts and prerequisites are collapsible. Advice is a callout.
 */
"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ResultCallout } from "@/features/learning/explainer/components/ResultCallout";
import { useState, type ReactNode } from "react";
import {
  BookOpen,
  Bookmark,
  BookmarkCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Flag,
  Lightbulb,
  ListChecks,
  Package,
  Sparkles,
  ThumbsDown,
} from "lucide-react";
import type { ProjectRecommendation } from "../../types";
import { titleKey } from "../../lib/title";
import { projectBrief, REJECT_REASONS } from "../../lib/session";

function ListSection({ icon: Icon, title, items }: { icon: typeof BookOpen; title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <AccordionItem value={title}>
      <AccordionTrigger className="text-base max-md:min-h-11 max-md:items-center">
        <span className="flex items-center gap-2">
          <Icon className="h-4 w-4 text-primary" />
          {title}
        </span>
      </AccordionTrigger>
      <AccordionContent>
        <ul className="list-disc space-y-1 pl-6 text-sm text-muted-foreground">
          {items.map((item, i) => (
            <li key={`${item}-${i}`}>{item}</li>
          ))}
        </ul>
      </AccordionContent>
    </AccordionItem>
  );
}

function ProjectCard({
  project,
  index,
  saved,
  onSave,
  saving,
  onReject,
}: {
  project: ProjectRecommendation;
  index: number;
  saved: boolean;
  onSave?: () => void;
  saving: boolean;
  /** Called with the reason label when the learner rejects this idea. */
  onReject?: (reason: string) => void;
}) {
  const [choosingReason, setChoosingReason] = useState(false);
  const [copied, setCopied] = useState(false);

  async function copyBrief() {
    try {
      await navigator.clipboard.writeText(projectBrief(project));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2 text-base">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
            {index + 1}
          </span>
          <span className="min-w-0 flex-1 break-words">{project.title}</span>
          {typeof project.estimated_hours === "number" && (
            <Badge variant="secondary" className="gap-1">
              <Clock className="h-3 w-3" />
              {project.estimated_hours}h
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {project.description.trim() && (
          <MarkdownContent content={project.description.trim()} listen={false} className="text-sm text-muted-foreground" />
        )}

        <div className="flex flex-wrap gap-2 max-md:*:flex-1">
          {onSave && (
            <Button
              type="button"
              variant={saved ? "secondary" : "outline"}
              className="h-11 sm:h-11 gap-2 md:h-8"
              onClick={onSave}
              disabled={saved || saving}
              aria-label={saved ? `${project.title} is saved` : `Save ${project.title}`}
            >
              {saved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
              {saved ? "Saved" : "Save project"}
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            className="h-11 sm:h-11 gap-2 md:h-8"
            onClick={copyBrief}
            aria-label={`Copy brief for ${project.title}`}
          >
            <Copy className="h-4 w-4" aria-hidden />
            {copied ? "Copied" : "Copy brief"}
          </Button>
          <span role="status" className="sr-only max-md:!flex-none">
            {copied ? `Brief for ${project.title} copied` : ""}
          </span>
          {onReject && !choosingReason && (
            <Button
              type="button"
              variant="ghost"
              className="h-11 sm:h-11 gap-2 md:h-8"
              onClick={() => setChoosingReason(true)}
              aria-expanded={choosingReason}
              aria-label={`Not for me: ${project.title}`}
            >
              <ThumbsDown className="h-4 w-4" aria-hidden />
              Not for me
            </Button>
          )}
        </div>
        {onReject && choosingReason && (
          <div role="group" aria-label={`Why is ${project.title} not for you?`} className="space-y-2 rounded-lg border p-3">
            <p className="text-sm font-medium">Why is this not for you? The next ideas will avoid it.</p>
            <div className="flex flex-wrap gap-2">
              {REJECT_REASONS.map((reason) => (
                <Button
                  key={reason.id}
                  type="button"
                  variant="outline"
                  className="h-11 sm:h-11 md:h-8"
                  onClick={() => onReject(reason.label)}
                >
                  {reason.label}
                </Button>
              ))}
              <Button type="button" variant="ghost" className="h-11 sm:h-11 md:h-8" onClick={() => setChoosingReason(false)}>
                Cancel
              </Button>
            </div>
          </div>
        )}

        <Accordion type="multiple" defaultValue={["Key concepts"]} className="w-full">
          <ListSection icon={BookOpen} title="Key concepts" items={project.key_concepts} />
          <ListSection icon={ListChecks} title="Prerequisites" items={project.prerequisites} />
          <ListSection icon={Package} title="Deliverables" items={project.deliverables} />
          <ListSection icon={Flag} title="Stretch goals" items={project.stretch_goals} />
        </Accordion>
      </CardContent>
    </Card>
  );
}

function toMarkdown(projects: ProjectRecommendation[], advice?: string): string {
  const list = (title: string, items: string[]) =>
    items.length > 0 ? `**${title}**\n${items.map((item) => `- ${item}`).join("\n")}\n\n` : "";
  const body = projects
    .map(
      (p, i) =>
        `## ${i + 1}. ${p.title}\n\n${p.description.trim()}\n\n` +
        list("Key concepts", p.key_concepts) +
        list("Prerequisites", p.prerequisites) +
        list("Deliverables", p.deliverables) +
        list("Stretch goals", p.stretch_goals),
    )
    .join("\n");
  return advice?.trim() ? `${body}\n## Advice\n\n${advice.trim()}\n` : body;
}

/** Shows one generated project at a time, with left and right buttons to move between them. */
function ProjectCarousel({
  projects,
  savedKeys,
  onSave,
  saving,
  onReject,
}: {
  projects: ProjectRecommendation[];
  savedKeys: ReadonlySet<string>;
  onSave?: (project: ProjectRecommendation) => void;
  saving: boolean;
  onReject?: (project: ProjectRecommendation, reason: string) => void;
}) {
  const [position, setPosition] = useState(0);
  // A new batch can be shorter than the last one, so keep the position in range.
  const current = Math.min(position, projects.length - 1);
  const project = projects[current];
  const total = projects.length;

  return (
    <section aria-roledescription="carousel" aria-label="Generated projects" className="space-y-3 max-md:flex max-md:flex-col max-md:gap-3 max-md:space-y-0">
      <nav
        aria-label="Project navigation"
        className="flex items-center justify-between gap-2 max-md:sticky max-md:bottom-0 max-md:z-10 max-md:order-last max-md:border-t max-md:border-border max-md:bg-background/95 max-md:pt-2 max-md:pb-[max(0.5rem,env(safe-area-inset-bottom))] max-md:backdrop-blur"
      >
        <Button
          type="button"
          variant="outline"
          className="h-11 sm:h-11 gap-1 max-md:min-w-11 md:h-8"
          disabled={current === 0}
          onClick={() => setPosition(current - 1)}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden />
          <span className="max-sm:sr-only">Previous</span>
        </Button>
        <p className="text-sm text-muted-foreground" aria-live="polite">
          Project {current + 1} of {total}
        </p>
        <Button
          type="button"
          variant="outline"
          className="h-11 sm:h-11 gap-1 max-md:min-w-11 md:h-8"
          disabled={current >= total - 1}
          onClick={() => setPosition(current + 1)}
        >
          <span className="max-sm:sr-only">Next</span>
          <ChevronRight className="h-4 w-4" aria-hidden />
        </Button>
      </nav>
      <ProjectCard
        key={`${titleKey(project.title)}-${current}`}
        project={project}
        index={current}
        saved={savedKeys.has(titleKey(project.title))}
        onSave={onSave ? () => onSave(project) : undefined}
        saving={saving}
        onReject={onReject ? (reason) => onReject(project, reason) : undefined}
      />
    </section>
  );
}

export interface ProjectRecommenderResultProps {
  projects: ProjectRecommendation[];
  advice?: string;
  /** Title keys (see titleKey) of projects already in the saved list. */
  savedKeys: ReadonlySet<string>;
  /** Saves one project. Omit to hide the Save buttons. */
  onSave?: (project: ProjectRecommendation) => void;
  /** Disables Save while a save is in flight. */
  saving?: boolean;
  /** Re-runs generation for this batch. Omit to hide the action. */
  onRegenerate?: () => void;
  busy?: boolean;
  /** Extra buttons shown in the same row as the result actions. */
  extraActions?: ReactNode;
  /** Called when the learner rejects an idea. Omit to hide "Not for me". */
  onReject?: (project: ProjectRecommendation, reason: string) => void;
  /** Ideas the server removed because they repeated an earlier one. */
  repeatsRemoved?: number;
}

export function ProjectRecommenderResult({
  projects,
  advice,
  savedKeys,
  onSave,
  saving = false,
  onRegenerate,
  busy = false,
  extraActions,
  onReject,
  repeatsRemoved = 0,
}: ProjectRecommenderResultProps) {
  return (
    <div id="generated-projects" className="scroll-mt-20 space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="outline" className="gap-1">
          <Sparkles className="h-3 w-3" aria-hidden />
          AI-generated. Check before you commit.
        </Badge>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {extraActions}
        <ResultActions
          getText={() => toMarkdown(projects, advice)}
          filename="project-ideas"
          onRegenerate={onRegenerate}
          disabled={busy}
        />
      </div>
      {repeatsRemoved > 0 && (
        <p role="status" className="text-sm text-muted-foreground">
          {repeatsRemoved} idea{repeatsRemoved === 1 ? " repeated" : "s repeated"} an earlier one and {repeatsRemoved === 1 ? "was" : "were"} removed.
        </p>
      )}
      {projects.length === 0 ? (
        <p className="text-sm text-muted-foreground">No new projects were returned. Try generating again.</p>
      ) : (
        <ProjectCarousel
          projects={projects}
          savedKeys={savedKeys}
          onSave={onSave}
          saving={saving}
          onReject={onReject}
        />
      )}

      {advice?.trim() && (
        <ResultCallout icon={Lightbulb} title="Advice" tone="success">
          <MarkdownContent content={advice.trim()} />
        </ResultCallout>
      )}
    </div>
  );
}
