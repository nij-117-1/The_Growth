// src/features/tools/flexible-writer/components/pages/FlexibleWriterPage.tsx
/**
 * Flexible Writer tool page. Persisted form wired to the transform Server
 * Action with full loading/error UX.
 */
"use client";

import type { z } from "zod";
import { PenTool } from "lucide-react";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { OptionalFields } from "@/features/learning/explainer/components/OptionalFields";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { resultToMarkdown } from "@/features/linguistic/lib/result-markdown";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { TextareaField } from "@/features/learning/explainer/components/fields";
import {
  FlexibleWriterFormSchema,
  type FlexibleWriterResponse,
} from "../../types";
import { transformDataAction } from "../../actions/transform";
import { FlexibleWriterResult } from "../results/FlexibleWriterResult";

type FlexibleWriterFormValues = z.infer<typeof FlexibleWriterFormSchema>;

const STORAGE_KEY = "tools.flexible-writer.transform.v1";

const DEFAULTS: FlexibleWriterFormValues = {
  system_prompt:
    "You are a strict AP-style copy editor. Rewrite text for clarity and concision.",
  input_data:
    "The reason why we was unable to complete the task was due to the fact that it was raining.",
  additional_user_input: "Make it under 12 words.",
};

export function FlexibleWriterPage() {
  const persisted = usePersistedForm<FlexibleWriterFormValues, FlexibleWriterResponse>({
    schema: FlexibleWriterFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const tool = useToolRequest<FlexibleWriterFormValues, FlexibleWriterResponse>({
    run: transformDataAction,
    onSuccess: persisted.setResult,
  });

  const errors = persisted.form.formState.errors;
  const result = tool.data ?? persisted.result;

  return (
    <ExplainerPageShell
      title="Flexible Writer"
      description="Set a persona and rules, paste your text or data, and get it transformed the way you ask."
      busy={tool.isPending}
      busyLabel="Transforming your data…"
      hasResult={Boolean(result)}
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
            label="Persona and rules"
            htmlFor="system_prompt"
            placeholder="You are a strict AP-style copy editor…"
            disabled={tool.isPending}
            {...persisted.form.register("system_prompt")}
            error={errors.system_prompt?.message}
          />
          <TextareaField
            label="Input data"
            htmlFor="input_data"
            placeholder="The text or content to transform…"
            className="min-h-32"
            hint="Up to 20,000 characters."
            disabled={tool.isPending}
            {...persisted.form.register("input_data")}
            error={errors.input_data?.message}
          />
          {/* Open by default: the starter instruction is sent to the model, so it should be visible. */}
          <OptionalFields label="More options (instructions)" defaultOpen>
            <TextareaField
              label="Additional instructions (optional)"
              htmlFor="additional_user_input"
              placeholder="Specific instructions or context…"
              disabled={tool.isPending}
              {...persisted.form.register("additional_user_input")}
              error={errors.additional_user_input?.message}
            />
          </OptionalFields>
          <p className="text-sm text-muted-foreground sm:text-xs">
            Transforming sends your persona, input data and instructions to the AI model set up for your account. The result is AI-generated.
          </p>
          <FormActions
            isPending={tool.isPending}
            error={tool.error}
            submitLabel="Transform"
            submitPendingLabel="Transforming…"
          />
        </form>
      }
      result={
        result ? (
          <div className="space-y-4">
            <ResultActions
              getText={() =>
                resultToMarkdown(
                  { answer_message: result.answer_message, updated_data: result.updated_data },
                  "Flexible writer output (AI-generated)",
                )
              }
              filename="flexible-writer"
              onRegenerate={persisted.form.handleSubmit(tool.execute)}
              disabled={tool.isPending}
            />
            <FlexibleWriterResult result={result} />
          </div>
        ) : (
          <EmptyResult
            icon={PenTool}
            title="No transformation yet"
            description="The form already holds an example. Press Transform to see a rewrite, then change the persona or rules to try another."
          />
        )
      }
    />
  );
}
