// src/features/learning/tutor/components/pages/TutorPage.tsx
/**
 * Adaptive Tutor tool page. Users can autofill the system prompt from a saved
 * template (stored server-side in DATA_DIR/tutor/prompts/), pick a preset or custom
 * learning style, and generate an explanation. After each generation the
 * question moves to "last topic taught" and the question clears for the next
 * turn. Every response is kept as a resettable version history in localStorage.
 */
"use client";

import type { z } from "zod";
import { Presentation } from "lucide-react";
import { useCallback, useEffect, useRef } from "react";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { OptionalFields } from "@/features/learning/explainer/components/OptionalFields";
import { FormSection } from "@/components/ui/form-layout";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import {
  CustomSelectField,
  InputField,
  TextareaField,
} from "@/features/learning/explainer/components/fields";
import { TutorFormSchema, type TutorResponse } from "../../types";
import { tutorExplainAction } from "../../actions/explain";
import { useResponseVersions } from "../../hooks/useResponseVersions";
import { usePromptTemplates } from "../../hooks/usePromptTemplates";
import { learningStyleOptions } from "../../lib/options";
import { RANDOM_CHOICE } from "@/lib/random-choice";
import { SystemPromptSelector } from "../fields/SystemPromptSelector";
import { TutorResult } from "../results/TutorResult";
import { TutorResponseHistory } from "../results/TutorResponseHistory";

type TutorFormValues = z.infer<typeof TutorFormSchema>;

const STORAGE_KEY = "learning.tutor.explain.v1";
const RESPONSES_KEY = "learning.tutor.responses.v1";

const DEFAULTS: TutorFormValues = {
  system_prompt:
    "You are a patient Socratic tutor who guides students with clear explanations and targeted questions. Adapt your language to the student's level, frame concepts using their preferred learning style, and always end with one thoughtful question to test their understanding.",
  user_query: "Why does water boil at 100°C?",
  student_level: "High School",
  learning_style: RANDOM_CHOICE,
  current_scenario: "preparing for an exam",
  last_topic_taught: "states of matter",
};

export function TutorPage() {
  const persisted = usePersistedForm<TutorFormValues, TutorResponse>({
    schema: TutorFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const versions = useResponseVersions({ storageKey: RESPONSES_KEY });
  const templates = usePromptTemplates();

  const {
    versions: versionList,
    active: activeVersion,
    activeIndex,
    hydrated,
    push: pushVersion,
    goTo: goToVersion,
    removeAt: removeVersion,
    reset: resetVersions,
  } = versions;

  // The question behind the run in flight. Read by handleSuccess so each saved
  // version records its own question, and so a regenerate leaves the form alone.
  const requestRef = useRef<{ query: string; lastTopic: string; regen: boolean }>({
    query: "",
    lastTopic: "",
    regen: false,
  });

  const handleSuccess = useCallback(
    (result: TutorResponse) => {
      const request = requestRef.current;
      const stored: TutorResponse = {
        ...result,
        source_query: request.query,
        source_last_topic: request.lastTopic,
      };
      pushVersion(stored);
      persisted.setResult(stored);
      if (!request.regen) {
        persisted.form.setValue("last_topic_taught", request.query);
        persisted.form.setValue("user_query", "");
      }
    },
    [pushVersion, persisted]
  );

  const tool = useToolRequest<TutorFormValues, TutorResponse>({
    run: tutorExplainAction,
    onSuccess: handleSuccess,
  });

  const handleSubmitValues = (values: TutorFormValues) => {
    requestRef.current = {
      query: values.user_query.trim(),
      lastTopic: values.last_topic_taught.trim(),
      regen: false,
    };
    tool.execute(values);
  };

  // Re-asks the active version's question with the current persona and settings.
  // Adds a new version; the form's question field is not touched.
  const sourceQuery = activeVersion?.source_query ?? "";
  const canRegenerate = sourceQuery.trim().length > 0;
  const handleRegenerate = () => {
    if (!canRegenerate || !activeVersion) return;
    const lastTopic = activeVersion.source_last_topic ?? "";
    requestRef.current = { query: sourceQuery.trim(), lastTopic, regen: true };
    tool.execute({
      ...persisted.form.getValues(),
      user_query: sourceQuery.trim(),
      last_topic_taught: lastTopic,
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

  const errors = persisted.form.formState.errors;
  const displayed = activeVersion ?? persisted.result;

  return (
    <ExplainerPageShell
      title="Adaptive Tutor"
      description="Get a personalized explanation adapted to your level, learning style, and current scenario — with an analogy and a question to test your understanding."
      hasResult={Boolean(displayed)}
      headerAction={
        <DraftStatus
          status={persisted.status}
          onReset={persisted.resetDraft}
          onClear={persisted.clearDraft}
          disabled={tool.isPending}
        />
      }
      form={
        <form
          onSubmit={(event) => void persisted.form.handleSubmit(handleSubmitValues)(event)}
          className="space-y-4"
        >
          <FormSection title="Tutor persona" description="How the tutor behaves and teaches.">
            <SystemPromptSelector
              prompts={templates.prompts}
              isLoading={templates.isLoading}
              disabled={tool.isPending}
              error={templates.error}
              onApply={applyTemplate}
            />
            <TextareaField
              label="System Prompt (Tutor Persona)"
              htmlFor="system_prompt"
              placeholder="How should the tutor behave and teach?"
              hint="The persona and pedagogical rules. Pick a template above to autofill, then edit freely."
              disabled={tool.isPending}
              {...persisted.form.register("system_prompt")}
              error={errors.system_prompt?.message}
            />
          </FormSection>
          <FormSection title="Your question">
            <TextareaField
              label="Your Question"
              htmlFor="user_query"
              placeholder="Ask the question you are struggling with…"
              hint="After answering, your question moves to 'Last Topic Taught'."
              disabled={tool.isPending}
              {...persisted.form.register("user_query")}
              error={errors.user_query?.message}
            />
          </FormSection>
          <FormSection title="About the student">
            <InputField
              label="Student Level"
              htmlFor="student_level"
              placeholder="e.g. Toddler, High School, Expert"
              disabled={tool.isPending}
              {...persisted.form.register("student_level")}
              error={errors.student_level?.message}
            />
            <CustomSelectField
              label="Learning Style"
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
              label="Current Scenario"
              htmlFor="current_scenario"
              placeholder="e.g. preparing for an exam"
              disabled={tool.isPending}
              {...persisted.form.register("current_scenario")}
              error={errors.current_scenario?.message}
            />
            <InputField
              label="Last Topic Taught"
              htmlFor="last_topic_taught"
              placeholder="Optional — previous lesson context…"
              hint="Filled automatically from your previous question."
              disabled={tool.isPending}
              {...persisted.form.register("last_topic_taught")}
              error={errors.last_topic_taught?.message}
            />
          </OptionalFields>
          <p className="text-xs text-muted-foreground">
            Generating sends your question, persona, and settings to the AI model.
          </p>
          <FormActions
            isPending={tool.isPending}
            error={tool.error}
            submitLabel="Explain It to Me"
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
              result={displayed}
              onRegenerate={canRegenerate ? handleRegenerate : undefined}
              busy={tool.isPending}
            />
          </div>
        ) : (
          <EmptyResult
            icon={Presentation}
            title="No lesson yet"
            description="Ask your question and generate to see an adapted explanation, analogy, and a follow-up question."
          />
        )
      }
    />
  );
}
