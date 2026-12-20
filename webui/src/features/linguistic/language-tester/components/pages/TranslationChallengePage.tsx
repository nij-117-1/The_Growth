// src/features/linguistic/language-tester/components/pages/TranslationChallengePage.tsx
/**
 * Language Tester (Translation Challenge) tool page. Prefilled,
 * localStorage-persisted form wired to the translation challenge Server
 * Action, rendering the challenge with a revealable reference answer.
 */
"use client";

import { useMemo } from "react";
import type { z } from "zod";
import { Repeat } from "lucide-react";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { OptionalFields } from "@/features/learning/explainer/components/OptionalFields";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import {
  InputField,
  SelectField,
  TextareaField,
} from "@/features/learning/explainer/components/fields";
import { ChallengeFormSchema, type ChallengeResponse } from "../../types";
import { challengeGenerateAction } from "../../actions/challenge";
import { TranslationChallengeResult } from "../results/TranslationChallengeResult";
import { cefrLevelOptions, personaOptions, scenarioOptions } from "../../lib/options";
import { CustomSelectField } from "@/features/practice/components/fields/CustomSelectField";
import { RANDOM_CHOICE } from "@/lib/random-choice";
import { ToolLanguagePair } from "@/features/linguistic/language-profiles/components/ToolLanguagePair";

type ChallengeFormValues = z.infer<typeof ChallengeFormSchema>;

const STORAGE_KEY = "linguistic.language-tester.challenge.v1";

const DEFAULTS: ChallengeFormValues = {
  target_language: "Japanese",
  native_language: "English",
  level: "B1",
  scenario: RANDOM_CHOICE,
  user_persona: RANDOM_CHOICE,
  seed: "",
  custom_instructions: "",
};

export function TranslationChallengePage() {
  const persisted = usePersistedForm<ChallengeFormValues, ChallengeResponse>({
    schema: ChallengeFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const tool = useToolRequest<ChallengeFormValues, ChallengeResponse>({
    run: challengeGenerateAction,
    onSuccess: persisted.setResult,
  });

  const errors = persisted.form.formState.errors;
  const result = tool.data ?? persisted.result;
  // Keys the result view to its challenge so a new one starts with an empty attempt.
  const resultKey = useMemo(() => (result ? JSON.stringify(result) : ""), [result]);

  // Reset and clear must also drop the last run's result, which lives in tool state too.
  const handleReset = () => {
    tool.reset();
    persisted.resetDraft();
  };
  const handleClear = () => {
    tool.reset();
    persisted.clearDraft();
  };

  return (
    <ExplainerPageShell
      title="Translation Challenge"
      description="Generate a translation challenge — active or passive, chosen from your seed — and compare your attempt with the reference answer."
      hasResult={Boolean(result)}
      busy={tool.isPending}
      busyLabel="Crafting your challenge…"
      headerAction={
        <DraftStatus
          status={persisted.status}
          onReset={handleReset}
          onClear={handleClear}
          disabled={tool.isPending}
        />
      }
      form={
        <form onSubmit={persisted.form.handleSubmit(tool.execute)} className="space-y-4">
          <ToolLanguagePair />
          <SelectField
            label="Level"
            name="level"
            htmlFor="level"
            control={persisted.form.control}
            options={cefrLevelOptions}
            disabled={tool.isPending}
            error={errors.level?.message}
          />
          <CustomSelectField
            label="Scenario"
            name="scenario"
            htmlFor="scenario"
            control={persisted.form.control}
            options={scenarioOptions}
            disabled={tool.isPending}
            error={errors.scenario?.message}
            hint="Random picks a scenario for you. Choose Other / Custom to type your own."
            customPlaceholder="e.g. Discussing skyscraper blueprints"
          />
          <OptionalFields label="More options (persona, instructions, seed)">
          <CustomSelectField
            label="User Persona"
            name="user_persona"
            htmlFor="user_persona"
            control={persisted.form.control}
            options={personaOptions}
            disabled={tool.isPending}
            error={errors.user_persona?.message}
            hint="Who you are in this challenge. Random picks one for you."
            customPlaceholder="e.g. An International Architect"
          />
          <TextareaField
            label="Custom Instructions"
            htmlFor="custom_instructions"
            placeholder="Optional — e.g. use informal pronouns…"
            hint="Optional. Specific focus for the challenge."
            disabled={tool.isPending}
            {...persisted.form.register("custom_instructions")}
            error={errors.custom_instructions?.message}
          />
          <InputField
            className="h-11 md:h-8"
            label="Seed (Variety)"
            htmlFor="seed"
            placeholder="Leave blank to auto-generate"
            hint="Determines the challenge type and scenario consistency."
            disabled={tool.isPending}
            {...persisted.form.register("seed")}
            error={errors.seed?.message}
          />
          </OptionalFields>
          <FormActions
            isPending={tool.isPending}
            error={tool.error}
            submitLabel="Generate Challenge"
            submitPendingLabel="Crafting your challenge…"
          />
          <p className="text-xs text-muted-foreground">
            Your language pair, level, scenario, and persona are sent to the AI model to write the challenge.
          </p>
        </form>
      }
      result={
        result ? (
          <TranslationChallengeResult key={resultKey} result={result} />
        ) : (
          <EmptyResult
            icon={Repeat}
            title="No challenge yet"
            description="Pick a language, level, and scenario, for example Japanese at B1 discussing skyscraper blueprints, then generate."
          />
        )
      }
    />
  );
}
