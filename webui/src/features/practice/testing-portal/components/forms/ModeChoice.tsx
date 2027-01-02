// src/features/practice/testing-portal/components/forms/ModeChoice.tsx
/**
 * Practice or Test, as a compact choice for the app header. Each option says what it does in its title.
 */
"use client";

import type { McqMode } from "../../lib/mcq-rules";

const MODE_OPTIONS: readonly { value: McqMode; label: string; help: string }[] = [
  { value: "practice", label: "Practice", help: "Each answer is checked as you go. A wrong answer can be tried again, and that lowers the XP." },
  { value: "test", label: "Test", help: "One try, on a clock. Nothing is shown until you send it in." },
];

export function ModeChoice({ value, onChange, disabled = false }: { value: McqMode; onChange: (mode: McqMode) => void; disabled?: boolean }) {
  return (
    <fieldset className="flex items-center gap-1" disabled={disabled}>
      <legend className="sr-only">How to answer</legend>
      {MODE_OPTIONS.map((option) => (
        <label
          key={option.value}
          title={option.help}
          className="inline-flex h-11 cursor-pointer items-center rounded-md border border-border px-3 text-sm font-medium has-[:checked]:border-primary has-[:checked]:bg-primary/10 has-[:checked]:text-primary has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50 lg:h-9"
        >
          <input
            type="radio"
            name="mcq-mode"
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
            className="sr-only"
          />
          {option.label}
        </label>
      ))}
    </fieldset>
  );
}
