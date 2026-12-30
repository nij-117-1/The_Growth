/**
 * What the next riddle should be like: level as one-tap chips, an optional theme with a few
 * suggestions, and riddle type and thinking skill under "More options".
 */
"use client";

import type { FormEventHandler } from "react";
import { useWatch, type UseFormReturn } from "react-hook-form";
import { AlertTriangle, Loader2, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InputField } from "@/features/learning/explainer/components/fields";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { CustomSelectField } from "@/features/practice/components/fields/CustomSelectField";
import { cognitiveDomainOptions, difficultyLevelOptions, riddleTypeOptions } from "../../lib/options";
import { RANDOM_CHOICE, type RiddleFormValues } from "../../types";

const THEME_IDEAS = ["lighthouses", "space", "kitchen", "time"];

interface RiddleSettingsProps {
  form: UseFormReturn<RiddleFormValues>;
  onSubmit: FormEventHandler<HTMLFormElement>;
  isPending: boolean;
  disabled: boolean;
  error: string | null;
  submitLabel: string;
}

export function RiddleSettings({ form, onSubmit, isPending, disabled, error, submitLabel }: RiddleSettingsProps) {
  const { errors } = form.formState;
  const [type, skill, theme] = useWatch({
    control: form.control,
    name: ["riddle_type", "target_domain", "field_of_interest"],
  });
  const moreSummary = [type, skill]
    .map((value, index) => (value === RANDOM_CHOICE ? `Any ${index === 0 ? "type" : "skill"}` : value || "Custom"))
    .join(" · ");

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <fieldset disabled={isPending} className="space-y-1.5">
        <legend className="mb-1.5 text-sm font-medium">Difficulty</legend>
        <div className="flex flex-wrap gap-2">
          {difficultyLevelOptions.map((option) => (
            <label
              key={option.value}
              className="flex min-h-11 cursor-pointer items-center rounded-full border border-border px-4 text-sm font-medium hover:bg-muted has-checked:border-primary has-checked:bg-primary/15 has-focus-visible:ring-3 has-focus-visible:ring-ring/50 lg:min-h-9"
            >
              <input type="radio" value={option.value} className="sr-only" {...form.register("difficulty_level")} />
              {option.value === RANDOM_CHOICE ? "Surprise me" : option.label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="space-y-2">
        <InputField
          label="Theme (optional)"
          htmlFor="riddle_topic"
          placeholder="e.g. lighthouses, space"
          disabled={isPending}
          hint="Leave blank for a surprise."
          {...form.register("field_of_interest")}
          error={errors.field_of_interest?.message}
        />
        <div role="group" aria-label="Theme ideas" className="flex flex-wrap gap-2">
          {THEME_IDEAS.map((idea) => (
            <Button
              key={idea}
              type="button"
              variant={theme === idea ? "secondary" : "ghost"}
              aria-pressed={theme === idea}
              disabled={isPending}
              className="h-11 rounded-full border border-dashed border-border capitalize sm:h-11 lg:h-8"
              onClick={() => form.setValue("field_of_interest", theme === idea ? "" : idea, { shouldDirty: true })}
            >
              {idea}
            </Button>
          ))}
        </div>
      </div>

      <Disclosure
        title={
          <span>
            More options
            <span className="ml-2 text-xs font-normal capitalize text-muted-foreground">{moreSummary}</span>
          </span>
        }
        defaultOpen={Boolean(errors.riddle_type || errors.target_domain)}
      >
        <CustomSelectField
          label="Riddle Type"
          name="riddle_type"
          htmlFor="riddle_type"
          control={form.control}
          options={riddleTypeOptions}
          disabled={isPending}
          customPlaceholder="e.g. Rebus, Rhyming riddle, Kenning"
          error={errors.riddle_type?.message}
        />
        <CustomSelectField
          label="Thinking skill"
          name="target_domain"
          htmlFor="riddle_domain"
          control={form.control}
          options={cognitiveDomainOptions}
          disabled={isPending}
          customPlaceholder="e.g. Memory, Pattern recognition"
          error={errors.target_domain?.message}
        />
      </Disclosure>

      {error && (
        <p role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          {error}
        </p>
      )}
      <Button type="submit" size="lg" disabled={disabled} className="h-12 w-full gap-2 text-base sm:h-12 lg:h-11">
        {isPending ? (
          <Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden />
        ) : (
          <Wand2 className="h-4 w-4" aria-hidden />
        )}
        {isPending ? "Crafting the riddle…" : submitLabel}
      </Button>
      <p className="text-xs text-muted-foreground">
        AI writes each riddle. Your theme and choices are sent to your AI model; so are your answers when
        you check them.
      </p>
    </form>
  );
}
