// src/features/tools/tasks/components/Chips.tsx
/** Chip controls: one choice from a set (ChoiceChips) and independent on/off chips (ToggleChip). */
"use client";

import { Button } from "@/components/ui/button";

export function ChoiceChips<T extends string | number>({
  options,
  value,
  onChange,
  label,
}: {
  /** Names the group for screen readers. */
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Button
            key={String(option.value)}
            type="button"
            size="sm"
            variant={selected ? "default" : "outline"}
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            className="h-11 rounded-full md:h-8"
          >
            {option.label}
          </Button>
        );
      })}
    </div>
  );
}

export function ToggleChip({
  label,
  selected = false,
  onClick,
}: {
  label: string;
  selected?: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      type="button"
      size="sm"
      variant={selected ? "default" : "outline"}
      aria-pressed={selected}
      onClick={onClick}
      className="h-11 rounded-full md:h-8"
    >
      {label}
    </Button>
  );
}
