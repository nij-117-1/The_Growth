"use client";

// src/features/linguistic/language-profiles/components/LanguageField.tsx
/**
 * Language dropdown with a trailing "Custom…" entry. Picking Custom shows a text box so the user
 * can type their own language. Ported from the React Native SelectField.
 */
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LANGUAGE_OPTIONS } from "../lib/options";

const CUSTOM = "__custom__";

interface LanguageFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  customPlaceholder?: string;
  disabled?: boolean;
}

export function LanguageField({ id, label, value, onChange, customPlaceholder, disabled = false }: LanguageFieldProps) {
  const [customSelected, setCustomSelected] = useState(false);
  const isPreset = LANGUAGE_OPTIONS.some((option) => option.value === value);
  const customMode = !isPreset && (customSelected || value !== "");
  const selectValue = customMode ? CUSTOM : value;

  function handleSelect(choice: string) {
    if (choice === CUSTOM) {
      setCustomSelected(true);
      onChange("");
      return;
    }
    setCustomSelected(false);
    onChange(choice);
  }

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Select value={selectValue} onValueChange={handleSelect} disabled={disabled}>
        <SelectTrigger id={id} className="w-full h-11 md:h-8 data-[size=default]:h-11 md:data-[size=default]:h-8" aria-label={label}>
          <SelectValue placeholder="Select a language" />
        </SelectTrigger>
        <SelectContent>
          {LANGUAGE_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
          <SelectItem value={CUSTOM}>Custom…</SelectItem>
        </SelectContent>
      </Select>
      {customMode && (
        <Input className="h-11 md:h-8"
          id={`${id}-custom`}
          aria-label={`${label}, custom value`}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={customPlaceholder}
          maxLength={100}
          disabled={disabled}
        />
      )}
    </div>
  );
}
