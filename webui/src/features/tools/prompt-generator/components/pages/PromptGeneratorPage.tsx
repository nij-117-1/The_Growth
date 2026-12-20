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
import { resultToMarkdown } from "@/features/linguistic/lib/result-markdown";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import {
  InputField,
  TextareaField,
} from "@/features/learning/explainer/components/fields";
import { PromptGeneratorFormSchema, type PersonaResponse } from "../../types";
import { generatePersonaAction } from "../../actions/generate";
import { PromptGeneratorResult } from "../results/PromptGeneratorResult";

type PromptGeneratorFormValues = z.infer<typeof PromptGeneratorFormSchema>;

const STORAGE_KEY = "tools.prompt-generator.generate.v1";

const DEFAULTS: PromptGeneratorFormValues = {
  scenario: "Financial Advisor",
  context: "Advises first-time investors",
  user_instructions: "Use plain language, avoid jargon",
  reference_samples: "Friendly, patient tone",
  past_prompt: "",
  seed: "",
};

export function PromptGeneratorPage() {
  const persisted = usePersistedForm<PromptGeneratorFormValues, PersonaResponse>({
    schema: PromptGeneratorFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const tool = useToolRequest<PromptGeneratorFormValues, PersonaResponse>({
    run: generatePersonaAction,
    onSuccess: persisted.setResult,
  });

  // "More options" opens when a result action fills one of its fields. Remounting it with
  // defaultOpen keeps the shared component unchanged; react-hook-form keeps the values.
  const [options, setOptions] = useState({ open: false, seq: 0 });

  function openOptionsWith(field: "past_prompt" | "seed", value: string) {
    persisted.form.setValue(field, value, { shouldDirty: true });
    setOptions((current) => ({ open: true, seq: current.seq + 1 }));
  }

  const errors = persisted.form.formState.errors;
  const result = tool.data ?? persisted.result;

  // Reset and clear must also drop the output in the current run, not only the saved copy.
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
      description="Generate or refine a full LLM system persona — name, system prompt, and a reproducible seed."
      busy={tool.isPending}
      busyLabel="Crafting persona…"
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
        <form onSubmit={persisted.form.handleSubmit(tool.execute)} className="space-y-4">
          <InputField
            className="h-11 md:h-8"
            label="Scenario"
            htmlFor="scenario"
            placeholder="e.g. Financial Advisor"
            disabled={tool.isPending}
            {...persisted.form.register("scenario")}
            error={errors.scenario?.message}
          />
          <p id="ai-disclosure" className="text-sm text-muted-foreground sm:text-xs">
            AI-generated output. When you generate, the values in this form (scenario, context,
            instructions, samples, past prompt and seed) are sent to the AI model.
          </p>
          <OptionalFields
            key={options.seq}
            defaultOpen={options.open}
            label="More options (context, samples, seed)"
          >
          <TextareaField
            label="Context (optional)"
            htmlFor="context"
            placeholder="Target audience or environment constraints…"
            disabled={tool.isPending}
            {...persisted.form.register("context")}
            error={errors.context?.message}
          />
          <TextareaField
            label="User Instructions (optional)"
            htmlFor="user_instructions"
            placeholder="Dos and don'ts, stylistic preferences, personality traits…"
            disabled={tool.isPending}
            {...persisted.form.register("user_instructions")}
            error={errors.user_instructions?.message}
          />
          <TextareaField
            label="Reference Samples (optional)"
            htmlFor="reference_samples"
            placeholder="One example per line of prompts or writing styles to emulate…"
            disabled={tool.isPending}
            {...persisted.form.register("reference_samples")}
            error={errors.reference_samples?.message}
          />
          <TextareaField
            label="Past Prompt (optional)"
            htmlFor="past_prompt"
            placeholder="A previous persona version to improve upon…"
            disabled={tool.isPending}
            {...persisted.form.register("past_prompt")}
            error={errors.past_prompt?.message}
          />
          <InputField
            className="h-11 md:h-8"
            label="Seed (optional)"
            htmlFor="seed"
            placeholder="e.g. finadv2026"
            disabled={tool.isPending}
            {...persisted.form.register("seed")}
            error={errors.seed?.message}
            hint="A seed gives a similar persona, not identical text. Use the seed from a result to get close to it again."
          />
          </OptionalFields>
          <FormActions
            isPending={tool.isPending}
            error={tool.error}
            submitLabel="Generate Persona"
            submitPendingLabel="Crafting persona…"
          />
        </form>
      }
      result={
        result ? (
          <div className="space-y-4">
            <ResultActions
              getText={() => resultToMarkdown(result, "Generated prompt")}
              filename="generated-prompt"
              onRegenerate={persisted.form.handleSubmit(tool.execute)}
              disabled={tool.isPending}
            />
          <PromptGeneratorResult
            result={result}
            onRefine={() => openOptionsWith("past_prompt", result.generated_persona_system_prompt)}
            onReuseSeed={() => openOptionsWith("seed", result.seed_used)}
          />
          </div>
        ) : (
          <EmptyResult
            icon={Bot}
            title="No persona yet"
            description="The form starts with an example: Financial Advisor for first-time investors. Press Generate Persona to try it."
          />
        )
      }
    />
  );
}
