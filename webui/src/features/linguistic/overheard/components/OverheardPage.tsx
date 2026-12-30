// Adopted design (design-lab, 2026-12-30). Differs on purpose: the place is one tap of chips instead of a dropdown, the empty state shows a real example, a visit tally sits above the result, and "Hear another" is at the end of the result as well as in the form.
"use client";

import { useMemo, useState } from "react";
import { Controller } from "react-hook-form";
import { Ear } from "lucide-react";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyState } from "@/features/common/components/states";
import { ToolLanguagePair, useToolLanguagePair } from "@/features/linguistic/language-profiles/components/ToolLanguagePair";
import { PLACES } from "../../shared/places";
import { generateOverheardAction } from "../actions/generate";
import { ANY_SETTING, OverheardFormSchema, OverheardResultSchema, type OverheardForm, type OverheardResult } from "../lib/schema";
import { EMPTY_TALLY, recordAnswer, type Tally } from "../lib/tally";
import { OverheardPlayer } from "./OverheardPlayer";
import { PlaceChips } from "./PlaceChips";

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
  const [tally, setTally] = useState<Tally>(EMPTY_TALLY);
  const result = useMemo(() => {
    const parsed = OverheardResultSchema.safeParse(persisted.result);
    return parsed.success ? parsed.data : null;
  }, [persisted.result]);
  // Answers are recorded under the current pair, so an old language is not shown.
  const current = result && result.target_language === pair.targetLanguage ? result : null;
  const startAnother = () => void persisted.form.handleSubmit(tool.execute)();
  // Phones start on the form page, so the example is shown there too (desktop shows it on the right).
  const example = (
    <EmptyState icon={Ear} title="Nothing to hear yet" className="py-6">
      <p>Press Start listening. You hear a short scene, then choose what to do. For example:</p>
      <blockquote className="mt-3 rounded-lg border border-border bg-muted/50 p-3 text-left text-foreground">
        “Attention please. The 14:20 to Leeds now leaves from platform 6, not platform 4.”
      </blockquote>
      <p className="mt-2 text-left">Question: where should you go? (Written by hand in English, not by AI.)</p>
    </EmptyState>
  );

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
          <Controller
            name="setting"
            control={persisted.form.control}
            render={({ field }) => (
              <PlaceChips legend="Where are you?" options={SETTINGS} value={field.value} onChange={field.onChange} disabled={tool.isPending} />
            )}
          />
          <FormActions
            isPending={tool.isPending}
            disabled={!pair.chosen}
            error={tool.error}
            submitLabel={current ? "Hear another" : "Start listening"}
            submitPendingLabel="Preparing…"
            note="The place, your language pair, level and goal are sent to an AI model."
          />
          {!current && <div className="lg:hidden">{example}</div>}
        </form>
      }
      result={
        current ? (
          <OverheardPlayer
            key={current.id}
            result={current}
            tally={tally}
            onAnswered={(correct) => setTally((previous) => recordAnswer(previous, correct))}
            onAnother={startAnother}
            anotherDisabled={tool.isPending || !pair.chosen}
          />
        ) : (
          <div className="max-lg:hidden">{example}</div>
        )
      }
    />
  );
}
