// src/features/learning/explainer/components/pages/SocraticToolPage.tsx
/**
 * Socratic Mentor, as a conversation. Each request and its guiding questions is one exchange in
 * the thread. The mentor asks questions instead of giving answers; hints are revealed on demand.
 */
"use client";

import type { z } from "zod";
import { SocraticRequestSchema, SocraticResponse } from "../../types";
import { socraticAction } from "../../actions/socratic";
import { useExplainerThread } from "../../hooks/useExplainerThread";
import { DraftStatus } from "../DraftStatus";
import { FormActions } from "../FormActions";
import { ExplainerChat } from "../chat/ExplainerChat";
import { CustomSelectField, InputField, SliderField, TextareaField } from "../fields";
import { SocraticResult } from "../results/SocraticResult";
import { expertiseLevelOptions, questionCategoryOptions } from "../../lib/options";
import { RANDOM_CHOICE } from "@/lib/random-choice";

type SocraticFormValues = z.infer<typeof SocraticRequestSchema>;

const STORAGE_KEY = "learning.explainer.socratic.v1";
const HISTORY_KEY = "learning.explainer.socratic.history.v1";

const DEFAULTS: SocraticFormValues = {
  topic: "",
  context: "",
  user_instructions: "",
  level: "intermediate",
  question_category: RANDOM_CHOICE,
  num_questions: 3,
};

export function SocraticToolPage() {
  const chat = useExplainerThread<SocraticFormValues, SocraticResponse>({
    schema: SocraticRequestSchema,
    storageKey: STORAGE_KEY,
    historyKey: HISTORY_KEY,
    defaults: DEFAULTS,
    run: socraticAction,
    labelOf: (form) => form.topic,
    detailsOf: (form) =>
      `${form.level} · ${form.num_questions} ${form.num_questions === 1 ? "question" : "questions"}`,
    renderAnswer: (result) => <SocraticResult result={result} />,
  });

  const errors = chat.form.formState.errors;

  return (
    <ExplainerChat
      title="Socratic Mentor"
      description="Guided questions and hints that lead you to the crux of a topic, without giving the answer away."
      headerAction={
        <DraftStatus status={chat.status} onReset={chat.resetDraft} onClear={chat.clearDraft} disabled={chat.isPending} confirmReset />
      }
      turns={chat.turns}
      pending={chat.pending}
      stopped={chat.stopped}
      busyLabel="Asking questions…"
      onStop={chat.stop}
      onClear={chat.clear}
      emptyTitle="No session yet"
      emptyDescription="Add a topic and some material below, then send it. The guiding questions appear here as a reply."
      composer={
        <form onSubmit={chat.send} className="space-y-4">
          <InputField
            label="Topic"
            htmlFor="topic"
            placeholder="e.g. Supply and demand equilibrium"
            disabled={chat.isPending}
            {...chat.form.register("topic")}
            error={errors.topic?.message}
          />
          <TextareaField
            label="Context / Background Material"
            htmlFor="context"
            placeholder="Paste the material you want to be quizzed on"
            disabled={chat.isPending}
            {...chat.form.register("context")}
            error={errors.context?.message}
          />
          <TextareaField
            label="Special Instructions (optional)"
            htmlFor="user_instructions"
            placeholder="e.g. Focus on real-world pricing examples"
            disabled={chat.isPending}
            {...chat.form.register("user_instructions")}
            error={errors.user_instructions?.message}
          />
          <CustomSelectField
            label="Level"
            name="level"
            htmlFor="level"
            control={chat.form.control}
            options={expertiseLevelOptions}
            disabled={chat.isPending}
            error={errors.level?.message}
            customPlaceholder="e.g. graduate"
          />
          <CustomSelectField
            label="Question Category"
            name="question_category"
            htmlFor="question_category"
            control={chat.form.control}
            options={questionCategoryOptions}
            disabled={chat.isPending}
            error={errors.question_category?.message}
            hint="Random picks a framework for you. Choose Other / Custom to type your own."
            customPlaceholder="e.g. analogy-first"
          />
          <SliderField
            label="Number of Questions"
            name="num_questions"
            htmlFor="num_questions"
            control={chat.form.control}
            min={1}
            max={10}
            disabled={chat.isPending}
            error={errors.num_questions?.message}
            formatValue={(value) => `${value} ${value === 1 ? "question" : "questions"}`}
          />
          <FormActions
            isPending={chat.isPending}
            error={chat.error}
            submitLabel="Send"
            submitPendingLabel="Asking questions…"
            note="AI-generated. Your topic, material and instructions are sent to the AI model."
          />
        </form>
      }
    />
  );
}
