// src/features/learning/explainer/components/pages/ExplainToolPage.tsx
/**
 * Quick Explain, as a conversation. Each question and its explanation is one exchange in the
 * thread; the form sits in its own box underneath. Saved as a session (see ExplainerHubPage).
 */
"use client";

import type { z } from "zod";
import { ExplainRequestSchema, ExplainResponse } from "../../types";
import { explainAction } from "../../actions/explain";
import { useExplainerThread } from "../../hooks/useExplainerThread";
import { DraftStatus } from "../DraftStatus";
import { FormActions } from "../FormActions";
import { ExplainerChat } from "../chat/ExplainerChat";
import { InputField, CustomSelectField, TextareaField } from "../fields";
import { ExplainResult } from "../results/ExplainResult";
import { expertiseLevelOptions } from "../../lib/options";

type ExplainFormValues = z.infer<typeof ExplainRequestSchema>;

const STORAGE_KEY = "learning.explainer.explain.v1";
const HISTORY_KEY = "learning.explainer.explain.history.v1";

const DEFAULTS: ExplainFormValues = {
  topic: "Quantum Entanglement",
  expertise_level: "beginner",
  context: "Use a metaphor involving shoes.",
};

export function ExplainToolPage() {
  const chat = useExplainerThread<ExplainFormValues, ExplainResponse>({
    schema: ExplainRequestSchema,
    storageKey: STORAGE_KEY,
    historyKey: HISTORY_KEY,
    defaults: DEFAULTS,
    run: explainAction,
    labelOf: (form) => form.topic,
    detailsOf: (form) => (form.context ? `${form.expertise_level} · ${form.context}` : form.expertise_level),
    renderAnswer: (result) => <ExplainResult result={result} />,
  });

  const errors = chat.form.formState.errors;

  return (
    <ExplainerChat
      title="Quick Explain"
      description="Ask about any topic. Get a structured explanation, tuned to your level, with a one-line key takeaway."
      headerAction={
        <DraftStatus status={chat.status} onReset={chat.resetDraft} onClear={chat.clearDraft} disabled={chat.isPending} confirmReset />
      }
      turns={chat.turns}
      pending={chat.pending}
      stopped={chat.stopped}
      busyLabel="Generating explanation…"
      onStop={chat.stop}
      onClear={chat.clear}
      emptyTitle="No explanation yet"
      emptyDescription="Enter a topic below and send it. The explanation appears here as a reply."
      composer={
        <form onSubmit={chat.send} className="space-y-4">
          <InputField
            label="Topic"
            htmlFor="topic"
            placeholder="e.g. Quantum Entanglement"
            disabled={chat.isPending}
            {...chat.form.register("topic")}
            error={errors.topic?.message}
          />
          <CustomSelectField
            label="Expertise Level"
            name="expertise_level"
            htmlFor="expertise_level"
            control={chat.form.control}
            options={expertiseLevelOptions}
            disabled={chat.isPending}
            error={errors.expertise_level?.message}
            customPlaceholder="e.g. postgraduate"
          />
          <TextareaField
            label="Context (optional)"
            htmlFor="context"
            placeholder="Optional area of interest or constraints…"
            disabled={chat.isPending}
            {...chat.form.register("context")}
            error={errors.context?.message}
          />
          <FormActions
            isPending={chat.isPending}
            error={chat.error}
            submitLabel="Send"
            submitPendingLabel="Generating…"
            note="AI-generated. Your topic and context are sent to the AI model."
          />
        </form>
      }
    />
  );
}
