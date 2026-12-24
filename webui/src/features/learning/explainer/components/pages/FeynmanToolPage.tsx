// src/features/learning/explainer/components/pages/FeynmanToolPage.tsx
/**
 * Feynman Explainer, as a conversation. Each topic and its simplified explanation is one exchange
 * in the thread; the form (topic and target age) sits in its own box underneath.
 */
"use client";

import type { z } from "zod";
import { FeynmanRequestSchema, FeynmanResponse } from "../../types";
import { feynmanAction } from "../../actions/feynman";
import { useExplainerThread } from "../../hooks/useExplainerThread";
import { DraftStatus } from "../DraftStatus";
import { FormActions } from "../FormActions";
import { ExplainerChat } from "../chat/ExplainerChat";
import { InputField, SliderField } from "../fields";
import { FeynmanResult } from "../results/FeynmanResult";

type FeynmanFormValues = z.infer<typeof FeynmanRequestSchema>;

const STORAGE_KEY = "learning.explainer.feynman.v1";
const HISTORY_KEY = "learning.explainer.feynman.history.v1";

const DEFAULTS: FeynmanFormValues = {
  complex_topic: "Quantum Entanglement",
  target_age: 5,
};

export function FeynmanToolPage() {
  const chat = useExplainerThread<FeynmanFormValues, FeynmanResponse>({
    schema: FeynmanRequestSchema,
    storageKey: STORAGE_KEY,
    historyKey: HISTORY_KEY,
    defaults: DEFAULTS,
    run: feynmanAction,
    labelOf: (form) => form.complex_topic,
    detailsOf: (form) => `For a ${form.target_age}-year-old`,
    renderAnswer: (result) => <FeynmanResult result={result} />,
  });

  const errors = chat.form.formState.errors;

  return (
    <ExplainerChat
      title="Feynman Explainer"
      description="Simplify a hard concept with metaphors and plain language, tuned to an age level (the Feynman technique)."
      headerAction={
        <DraftStatus status={chat.status} onReset={chat.resetDraft} onClear={chat.clearDraft} disabled={chat.isPending} confirmReset />
      }
      turns={chat.turns}
      pending={chat.pending}
      stopped={chat.stopped}
      busyLabel="Simplifying…"
      onStop={chat.stop}
      onClear={chat.clear}
      emptyTitle="No simplification yet"
      emptyDescription="Enter a concept and an age below and send it. The simple explanation appears here as a reply."
      composer={
        <form onSubmit={chat.send} className="space-y-4">
          <InputField
            label="Complex Topic"
            htmlFor="complex_topic"
            placeholder="e.g. Quantum Entanglement"
            disabled={chat.isPending}
            {...chat.form.register("complex_topic")}
            error={errors.complex_topic?.message}
          />
          <SliderField
            label="Target Age"
            name="target_age"
            htmlFor="target_age"
            control={chat.form.control}
            min={3}
            max={25}
            disabled={chat.isPending}
            error={errors.target_age?.message}
            formatValue={(value) => `${value} yrs`}
          />
          <FormActions
            isPending={chat.isPending}
            error={chat.error}
            submitLabel="Send"
            submitPendingLabel="Simplifying…"
            note="AI-generated. Your topic and target age are sent to the AI model."
          />
        </form>
      }
    />
  );
}
