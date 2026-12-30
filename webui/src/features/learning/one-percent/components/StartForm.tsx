// src/features/learning/one-percent/components/StartForm.tsx
/**
 * The form that starts a path and edits its answers. Choices are large buttons so they work on
 * a phone. Errors sit next to the field and are announced. The answers are kept when a submit fails.
 */
"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { FormSection } from "@/components/ui/form-layout";
import {
  CoachFormSchema,
  HOURS_OPTIONS,
  LEVELS,
  hoursLabel,
  type CoachForm,
  type HoursOption,
  type Level,
} from "../types";

interface StartFormProps {
  initial?: Partial<CoachForm>;
  submitLabel: string;
  busyLabel: string;
  /** Returns an error message, or null on success. */
  onSubmit: (form: CoachForm) => Promise<string | null>;
  onCancel?: () => void;
}

interface Values {
  field: string;
  current_level: Level | "";
  goal: string;
  hours_per_week: HoursOption | "";
  constraints: string;
}

type Errors = Partial<Record<keyof Values, string>>;

function chipClass(selected: boolean): string {
  return cn(
    "min-h-11 max-md:min-w-11 rounded-full border px-4 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
    selected ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-muted",
  );
}

export function StartForm({ initial, submitLabel, busyLabel, onSubmit, onCancel }: StartFormProps) {
  const [values, setValues] = useState<Values>({
    field: initial?.field ?? "",
    current_level: initial?.current_level ?? "",
    goal: initial?.goal ?? "",
    hours_per_week: initial?.hours_per_week ?? "",
    constraints: initial?.constraints ?? "",
  });
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function set<K extends keyof Values>(key: K, value: Values[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = CoachFormSchema.safeParse(values);
    if (!parsed.success) {
      const next: Errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof Values | undefined;
        if (key && !next[key]) next[key] = issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    setFormError(null);
    setBusy(true);
    try {
      setFormError(await onSubmit(parsed.data));
    } catch {
      setFormError("Could not reach the server. Your answers are kept; try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      <FormSection title="Your goal" description="What you want to get good at, and what success looks like.">
        <div className="space-y-2">
          <label htmlFor="op-field" className="text-sm font-medium">
            What do you want to become great at?
          </label>
          <Input
            id="op-field"
            value={values.field}
            onChange={(event) => set("field", event.target.value)}
            placeholder="e.g. Thai boxing, or Machine Learning"
            maxLength={200}
            enterKeyHint="next"
            autoComplete="off"
            aria-invalid={Boolean(errors.field)}
            aria-describedby={errors.field ? "op-field-error" : undefined}
            className="min-h-11"
          />
          {errors.field && (
            <p id="op-field-error" role="alert" className="text-sm text-destructive">
              {errors.field}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <label htmlFor="op-goal" className="text-sm font-medium">
            What does “great” look like to you? <span className="font-normal text-muted-foreground">(optional)</span>
          </label>
          <Textarea
            id="op-goal"
            rows={2}
            value={values.goal}
            onChange={(event) => set("goal", event.target.value)}
            placeholder="e.g. Compete in an amateur fight within a year."
            maxLength={500}
          />
        </div>
      </FormSection>

      <FormSection title="Your starting point and time">
        <fieldset
          className="space-y-2"
          aria-describedby={errors.current_level ? "op-level-error" : undefined}
        >
          <legend className="text-sm font-medium">Where are you now?</legend>
          <div className="flex flex-wrap gap-2">
            {LEVELS.map((level) => (
              <button
                key={level}
                type="button"
                aria-pressed={values.current_level === level}
                onClick={() => set("current_level", level)}
                className={chipClass(values.current_level === level)}
              >
                {level}
              </button>
            ))}
          </div>
          {errors.current_level && (
            <p id="op-level-error" role="alert" className="text-sm text-destructive">
              {errors.current_level}
            </p>
          )}
        </fieldset>

        <fieldset
          className="space-y-2"
          aria-describedby={errors.hours_per_week ? "op-hours-error" : undefined}
        >
          <legend className="text-sm font-medium">Hours a week you can give</legend>
          <div className="flex flex-wrap gap-2">
            {HOURS_OPTIONS.map((hours) => (
              <button
                key={hours}
                type="button"
                aria-pressed={values.hours_per_week === hours}
                onClick={() => set("hours_per_week", hours)}
                className={chipClass(values.hours_per_week === hours)}
              >
                {hoursLabel(hours)}
              </button>
            ))}
          </div>
          {errors.hours_per_week && (
            <p id="op-hours-error" role="alert" className="text-sm text-destructive">
              {errors.hours_per_week}
            </p>
          )}
        </fieldset>
      </FormSection>

      <FormSection title="Limits">
        <div className="space-y-2">
          <label htmlFor="op-constraints" className="text-sm font-medium">
            Anything to work around? <span className="font-normal text-muted-foreground">(optional)</span>
          </label>
          <Textarea
            id="op-constraints"
            rows={2}
            value={values.constraints}
            onChange={(event) => set("constraints", event.target.value)}
            placeholder="e.g. A knee injury, shift work, no gym nearby."
            maxLength={500}
          />
        </div>
      </FormSection>

      <p className="text-xs text-muted-foreground">
        Your answers and the subject you chose are sent to the AI model to write the coach&apos;s replies.
      </p>

      {formError && (
        <p role="alert" className="text-sm text-destructive">
          {formError}
        </p>
      )}

      {busy && (
        <p role="status" className="sr-only">
          {busyLabel}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2 max-md:sticky max-md:bottom-0 max-md:z-10 max-md:-mx-4 max-md:border-t max-md:border-border max-md:bg-card max-md:px-4 max-md:pt-3 max-md:pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <Button type="submit" disabled={busy} className="min-h-11 max-md:flex-1">
          {busy ? busyLabel : submitLabel}
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel} disabled={busy} className="min-h-11">
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
