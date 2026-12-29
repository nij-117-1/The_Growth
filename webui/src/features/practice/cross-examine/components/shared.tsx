/** Pieces both Cross-Examine modes use. */
"use client";

import { Button } from "@/components/ui/button";

/** How long "New case" waits for a second tap before replacing an unfinished one. */
export const CONFIRM_MS = 4000;

export function Choice<T extends string>({ label, options, value, onChange, disabled }: {
  label: string;
  options: readonly T[];
  value: T | null;
  onChange: (value: T) => void;
  disabled?: boolean;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => (
        <Button
          key={option}
          type="button"
          variant={value === option ? "default" : "outline"}
          aria-pressed={value === option}
          disabled={disabled}
          className="min-h-11"
          onClick={() => onChange(option)}
        >
          {option}
        </Button>
      ))}
    </div>
  );
}
