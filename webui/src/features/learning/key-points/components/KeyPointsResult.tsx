// src/features/learning/key-points/components/KeyPointsResult.tsx
/**
 * Renders the roadmap in two levels: the summary and the main point of each
 * concept, visible at once. Each concept expands on demand into a detailed
 * explanation, which is generated only when the learner opens it.
 */
"use client";

import { useState } from "react";
import { AlertTriangle, BookOpen, Check, ChevronDown, ChevronUp, Lightbulb, Loader2, ListTree } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ResultCallout } from "@/features/learning/explainer/components/ResultCallout";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import type { KeyPointsState } from "../types";

interface KeyPointsResultProps {
  state: KeyPointsState;
  /** Indexes of concepts whose detail is being generated right now. */
  expanding: number[];
  /** Why a point could not be explained, by index. */
  errors: Record<number, string>;
  onExpand: (index: number) => void;
  onToggleUnderstood: (index: number) => void;
  /** True while any run is in progress. Disables the result actions. */
  busy: boolean;
  onRegenerate: () => void;
}

/** Plain-text copy of the roadmap, including any details the learner has opened. */
function roadmapToMarkdown(state: KeyPointsState): string {
  const points = state.knowledge_roadmap
    .map((point, i) => {
      const lines = [`### ${i + 1}. ${point.concept}`, "", point.main_point];
      if (point.detail) {
        lines.push("", point.detail.detailed_explanation, "", `**Practical example:** ${point.detail.practical_example}`);
      }
      return lines.join("\n");
    })
    .join("\n\n");
  return `## Summary\n\n${state.summary}\n\n## Main points\n\n${points}\n`;
}

export function KeyPointsResult({ state, expanding, errors, onExpand, onToggleUnderstood, busy, onRegenerate }: KeyPointsResultProps) {
  // Concepts the learner has opened. Opened ones keep their detail once it exists.
  const [open, setOpen] = useState<number[]>(() =>
    state.knowledge_roadmap.flatMap((point, i) => (point.detail ? [i] : [])),
  );

  function toggle(index: number) {
    if (open.includes(index)) {
      setOpen((list) => list.filter((i) => i !== index));
      return;
    }
    setOpen((list) => [...list, index]);
    if (!state.knowledge_roadmap[index].detail && !expanding.includes(index)) onExpand(index);
  }

  const understood = state.knowledge_roadmap.filter((point) => point.understood).length;

  return (
    <div className="space-y-4">
      <ResultActions
        filename={`key-points-${state.topic}`}
        getText={() => roadmapToMarkdown(state)}
        onRegenerate={onRegenerate}
        disabled={busy}
      />
      <ResultCallout icon={BookOpen} title="Summary" tone="info">
        <MarkdownContent content={state.summary} />
      </ResultCallout>

      <Card className="max-md:overflow-visible max-md:rounded-none max-md:bg-transparent max-md:py-0 max-md:ring-0">
        <CardHeader className="max-md:px-0">
          <CardTitle className="flex items-center gap-2">
            <ListTree className="h-4 w-4 text-primary" />
            Main points
            <span className="ml-auto text-xs font-normal tabular-nums text-muted-foreground">
              {understood} of {state.knowledge_roadmap.length} understood
            </span>
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            AI-generated, so check anything important. Explain sends that point to the model.
          </p>
        </CardHeader>
        <CardContent className="space-y-3 max-md:px-0">
          {state.knowledge_roadmap.length === 0 ? (
            <p className="text-sm text-muted-foreground">No main points came back. Use Regenerate to try again.</p>
          ) : (
            state.knowledge_roadmap.map((point, index) => {
              const isOpen = open.includes(index);
              const isLoading = expanding.includes(index);
              const detail = point.detail ?? null;
              return (
                <div key={`${point.concept}-${index}`} className="rounded-lg border">
                  <div className="flex items-start gap-3 p-3 max-md:grid max-md:grid-cols-[auto_minmax(0,1fr)] max-md:gap-y-1">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="break-words font-medium">{point.concept}</p>
                      <MarkdownContent content={point.main_point} listen={false} className="text-sm text-muted-foreground" />
                      <Button
                        type="button"
                        variant={point.understood ? "secondary" : "ghost"}
                        size="sm"
                        aria-pressed={Boolean(point.understood)}
                        aria-label={`I understand ${point.concept}`}
                        onClick={() => onToggleUnderstood(index)}
                        className="mt-1 min-h-11 gap-1 text-xs md:min-h-7"
                      >
                        <Check className={point.understood ? "h-3.5 w-3.5 text-success" : "h-3.5 w-3.5"} aria-hidden />
                        {point.understood ? "Understood" : "I get this"}
                      </Button>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => toggle(index)}
                      aria-expanded={isOpen}
                      aria-controls={isOpen ? `key-point-panel-${index}` : undefined}
                      aria-label={`${isOpen ? "Hide" : "Explain"} ${point.concept}`}
                      className="min-h-11 shrink-0 gap-1 max-md:col-start-2 max-md:w-full md:min-h-8"
                    >
                      {isOpen ? <ChevronUp className="h-4 w-4" aria-hidden /> : <ChevronDown className="h-4 w-4" aria-hidden />}
                      {isOpen ? "Hide" : "Explain"}
                    </Button>
                  </div>

                  {isOpen && (
                    <div id={`key-point-panel-${index}`} className="space-y-3 border-t px-3 pb-3 pt-3 sm:pl-12">
                      {isLoading && (
                        <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Explaining {point.concept}…
                        </p>
                      )}
                      {!isLoading && errors[index] && (
                        <p role="alert" className="flex items-start gap-2 text-sm text-destructive">
                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                          {errors[index]}
                        </p>
                      )}
                      {!isLoading && !detail && (
                        <div className="flex items-center gap-3 text-sm">
                          <span className="text-muted-foreground">No details yet.</span>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => onExpand(index)}
                            className="min-h-11 md:min-h-8"
                          >
                            Try again
                          </Button>
                        </div>
                      )}
                      {detail && (
                        <>
                          <MarkdownContent content={detail.detailed_explanation} />
                          <ResultCallout icon={Lightbulb} title="Practical example" tone="success">
                            <MarkdownContent content={detail.practical_example} />
                          </ResultCallout>
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </CardContent>
      </Card>

    </div>
  );
}
