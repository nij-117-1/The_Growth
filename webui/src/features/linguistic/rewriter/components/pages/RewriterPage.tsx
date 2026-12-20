// src/features/linguistic/rewriter/components/pages/RewriterPage.tsx
/**
 * Rewriter tool page. Prefilled, localStorage-persisted form wired to the
 * rewriter process Server Action with full loading/error UX.
 */
"use client";

import type { z } from "zod";
import { Wand2 } from "lucide-react";
import { useWatch } from "react-hook-form";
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
  CustomSelectField,
  SelectField,
  TextareaField,
} from "@/features/learning/explainer/components/fields";
import {
  ORIGINAL_TEXT_MAX,
  RewriteFormSchema,
  type RewriteOutcome,
} from "../../types";
import { rewriterProcessAction } from "../../actions/process";
import { RewriterResult } from "../results/RewriterResult";
import { audienceOptions, toneOptions, transformationGoalOptions } from "../../lib/options";

type RewriteFormValues = z.infer<typeof RewriteFormSchema>;

const STORAGE_KEY = "linguistic.rewriter.process.v1";

const DEFAULTS: RewriteFormValues = {
  original_text: "This product is really good and works well.",
  target_tone: "witty",
  audience: "software engineers",
  transformation_goal: "paraphrase",
  custom_instructions: "",
};

/**
 * Runs the Server Action and keeps the original text with the result, so the
 * result can show a comparison. Defined at module scope so its identity is stable.
 */
async function runRewrite(values: RewriteFormValues): Promise<RewriteOutcome> {
  const data = await rewriterProcessAction(values);
  return { ...data, source_text: values.original_text };
}

export function RewriterPage() {
  const persisted = usePersistedForm<RewriteFormValues, RewriteOutcome>({
    schema: RewriteFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const tool = useToolRequest<RewriteFormValues, RewriteOutcome>({
    run: runRewrite,
    onSuccess: persisted.setResult,
  });

  const errors = persisted.form.formState.errors;
  const result = tool.data ?? persisted.result;
  const originalText = useWatch({ control: persisted.form.control, name: "original_text" }) ?? "";

  return (
    <ExplainerPageShell
      title="Rewriter"
      description="Rewrite text to improve quality, adjust tone, or change structure while preserving the original intent."
      hasResult={Boolean(result)}
      backLabel="Edit original text"
      busy={tool.isPending}
      busyLabel="Rewriting your text…"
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
          <TextareaField
            label="Original Text"
            htmlFor="original_text"
            placeholder="Paste the text you want to rewrite…"
            className="min-h-40"
            disabled={tool.isPending}
            hint={`${originalText.length} / ${ORIGINAL_TEXT_MAX} characters. Sent to the AI model when you rewrite.`}
            {...persisted.form.register("original_text")}
            error={errors.original_text?.message}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <CustomSelectField
              label="Target Tone"
              name="target_tone"
              htmlFor="target_tone"
              control={persisted.form.control}
              options={toneOptions}
              disabled={tool.isPending}
              error={errors.target_tone?.message}
              customPlaceholder="e.g. warm, playful"
            />
            <CustomSelectField
              label="Audience"
              name="audience"
              htmlFor="audience"
              control={persisted.form.control}
              options={audienceOptions}
              disabled={tool.isPending}
              error={errors.audience?.message}
              customPlaceholder="e.g. investors, new hires"
            />
          </div>
          <SelectField
            label="Transformation Goal"
            name="transformation_goal"
            htmlFor="transformation_goal"
            control={persisted.form.control}
            options={transformationGoalOptions}
            disabled={tool.isPending}
            error={errors.transformation_goal?.message}
            hint="Paraphrase keeps the length. Shorten and expand change it. Simplify uses plainer words."
          />
          <OptionalFields label="More options (instructions)">
            <TextareaField
              label="Custom Instructions"
              htmlFor="custom_instructions"
              placeholder="Optional — e.g. keep it under 15 words…"
              hint="Optional. Specific constraints or rules. Sent to the AI model with your text."
              disabled={tool.isPending}
              {...persisted.form.register("custom_instructions")}
              error={errors.custom_instructions?.message}
            />
          </OptionalFields>
          <FormActions
            isPending={tool.isPending}
            error={tool.error}
            submitLabel="Rewrite"
            submitPendingLabel="Rewriting…"
          />
        </form>
      }
      result={
        result ? (
          <div className="space-y-4">
            <ResultActions
              getText={() =>
                resultToMarkdown(
                  {
                    rewritten_text: result.rewritten_text,
                    rationale: result.rationale,
                    improvements_made: result.improvements_made,
                  },
                  "Rewritten text"
                )
              }
              filename="rewritten-text"
              onRegenerate={persisted.form.handleSubmit(tool.execute)}
              disabled={tool.isPending}
            />
            <RewriterResult
              result={result}
              onUseAsInput={(text) =>
                persisted.form.setValue("original_text", text, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
            />
          </div>
        ) : (
          <EmptyResult
            icon={Wand2}
            title="No rewrite yet"
            description="The form has a sample sentence. Replace it with your text, pick a tone and audience, then press Rewrite."
          />
        )
      }
    />
  );
}
