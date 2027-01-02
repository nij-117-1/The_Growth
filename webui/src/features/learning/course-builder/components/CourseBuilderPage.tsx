// src/features/learning/course-builder/components/CourseBuilderPage.tsx
/**
 * Course Builder tool page. The tutorial is built one chapter at a time:
 * the outline comes first, then chapter 1, then the learner asks for each next
 * chapter (optionally saying what they expect in it). The outline can be edited
 * (add, rename, reorder, remove, skip) without regenerating. Read chapters are kept.
 * Prefilled, localStorage-persisted form.
 */
"use client";

import { useState } from "react";
import type { z } from "zod";
import { TutorialRequestSchema, type TutorialChapter } from "@/features/learning/explainer/types";
import { unwrap } from "@/features/learning/explainer/lib/result";
import { courseChapterAction, coursePlanAction } from "../actions/course";
import { COURSE_BUILDER_TOOL_ID } from "../lib/tool-id";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyState } from "@/features/common/components/states";
import { ListOrdered } from "lucide-react";
import { InputField, CustomSelectField } from "@/features/learning/explainer/components/fields";
import { CourseResult } from "./CourseResult";
import { expertiseLevelOptions, explanationStyleOptions } from "@/features/learning/explainer/lib/options";
import { RANDOM_CHOICE } from "@/lib/random-choice";
import { isSessionWorkActive, trackSessionWork } from "@/features/sessions/components/tool-sessions";
import {
  LEARNER_REQUEST_MAX,
  addEntry,
  firstPendingIndex,
  getEntries,
  markRead,
  moveEntry,
  removeEntry,
  renameEntry,
  skipEntry,
  withEntries,
  type CourseEntry,
  type CourseState,
} from "../lib/course-state";

type CourseFormValues = z.infer<typeof TutorialRequestSchema>;
type Busy = "plan" | "chapter" | null;

export { COURSE_BUILDER_TOOL_ID };

const STORAGE_KEY = "learning.explainer.atoz.v1";

const DEFAULTS: CourseFormValues = {
  topic: "FastAPI Architecture",
  expertise_level: "intermediate",
  explanation_style: RANDOM_CHOICE,
};

/** Drafts saved by the old one-shot tutorial have a different shape. Ignore them. */
function isCourseState(value: unknown): value is CourseState {
  if (!value || typeof value !== "object") return false;
  const state = value as Partial<CourseState>;
  return Array.isArray(state.outline) && Array.isArray(state.chapters) && typeof state.topic === "string";
}

// Adopted design (design-lab, 2026-12-30). Differs on purpose: the "Up next" card (write, skip, optional note) sits at the top of the result and stays in view on desktop (sticky) and as a bottom bar on phones, instead of at the end of the chapters; the note is folded away until wanted; the empty state shows a sample outline; the AI data disclosure sits next to the write button. Session list and form are unchanged.
export function CourseBuilderPage() {
  const persisted = usePersistedForm<CourseFormValues, CourseState>({
    schema: TutorialRequestSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const state = isCourseState(persisted.result) ? persisted.result : null;
  const entries = state ? getEntries(state) : [];
  const readCount = entries.filter((entry) => entry.status === "read").length;

  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState<string | null>(null);
  // A failed outline is reported beside the form, a failed chapter beside the chapters.
  const [planFailed, setPlanFailed] = useState(false);

  const errors = persisted.form.formState.errors;

  /**
   * Writes one chapter and marks its outline entry read. `consumeDraft` clears the
   * next-chapter draft once it has been used (only the "next chapter" write uses it).
   */
  async function writeChapter(base: CourseState, index: number, learnerRequest: string, consumeDraft: boolean) {
    const current = getEntries(base);
    const title = current[index]?.title ?? "";
    setBusy("chapter");
    const body = await unwrap(courseChapterAction({
      topic: base.topic,
      expertise_level: base.expertise_level,
      explanation_style: base.explanation_style,
      outline: current.map((entry) => entry.title),
      chapter_index: index,
      learner_request: learnerRequest,
    }));
    const chapter: TutorialChapter = { ...body, title, learner_request: learnerRequest };
    persisted.setResult((prev) => {
      if (!isCourseState(prev)) return prev;
      const next = withEntries(prev, markRead(getEntries(prev), index, chapter));
      return consumeDraft ? { ...next, next_request: "" } : next;
    });
  }

  async function runStep(step: () => Promise<void>) {
    setError(null);
    const done = trackSessionWork(COURSE_BUILDER_TOOL_ID);
    try {
      await step();
    } catch (err) {
      setError(
        err instanceof Error && !(err instanceof TypeError) ? err.message : "Could not reach the server. Please try again.",
      );
    } finally {
      done();
      setBusy(null);
    }
  }

  /** Applies an outline edit to the latest saved course. Nothing is regenerated. */
  function editOutline(change: (current: CourseEntry[]) => CourseEntry[]) {
    persisted.setResult((prev) => (isCourseState(prev) ? withEntries(prev, change(getEntries(prev))) : prev));
  }

  const onGenerate = (values: CourseFormValues) => {
    // Starting a new outline replaces every chapter already written. Ask first so they are not lost.
    if (state && readCount > 0) {
      const confirmed = window.confirm(
        `Start a new course? This replaces the outline and the ${readCount} chapter${readCount === 1 ? "" : "s"} you have read.`
      );
      if (!confirmed) return;
    }
    return runStep(async () => {
      setBusy("plan");
      setPlanFailed(true);
      const plan = await unwrap(coursePlanAction(values));
      if (plan.knowledge_graph_outline.length === 0) {
        throw new Error("The outline came back empty. Please try again.");
      }
      const base = withEntries(
        {
          topic: values.topic,
          expertise_level: values.expertise_level,
          explanation_style: plan.explanation_style,
          outline: [],
          prerequisites: plan.core_prerequisites,
          chapters: [],
          next_request: "",
        },
        plan.knowledge_graph_outline.map((title) => ({ title, status: "pending" as const })),
      );
      persisted.setResult(base);
      setPlanFailed(false);
      await writeChapter(base, 0, "", true);
    });
  };

  const onNext = () => {
    if (!state || busy) return;
    const index = firstPendingIndex(entries);
    if (index < 0) return;
    setPlanFailed(false);
    void runStep(() => writeChapter(state, index, (state.next_request ?? "").trim(), true));
  };

  /** Reads a skipped chapter. The next-chapter draft is not used here, so it stays for the next chapter. */
  const onReadNow = (index: number) => {
    if (!state || busy) return;
    setPlanFailed(false);
    void runStep(() => writeChapter(state, index, "", false));
  };

  const onSkip = (index: number) => {
    if (busy) return;
    editOutline((current) => skipEntry(current, index));
  };

  const onNextRequestChange = (value: string) => {
    persisted.setResult((prev) =>
      isCourseState(prev) ? { ...prev, next_request: value.slice(0, LEARNER_REQUEST_MAX) } : prev
    );
  };

  // A chapter can still be writing after the learner came back to this page (its session stays locked until it ends).
  const working: Busy = busy ?? (isSessionWorkActive(COURSE_BUILDER_TOOL_ID) ? "chapter" : null);
  const isPending = working !== null;

  return (
    <ExplainerPageShell
      title="Course Builder"
      hideHeading
      description="Learn a topic properly, one short chapter at a time. Shape the outline, then say what you want each chapter to cover."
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
            error={!state || planFailed ? error : null}
            note="AI-written. Your topic, level, style and chapter requests are sent to an AI model."
            submitLabel={state ? "Start new course" : "Create Outline & Chapter 1"}
            submitPendingLabel="Planning…"
          />
        </form>
      }
      result={
        state ? (
          <CourseResult
            state={state}
            busy={working}
            error={planFailed ? null : error}
            onAdd={(title) => editOutline((current) => addEntry(current, title))}
            nextRequest={state.next_request ?? ""}
            onNextRequestChange={onNextRequestChange}
            onNext={onNext}
            onSkip={onSkip}
            onReadNow={onReadNow}
            onRename={(index, title) => editOutline((current) => renameEntry(current, index, title))}
            onMove={(index, direction) => editOutline((current) => moveEntry(current, index, direction))}
            onRemove={(index) => editOutline((current) => removeEntry(current, index))}
          />
        ) : (
          <EmptyState icon={ListOrdered} title="No course yet">
            <p>Fill in the form to get the outline and the first chapter. You can then edit the outline and ask for each chapter in turn.</p>
            <p className="mt-2 text-xs">Example outline for “Git rebasing”, shown only as a sample:</p>
            <ol className="mt-1 list-decimal space-y-0.5 pl-5 text-left text-xs">
              <li>What a commit history is</li>
              <li>Why rebase instead of merge</li>
              <li>Interactive rebase in practice</li>
            </ol>
          </EmptyState>
        )
      }
    />
  );
}
