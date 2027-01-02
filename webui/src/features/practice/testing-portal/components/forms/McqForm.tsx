// src/features/practice/testing-portal/components/forms/McqForm.tsx
/**
 * MCQ generation form: topic, question style, count, difficulty and scenario
 * wired to the generateMcq Server Action with persisted draft + result.
 * Data: the draft, the set and the answers are saved in this app's session, per user and per skill.
 * Nothing is shared with other apps. The Server Action only calls the model and stores nothing.
 */
"use client";

import { useState } from "react";
import { useWatch } from "react-hook-form";
import { ListChecks } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { InputField, SliderField, TextareaField } from "@/features/learning/explainer/components/fields";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { unwrapAction } from "@/lib/action-result";
import { McqFormSchema, type McqFormValues } from "../../types";
import { mcqDifficultyLevelOptions, mcqQuestionTypeOptions, MCQ_DIFFICULTY_FOR_LEVEL } from "../../lib/options";
import { splitPastQuestions } from "../../lib/pastQuestions";
import { CustomSelectField } from "@/features/practice/components/fields/CustomSelectField";
import { McqResult } from "../results/McqResult";
import { PastQuestionsField } from "./PastQuestionsField";
import { AiDataNote } from "../AiNotice";
import { MoreOptions } from "./MoreOptions";
import { createMcqSet } from "../../actions/mcqSet";
import { useMcqSet } from "../../hooks/useMcqSet";
import type { McqMode, McqSetView } from "../../lib/mcq-rules";
import type { Where } from "../../lib/mcq-store";
import { useSessions } from "@/features/sessions/components/tool-sessions";
import { placeKey, placeLabel, placeLevel, placeSubskillName, type PlaceOption, type SessionPlace } from "@/features/sessions/lib/session-place";
import { ModeChoice } from "./ModeChoice";


const STORAGE_KEY = "practice.testing-portal.mcq.v1";

const EXAMPLE_TOPICS = ["Python Concurrency", "Database Indexing", "HTTP Caching"] as const;

const DEFAULTS: McqFormValues = {
  topic: "",
  question_type: "practical",
  num_questions: 3,
  difficulty_level: "advanced",
  context_setting: "Senior Backend Engineer Interview",
  custom_instructions: "",
  past_questions: "",
};

// Adopted design (design-lab, 2026-12-30). Differs on purpose: the result opens one question at a time, A to D and the arrow keys answer and move, and after each answer the reader can say how sure they were, so wrong answers given with "Sure" are called out at the end.

/** Starts the form with the person's last settings for this place. Sets are made and graded on the server. */
export function McqForm({
  places = [],
  settingsByPlace = {},
}: {
  places?: PlaceOption[];
  /** The person's last settings for each place, by placeKey. */
  settingsByPlace?: Record<string, Partial<McqFormValues> | null>;
} = {}) {
  const [mode, setMode] = useState<McqMode>("practice");
  // The session says which skill and subskill this is for. A new session starts with the subskill as its topic.
  const session = useSessions();
  const place: SessionPlace | null = session?.active.place ?? null;
  const placeName = placeLabel(place, places);
  // In a subskill session the topic is always that subskill, never the skill above it, even if an older draft
  // kept another topic. The skill name never goes to the model as the topic.
  const lockedTopic = place?.subskillId ? placeSubskillName(place, places) : "";
  const topicFor = (values: McqFormValues): McqFormValues => (lockedTopic ? { ...values, topic: lockedTopic } : values);
  const where: Where = { skillId: place?.skillId ?? null, subskillId: place?.subskillId ?? null };
  const level = placeLevel(place, places);
  const persisted = usePersistedForm<McqFormValues, McqSetView>({
    schema: McqFormSchema,
    storageKey: STORAGE_KEY,
    defaults: {
      ...DEFAULTS,
      ...settingsByPlace[placeKey(place)],
      ...(level ? { difficulty_level: MCQ_DIFFICULTY_FOR_LEVEL[level] } : {}),
      topic: placeSubskillName(place, places),
    },
  });
  // A set saved before the server held sets has no id. It is dropped, so no answer key stays in the browser.
  const view = persisted.result?.setId ? persisted.result : null;

  const tool = useToolRequest<McqFormValues, McqSetView>({
    run: async (values) => unwrapAction(await createMcqSet({ values: topicFor(values), where, mode })),
    onSuccess: persisted.setResult,
  });
  const appendTool = useToolRequest<McqFormValues, McqSetView>({
    run: async (values) => unwrapAction(await createMcqSet({ values: topicFor(values), where: view?.where ?? where, mode: "practice", extendFrom: view?.setId ?? null })),
    onSuccess: persisted.setResult,
  });
  // An open set stays with the place it was made in, even if the session has moved since.
  const saved = useMcqSet({ where: view?.where ?? where, view });

  const [questionType, difficulty, contextSetting] = useWatch({
    control: persisted.form.control,
    name: ["question_type", "difficulty_level", "context_setting"],
  });

  const busy = tool.isPending || appendTool.isPending;
  const errors = persisted.form.formState.errors;
  const result = view;

  const handleGenerateMore = () => {
    if (!view || view.questions.length === 0) return;
    const existing = splitPastQuestions(persisted.form.getValues("past_questions"));
    const questions = view.questions.map((item) => item.question_text);
    persisted.form.setValue("past_questions", Array.from(new Set([...existing, ...questions])).join("\n"));
    appendTool.execute(persisted.form.getValues());
  };

  return (
    <ExplainerPageShell
      title="MCQ Generator"
      description="Test what you really know before an interview or exam. Name a topic, answer the quiz, and see why each answer is right."
      hasResult={Boolean(result)}
      busy={busy}
      busyLabel={
        appendTool.isPending
          ? "Adding more questions. This can take a few seconds. Your current set is kept."
          : "Generating questions. This can take a few seconds. Your settings are kept."
      }
      onStop={() => {
        tool.cancel();
        appendTool.cancel();
      }}
      titleBar
      headerAction={
        <>
          <ModeChoice value={mode} onChange={setMode} disabled={busy} />
          <DraftStatus status={persisted.status} onReset={persisted.resetDraft} onClear={persisted.clearDraft} disabled={busy} confirmReset />
        </>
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
            htmlFor="mcq_topic"
            placeholder="e.g. Python Concurrency"
            disabled={busy}
            readOnly={Boolean(lockedTopic)}
            hint={lockedTopic ? `This session is for ${placeName}, so ${lockedTopic} is the topic. Use another session for a different topic.` : undefined}
            {...persisted.form.register("topic")}
            error={errors.topic?.message}
          />
          <SliderField
            label="Number of Questions"
            name="num_questions"
            htmlFor="mcq_num"
            control={persisted.form.control}
            min={1}
            max={10}
            formatValue={(value) => `${value} question${value === 1 ? "" : "s"}`}
            disabled={busy}
          />
          <MoreOptions
            summary={[questionType, difficulty, contextSetting]}
            hasError={Boolean(
              errors.question_type ||
                errors.difficulty_level ||
                errors.context_setting ||
                errors.custom_instructions ||
                errors.past_questions
            )}
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <CustomSelectField
                label="Question Type"
                name="question_type"
                htmlFor="mcq_question_type"
                control={persisted.form.control}
                options={mcqQuestionTypeOptions}
                disabled={busy}
                error={errors.question_type?.message}
                customPlaceholder="e.g. interactive coding"
              />
              <CustomSelectField
                label="Difficulty"
                name="difficulty_level"
                htmlFor="mcq_difficulty"
                control={persisted.form.control}
                options={mcqDifficultyLevelOptions}
                disabled={busy}
                error={errors.difficulty_level?.message}
                customPlaceholder="e.g. graduate-level"
              />
            </div>
            <InputField
              label="Preparing for"
              htmlFor="mcq_context"
              placeholder="e.g. Senior Backend Engineer Interview"
              disabled={busy}
              {...persisted.form.register("context_setting")}
              error={errors.context_setting?.message}
            />
            <TextareaField
              label="Custom Instructions (optional)"
              htmlFor="mcq_instructions"
              placeholder="e.g. Focus on GIL trade-offs."
              disabled={busy}
              {...persisted.form.register("custom_instructions")}
              error={errors.custom_instructions?.message}
            />
            <PastQuestionsField
              name="past_questions"
              control={persisted.form.control}
              registration={persisted.form.register("past_questions")}
              htmlFor="mcq_past"
              disabled={busy}
              error={errors.past_questions?.message}
            />
          </MoreOptions>
          <AiDataNote />
          <FormActions
            isPending={tool.isPending}
            error={tool.error}
            submitLabel="Generate MCQs"
            submitPendingLabel="Generating questions…"
            disabled={appendTool.isPending}
            note={result ? "A new set replaces this one and your answers to it." : undefined}
          />
        </form>
      }
      result={
        result ? (
          <>
            <p className="text-sm text-muted-foreground">
              {place
                ? `Counts toward ${placeName}.`
                : "General: counts toward your overall level, not a skill."}{" "}
              {result.mode === "test" ? "A test has one try, and its clock runs on the server." : "Practice checks each answer as you go."}
            </p>
            {saved.error && <p role="alert" className="text-sm text-destructive">{saved.error}</p>}
            <McqResult
              result={{ questions: result.questions, status: "success" }}
              contextSetting={persisted.form.getValues("context_setting")}
              mode={result.mode}
              saved={saved}
              onGenerateMore={handleGenerateMore}
              isGeneratingMore={appendTool.isPending}
              generateMoreError={appendTool.error}
              onNewSet={() => persisted.setResult(null)}
            />
          </>
        ) : (
          <div className="space-y-3">
            <EmptyResult
              icon={ListChecks}
              title="No questions yet"
              description="Fill in the form and generate to get a fresh set of multiple choice questions."
            />
            <div className="space-y-2 rounded-lg border border-border/60 bg-card p-4">
              <p className="text-sm font-medium">Try a topic</p>
              <div className="flex flex-wrap gap-2">
                {EXAMPLE_TOPICS.map((topic) => (
                  <Button
                    key={topic}
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-11 lg:h-8"
                    disabled={busy}
                    onClick={() => {
                      // Fills the Topic field only; the user still presses Generate.
                      persisted.form.setValue("topic", topic, { shouldDirty: true, shouldValidate: true });
                      persisted.form.setFocus("topic");
                    }}
                  >
                    {topic}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        )
      }
    />
  );
}
