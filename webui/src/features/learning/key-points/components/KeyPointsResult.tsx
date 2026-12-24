// src/features/learning/key-points/components/KeyPointsResult.tsx
/**
 * Renders the roadmap in two levels: the summary and the main point of each
 * concept, visible at once. Each concept expands on demand into a detailed
 * explanation, which is generated only when the learner opens it.
 */
"use client";

import { useState } from "react";
import { AlertTriangle, BookOpen, ChevronDown, ChevronUp, Lightbulb, Loader2, ListTree } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ResultCallout } from "@/features/learning/explainer/components/ResultCallout";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import type { RoadmapState } from "@/features/learning/explainer/types";

interface KeyPointsResultProps {
  state: RoadmapState;
  /** Indexes of concepts whose detail is being generated right now. */
  expanding: number[];
  error: string | null;
  onExpand: (index: number) => void;
  /** True while any run is in progress. Disables the result actions. */
  busy: boolean;
  onRegenerate: () => void;
}

/** Plain-text copy of the roadmap, including any details the learner has opened. */
function roadmapToMarkdown(state: RoadmapState): string {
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

export function KeyPointsResult({ state, expanding, error, onExpand, busy, onRegenerate }: KeyPointsResultProps) {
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

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ListTree className="h-4 w-4 text-primary" />
            Main points
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            AI-generated. Your topic and settings are sent to the model. Expanding a point sends that point to the model for its details.
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          {state.knowledge_roadmap.length === 0 ? (
            <p className="text-sm text-muted-foreground">No main points came back. Use Regenerate to try again.</p>
          ) : (
            state.knowledge_roadmap.map((point, index) => {
              const isOpen = open.includes(index);
              const isLoading = expanding.includes(index);
              const detail = point.detail ?? null;
              return (
                <div key={`${point.concept}-${index}`} className="rounded-lg border">
                  <div className="flex items-start gap-3 p-3">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{point.concept}</p>
                      <MarkdownContent content={point.main_point} listen={false} className="text-sm text-muted-foreground" />
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => toggle(index)}
                      aria-expanded={isOpen}
                      aria-controls={isOpen ? `key-point-panel-${index}` : undefined}
                      aria-label={`${isOpen ? "Hide" : "Explain"} ${point.concept}`}
                      className="min-h-11 shrink-0 gap-1 sm:min-h-8"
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
                      {!isLoading && !detail && (
                        <div className="flex items-center gap-3 text-sm">
                          <span className="text-muted-foreground">No details yet.</span>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => onExpand(index)}
                            className="min-h-11 sm:min-h-8"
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

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
