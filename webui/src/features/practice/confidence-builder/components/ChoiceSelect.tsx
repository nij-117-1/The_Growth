// src/features/practice/confidence-builder/components/ChoiceSelect.tsx
/**
 * One choice shown as a row of tappable options (native radios, so arrow keys work). With allowCustom it adds
 * "Something else", which reveals a text box. Controlled by value and onChange.
 */
"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { ChoiceItem } from "../options";

interface ChoiceSelectProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: ChoiceItem<string>[];
  allowCustom?: boolean;
  customPlaceholder?: string;
  maxLength?: number;
  disabled?: boolean;
  /** Marks the custom text box as invalid, and links the error text (by id) to it for screen readers. */
  invalid?: boolean;
  describedBy?: string;
}

const CHIP =
  "flex min-h-11 cursor-pointer items-center justify-center rounded-full border px-4 text-sm transition-colors hover:bg-muted has-[:checked]:border-primary has-[:checked]:bg-primary/10 has-[:checked]:font-medium has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50 has-[:disabled]:cursor-default has-[:disabled]:opacity-50 max-sm:px-2 max-sm:text-center sm:min-h-9";

export function ChoiceSelect({
  id,
  label,
  value,
  onChange,
  options,
  allowCustom = false,
  customPlaceholder = "Type your own",
  maxLength,
  disabled = false,
  invalid = false,
  describedBy,
}: ChoiceSelectProps) {
  const [pickedCustom, setPickedCustom] = useState(false);
  const isPreset = options.some((option) => option.value === value);
  // Custom is shown when the user picked it, or when a saved value is not one of the presets.
  const isCustom = allowCustom && (pickedCustom || !isPreset);
  const hint = options.find((option) => option.value === value)?.hint;

  return (
    <fieldset className="flex min-w-0 flex-col gap-2" disabled={disabled}>
      <legend className="mb-2 text-sm font-medium">{label}</legend>
      <div className="flex flex-wrap gap-2 max-sm:grid max-sm:grid-cols-2">
        {options.map((option) => (
          <label key={option.value} className={CHIP}>
            <input
              type="radio"
              name={id}
              className="sr-only"
              checked={!isCustom && value === option.value}
              onChange={() => {
                setPickedCustom(false);
                onChange(option.value);
              }}
            />
            {option.label}
          </label>
        ))}
        {allowCustom ? (
          <label className={CHIP}>
            <input
              type="radio"
              name={id}
              className="sr-only"
              checked={isCustom}
              onChange={() => {
                setPickedCustom(true);
                onChange("");
              }}
            />
            Something else
          </label>
        ) : null}
      </div>
      {isCustom ? (
        <Input
          id={`${id}-custom`}
          aria-label={`${label}, your own answer`}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          className={cn("h-11 bg-transparent sm:h-9")}
          placeholder={customPlaceholder}
          value={value}
          maxLength={maxLength}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </fieldset>
  );
}
