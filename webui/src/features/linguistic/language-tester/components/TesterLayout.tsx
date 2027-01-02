/** The layout and form shared by the three testers, so they look and behave the same. */
"use client";

import type { ReactNode } from "react";
import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { OptionalFields } from "@/features/learning/explainer/components/OptionalFields";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { SelectField, SliderField, TextareaField } from "@/features/learning/explainer/components/fields";
import { CustomSelectField } from "@/features/practice/components/fields/CustomSelectField";
import { ToolLanguagePair } from "@/features/linguistic/language-profiles/components/ToolLanguagePair";
import type { PersistStatus } from "@/features/learning/explainer/hooks/usePersistedState";
import { cefrLevelOptions, personaOptions, scenarioOptions } from "../lib/options";

interface TesterLayoutProps<TForm extends FieldValues> {
  title: string;
  description: string;
  form: UseFormReturn<TForm>;
  status: PersistStatus;
  onReset: () => void;
  onClear: () => void;
  onSubmit: () => void;
  onStop: () => void;
  isPending: boolean;
  error: string | null;
  pairChosen: boolean;
  submitLabel: string;
  pendingLabel: string;
  /** What leaves the browser. */
  privacyNote: string;
  personaName: "user_details" | "user_persona";
  withCount?: boolean;
  /** Tool-specific fields, shown after the situation. */
  extra?: ReactNode;
  hasResult: boolean;
  result: ReactNode;
  /** Quick starts. Below lg the empty result panel is not shown, so they sit under the form. */
  examples: { label: string; onSelect: () => void }[];
}

export function TesterLayout<TForm extends FieldValues>({
  title,
  description,
  form,
  status,
  onReset,
  onClear,
  onSubmit,
  onStop,
  isPending,
  error,
  pairChosen,
  submitLabel,
  pendingLabel,
  privacyNote,
  personaName,
  withCount = false,
  extra,
  hasResult,
  result,
  examples,
}: TesterLayoutProps<TForm>) {
  const errors = form.formState.errors as Record<string, { message?: string } | undefined>;
  const name = (field: string) => field as Path<TForm>;

  return (
    <ExplainerPageShell
      title={title}
      description={description}
      // The Language Quiz frame shows the title and description, so only the draft controls stay here.
      hideHeading
      hasResult={hasResult}
      busy={isPending}
      busyLabel={pendingLabel}
      onStop={onStop}
      backLabel="Change settings"
      headerAction={<DraftStatus status={status} onReset={onReset} onClear={onClear} disabled={isPending} />}
      form={
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (!isPending) onSubmit();
          }}
          className="space-y-4"
        >
          <ToolLanguagePair />
          <SelectField
            label="Level"
            name={name("level")}
            htmlFor="level"
            control={form.control}
            options={cefrLevelOptions}
            disabled={isPending}
            error={errors.level?.message}
          />
          <CustomSelectField
            label="Situation"
            name={name("scenario")}
            htmlFor="scenario"
            control={form.control}
            options={scenarioOptions}
            disabled={isPending}
            error={errors.scenario?.message}
            customPlaceholder="e.g. Returning a broken phone"
          />
          {extra}
          {withCount && (
            <SliderField
              label="Questions"
              name={name("num_questions")}
              htmlFor="num_questions"
              control={form.control}
              min={1}
              max={10}
              disabled={isPending}
            />
          )}
          <OptionalFields label="More options">
            <CustomSelectField
              label="About you"
              name={name(personaName)}
              htmlFor={personaName}
              control={form.control}
              options={personaOptions}
              disabled={isPending}
              error={errors[personaName]?.message}
              customPlaceholder="e.g. A nurse moving to Berlin"
            />
            <TextareaField
              label="Focus (optional)"
              htmlFor="custom_instructions"
              placeholder="e.g. past tense, polite requests"
              disabled={isPending}
              {...form.register(name("custom_instructions"))}
              error={errors.custom_instructions?.message}
            />
          </OptionalFields>
          <FormActions
            isPending={isPending}
            disabled={!pairChosen}
            error={error}
            submitLabel={submitLabel}
            submitPendingLabel={pendingLabel}
          />
          <p className="text-xs text-muted-foreground">{privacyNote}</p>
          {!hasResult && (
            <div className="space-y-2 lg:hidden">
              <p className="text-xs text-muted-foreground">Or start with an example:</p>
              <div className="flex flex-wrap gap-2">
                {examples.map((example) => (
                  <Button
                    key={example.label}
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-11"
                    disabled={isPending || !pairChosen}
                    onClick={example.onSelect}
                  >
                    {example.label}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </form>
      }
      result={result}
    />
  );
}
