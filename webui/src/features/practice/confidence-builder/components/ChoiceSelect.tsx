// src/features/practice/confidence-builder/components/ChoiceSelect.tsx
/**
 * One dropdown for a Confidence Builder choice. With allowCustom it adds "Other / Custom", which
 * reveals a text box. Controlled by value and onChange, so it fits the page's plain form state.
 */
"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { ChoiceItem } from "../options";

const CUSTOM = "__custom__";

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
  /** Marks the field as invalid, and links the error text (by id) to it for screen readers. */
  invalid?: boolean;
  describedBy?: string;
}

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
  // Custom is shown when the user picked Other, or when a saved value is not one of the presets.
  const isCustom = allowCustom && (pickedCustom || (value !== "" && !isPreset));
  const hint = options.find((option) => option.value === value)?.hint;

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Select
        value={isCustom ? CUSTOM : value}
        disabled={disabled}
        onValueChange={(next) => {
          if (next === CUSTOM) {
            setPickedCustom(true);
            onChange("");
          } else {
            setPickedCustom(false);
            onChange(next);
          }
        }}
      >
        <SelectTrigger id={id} className="h-11 w-full sm:h-9" aria-invalid={invalid || undefined} aria-describedby={describedBy}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
          {allowCustom ? <SelectItem value={CUSTOM}>Other / Custom</SelectItem> : null}
        </SelectContent>
      </Select>
      {isCustom ? (
        <Input
          id={`${id}-custom`}
          aria-label={`${label}, your own answer`}
          className="h-11 bg-transparent sm:h-9"
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          placeholder={customPlaceholder}
          value={value}
          maxLength={maxLength}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}
