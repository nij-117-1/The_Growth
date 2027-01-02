// src/features/learning/tutor/components/pages/TutorPage.tsx
// Adopted design (design-lab, 2026-12-30). Differs on purpose: a lesson closes with "I get it" (saved locally, no model call) and then "Ask a new question"; the empty state offers example questions that fill the box; the version bar counts understood lessons. Form and result layout otherwise follow the shared shell.
/**
 * Adaptive Tutor tool page. Ask a question, get an explanation at your level,
 * then answer the tutor's question under it. Every turn is kept as a version.
 */
"use client";

import type { z } from "zod";
import { Presentation } from "lucide-react";
import { useCallback, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { trackSessionWork } from "@/features/sessions/components/tool-sessions";
import { SessionBar } from "@/features/sessions/components/session-bar";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { OptionalFields } from "@/features/learning/explainer/components/OptionalFields";
import { FormSection } from "@/components/ui/form-layout";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyState } from "@/features/common/components/states";
import { Button } from "@/components/ui/button";
import {
  CustomSelectField,
  InputField,
  TextareaField,
} from "@/features/learning/explainer/components/fields";
import { TutorFormSchema, type TutorFollowUp, type TutorResponse } from "../../types";
import { tutorExplainAction } from "../../actions/explain";
import { useResponseVersions } from "../../hooks/useResponseVersions";
import { usePromptTemplates } from "../../hooks/usePromptTemplates";
import { EXAMPLE_QUESTIONS, learningStyleOptions } from "../../lib/options";
import { STARTER_PERSONAS } from "../../lib/personas";
import { RANDOM_CHOICE } from "@/lib/random-choice";
import { SystemPromptSelector } from "../fields/SystemPromptSelector";
import { TutorResult } from "../results/TutorResult";
import { TutorResponseHistory } from "../results/TutorResponseHistory";

type TutorFormValues = z.infer<typeof TutorFormSchema>;

const STORAGE_KEY = "learning.tutor.explain.v1";
const RESPONSES_KEY = "learning.tutor.responses.v1";

const DEFAULTS: TutorFormValues = {
  system_prompt: STARTER_PERSONAS[0].content,
  user_query: "Why does water boil at 100°C?",
  student_level: "High School",
  learning_style: RANDOM_CHOICE,
  current_scenario: "preparing for an exam",
  last_topic_taught: "",
};

interface TutorRun {
  values: TutorFormValues;
  followUp?: TutorFollowUp;
}

/** Runs one turn. The session cannot be switched while it runs, so the lesson lands in the right place. */
async function runTurn({ values, followUp }: TutorRun): Promise<TutorResponse> {
  const done = trackSessionWork("learning.tutor.adaptive");
  try {
    const result = await tutorExplainAction(values, followUp);
    if (!result.ok) throw new Error(result.error);
    return {
      ...result.data,
      source_query: values.user_query.trim(),
      source_last_topic: values.last_topic_taught.trim(),
      ...(followUp ? { source_follow_up: followUp } : {}),
    };
  } finally {
    done();
  }
}

export function TutorPage() {
  const persisted = usePersistedForm<TutorFormValues, TutorResponse>({
    schema: TutorFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const versions = useResponseVersions({ storageKey: RESPONSES_KEY });
  const templates = usePromptTemplates();

  // A ?topic= link fills the question. It runs after the draft is restored, and never sends it.
  const linkedTopic = useSearchParams().get("topic")?.slice(0, 200);
  const { setValue } = persisted.form;
  useEffect(() => {
    if (linkedTopic) setValue("user_query", linkedTopic);
  }, [linkedTopic, setValue]);

  const {
    versions: versionList,
    active: activeVersion,
    activeIndex,
    hydrated,
    push: pushVersion,
    goTo: goToVersion,
    removeAt: removeVersion,
    markAt: markVersion,
    reset: resetVersions,
  } = versions;

  const handleSuccess = useCallback(
    (result: TutorResponse) => {
      pushVersion(result);
      persisted.setResult(result);
    },
    [pushVersion, persisted]
  );

  const tool = useToolRequest<TutorRun, TutorResponse>({
    run: runTurn,
    onSuccess: handleSuccess,
  });

  const handleSubmitValues = (values: TutorFormValues) => {
    // With no lesson named by the student, the last question asked is the previous lesson.
    const previous = activeVersion?.source_query ?? "";
    const lastTopic =
      values.last_topic_taught || (previous === values.user_query ? "" : previous.slice(0, 500));
    tool.execute({ values: { ...values, last_topic_taught: lastTopic } });
  };

  // Regenerate and replies re-use the shown lesson's question, not whatever the form holds now.
  const sourceQuery = activeVersion?.source_query?.trim() ?? "";
  const runFromActive = (followUp?: TutorFollowUp) => {
    if (!sourceQuery) return;
    tool.execute({
      values: {
        ...persisted.form.getValues(),
        user_query: sourceQuery,
        last_topic_taught: activeVersion?.source_last_topic ?? "",
      },
      followUp,
    });
  };

  const handleReply = (reply: string) => {
    if (!activeVersion) return;
    runFromActive({
      previous_explanation: activeVersion.adapted_explanation.slice(0, 20000),
      tutor_question: activeVersion.tutor_feedback.slice(0, 8000),
      reply,
    });
  };

  // Deleting the last remaining version also clears the single saved result,
  // so the migration effect below cannot bring it back.
  const handleDeleteVersion = (index: number) => {
    if (versionList.length <= 1) persisted.setResult(null);
    removeVersion(index);
  };

  // Migrate a previously persisted single result into the version history.
  useEffect(() => {
    if (hydrated && versionList.length === 0 && persisted.result) {
      pushVersion(persisted.result);
    }
  }, [hydrated, versionList.length, persisted.result, pushVersion]);

  const handleResetResponses = () => {
    resetVersions();
    persisted.setResult(null);
    tool.reset();
  };

  const applyTemplate = useCallback(
    (content: string) => {
      persisted.form.setValue("system_prompt", content);
    },
    [persisted.form]
  );

  // Closing a lesson only changes the saved list. Nothing is sent to the model.
  const markLessonUnderstood = () => {
    if (activeIndex < 0) return;
    markVersion(activeIndex, new Date().toISOString());
  };

  const askNextQuestion = () => {
    persisted.form.setFocus("user_query");
  };

  // An example only fills the question box, so the student still chooses when to send it.
  const useExample = (question: string) => {
    persisted.form.setValue("user_query", question, { shouldDirty: true, shouldValidate: true });
  };

  const errors = persisted.form.formState.errors;
  const displayed = activeVersion ?? persisted.result;

  return (
    <ExplainerPageShell
      title="Adaptive Tutor"
      hideHeading
      description="Stuck on something? Get it explained at your level, then answer one question to check you understood."
      busy={tool.isPending}
      busyLabel="Preparing your lesson…"
      onStop={tool.cancel}
      hasResult={Boolean(displayed)}
      // On phones this button goes back to the question box, so it names the next step.
      backLabel="Ask a new question"
      headerAction={
        <>
          <DraftStatus
            status={persisted.status}
            onReset={persisted.resetDraft}
            onClear={persisted.clearDraft}
            disabled={tool.isPending}
          />
          {/* Learn a topic frame: its session bar only shows on Key Points and Course, so Explain shows it here. */}
          <SessionBar inline />
        </>
      }
      form={
        <form
          onSubmit={(event) => void persisted.form.handleSubmit(handleSubmitValues)(event)}
          className="space-y-4"
        >
          <FormSection title="Your question">
            <TextareaField
              label="What do you want to understand?"
              htmlFor="user_query"
              placeholder="e.g. Why does ice float on water?"
              disabled={tool.isPending}
              {...persisted.form.register("user_query")}
              error={errors.user_query?.message}
            />
          </FormSection>
          <FormSection title="About you">
            <InputField
              label="Your level"
              htmlFor="student_level"
              placeholder="e.g. 10 year old, High School, Expert"
              disabled={tool.isPending}
              {...persisted.form.register("student_level")}
              error={errors.student_level?.message}
            />
            <CustomSelectField
              label="Learning style"
              name="learning_style"
              htmlFor="learning_style"
              control={persisted.form.control}
              options={learningStyleOptions}
              disabled={tool.isPending}
              error={errors.learning_style?.message}
              customLabel="Other / Custom"
              customPlaceholder="Describe your preferred learning style…"
            />
          </FormSection>
          <OptionalFields>
            <InputField
              label="Why you are learning it"
              htmlFor="current_scenario"
              placeholder="e.g. preparing for an exam"
              disabled={tool.isPending}
              {...persisted.form.register("current_scenario")}
              error={errors.current_scenario?.message}
            />
            <InputField
              label="Previous lesson (optional)"
              htmlFor="last_topic_taught"
              placeholder="e.g. states of matter"
              hint="Left empty, your last question is used."
              disabled={tool.isPending}
              {...persisted.form.register("last_topic_taught")}
              error={errors.last_topic_taught?.message}
            />
            <SystemPromptSelector
              prompts={templates.prompts}
              isLoading={templates.isLoading}
              disabled={tool.isPending}
              error={templates.error}
              onApply={applyTemplate}
            />
            <TextareaField
              label="How the tutor should teach"
              htmlFor="system_prompt"
              placeholder="How should the tutor behave and teach?"
              hint="Pick a persona above, then edit it freely."
              disabled={tool.isPending}
              {...persisted.form.register("system_prompt")}
              error={errors.system_prompt?.message}
            />
          </OptionalFields>
          <p className="text-xs text-muted-foreground">
            Your question and settings are sent to the AI model.
          </p>
          <FormActions
            isPending={tool.isPending}
            error={tool.error}
            submitLabel="Explain it to me"
            submitPendingLabel="Preparing your lesson…"
          />
        </form>
      }
      result={
        displayed ? (
          <div className="space-y-3">
            <TutorResponseHistory
              versions={versionList}
              activeIndex={activeIndex}
              onNavigate={goToVersion}
              onDeleteVersion={handleDeleteVersion}
              onReset={handleResetResponses}
              disabled={tool.isPending}
            />
            <TutorResult
              key={activeIndex}
              result={displayed}
              onRegenerate={sourceQuery ? () => runFromActive(activeVersion?.source_follow_up) : undefined}
              onReply={sourceQuery ? handleReply : undefined}
              onUnderstood={activeVersion ? markLessonUnderstood : undefined}
              onAskNext={askNextQuestion}
              busy={tool.isPending}
            />
          </div>
        ) : (
          <EmptyState
            icon={Presentation}
            title="No lesson yet"
            action={
              <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Example questions">
                {EXAMPLE_QUESTIONS.map((question) => (
                  <Button
                    key={question}
                    type="button"
                    variant="outline"
                    className="h-11 whitespace-normal text-left sm:h-9"
                    disabled={tool.isPending}
                    onClick={() => useExample(question)}
                  >
                    {question}
                  </Button>
                ))}
              </div>
            }
          >
            Ask one question. You get an explanation at your level, a memory hook, and one question to answer back.
          </EmptyState>
        )
      }
    />
  );
}
