"use client";

import { useMemo } from "react";
import { Ear } from "lucide-react";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { SelectField } from "@/features/learning/explainer/components/fields";
import { ToolLanguagePair, useToolLanguagePair } from "@/features/linguistic/language-profiles/components/ToolLanguagePair";
import { PLACES } from "../../shared/places";
import { generateOverheardAction } from "../actions/generate";
import { ANY_SETTING, OverheardFormSchema, OverheardResultSchema, type OverheardForm, type OverheardResult } from "../lib/schema";
import { OverheardPlayer } from "./OverheardPlayer";

const DEFAULTS: OverheardForm = { setting: ANY_SETTING };
const SETTINGS = [{ value: ANY_SETTING, label: "Any place" }, ...PLACES.map((place) => ({ value: place.id, label: place.title }))];

async function run(values: OverheardForm): Promise<OverheardResult> {
  const response = await generateOverheardAction(values);
  if (!response.ok) throw new Error(response.error);
  return response.data;
}

export function OverheardPage() {
  const persisted = usePersistedForm<OverheardForm, OverheardResult>({
    schema: OverheardFormSchema,
    storageKey: "linguistic.overheard.v1",
    defaults: DEFAULTS,
  });
  const tool = useToolRequest<OverheardForm, OverheardResult>({ run, onSuccess: persisted.setResult });
  const pair = useToolLanguagePair();
  const result = useMemo(() => {
    const parsed = OverheardResultSchema.safeParse(persisted.result);
    return parsed.success ? parsed.data : null;
  }, [persisted.result]);
  // Answers are recorded under the current pair, so an old language is not shown.
  const current = result && result.target_language === pair.targetLanguage ? result : null;

  return (
    <ExplainerPageShell
      title="Overheard"
      description="Listen to an announcement or shop talk and decide what to do."
      busy={tool.isPending}
      busyLabel="Preparing something to overhear…"
      onStop={tool.cancel}
      hasResult={Boolean(current)}
      backLabel="Change place"
      form={
        <form onSubmit={persisted.form.handleSubmit(tool.execute)} className="space-y-4" noValidate>
          <ToolLanguagePair />
          <SelectField label="Where are you?" name="setting" htmlFor="setting" control={persisted.form.control} options={SETTINGS} disabled={tool.isPending} />
          <FormActions
            isPending={tool.isPending}
            disabled={!pair.chosen}
            error={tool.error}
            submitLabel={current ? "Hear another" : "Start listening"}
            submitPendingLabel="Preparing…"
            note="The place, your language pair, level and goal are sent to an AI model."
          />
        </form>
      }
      result={
        current ? (
          <OverheardPlayer key={current.id} result={current} />
        ) : (
          <EmptyResult
            icon={Ear}
            title="Nothing to hear yet"
            description="For example, a platform announcement: you listen, then choose whether to wait, change platform or buy another ticket."
          />
        )
      }
    />
  );
}
