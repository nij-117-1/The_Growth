// src/features/learning/resource-suggestor/components/results/ResourceSuggestorResult.tsx
/**
 * Renders the Resource Suggestor output: a learning path summary callout,
 * a stack of resource cards (each with collapsible details, save and done
 * controls), refine buttons, and a next-steps callout at the bottom.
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
import {
  BookMarked,
  Bookmark,
  CheckCircle2,
  Clock,
  ExternalLink,
  Lightbulb,
  Route,
  Target,
  User,
} from "lucide-react";
import type { RefinementId, ResourceItem, ResourceSuggestorResponse } from "../../types";
import { REFINEMENTS } from "../../lib/refinements";

const URL_PATTERN = /(https?:\/\/[^\s)]+)/;
const REFINE_IDS = Object.keys(REFINEMENTS) as RefinementId[];

/** Renders access info as text, turning any http(s) URL into a link the user can open. */
function AccessInfo({ text }: { text: string }) {
  const parts = text.split(URL_PATTERN);
  return (
    <>
      {parts.map((part, i) =>
        URL_PATTERN.test(part) ? (
          <a
            key={i}
            href={part}
            target="_blank"
            rel="noopener noreferrer"
            className="break-all text-primary underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
          >
            {part}
          </a>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

export type ResourceProgressPatch = Partial<Pick<ResourceItem, "saved" | "done">>;

function ResourceCard({
  resource,
  index,
  onProgress,
}: {
  resource: ResourceItem;
  index: number;
  onProgress: (patch: ResourceProgressPatch) => void;
}) {
  const saved = resource.saved === true;
  const done = resource.done === true;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
            {index + 1}
          </span>
          <span className="min-w-0 flex-1">{resource.title}</span>
          <Badge variant="secondary" className="ml-auto shrink-0 capitalize">
            {resource.type.replace(/_/g, " ")}
          </Badge>
          {resource.url && (
            <Badge variant={resource.verified ? "default" : "outline"} className="shrink-0">
              {resource.verified ? "Verified link" : "Unverified"}
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
          <span className="flex items-center gap-1">
            <User className="h-3.5 w-3.5" />
            {resource.author_or_creator}
          </span>
          <span className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {resource.estimated_time}
          </span>
          <Badge variant="outline" className="capitalize">
            {resource.difficulty_level}
          </Badge>
        </div>

        {resource.description.trim() && (
          <MarkdownContent content={resource.description.trim()} listen={false} className="text-sm text-muted-foreground" />
        )}

        {resource.url && (
          <a
            href={resource.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 max-w-full items-center gap-1.5 break-all rounded-md border border-border bg-card px-3 text-sm text-primary underline-offset-2 hover:bg-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-8"
          >
            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <span className="min-w-0 break-all">{resource.url}</span>
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        )}

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant={saved ? "secondary" : "outline"}
            size="sm"
            aria-pressed={saved}
            onClick={() => onProgress({ saved: !saved })}
            className="min-h-11 gap-1.5 sm:min-h-8"
          >
            <Bookmark className={saved ? "fill-current" : undefined} aria-hidden />
            {saved ? "Saved" : "Save"}
          </Button>
          <Button
            type="button"
            variant={done ? "secondary" : "outline"}
            size="sm"
            aria-pressed={done}
            onClick={() => onProgress({ done: !done })}
            className="min-h-11 gap-1.5 sm:min-h-8"
          >
            <CheckCircle2 className={done ? "text-emerald-500" : undefined} aria-hidden />
            {done ? "Done" : "Mark done"}
          </Button>
        </div>

        <Accordion type="single" collapsible defaultValue="details" className="w-full">
          <AccordionItem value="details">
            <AccordionTrigger className="min-h-11 text-sm">
              <span className="flex items-center gap-2">
                <Target className="h-4 w-4 text-primary" />
                Why this is recommended
              </span>
            </AccordionTrigger>
            <AccordionContent>
              <MarkdownContent content={resource.why_recommended} listen={false} className="text-sm text-muted-foreground" />
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="prerequisites">
            <AccordionTrigger className="min-h-11 text-sm">
              <span className="flex items-center gap-2">
                <BookMarked className="h-4 w-4 text-primary" />
                Prerequisite knowledge
              </span>
            </AccordionTrigger>
            <AccordionContent>
              <MarkdownContent content={resource.prerequisite_knowledge} listen={false} className="text-sm text-muted-foreground" />
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="access">
            <AccordionTrigger className="min-h-11 text-sm">
              <span className="flex items-center gap-2">
                <ExternalLink className="h-4 w-4 text-primary" />
                How to access
              </span>
            </AccordionTrigger>
            <AccordionContent>
              <p className="break-words text-sm text-muted-foreground">
                <AccessInfo text={resource.access_info} />
              </p>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </CardContent>
    </Card>
  );
}

function toMarkdown(result: ResourceSuggestorResponse): string {
  const resources = result.recommended_resources
    .map(
      (r, i) =>
        `### ${i + 1}. ${r.title}\n\n${r.type.replace(/_/g, " ")} · ${r.author_or_creator} · ${r.estimated_time} · ${r.difficulty_level}\n\n${r.description.trim()}\n\n**Why:** ${r.why_recommended}\n\n**Prerequisites:** ${r.prerequisite_knowledge}\n\n**Access:** ${r.access_info}${r.url ? `\n\n**Link:** ${r.url}${r.verified ? " (from web search)" : " (not checked)"}` : ""}\n`
    )
    .join("\n");
  return [
    result.learning_path_summary.trim() && `## Learning Path Summary\n\n${result.learning_path_summary.trim()}`,
    resources && `## Resources\n\n${resources}`,
    result.next_steps.trim() && `## Next Steps\n\n${result.next_steps.trim()}`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

export function ResourceSuggestorResult({
  result,
  onRegenerate,
  onProgress,
  onRefine,
  busy = false,
}: {
  result: ResourceSuggestorResponse;
  onRegenerate?: () => void;
  /** Sets saved/done on one resource by index. */
  onProgress?: (index: number, patch: ResourceProgressPatch) => void;
  /** Re-runs generation with one extra constraint. */
  onRefine?: (refinement: RefinementId) => void;
  /** True while a run is in flight: blocks Regenerate and refine so two runs cannot overlap. */
  busy?: boolean;
}) {
  const total = result.recommended_resources.length;
  const doneCount = result.recommended_resources.filter((r) => r.done === true).length;
  // The fallback to AI only sets search_mode to "llm", so this is true only for runs that searched.
  const webVerified = result.search_mode === "web";

  return (
    <div className="space-y-4">
      <ResultActions
        getText={() => toMarkdown(result)}
        filename="learning-resources"
        onRegenerate={onRegenerate}
        disabled={busy}
      />
      {webVerified ? (
        <div className="space-y-2 text-xs text-muted-foreground">
          <p role="note">
            AI-generated, from web search. Each link was copied from a search result. Still check that the resource fits your needs.
          </p>
          {result.sources && result.sources.length > 0 && (
            <details className="rounded-md border border-border bg-card p-3">
              <summary className="min-h-11 cursor-pointer text-sm font-medium text-foreground sm:min-h-0">
                Search results used ({result.sources.length})
              </summary>
              <ul className="mt-2 space-y-2">
                {result.sources.map((source) => (
                  <li key={source.url} className="break-words text-sm">
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                    >
                      {source.title}
                    </a>
                    <span className="ml-2 text-muted-foreground">{source.host}</span>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      ) : (
        <p role="note" className="text-xs text-muted-foreground">
          AI only. These suggestions come from the model&apos;s own knowledge and were not checked against the web. Check that each title and link exists and fits your needs before you rely on it.
        </p>
      )}
      {result.search_note && (
        <p role="status" className="rounded-md border border-border bg-muted/40 p-3 text-sm text-muted-foreground">
          {result.search_note}
        </p>
      )}
      {result.learning_path_summary.trim() && (
        <ResultCallout icon={Route} title="Learning Path Summary" tone="info">
          <MarkdownContent content={result.learning_path_summary.trim()} />
        </ResultCallout>
      )}

      {onRefine && total > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium">Refine this list</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Refine this list">
            {REFINE_IDS.map((id) => (
              <Button
                key={id}
                type="button"
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={() => onRefine(id)}
                className="min-h-11 sm:min-h-8"
              >
                {REFINEMENTS[id].label}
              </Button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">Runs the suggestor again with that one change added. Each run is added to History.</p>
        </div>
      )}

      {total > 0 && (
        <p role="status" className="text-sm text-muted-foreground">
          {doneCount} of {total} done
        </p>
      )}

      <div className="space-y-4">
        {total === 0 ? (
          <p className="text-sm text-muted-foreground">
            No resources were returned. Use Regenerate, or add more detail under More options.
          </p>
        ) : (
          result.recommended_resources.map((resource, index) => (
            <ResourceCard
              key={`${resource.title}-${index}`}
              resource={resource}
              index={index}
              onProgress={(patch) => onProgress?.(index, patch)}
            />
          ))
        )}
      </div>

      {result.next_steps.trim() && (
        <ResultCallout icon={Lightbulb} title="Next Steps" tone="success">
          <MarkdownContent content={result.next_steps.trim()} />
        </ResultCallout>
      )}
    </div>
  );
}
