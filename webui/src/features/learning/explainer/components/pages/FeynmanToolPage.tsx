// src/features/learning/explainer/components/pages/FeynmanToolPage.tsx
/**
 * Feynman Explainer, as a conversation. Each topic and its simplified explanation is one exchange
 * in the thread; the form (topic and target age) sits in its own box underneath.
 */
"use client";

import type { z } from "zod";
import { FeynmanRequestSchema, FeynmanResponse } from "../../types";
import { feynmanAction } from "../../actions/feynman";
import { unwrap } from "../../lib/result";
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
  complex_topic: "",
  target_age: 12,
};

const EXAMPLES = ["Inflation", "How vaccines work", "Recursion"];

export function FeynmanToolPage() {
  const chat = useExplainerThread<FeynmanFormValues, FeynmanResponse>({
    schema: FeynmanRequestSchema,
    storageKey: STORAGE_KEY,
    historyKey: HISTORY_KEY,
    defaults: DEFAULTS,
    run: (input) => unwrap(feynmanAction(input)),
    labelOf: (form) => form.complex_topic,
    detailsOf: (form) => `For a ${form.target_age}-year-old`,
    renderAnswer: (result, entryId, form, busy) => (
      <FeynmanResult
        result={result}
        topic={form.complex_topic}
        busy={busy}
        canGoYounger={form.target_age > 3}
        canGoOlder={form.target_age < 25}
        onAge={(delta) => chat.ask({ ...form, target_age: Math.min(25, Math.max(3, form.target_age + delta)) })}
        onReply={(update) =>
          chat.updateExchange(entryId, (previous) => ({
            ...previous,
            teach_back: update(previous.teach_back ?? { answer: "" }),
          }))
        }
      />
    ),
  });

  const errors = chat.form.formState.errors;

  return (
    <ExplainerChat
      title="Feynman Explainer"
      description="Test whether you really get it: read a plain-words version, then explain it back and find your gaps (the Feynman technique)."
      headerAction={
        <DraftStatus status={chat.status} onReset={chat.resetDraft} onClear={chat.clearDraft} disabled={chat.isPending} confirmReset />
      }
      turns={chat.turns}
      pending={chat.pending}
      stopped={chat.stopped}
      busyLabel="Simplifying…"
      onStop={chat.stop}
      onClear={chat.clear}
      askError={chat.askError}
      onRetry={chat.retry}
      examples={EXAMPLES.map((topic) => ({
        label: topic,
        onPick: () => chat.form.setValue("complex_topic", topic, { shouldValidate: true }),
      }))}
      composer={
        <form onSubmit={chat.send} className="space-y-4">
          <InputField
            label="What should be made simple?"
            htmlFor="complex_topic"
            placeholder="e.g. Quantum Entanglement"
            disabled={chat.isPending}
            {...chat.form.register("complex_topic")}
            error={errors.complex_topic?.message}
          />
          <SliderField
            label="Explain it to a…"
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
            submitLabel="Simplify"
            submitPendingLabel="Simplifying…"
            note="AI-generated. Your topic and target age are sent to the AI model."
          />
        </form>
      }
    />
  );
}
