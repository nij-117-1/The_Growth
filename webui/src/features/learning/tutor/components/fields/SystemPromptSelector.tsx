// src/features/learning/tutor/components/fields/SystemPromptSelector.tsx
/**
 * Dropdown of saved system prompt templates. Picking one fills the system
 * prompt textarea with that template's content (still editable afterwards).
 */
"use client";

import { useState } from "react";
import { Label } from "@/components/ui/label";
import { STARTER_PERSONAS } from "../../lib/personas";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { PromptResponse } from "../../types";

interface SystemPromptSelectorProps {
  prompts: PromptResponse[] | null;
  isLoading: boolean;
  disabled?: boolean;
  error?: string | null;
  onApply: (content: string) => void;
}

export function SystemPromptSelector({
  prompts,
  isLoading,
  disabled,
  error,
  onApply,
}: SystemPromptSelectorProps) {
  const [selected, setSelected] = useState("");

  const options = [
    ...STARTER_PERSONAS.map((p) => ({ value: `builtin:${p.name}`, label: p.label, content: p.content })),
    ...(prompts ?? []).map((p) => ({ value: p.name, label: p.name, content: p.content })),
  ];
  // Only show a selection that still exists. A renamed or deleted template must
  // not keep its old name on the trigger.
  const shownValue = options.some((o) => o.value === selected) ? selected : "";

  const handleSelect = (value: string) => {
    setSelected(value);
    const option = options.find((o) => o.value === value);
    if (option) onApply(option.content);
  };

  return (
    <div className="space-y-1.5">
      <Label htmlFor="prompt_template" className="text-sm font-medium">
        Start from a persona
      </Label>
      <Select value={shownValue} onValueChange={handleSelect} disabled={disabled}>
        <SelectTrigger
          id="prompt_template"
          className="w-full text-base max-md:data-[size=default]:h-11 md:text-sm"
          aria-describedby={error ? "prompt_template_error" : undefined}
        >
          <SelectValue
            placeholder={isLoading ? "Loading templates…" : "Choose a persona"}
          />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectLabel>Built-in</SelectLabel>
            {options.slice(0, STARTER_PERSONAS.length).map((o) => (
              <SelectItem key={o.value} value={o.value} className="max-md:min-h-11">{o.label}</SelectItem>
            ))}
          </SelectGroup>
          {options.length > STARTER_PERSONAS.length && (
            <SelectGroup>
              <SelectLabel>Saved templates</SelectLabel>
              {options.slice(STARTER_PERSONAS.length).map((o) => (
                <SelectItem key={o.value} value={o.value} className="max-md:min-h-11">{o.label}</SelectItem>
              ))}
            </SelectGroup>
          )}
        </SelectContent>
      </Select>
      {error && (
        <p id="prompt_template_error" role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
