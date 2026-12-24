// src/features/tools/prompt-generator/components/pages/PromptGeneratorPage.tsx
/**
 * Prompt Generator (Persona) tool page. Persisted form wired to the generate
 * Server Action with full loading/error UX.
 */
"use client";

import { useState } from "react";
import type { z } from "zod";
import { Bot } from "lucide-react";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { OptionalFields } from "@/features/learning/explainer/components/OptionalFields";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { Button } from "@/components/ui/button";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import {
  InputField,
  TextareaField,
} from "@/features/learning/explainer/components/fields";
import { PromptGeneratorFormSchema, type PersonaResponse } from "../../types";
import { generatePersonaAction } from "../../actions/generate";
import { unwrapResult } from "@/features/tools/lib/action-result";
import { PromptGeneratorResult } from "../results/PromptGeneratorResult";
import { personaToMarkdown } from "../../lib/to-markdown";

type PromptGeneratorFormValues = z.infer<typeof PromptGeneratorFormSchema>;

const STORAGE_KEY = "tools.prompt-generator.generate.v1";

const DEFAULTS: PromptGeneratorFormValues = {
  scenario: "",
  context: "",
  user_instructions: "",
  reference_samples: "",
  past_prompt: "",
  seed: "",
};

/** Filled in only when the user asks for it, so demo text is never sent by accident. */
const EXAMPLE = {
  scenario: "Financial advisor for first-time investors",
  user_instructions: "Use plain language, avoid jargon, be patient and friendly.",
};

const runAction = async (values: PromptGeneratorFormValues) => unwrapResult(await generatePersonaAction(values));

export function PromptGeneratorPage() {
  const persisted = usePersistedForm<PromptGeneratorFormValues, PersonaResponse>({
    schema: PromptGeneratorFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const tool = useToolRequest<PromptGeneratorFormValues, PersonaResponse>({
    run: runAction,
    onSuccess: persisted.setResult,
  });

  // "More options" opens when "Reuse seed" fills its field. Remounting it with defaultOpen
  // keeps the shared component unchanged; react-hook-form keeps the values.
  const [options, setOptions] = useState({ open: false, seq: 0 });

  const errors = persisted.form.formState.errors;
  const result = tool.data ?? persisted.result;
  const [scenario, instructions] = persisted.form.watch(["scenario", "user_instructions"]);
  const submit = persisted.form.handleSubmit(tool.execute);

  function fill(field: keyof PromptGeneratorFormValues, value: string) {
    persisted.form.setValue(field, value, {
      shouldDirty: true,
      shouldValidate: persisted.form.formState.isSubmitted,
    });
  }

  // The change and the current prompt go into the form, so the user sees what was sent.
  function refine(current: PersonaResponse, change: string) {
    const earlier = persisted.form.getValues("user_instructions").trim();
    fill("past_prompt", current.generated_persona_system_prompt);
    fill("user_instructions", earlier ? `${earlier}\n${change}` : change);
    void submit();
  }

  // Reset and clear must also drop the output of the current run, not only the saved copy.
  function resetAll() {
    tool.reset();
    persisted.resetDraft();
  }
  function clearAll() {
    tool.reset();
    persisted.clearDraft();
  }

  // A failed run has no new output, so on phones the page stays on the form beside the error.
  return (
    <ExplainerPageShell
      title="Prompt Generator"
      description="Describe the job you want an AI to do and get a system prompt you can paste in."
      busy={tool.isPending}
      busyLabel="Writing your prompt. This can take a few seconds."
      onStop={tool.cancel}
      hasResult={Boolean(result) && !tool.error}
      headerAction={
        <DraftStatus
          status={persisted.status}
          onReset={resetAll}
          onClear={clearAll}
          disabled={tool.isPending}
          confirmReset
        />
      }
      form={
        <form onSubmit={submit} className="space-y-4" noValidate>
          {!scenario && !instructions && (
            <Button
              type="button"
              variant="link"
              className="h-11 md:h-11 px-0 lg:h-8"
              disabled={tool.isPending}
              onClick={() => {
                fill("scenario", EXAMPLE.scenario);
                fill("user_instructions", EXAMPLE.user_instructions);
              }}
            >
              Try an example
            </Button>
          )}
          <InputField
            className="h-11 md:h-11 lg:h-9"
            label="What should the AI do?"
            htmlFor="scenario"
            placeholder="e.g. Support agent for a bike shop"
            voice
            disabled={tool.isPending}
            {...persisted.form.register("scenario")}
            error={errors.scenario?.message}
          />
          <TextareaField
            label="Rules and style (optional)"
            htmlFor="user_instructions"
            placeholder="Dos and don'ts, tone, personality…"
            disabled={tool.isPending}
            {...persisted.form.register("user_instructions")}
            error={errors.user_instructions?.message}
          />
          <OptionalFields
            key={options.seq}
            defaultOpen={options.open}
            label="More options (audience, samples, seed)"
          >
            <TextareaField
              label="Audience and context (optional)"
              htmlFor="context"
              placeholder="Who it talks to and where it runs…"
              disabled={tool.isPending}
              {...persisted.form.register("context")}
              error={errors.context?.message}
            />
            <TextareaField
              label="Style samples (optional)"
              htmlFor="reference_samples"
              placeholder="Prompts or writing styles to copy, one per line…"
              disabled={tool.isPending}
              {...persisted.form.register("reference_samples")}
              error={errors.reference_samples?.message}
            />
            <TextareaField
              label="Prompt to improve (optional)"
              htmlFor="past_prompt"
              placeholder="Paste a prompt you already have…"
              disabled={tool.isPending}
              {...persisted.form.register("past_prompt")}
              error={errors.past_prompt?.message}
            />
            <InputField
              className="h-11 md:h-11 lg:h-9"
              label="Seed (optional)"
              htmlFor="seed"
              placeholder="e.g. finadv2026"
              disabled={tool.isPending}
              {...persisted.form.register("seed")}
              error={errors.seed?.message}
              hint="The same seed gives a similar prompt, not identical text."
            />
          </OptionalFields>
          <FormActions
            isPending={tool.isPending}
            error={tool.error}
            submitLabel="Generate prompt"
            submitPendingLabel="Writing prompt…"
            note="AI-generated. Everything you type in this form is sent to the AI model."
          />
        </form>
      }
      result={
        result ? (
          <div className="space-y-4">
            <ResultActions
              getText={() => personaToMarkdown(result)}
              filename="system-prompt"
              onRegenerate={submit}
              disabled={tool.isPending}
            />
            <PromptGeneratorResult
              result={result}
              disabled={tool.isPending}
              onRefine={(change) => refine(result, change)}
              onReuseSeed={() => {
                fill("seed", result.seed_used);
                setOptions((current) => ({ open: true, seq: current.seq + 1 }));
              }}
            />
          </div>
        ) : (
          <EmptyResult
            icon={Bot}
            title="No prompt yet"
            description="For example, “Financial advisor for first-time investors” gives a named persona with its identity, tone, limits and rules, ready to paste."
          />
        )
      }
    />
  );
}
