// src/features/learning/key-points/components/KeyPointsPage.tsx
// Adopted design (design-lab, 2026-12-30). Differs on purpose: after the map is made, the points still to learn
// come first with a "Next up" pointer and a progress bar, ticked points fold into one group at the bottom, the empty
// state offers example topics that fill the form in one tap, and the tick button keeps one fixed label.
// Still the same two-pass flow, form and saved sessions. Only the explanation is generated on request.
/**
 * Key Points tool page. Two passes: first the summary and the main point of
 * each concept (fast), then detail for only the concepts the learner expands.
 * The learner ticks "I get this" per point to see what is left. Prefilled, saved form.
 */
"use client";

import { useState } from "react";
import { Wand2 } from "lucide-react";
import type { z } from "zod";
import { AtoZRequestSchema } from "@/features/learning/explainer/types";
import type { KeyPointsState } from "../types";
import { isRoadmapState } from "../lib/roadmap";
import { unwrap } from "@/features/learning/explainer/lib/result";
import { keyPointsAction, keyPointsDetailAction } from "../actions/key-points";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { InputField, CustomSelectField } from "@/features/learning/explainer/components/fields";
import { KeyPointsResult } from "./KeyPointsResult";
import { expertiseLevelOptions, roadmapStyleOptions } from "@/features/learning/explainer/lib/options";
import { RANDOM_CHOICE } from "@/lib/random-choice";
import { isSessionWorkActive, trackSessionWork } from "@/features/sessions/components/tool-sessions";

type KeyPointsFormValues = z.infer<typeof AtoZRequestSchema>;

/** Session list id for this tool. The route wraps the page in ToolSessions with this id. */
export const KEY_POINTS_TOOL_ID = "learning.key-points";

const STORAGE_KEY = "learning.explainer.atozpointer.v1";

/** Starting topics for the empty state. Tapping one only fills the form, so no model call happens yet. */
const EXAMPLE_TOPICS = ["UI vs UX differences", "Photosynthesis basics", "How vaccines work"];

const DEFAULTS: KeyPointsFormValues = {
  topic: "UI vs UX differences",
  expertise_level: "beginner",
  explanation_style: RANDOM_CHOICE,
};

const toMessage = (err: unknown) =>
  // fetch failures are TypeErrors with browser wording.
  err instanceof Error && !(err instanceof TypeError) ? err.message : "Could not reach the server. Please try again.";

export function KeyPointsPage() {
  const persisted = usePersistedForm<KeyPointsFormValues, KeyPointsState>({
    schema: AtoZRequestSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const state = isRoadmapState(persisted.result) ? persisted.result : null;

  const [pointsPending, setPointsPending] = useState(false);
  const [expanding, setExpanding] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pointErrors, setPointErrors] = useState<Record<number, string>>({});
  // Bumped on every new roadmap so the result panel resets its open/closed state.
  const [runId, setRunId] = useState(0);

  const errors = persisted.form.formState.errors;

  async function onGenerate(values: KeyPointsFormValues) {
    // A new map replaces explanations and ticks. Ask first.
    const hasProgress = state?.knowledge_roadmap.some((point) => point.detail || point.understood);
    if (hasProgress && !window.confirm(`Replace the points for "${state?.topic}"? Its explanations and ticks will be lost.`)) {
      return;
    }
    setError(null);
    setPointErrors({});
    setPointsPending(true);
    const done = trackSessionWork(KEY_POINTS_TOOL_ID);
    try {
      const points = await unwrap(keyPointsAction(values));
      persisted.setResult({
        topic: values.topic,
        expertise_level: values.expertise_level,
        explanation_style: points.explanation_style,
        summary: points.summary,
        knowledge_roadmap: points.knowledge_roadmap.map((point) => ({ ...point, detail: null })),
      });
      setRunId((id) => id + 1);
    } catch (err) {
      setError(toMessage(err));
    } finally {
      done();
      setPointsPending(false);
    }
  }

  async function onExpand(index: number) {
    const point = state?.knowledge_roadmap[index];
    if (!state || !point) return;
    setPointErrors((current) => ({ ...current, [index]: "" }));
    setExpanding((list) => [...list, index]);
    const done = trackSessionWork(KEY_POINTS_TOOL_ID);
    try {
      const detail = await unwrap(keyPointsDetailAction({
        topic: state.topic,
        expertise_level: state.expertise_level,
        explanation_style: state.explanation_style,
        concept: point.concept,
        main_point: point.main_point,
      }));
      // Merge into the latest saved roadmap, so overlapping expansions do not overwrite each other.
      // If the learner generated a new roadmap meanwhile, drop this detail instead of attaching it to a different concept.
      persisted.setResult((previous) => {
        if (!previous || !isRoadmapState(previous)) return previous;
        const target = previous.knowledge_roadmap[index];
        if (previous.topic !== state.topic || target?.concept !== point.concept) return previous;
        return {
          ...previous,
          knowledge_roadmap: previous.knowledge_roadmap.map((item, i) => (i === index ? { ...item, detail } : item)),
        };
      });
    } catch (err) {
      setPointErrors((current) => ({ ...current, [index]: toMessage(err) }));
    } finally {
      done();
      setExpanding((list) => list.filter((i) => i !== index));
    }
  }

  function onToggleUnderstood(index: number) {
    persisted.setResult((previous) =>
      previous && isRoadmapState(previous)
        ? {
            ...previous,
            knowledge_roadmap: previous.knowledge_roadmap.map((item, i) =>
              i === index ? { ...item, understood: !item.understood } : item,
            ),
          }
        : previous,
    );
  }

  // Work can still be running after the learner came back to this page (its session stays locked until it ends).
  const working = pointsPending || (expanding.length === 0 && isSessionWorkActive(KEY_POINTS_TOOL_ID));
  const isPending = working || expanding.length > 0;

  return (
    <ExplainerPageShell
      title="Key Points"
      hideHeading
      description="Grasp the core of a topic fast. Read the main points, explain only the ones you need, and tick off what you know."
      headerAction={
        <DraftStatus
          status={persisted.status}
          onReset={persisted.resetDraft}
          onClear={persisted.clearDraft}
          disabled={isPending}
        />
      }
      busy={working}
      busyLabel="Mapping main points…"
      hasResult={Boolean(state)}
      form={
        <form onSubmit={persisted.form.handleSubmit(onGenerate)} className="space-y-4">
          <InputField
            label="Topic"
            htmlFor="topic"
            placeholder="e.g. UI vs UX differences"
            disabled={working}
            {...persisted.form.register("topic")}
            error={errors.topic?.message}
          />
          <CustomSelectField
            label="Expertise Level"
            name="expertise_level"
            htmlFor="expertise_level"
            control={persisted.form.control}
            options={expertiseLevelOptions}
            disabled={working}
            error={errors.expertise_level?.message}
            customPlaceholder="e.g. postgraduate"
          />
          <CustomSelectField
            label="Explanation Style"
            name="explanation_style"
            htmlFor="explanation_style"
            control={persisted.form.control}
            options={roadmapStyleOptions}
            disabled={working}
            error={errors.explanation_style?.message}
            customPlaceholder="e.g. history-first"
          />
          <FormActions
            isPending={working}
            disabled={isPending}
            error={error}
            submitLabel="Show main points"
            submitPendingLabel="Mapping…"
            note="AI-generated. Your topic and settings are sent to an AI model."
          />
          {!state && (
            <div className="space-y-2 pt-1">
              <p className="text-xs font-medium text-muted-foreground">Or start with one of these</p>
              <div className="flex flex-wrap gap-2">
                {EXAMPLE_TOPICS.map((example) => (
                  <Button
                    key={example}
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={working}
                    onClick={() => persisted.form.setValue("topic", example, { shouldDirty: true, shouldValidate: true })}
                    className="min-h-11 md:min-h-8"
                  >
                    {example}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </form>
      }
      result={
        state ? (
          <KeyPointsResult
            key={runId}
            state={state}
            expanding={expanding}
            errors={pointErrors}
            onExpand={onExpand}
            onToggleUnderstood={onToggleUnderstood}
            busy={isPending}
            onRegenerate={() => void persisted.form.handleSubmit(onGenerate)()}
          />
        ) : (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center gap-3 py-8 text-center sm:py-12">
              <Wand2 className="h-8 w-8 text-muted-foreground/50" aria-hidden />
              <p className="text-sm font-medium">No main points yet</p>
              <p className="max-w-sm text-sm text-muted-foreground">
                Enter a topic and choose Show main points. You get a short summary and a list you can work through one point at a time.
              </p>
            </CardContent>
          </Card>
        )
      }
    />
  );
}
