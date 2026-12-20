// src/features/learning/explainer/components/pages/CourseBuilderPage.tsx
/**
 * Course Builder tool page. The tutorial is built one chapter at a time:
 * the outline comes first, then chapter 1, then the learner asks for each next
 * chapter (optionally saying what they expect in it). Prefilled, localStorage-persisted form.
 */
"use client";

import { useState } from "react";
import type { z } from "zod";
import { TutorialRequestSchema, type TutorialChapter, type TutorialState } from "@/features/learning/explainer/types";
import { courseChapterAction, coursePlanAction } from "../actions/course";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { InputField, CustomSelectField } from "@/features/learning/explainer/components/fields";
import { CourseResult } from "./CourseResult";
import { expertiseLevelOptions, explanationStyleOptions } from "@/features/learning/explainer/lib/options";
import { RANDOM_CHOICE } from "@/lib/random-choice";
import { isSessionWorkActive, trackSessionWork } from "@/features/sessions/components/tool-sessions";

type CourseFormValues = z.infer<typeof TutorialRequestSchema>;
type Busy = "plan" | "chapter" | null;

/** Session list id for this tool. The route wraps the page in ToolSessions with this id. */
export const COURSE_BUILDER_TOOL_ID = "learning.course-builder";

const STORAGE_KEY = "learning.explainer.atoz.v1";

const DEFAULTS: CourseFormValues = {
  topic: "FastAPI Architecture",
  expertise_level: "intermediate",
  explanation_style: RANDOM_CHOICE,
};

/** Drafts saved by the old one-shot tutorial have a different shape. Ignore them. */
function isTutorialState(value: unknown): value is TutorialState {
  if (!value || typeof value !== "object") return false;
  const state = value as Partial<TutorialState>;
  return Array.isArray(state.outline) && Array.isArray(state.chapters) && typeof state.topic === "string";
}

export function CourseBuilderPage() {
  const persisted = usePersistedForm<CourseFormValues, TutorialState>({
    schema: TutorialRequestSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const state = isTutorialState(persisted.result) ? persisted.result : null;

  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState<string | null>(null);
  const [nextRequest, setNextRequest] = useState("");

  const errors = persisted.form.formState.errors;

  /** Writes the next chapter in the outline and appends it to `base`. */
  async function writeChapter(base: TutorialState, learnerRequest: string) {
    const index = base.chapters.length;
    setBusy("chapter");
    const body = await courseChapterAction({
      topic: base.topic,
      expertise_level: base.expertise_level,
      explanation_style: base.explanation_style,
      outline: base.outline,
      chapter_index: index,
      learner_request: learnerRequest,
    });
    const chapter: TutorialChapter = { ...body, title: base.outline[index], learner_request: learnerRequest };
    persisted.setResult({ ...base, chapters: [...base.chapters, chapter] });
    setNextRequest("");
  }

  async function runStep(step: () => Promise<void>) {
    setError(null);
    const done = trackSessionWork(COURSE_BUILDER_TOOL_ID);
    try {
      await step();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      done();
      setBusy(null);
    }
  }

  const onGenerate = (values: CourseFormValues) =>
    runStep(async () => {
      setBusy("plan");
      const plan = await coursePlanAction(values);
      const base: TutorialState = {
        topic: values.topic,
        expertise_level: values.expertise_level,
        explanation_style: plan.explanation_style,
        outline: plan.knowledge_graph_outline,
        prerequisites: plan.core_prerequisites,
        chapters: [],
      };
      persisted.setResult(base);
      await writeChapter(base, "");
    });

  const onNextChapter = () => {
    if (!state || busy) return;
    void runStep(() => writeChapter(state, nextRequest.trim()));
  };

  // A chapter can still be writing after the learner came back to this page (its session stays locked until it ends).
  const working: Busy = busy ?? (isSessionWorkActive(COURSE_BUILDER_TOOL_ID) ? "chapter" : null);
  const isPending = working !== null;

  return (
    <ExplainerPageShell
      title="Course Builder"
      description="Get the outline first, then read one chapter at a time. Ask for the next chapter whenever you are ready, and say what you expect in it."
      headerAction={
        <DraftStatus
          status={persisted.status}
          onReset={persisted.resetDraft}
          onClear={persisted.clearDraft}
          disabled={isPending}
        />
      }
      busy={isPending}
      busyLabel={busy === "plan" ? "Planning chapters…" : "Writing chapter…"}
      hasResult={Boolean(state)}
      form={
        <form onSubmit={persisted.form.handleSubmit(onGenerate)} className="space-y-4">
          <InputField
            label="Topic"
            htmlFor="topic"
            placeholder="e.g. FastAPI Architecture"
            disabled={isPending}
            {...persisted.form.register("topic")}
            error={errors.topic?.message}
          />
          <CustomSelectField
            label="Expertise Level"
            name="expertise_level"
            htmlFor="expertise_level"
            control={persisted.form.control}
            options={expertiseLevelOptions}
            disabled={isPending}
            error={errors.expertise_level?.message}
            customPlaceholder="e.g. postgraduate"
          />
          <CustomSelectField
            label="Explanation Style"
            name="explanation_style"
            htmlFor="explanation_style"
            control={persisted.form.control}
            options={explanationStyleOptions}
            disabled={isPending}
            error={errors.explanation_style?.message}
            hint="Random picks a style for you. Choose Other / Custom to type your own."
            customPlaceholder="e.g. history-first"
          />
          <FormActions
            isPending={busy === "plan"}
            disabled={isPending && busy !== "plan"}
            error={state ? null : error}
            submitLabel="Create Outline & Chapter 1"
            submitPendingLabel="Planning…"
          />
        </form>
      }
      result={
        state ? (
          <CourseResult
            state={state}
            busy={working}
            error={state ? error : null}
            nextRequest={nextRequest}
            onNextRequestChange={setNextRequest}
            onNextChapter={onNextChapter}
          />
        ) : (
          <EmptyResult
            title="No tutorial yet"
            description="Fill in the form to get the outline and the first chapter."
          />
        )
      }
    />
  );
}
