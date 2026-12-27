// src/features/practice/bias-inoculator/components/pages/BiasInoculatorPage.tsx
/**
 * Cognitive Bias Inoculator page: generate a stealthy System 1 vs System 2
 * scenario tuned to the user's field of interest.
 */
"use client";

import { ShieldAlert } from "lucide-react";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { InputField, SelectField } from "@/features/learning/explainer/components/fields";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { unwrapAction } from "@/lib/action-result";
import { generateBiasScenarioAction } from "../../actions/generate";
import { BiasFormSchema, type BiasFormValues, type BiasResponse } from "../../types";
import { targetBiasOptions } from "../../lib/options";
import { BiasInoculatorResult } from "../results/BiasInoculatorResult";

const STORAGE_KEY = "practice.bias-inoculator.v1";

const DEFAULTS: BiasFormValues = {
  user_interest: "Trading",
  target_bias: "random",
};

export function BiasInoculatorPage() {
  const persisted = usePersistedForm<BiasFormValues, BiasResponse>({
    schema: BiasFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const tool = useToolRequest<BiasFormValues, BiasResponse>({
    run: async (values) => unwrapAction(await generateBiasScenarioAction(values)),
    onSuccess: persisted.setResult,
  });

  const errors = persisted.form.formState.errors;
  const result = tool.data ?? persisted.result;

  return (
    <ExplainerPageShell
      title="Cognitive Bias Inoculator"
      description="Spot a cognitive bias in a realistic scenario, then compare your gut answer with the rational one."
      hasResult={Boolean(result)}
      busyLabel="Setting the trap: the AI is writing a scenario for your field…"
      headerAction={
        <DraftStatus
          status={persisted.status}
          onReset={persisted.resetDraft}
          onClear={persisted.clearDraft}
          disabled={tool.isPending}
        />
      }
      form={
        <form onSubmit={persisted.form.handleSubmit(tool.execute)} className="space-y-4">
          <InputField
            label="Your Field of Interest"
            htmlFor="bias_interest"
            placeholder="e.g. Trading, Dating, Engineering"
            disabled={tool.isPending}
            {...persisted.form.register("user_interest")}
            error={errors.user_interest?.message}
          />
          <SelectField
            label="Target Bias"
            name="target_bias"
            htmlFor="bias_target"
            control={persisted.form.control}
            options={targetBiasOptions}
            disabled={tool.isPending}
            error={errors.target_bias?.message}
          />
          <FormActions
            isPending={tool.isPending}
            error={tool.error}
            submitLabel="Generate scenario"
            submitPendingLabel="Setting the trap…"
            note="AI-generated. Your field of interest and the chosen bias are sent to the AI model. Results can be wrong, so check them."
          />
        </form>
      }
      result={
        result ? (
          <BiasInoculatorResult
            result={result}
            disabled={tool.isPending}
            onRegenerate={() => void persisted.form.handleSubmit(tool.execute)()}
          />
        ) : (
          <EmptyResult
            icon={ShieldAlert}
            title="No scenario yet"
            description="For example, Trading with Anchoring gives a stock-price scenario where the first number you see skews your estimate. Pick a field and a bias to start."
          />
        )
      }
    />
  );
}
