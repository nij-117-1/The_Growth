// src/features/practice/testing-portal/components/forms/TheoreticalForm.tsx
/**
 * Theoretical question generation form: topic, question style, count,
 * difficulty, scenario, source context and instructions. The generated
 * questions can be answered inline and graded via the Performance Grader.
 * Data: the draft, the questions and the answers are saved in this app's session, per user and per skill.
 * Nothing is shared with other apps. The Server Action only calls the model and stores nothing.
 */
"use client";

import { useRef } from "react";
import { useWatch } from "react-hook-form";
import { FileQuestion } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { InputField, SliderField, TextareaField } from "@/features/learning/explainer/components/fields";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { unwrapAction } from "@/lib/action-result";
import { useSessions } from "@/features/sessions/components/tool-sessions";
import { placeLabel, placeLevel, placeSubskillName, type PlaceOption, type SessionPlace } from "@/features/sessions/lib/session-place";
import { generateTheoreticalAction } from "../../actions/generateTheoretical";
import {
  TheoreticalFormSchema,
  type TheoreticalFormValues,
  type TheoreticalItem,
  type TheoreticalResponse,
} from "../../types";
import { theoreticalDifficultyLevelOptions, theoreticalQuestionTypeOptions, THEORETICAL_DIFFICULTY_FOR_LEVEL } from "../../lib/options";
import { splitPastQuestions } from "../../lib/pastQuestions";
import type { Where } from "../../lib/mcq-store";
import { CustomSelectField } from "@/features/practice/components/fields/CustomSelectField";
import { TheoreticalResult } from "../results/TheoreticalResult";
import { PastQuestionsField } from "./PastQuestionsField";
import { AiDataNote } from "../AiNotice";
import { MoreOptions } from "./MoreOptions";

const STORAGE_KEY = "practice.testing-portal.theoretical.v1";

/** Topics that give a good first set. Tapping one fills the Topic field. */
const EXAMPLE_TOPICS = ["Microservices", "Incident response", "Database indexing"] as const;

/** A fixed sample shown before any run, so the empty result says what comes back. It is not model output. */
function ExampleQuestion() {
  return (
    <Card className="border-dashed">
      <CardContent className="space-y-3 p-5 max-sm:p-4">
        <div className="flex items-center gap-2">
          <FileQuestion className="h-5 w-5 text-muted-foreground" aria-hidden />
          <p className="text-sm font-medium">No questions yet</p>
        </div>
        <p className="text-sm text-muted-foreground">Example of what you will get for &ldquo;Microservices&rdquo; (sample, not generated):</p>
        <blockquote className="rounded-lg border border-border bg-muted/40 p-3 text-sm">
          Your team&apos;s monolith is slowing releases. How would you split it into services, and which data would stay shared?
        </blockquote>
        <p className="text-xs text-muted-foreground">
          Focus: service boundaries. A strong answer names the boundaries, who owns each dataset, and how the services talk to each other.
        </p>
      </CardContent>
    </Card>
  );
}

const DEFAULTS: TheoreticalFormValues = {
  topic: "",
  question_type: "architectural",
  num_questions: 2,
  difficulty_level: "advanced",
  context_setting: "High-Tech Enterprise Interview",
  source_context: "",
  custom_instructions: "",
  past_questions: "",
};

// Adopted design (design-lab, 2026-12-30), brought into the v3.2 layout (title bar, session place, footer-free result, one-tap example topics, sample question when empty). Kept: one question at a time, inline grading, and the sample question.
/** Starts the form for the session's place. A subskill session uses the subskill as its topic. */
export function TheoreticalForm({ places = [] }: { places?: PlaceOption[] } = {}) {
  // The session says which skill and subskill this is for. A new session starts with the subskill as its topic.
  const session = useSessions();
  const place: SessionPlace | null = session?.active.place ?? null;
  const placeName = placeLabel(place, places);
  // In a subskill session the topic is always that subskill, never the skill above it, even if an older draft
  // kept another topic. The skill name never goes to the model as the topic.
  const lockedTopic = place?.subskillId ? placeSubskillName(place, places) : "";
  const topicFor = (values: TheoreticalFormValues): TheoreticalFormValues => (lockedTopic ? { ...values, topic: lockedTopic } : values);
  const where: Where = { skillId: place?.skillId ?? null, subskillId: place?.subskillId ?? null };

  const level = placeLevel(place, places);
  const persisted = usePersistedForm<TheoreticalFormValues, TheoreticalResponse>({
    schema: TheoreticalFormSchema,
    storageKey: STORAGE_KEY,
    defaults: {
      ...DEFAULTS,
      ...(level ? { difficulty_level: THEORETICAL_DIFFICULTY_FOR_LEVEL[level] } : {}),
      topic: placeSubskillName(place, places),
    },
  });
  const tool = useToolRequest<TheoreticalFormValues, TheoreticalResponse>({
    run: async (values) => unwrapAction(await generateTheoreticalAction(topicFor(values), where)),
    onSuccess: persisted.setResult,
  });

  const pendingAppend = useRef<TheoreticalItem[] | null>(null);
  const appendTool = useToolRequest<TheoreticalFormValues, TheoreticalResponse>({
    run: async (values) => {
      const previous = pendingAppend.current;
      pendingAppend.current = null;
      const next = unwrapAction(await generateTheoreticalAction(topicFor(values), where));
      return previous && previous.length > 0
        ? { ...next, questions: [...previous, ...next.questions] }
        : next;
    },
    onSuccess: persisted.setResult,
  });

  const [questionType, difficulty, contextSetting] = useWatch({
    control: persisted.form.control,
    name: ["question_type", "difficulty_level", "context_setting"],
  });

  const busy = tool.isPending || appendTool.isPending;
  const errors = persisted.form.formState.errors;
  // The persisted result holds the latest successful run, so a new run or a reset replaces the old set.
  const result = persisted.result;

  const handleGenerateMore = () => {
    const current = persisted.result;
    if (!current || current.questions.length === 0) return;
    const existing = splitPastQuestions(persisted.form.getValues("past_questions"));
    const questions = current.questions.map((item) => item.question_text);
    pendingAppend.current = current.questions;
    persisted.form.setValue("past_questions", Array.from(new Set([...existing, ...questions])).join("\n"));
    appendTool.execute(persisted.form.getValues());
  };

  return (
    <ExplainerPageShell
      title="Theoretical Questions"
      description="Practise explaining your thinking. Get scenario questions, answer in your own words, and get a grade with what to improve."
      hasResult={Boolean(result)}
      busy={busy}
      busyLabel={
        appendTool.isPending
          ? "Adding more questions. This can take a few seconds. Your current questions are kept."
          : "Generating questions. This can take a few seconds. Your settings are kept."
      }
      onStop={() => {
        tool.cancel();
        appendTool.cancel();
      }}
      titleBar
      headerAction={
        <DraftStatus
          status={persisted.status}
          onReset={persisted.resetDraft}
          onClear={persisted.clearDraft}
          disabled={busy}
          confirmReset
        />
      }
      form={
        <form
          onSubmit={(event) => {
            // The session's subskill is written into the topic before the check, so the form sends what is shown.
            if (lockedTopic) persisted.form.setValue("topic", lockedTopic, { shouldDirty: true });
            void persisted.form.handleSubmit(tool.execute)(event);
          }}
          className="space-y-4"
        >
          <InputField
            label="Topic"
            htmlFor="theo_topic"
            placeholder="e.g. Microservices"
            disabled={busy}
            readOnly={Boolean(lockedTopic)}
            hint={lockedTopic ? `This session is for ${placeName}, so ${lockedTopic} is the topic. Use another session for a different topic.` : undefined}
            {...persisted.form.register("topic")}
            error={errors.topic?.message}
          />
          {/* One tap fills a real topic, so a first run needs no typing. Hidden in a subskill session, where the topic is locked. */}
          {!lockedTopic && (
            <div role="group" aria-label="Example topics" className="-mt-2 flex flex-wrap items-center gap-2">
              <span className="text-xs text-muted-foreground">Try:</span>
              {EXAMPLE_TOPICS.map((example) => (
                <Button
                  key={example}
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-11 rounded-full px-3 lg:h-9 aria-disabled:pointer-events-none aria-disabled:opacity-50"
                  // aria-disabled, not disabled: a disabled button drops keyboard focus while a run is in progress.
                  aria-disabled={busy || undefined}
                  onClick={() => {
                    if (busy) return;
                    persisted.form.setValue("topic", example, { shouldDirty: true, shouldValidate: true });
                  }}
                >
                  {example}
                </Button>
              ))}
            </div>
          )}
          <SliderField
            label="Number of Questions"
            name="num_questions"
            htmlFor="theo_num"
            control={persisted.form.control}
            min={1}
            max={5}
            // The label already says what is counted, so the value alone fits the badge on one line.
            formatValue={(value) => String(value)}
            disabled={busy}
          />
          <MoreOptions
            summary={[questionType, difficulty, contextSetting]}
            hasError={Boolean(
              errors.question_type ||
                errors.difficulty_level ||
                errors.context_setting ||
                errors.source_context ||
                errors.custom_instructions ||
                errors.past_questions
            )}
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <CustomSelectField
                label="Question Type"
                name="question_type"
                htmlFor="theo_question_type"
                control={persisted.form.control}
                options={theoreticalQuestionTypeOptions}
                disabled={busy}
                error={errors.question_type?.message}
                customPlaceholder="e.g. design-decision"
              />
              <CustomSelectField
                label="Difficulty"
                name="difficulty_level"
                htmlFor="theo_difficulty"
                control={persisted.form.control}
                options={theoreticalDifficultyLevelOptions}
                disabled={busy}
                error={errors.difficulty_level?.message}
                customPlaceholder="e.g. staff-level"
              />
            </div>
            <InputField
              label="Preparing for"
              htmlFor="theo_context"
              placeholder="e.g. High-Tech Enterprise Interview"
              disabled={busy}
              {...persisted.form.register("context_setting")}
              error={errors.context_setting?.message}
            />
            <TextareaField
              label="Source Context (optional)"
              htmlFor="theo_source"
              placeholder="Paste source text or data to analyze."
              disabled={busy}
              {...persisted.form.register("source_context")}
              error={errors.source_context?.message}
            />
            <TextareaField
              label="Custom Instructions (optional)"
              htmlFor="theo_instructions"
              placeholder="e.g. Focus on speed vs consistency."
              disabled={busy}
              {...persisted.form.register("custom_instructions")}
              error={errors.custom_instructions?.message}
            />
            <PastQuestionsField
              name="past_questions"
              control={persisted.form.control}
              registration={persisted.form.register("past_questions")}
              htmlFor="theo_past"
              placeholder="One question per line — previous questions to ensure variety."
              disabled={busy}
              error={errors.past_questions?.message}
            />
          </MoreOptions>
          <AiDataNote />
          <FormActions
            isPending={tool.isPending}
            // A "Generate more" run is still writing into the set, so a new set must wait for it.
            disabled={appendTool.isPending}
            error={tool.error}
            submitLabel="Generate Questions"
            submitPendingLabel="Generating questions…"
            note={
              result
                ? "A new set replaces these questions and any answers you saved for them."
                : undefined
            }
          />
        </form>
      }
      result={
        result ? (
          <TheoreticalResult
            result={result}
            contextSetting={persisted.form.getValues("context_setting")}
            difficultyLevel={persisted.form.getValues("difficulty_level")}
            storageKey={STORAGE_KEY}
            onGenerateMore={handleGenerateMore}
            isGeneratingMore={appendTool.isPending}
            generateMoreError={appendTool.error}
          />
        ) : busy ? null : (
          // While the first set is generating, the busy banner says so. "No questions yet" would contradict it.
          <ExampleQuestion />
        )
      }
    />
  );
}
