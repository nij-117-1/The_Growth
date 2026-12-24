// src/features/learning/explainer/components/pages/ExplainToolPage.tsx
/**
 * Quick Explain, as a conversation. Each question and its explanation is one exchange in the
 * thread; the form sits in its own box underneath. Saved as a session (see ExplainerHubPage).
 */
"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import type { z } from "zod";
import { ExplainRequestSchema, ExplainResponse } from "../../types";
import { explainAction } from "../../actions/explain";
import { unwrap } from "../../lib/result";
import { OptionalFields } from "../OptionalFields";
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
  topic: "",
  expertise_level: "beginner",
  context: "",
};

const EXAMPLES = ["How does compound interest work?", "Quantum entanglement", "Why is the sky blue?"];

export function ExplainToolPage() {
  const chat = useExplainerThread<ExplainFormValues, ExplainResponse>({
    schema: ExplainRequestSchema,
    storageKey: STORAGE_KEY,
    historyKey: HISTORY_KEY,
    defaults: DEFAULTS,
    run: (input) => unwrap(explainAction(input)),
    labelOf: (form) => form.follow_up || form.topic,
    detailsOf: (form) =>
      form.follow_up
        ? `Follow-up on ${form.topic}`
        : form.context
          ? `${form.expertise_level} · ${form.context}`
          : form.expertise_level,
    // The earlier answer is only for the model; keeping it would store every answer twice.
    toStored: (form) => ({ ...form, previous: undefined }),
    renderAnswer: (result, _entryId, form, busy) => (
      <ExplainResult
        result={result}
        topic={form.topic}
        busy={busy}
        onFollowUp={(question) =>
          chat.ask({ ...form, follow_up: question, previous: result.explanation.slice(0, 6000) })
        }
      />
    ),
  });

  // A ?topic= link (for example from a knowledge map) fills the composer. It runs after the draft is restored.
  const linkedTopic = useSearchParams().get("topic")?.slice(0, 200);
  const { setValue } = chat.form;
  useEffect(() => {
    if (linkedTopic) setValue("topic", linkedTopic);
  }, [linkedTopic, setValue]);

  const errors = chat.form.formState.errors;

  return (
    <ExplainerChat
      title="Quick Explain"
      description="Understand something new in a minute: a clear answer at your level, then ask follow-ups until it clicks."
      headerAction={
        <DraftStatus status={chat.status} onReset={chat.resetDraft} onClear={chat.clearDraft} disabled={chat.isPending} confirmReset />
      }
      turns={chat.turns}
      pending={chat.pending}
      stopped={chat.stopped}
      busyLabel="Generating explanation…"
      onStop={chat.stop}
      onClear={chat.clear}
      askError={chat.askError}
      onRetry={chat.retry}
      examples={EXAMPLES.map((topic) => ({
        label: topic,
        onPick: () => chat.form.setValue("topic", topic, { shouldValidate: true }),
      }))}
      composer={
        <form onSubmit={chat.send} className="space-y-4">
          <InputField
            label="What do you want to understand?"
            htmlFor="topic"
            placeholder="e.g. Quantum Entanglement"
            disabled={chat.isPending}
            {...chat.form.register("topic")}
            error={errors.topic?.message}
          />
          <CustomSelectField
            label="Your level"
            name="expertise_level"
            htmlFor="expertise_level"
            control={chat.form.control}
            options={expertiseLevelOptions}
            disabled={chat.isPending}
            error={errors.expertise_level?.message}
            customPlaceholder="e.g. postgraduate"
          />
          <OptionalFields label="Add a focus (optional)">
            <TextareaField
              label="Focus or constraint"
              htmlFor="context"
              placeholder="e.g. Use a cooking metaphor"
              disabled={chat.isPending}
              {...chat.form.register("context")}
              error={errors.context?.message}
            />
          </OptionalFields>
          <FormActions
            isPending={chat.isPending}
            error={chat.error}
            submitLabel="Explain"
            submitPendingLabel="Generating…"
            note="AI-generated. Your topic and context are sent to the AI model."
          />
        </form>
      }
    />
  );
}
