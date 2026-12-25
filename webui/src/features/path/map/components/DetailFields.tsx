/** The questions about a goal, shared by setup and "Edit details". */
"use client";

import { Input } from "@/components/ui/input";
import { LIMITS, PACK_IDS, PACKS } from "../../types";
import type { Details } from "../types";

export interface DetailValues {
  goal: string;
  field: string;
  pack: Details["pack"];
  country: string;
  hours: string;
}

export function toDetails({ hours, ...values }: DetailValues): Details {
  const n = Number(hours);
  return { ...values, hoursPerWeek: hours.trim() && Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : null };
}

export function DetailFields({
  values,
  onChange,
  idPrefix,
  invalid,
}: {
  values: DetailValues;
  onChange: (next: DetailValues) => void;
  idPrefix: string;
  /** Show errors on empty required fields. */
  invalid: boolean;
}) {
  const set = (patch: Partial<DetailValues>) => onChange({ ...values, ...patch });

  const text = (key: "goal" | "field" | "country", label: string, max: number, placeholder: string, required: boolean) => {
    const id = `${idPrefix}-${key}`;
    const bad = required && invalid && !values[key].trim();
    return (
      <div className="space-y-1.5">
        <label htmlFor={id} className="block text-sm font-medium">
          {label}
          {!required && <span className="font-normal text-muted-foreground"> (optional)</span>}
        </label>
        <Input
          id={id}
          value={values[key]}
          maxLength={max}
          placeholder={placeholder}
          aria-invalid={bad || undefined}
          aria-describedby={bad ? `${id}-error` : undefined}
          onChange={(event) => set({ [key]: event.target.value })}
        />
        {bad && (
          <p id={`${id}-error`} className="text-sm text-destructive">
            Fill in this answer.
          </p>
        )}
      </div>
    );
  };

  return (
    <>
      <fieldset className="space-y-1.5">
        <legend className="text-sm font-medium">What kind of field is it?</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {PACK_IDS.map((id) => (
            <label
              key={id}
              className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm has-checked:border-primary has-checked:bg-primary/5"
            >
              <input
                type="radio"
                name={`${idPrefix}-pack`}
                className="size-4 shrink-0 accent-primary"
                checked={values.pack === id}
                onChange={() => set({ pack: id })}
              />
              {PACKS[id].name}
            </label>
          ))}
        </div>
      </fieldset>
      {text("goal", "Your goal", LIMITS.goal, `For example: ${PACKS[values.pack].example}`, true)}
      {text("field", "Your field", LIMITS.field, "For example: Nursing, Football, Cooking", true)}
      <div className="grid gap-4 sm:grid-cols-2">
        {text("country", "Country", LIMITS.country, "Rules differ by country", false)}
        <div className="space-y-1.5">
          <label htmlFor={`${idPrefix}-hours`} className="block text-sm font-medium">
            Hours a week you can give<span className="font-normal text-muted-foreground"> (optional)</span>
          </label>
          <Input
            id={`${idPrefix}-hours`}
            type="number"
            inputMode="numeric"
            min={0}
            max={100}
            value={values.hours}
            onChange={(event) => set({ hours: event.target.value })}
          />
        </div>
      </div>
    </>
  );
}
