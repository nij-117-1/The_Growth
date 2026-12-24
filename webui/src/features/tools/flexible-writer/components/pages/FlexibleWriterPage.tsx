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
import { Button } from "@/components/ui/button";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { TextareaField } from "@/features/learning/explainer/components/fields";
import {
  FlexibleWriterFormSchema,
  type FlexibleWriterResponse,
} from "../../types";
import { transformDataAction } from "../../actions/transform";
import { unwrapResult } from "@/features/tools/lib/action-result";
import { FlexibleWriterResult } from "../results/FlexibleWriterResult";
import { outputMarkdown, plainOutput } from "../../lib/output";

type FlexibleWriterFormValues = z.infer<typeof FlexibleWriterFormSchema>;

const STORAGE_KEY = "tools.flexible-writer.transform.v1";

const DEFAULTS: FlexibleWriterFormValues = {
  system_prompt: "",
  input_data: "",
  additional_user_input: "",
};

/** Filled in only when the user asks for it, so demo text is never sent by accident. */
const EXAMPLE = {
  input_data:
    "The reason why we was unable to complete the task was due to the fact that it was raining.",
  additional_user_input: "Fix the grammar and make it under 12 words.",
};

const QUICK_INSTRUCTIONS = [
  { label: "Fix grammar", instruction: "Fix spelling and grammar. Keep the meaning and tone." },
  { label: "Shorter", instruction: "Make it shorter and clearer. Keep every key point." },
  { label: "More formal", instruction: "Rewrite it in a polite, professional tone." },
  { label: "Bullet points", instruction: "Turn it into concise bullet points." },
  { label: "To table", instruction: "Organize the information into a Markdown table." },
];

const runAction = async (values: FlexibleWriterFormValues) => unwrapResult(await transformDataAction(values));

export function FlexibleWriterPage() {
  const persisted = usePersistedForm<FlexibleWriterFormValues, FlexibleWriterResponse>({
    schema: FlexibleWriterFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const tool = useToolRequest<FlexibleWriterFormValues, FlexibleWriterResponse>({
    run: runAction,
    onSuccess: persisted.setResult,
  });

  const errors = persisted.form.formState.errors;
  const result = tool.data ?? persisted.result;
  const [input, instruction] = persisted.form.watch(["input_data", "additional_user_input"]);
  const submit = persisted.form.handleSubmit(tool.execute);

  function fill(field: keyof FlexibleWriterFormValues, value: string) {
    persisted.form.setValue(field, value, {
      shouldDirty: true,
      shouldValidate: persisted.form.formState.isSubmitted,
    });
  }

  function useAsInput(text: string): (() => void) | null {
    if (text.length > 20000) return null;
    const previous = persisted.form.getValues("input_data");
    fill("input_data", text);
    return () => fill("input_data", previous);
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

  return (
    <ExplainerPageShell
      title="Flexible Writer"
      description="Paste text, say what to do with it, and get it rewritten or reshaped."
      busy={tool.isPending}
      busyLabel="Transforming your text. This can take a few seconds."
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
          {!input && !instruction && (
            <Button
              type="button"
              variant="link"
              className="h-11 px-0 lg:h-8"
              disabled={tool.isPending}
              onClick={() => {
                fill("input_data", EXAMPLE.input_data);
                fill("additional_user_input", EXAMPLE.additional_user_input);
              }}
            >
              Try an example
            </Button>
          )}
          <TextareaField
            label="Your text"
            htmlFor="input_data"
            placeholder="Paste the text, notes or data to work on…"
            className="min-h-32"
            disabled={tool.isPending}
            {...persisted.form.register("input_data")}
            error={errors.input_data?.message}
          />
          <div className="space-y-2">
            <TextareaField
              label="What should happen to it?"
              htmlFor="additional_user_input"
              placeholder="e.g. Turn these notes into a short email"
              disabled={tool.isPending}
              {...persisted.form.register("additional_user_input")}
              error={errors.additional_user_input?.message}
            />
            <div role="group" aria-label="Quick instructions" className="flex flex-wrap gap-2">
              {QUICK_INSTRUCTIONS.map((quick) => (
                <Button
                  key={quick.label}
                  type="button"
                  variant={instruction === quick.instruction ? "secondary" : "outline"}
                  aria-pressed={instruction === quick.instruction}
                  className="h-11 rounded-full px-3 text-xs lg:h-8"
                  disabled={tool.isPending}
                  onClick={() => fill("additional_user_input", quick.instruction)}
                >
                  {quick.label}
                </Button>
              ))}
            </div>
          </div>
          <OptionalFields label="More options (persona and rules)">
            <TextareaField
              label="Persona and rules (optional)"
              htmlFor="system_prompt"
              placeholder="e.g. You are a strict AP-style copy editor."
              disabled={tool.isPending}
              {...persisted.form.register("system_prompt")}
              error={errors.system_prompt?.message}
            />
          </OptionalFields>
          <FormActions
            isPending={tool.isPending}
            error={tool.error}
            submitLabel="Transform"
            submitPendingLabel="Transforming…"
            note="AI-generated. Your text, instruction and persona are sent to the AI model."
          />
        </form>
      }
      result={
        result ? (
          <div className="space-y-4">
            <ResultActions
              getText={() => `${plainOutput(result.updated_data)}\n`}
              filename="flexible-writer"
              onRegenerate={submit}
              disabled={tool.isPending}
            />
            <FlexibleWriterResult
              key={outputMarkdown(result.updated_data)}
              result={result}
              onUseAsInput={useAsInput}
            />
          </div>
        ) : (
          <EmptyResult
            icon={PenTool}
            title="No result yet"
            description="For example, “The reason why we was unable to complete the task was due to the fact that it was raining” with “Fix the grammar, under 12 words” gives one clean sentence."
          />
        )
      }
    />
  );
}
