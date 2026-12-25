"use client";

import { useMemo } from "react";
import { BookOpen } from "lucide-react";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { SelectField } from "@/features/learning/explainer/components/fields";
import { ToolLanguagePair, useToolLanguagePair } from "@/features/linguistic/language-profiles/components/ToolLanguagePair";
import { PLACES } from "../../shared/places";
import { generateStoryAction } from "../actions/generate";
import { ANY_TOPIC, StoryFormSchema, StoryResultSchema, type StoryForm, type StoryResult } from "../lib/schema";
import { StoryReader } from "./StoryReader";

const DEFAULTS: StoryForm = { topic: ANY_TOPIC };
const TOPICS = [{ value: ANY_TOPIC, label: "Surprise me" }, ...PLACES.map((place) => ({ value: place.id, label: place.title }))];

async function run(values: StoryForm): Promise<StoryResult> {
  const response = await generateStoryAction(values);
  if (!response.ok) throw new Error(response.error);
  return response.data;
}

export function StoryPage() {
  const persisted = usePersistedForm<StoryForm, StoryResult>({
    schema: StoryFormSchema,
    storageKey: "linguistic.story.v1",
    defaults: DEFAULTS,
  });
  const tool = useToolRequest<StoryForm, StoryResult>({ run, onSuccess: persisted.setResult });
  const pair = useToolLanguagePair();
  const result = useMemo(() => {
    const parsed = StoryResultSchema.safeParse(persisted.result);
    return parsed.success ? parsed.data : null;
  }, [persisted.result]);
  const current = result && result.target_language === pair.targetLanguage ? result : null;

  return (
    <ExplainerPageShell
      title="Story Time"
      description="A short story at your level, using words you saved."
      busy={tool.isPending}
      busyLabel="Writing your story…"
      onStop={tool.cancel}
      hasResult={Boolean(current)}
      backLabel="Another story"
      form={
        <form onSubmit={persisted.form.handleSubmit(tool.execute)} className="space-y-4" noValidate>
          <ToolLanguagePair />
          <SelectField label="Story setting" name="topic" htmlFor="topic" control={persisted.form.control} options={TOPICS} disabled={tool.isPending} />
          <FormActions
            isPending={tool.isPending}
            disabled={!pair.chosen}
            error={tool.error}
            submitLabel="Write a story"
            submitPendingLabel="Writing…"
            note="The setting, your language pair, level, goal and some words from My Words are sent to an AI model."
          />
        </form>
      }
      result={
        current ? (
          <StoryReader key={current.id} story={current} />
        ) : (
          <EmptyResult
            icon={BookOpen}
            title="Your story will appear here"
            description="For example, a few lines about buying bread: tap a sentence for its meaning, listen, then answer two questions."
          />
        )
      }
    />
  );
}
