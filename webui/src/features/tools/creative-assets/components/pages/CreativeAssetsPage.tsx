// src/features/tools/creative-assets/components/pages/CreativeAssetsPage.tsx
/**
 * Creative Assets tool page. Persisted form wired to the generate Server
 * Action with full loading/error UX.
 */
"use client";

import type { z } from "zod";
import { Palette } from "lucide-react";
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
  CustomSelectField,
  SliderField,
  TextareaField,
} from "@/features/learning/explainer/components/fields";
import {
  CreativeAssetsFormSchema,
  type CreativeAssetResponse,
} from "../../types";
import { generateCreativeAssetsAction } from "../../actions/generate";
import { unwrapResult } from "@/features/tools/lib/action-result";
import { taskTypeOptions } from "../../lib/options";
import { assetsToMarkdown } from "../../lib/to-markdown";
import { RANDOM_CHOICE } from "@/lib/random-choice";
import { CreativeAssetsResult } from "../results/CreativeAssetsResult";

type CreativeAssetsFormValues = z.infer<typeof CreativeAssetsFormSchema>;

const STORAGE_KEY = "tools.creative-assets.generate.v1";

const DEFAULTS: CreativeAssetsFormValues = {
  task_type: RANDOM_CHOICE,
  user_query: "",
  context: "",
  reference_examples: "",
  number_of_suggestions: 5,
};

/** Filled in only when the user asks for it, so demo text is never sent by accident. */
const EXAMPLE = {
  task_type: "Product Names",
  user_query: "Eco-friendly bamboo toothbrushes",
  context: "Gen Z on Instagram who care about zero-waste living.",
};

const runAction = async (values: CreativeAssetsFormValues) => unwrapResult(await generateCreativeAssetsAction(values));

export function CreativeAssetsPage() {
  const persisted = usePersistedForm<CreativeAssetsFormValues, CreativeAssetResponse>({
    schema: CreativeAssetsFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const tool = useToolRequest<CreativeAssetsFormValues, CreativeAssetResponse>({
    run: runAction,
    onSuccess: persisted.setResult,
  });

  const errors = persisted.form.formState.errors;
  const result = tool.data ?? persisted.result;
  const [topic, context] = persisted.form.watch(["user_query", "context"]);
  const submit = persisted.form.handleSubmit(tool.execute);

  function useExample() {
    for (const key of ["task_type", "user_query", "context"] as const) {
      persisted.form.setValue(key, EXAMPLE[key], { shouldDirty: true, shouldValidate: true });
    }
  }

  function likeSuggestion(suggestion: string): boolean {
    const examples = persisted.form.getValues("reference_examples");
    if (examples.split("\n").includes(suggestion)) return true;
    const next = examples ? `${examples}\n${suggestion}` : suggestion;
    if (next.length > 3000) return false;
    persisted.form.setValue("reference_examples", next, { shouldDirty: true });
    return true;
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
      title="Creative Assets"
      description="Get names, slogans, hashtags or titles to choose from, each with the reason it works."
      busy={tool.isPending}
      busyLabel="Writing suggestions. This can take a few seconds."
      onStop={tool.cancel}
      hasResult={Boolean(result) && !tool.error}
      headerAction={
        <DraftStatus
          status={persisted.status}
          onReset={resetAll}
          onClear={clearAll}
          confirmReset
          disabled={tool.isPending}
        />
      }
      form={
        <form onSubmit={submit} className="space-y-4" noValidate>
          {!topic && !context && (
            <Button type="button" variant="link" className="h-11 md:h-11 px-0 lg:h-8" onClick={useExample} disabled={tool.isPending}>
              Try an example
            </Button>
          )}
          <CustomSelectField
            label="What do you need?"
            name="task_type"
            htmlFor="task_type"
            control={persisted.form.control}
            options={taskTypeOptions}
            disabled={tool.isPending}
            error={errors.task_type?.message}
            hint="Random picks one. Other / Custom lets you type your own."
            customPlaceholder="e.g. App Store keywords"
          />
          <TextareaField
            label="What is it for?"
            htmlFor="user_query"
            placeholder="Your product, project or idea…"
            disabled={tool.isPending}
            {...persisted.form.register("user_query")}
            error={errors.user_query?.message}
          />
          <OptionalFields label="More options (audience, examples, count)">
            <TextareaField
              label="Audience and tone (optional)"
              htmlFor="context"
              placeholder="Who it is for and how it should sound…"
              disabled={tool.isPending}
              {...persisted.form.register("context")}
              error={errors.context?.message}
            />
            <TextareaField
              label="Examples you like (optional)"
              htmlFor="reference_examples"
              placeholder="One name, tag or line per row…"
              disabled={tool.isPending}
              {...persisted.form.register("reference_examples")}
              error={errors.reference_examples?.message}
            />
            <SliderField
              label="Number of suggestions"
              name="number_of_suggestions"
              htmlFor="number_of_suggestions"
              control={persisted.form.control}
              min={1}
              max={20}
              disabled={tool.isPending}
              formatValue={(value) => `${value}`}
            />
          </OptionalFields>
          <FormActions
            isPending={tool.isPending}
            error={tool.error}
            submitLabel="Generate ideas"
            submitPendingLabel="Brainstorming…"
            note="AI-generated. Everything you type in this form is sent to the AI model."
          />
        </form>
      }
      result={
        result ? (
          <div className="space-y-4">
            <ResultActions
              getText={() => assetsToMarkdown(result)}
              filename="creative-assets"
              onRegenerate={submit}
              disabled={tool.isPending}
            />
            <CreativeAssetsResult result={result} onLike={likeSuggestion} />
          </div>
        ) : (
          <EmptyResult
            icon={Palette}
            title="No ideas yet"
            description="For example, Product Names for “Eco-friendly bamboo toothbrushes” gives a list of names, each with why it fits your audience."
          />
        )
      }
    />
  );
}
