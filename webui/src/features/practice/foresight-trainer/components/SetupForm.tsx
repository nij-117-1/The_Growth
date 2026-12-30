// src/features/practice/foresight-trainer/components/SetupForm.tsx
/**
 * Scenario setup: one optional field and one button. Every other setting is random unless the user
 * opens "Options", so a new user can start with a single press.
 */
"use client";

import type { UseFormReturn } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FormSection } from "@/components/ui/form-layout";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { SelectField, TextareaField } from "@/features/learning/explainer/components/fields";
import { CustomSelectField } from "@/features/practice/components/fields/CustomSelectField";
import {
  difficultyHelp,
  difficultyOptions,
  roleOptions,
  sceneCountOptions,
  settingOptions,
  stakesHelp,
  stakesOptions,
  themeOptions,
} from "../lib/options";
import { CUSTOM_INSTRUCTIONS_MAX, type ScenarioFormValues } from "../types";

/** Invented situations that fill the field, so a new user sees what to type. */
const EXAMPLES = [
  {
    label: "Risky Friday deadline",
    text: "I lead a small team. A key client wants a feature by Friday that we think is risky.",
  },
  {
    label: "Price rise",
    text: "I run a small subscription business and must raise prices by a fifth without losing my oldest customers.",
  },
  {
    label: "Star colleague",
    text: "My strongest teammate is brilliant but dismissive in meetings, and two others have gone quiet.",
  },
];

interface SetupFormProps {
  form: UseFormReturn<ScenarioFormValues>;
  isPending: boolean;
  error: string | null;
  onStart: (values: ScenarioFormValues) => void;
}

export function SetupForm({ form, isPending, error, onStart }: SetupFormProps) {
  const errors = form.formState.errors;
  const situation = form.watch("user_context");
  const difficulty = form.watch("difficulty");
  const stakes = form.watch("stakes");

  return (
    <form onSubmit={form.handleSubmit(onStart)} className="space-y-4">
      <TextareaField
        label="Your situation (optional)"
        htmlFor="foresight_context"
        placeholder="e.g. I lead a small team and a key client wants a feature by Friday that we think is risky."
        hint="Describe a real decision to rehearse it, or leave empty and the story is invented for you."
        disabled={isPending}
        {...form.register("user_context")}
        error={errors.user_context?.message}
      />

      {!situation && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Or try one:</span>
          {EXAMPLES.map((example) => (
            <Button
              key={example.label}
              type="button"
              variant="outline"
              size="sm"
              disabled={isPending}
              className="h-11 rounded-full sm:h-11 lg:h-8"
              onClick={() => form.setValue("user_context", example.text, { shouldDirty: true, shouldValidate: true })}
            >
              {example.label}
            </Button>
          ))}
        </div>
      )}

      <FormSection
        title="Options"
        description="Skill, role, setting, difficulty and length. Random unless you change them."
        collapsible
        defaultOpen={false}
        forceOpen={Object.keys(errors).some((key) => key !== "user_context")}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <CustomSelectField
            label="Skill to train"
            name="theme"
            htmlFor="foresight_theme"
            control={form.control}
            options={themeOptions}
            disabled={isPending}
            customPlaceholder="e.g. Negotiating with a regulator"
            error={errors.theme?.message}
          />
          <CustomSelectField
            label="Your role"
            name="role"
            htmlFor="foresight_role"
            control={form.control}
            options={roleOptions}
            disabled={isPending}
            customPlaceholder="e.g. Chief of staff"
            error={errors.role?.message}
          />
          <CustomSelectField
            label="Setting"
            name="setting"
            htmlFor="foresight_setting"
            control={form.control}
            options={settingOptions}
            disabled={isPending}
            customPlaceholder="e.g. Offshore wind farm"
            error={errors.setting?.message}
          />
          <SelectField
            label="Length"
            name="max_scenes"
            htmlFor="foresight_scenes"
            control={form.control}
            options={sceneCountOptions}
            disabled={isPending}
            error={errors.max_scenes?.message}
          />
          <SelectField
            label="Difficulty"
            name="difficulty"
            htmlFor="foresight_difficulty"
            control={form.control}
            options={difficultyOptions}
            disabled={isPending}
            hint={difficultyHelp[difficulty]}
            error={errors.difficulty?.message}
          />
          <SelectField
            label="Stakes"
            name="stakes"
            htmlFor="foresight_stakes"
            control={form.control}
            options={stakesOptions}
            disabled={isPending}
            hint={stakesHelp[stakes]}
            error={errors.stakes?.message}
          />
        </div>
        <TextareaField
          label="Custom instructions (optional)"
          htmlFor="foresight_custom_instructions"
          placeholder="e.g. Keep the tone tense, no villains."
          hint={`Up to ${CUSTOM_INSTRUCTIONS_MAX} characters. Applies to the story and the coach.`}
          disabled={isPending}
          {...form.register("custom_instructions")}
          error={errors.custom_instructions?.message}
        />
      </FormSection>

      <FormActions
        isPending={isPending}
        error={error}
        submitLabel="Start scenario"
        submitPendingLabel="Setting the scene…"
        note="The story and coaching are AI-generated. What you type here and during play is sent to the AI model, so leave out personal or confidential details."
      />
    </form>
  );
}
