// src/features/learning/key-points/components/KeyPointsResult.tsx
/**
 * Renders the roadmap in two levels: the summary and the main point of each
 * concept, visible at once. Each concept expands on demand into a detailed
 * explanation, which is generated only when the learner opens it.
 *
 * Points still to learn come first, with a "Next up" pointer. Points the learner
 * has ticked fold into one group at the bottom. Each point keeps its original number.
 */
"use client";

import { useState } from "react";
import { AlertTriangle, BookOpen, Check, ChevronDown, ChevronUp, Lightbulb, Loader2, ListTree, PartyPopper } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ResultCallout } from "@/features/learning/explainer/components/ResultCallout";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import type { KeyPointsState } from "../types";
import { roadmapProgress, roadmapToMarkdown, splitByUnderstood } from "../lib/roadmap";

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

const pointId = (index: number) => `key-point-${index}`;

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

  /** Opens the next point (if it is not open yet) and brings it into view. */
  function goToNext(index: number) {
    if (!open.includes(index)) toggle(index);
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(pointId(index))?.scrollIntoView({ block: "start", behavior: reduceMotion ? "auto" : "smooth" });
  }

  const progress = roadmapProgress(state.knowledge_roadmap);
  const { open: toLearn, done } = splitByUnderstood(state.knowledge_roadmap);
  const percent = progress.total === 0 ? 0 : Math.round((progress.understood / progress.total) * 100);
  const allUnderstood = progress.total > 0 && progress.nextIndex === null;

  function renderPoint(index: number) {
    const point = state.knowledge_roadmap[index];
    const isOpen = open.includes(index);
    const isLoading = expanding.includes(index);
    const detail = point.detail ?? null;
    const understood = Boolean(point.understood);
    return (
      <div key={`${point.concept}-${index}`} id={pointId(index)} className="scroll-mt-24 rounded-lg border bg-card">
        <div className="flex items-start gap-3 p-3">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
            {index + 1}
          </span>
          <div className="min-w-0 flex-1">
            <p className="break-words font-medium">{point.concept}</p>
            <MarkdownContent content={point.main_point} listen={false} className="text-sm text-muted-foreground" />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t px-3 py-2">
          <Button
            type="button"
            variant={understood ? "secondary" : "outline"}
            size="sm"
            aria-pressed={understood}
            onClick={() => onToggleUnderstood(index)}
            className="min-h-11 gap-1.5 md:min-h-8"
          >
            <Check className={understood ? "size-4 text-success" : "size-4 text-muted-foreground"} aria-hidden />
            I get this
            <span className="sr-only">: {point.concept}</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => toggle(index)}
            aria-expanded={isOpen}
            aria-controls={isOpen ? `key-point-panel-${index}` : undefined}
            aria-label={`${isOpen ? "Hide" : "Explain"} ${point.concept}`}
            className="min-h-11 gap-1 md:min-h-8"
          >
            {isOpen ? <ChevronUp className="size-4" aria-hidden /> : <ChevronDown className="size-4" aria-hidden />}
            {isOpen ? "Hide" : "Explain"}
          </Button>
        </div>

        {isOpen && (
          <div id={`key-point-panel-${index}`} className="space-y-3 border-t px-3 pb-3 pt-3">
            {isLoading && (
              <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden />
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
              <div className="flex flex-wrap items-center gap-3 text-sm">
                {!errors[index] && <span className="text-muted-foreground">No details yet.</span>}
                <Button size="sm" variant="secondary" onClick={() => onExpand(index)} className="min-h-11 md:min-h-8">
                  Try again
                </Button>
              </div>
            )}
            {detail && (
              <>
                <p className="text-xs text-muted-foreground">AI-generated explanation.</p>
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

      <Card className="max-md:overflow-visible max-md:rounded-none max-md:bg-transparent max-md:py-0 max-md:ring-0">
        <CardHeader className="max-md:px-0">
          <CardTitle className="flex items-center gap-2">
            <ListTree className="h-4 w-4 text-primary" aria-hidden />
            Main points
            <span className="ml-auto text-xs font-normal tabular-nums text-muted-foreground">
              {progress.understood} of {progress.total} understood
            </span>
          </CardTitle>
          <div
            role="progressbar"
            aria-label="Points understood"
            aria-valuemin={0}
            aria-valuemax={progress.total}
            aria-valuenow={progress.understood}
            aria-valuetext={`${progress.understood} of ${progress.total} understood`}
            className="h-2 w-full overflow-hidden rounded-full bg-muted"
          >
            <div
              className="h-full rounded-full bg-primary motion-safe:transition-[width] motion-safe:duration-300"
              style={{ width: `${percent}%` }}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            AI-generated, so check anything important. Explain sends that point to the model.
          </p>
        </CardHeader>
        <CardContent className="space-y-3 max-md:px-0">
          {progress.total === 0 ? (
            <p className="text-sm text-muted-foreground">No main points came back. Use Regenerate to try again.</p>
          ) : (
            <>
              {allUnderstood && (
                <ResultCallout icon={PartyPopper} title="You have the whole map" tone="success">
                  <p>
                    Every point is ticked. To go further, change the topic in the form, or use Regenerate for a
                    different angle on the same topic.
                  </p>
                </ResultCallout>
              )}

              {progress.nextIndex !== null && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-primary/30 bg-primary/5 p-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wide text-primary">Next up</p>
                    <p className="break-words text-sm font-medium">
                      {progress.nextIndex + 1}. {state.knowledge_roadmap[progress.nextIndex].concept}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => goToNext(progress.nextIndex as number)}
                    className="min-h-11 md:min-h-8"
                  >
                    {open.includes(progress.nextIndex) ? "Go to it" : "Explain next"}
                  </Button>
                </div>
              )}

              {toLearn.map(renderPoint)}

              {done.length > 0 && (
                <details className="group rounded-lg border border-dashed">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-3 text-sm font-medium text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                    <ChevronDown className="size-4 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden />
                    Understood ({done.length})
                  </summary>
                  <div className="space-y-3 p-3 pt-0">{done.map(renderPoint)}</div>
                </details>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
