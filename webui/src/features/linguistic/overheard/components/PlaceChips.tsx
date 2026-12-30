"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";

export interface PlaceOption {
  value: string;
  label: string;
}

interface Props {
  legend: string;
  options: PlaceOption[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

/** One tap picks a place. Native radios, so arrow keys and screen readers work without extra code. */
export function PlaceChips({ legend, options, value, onChange, disabled }: Props) {
  const name = useId();
  return (
    <fieldset disabled={disabled} className="space-y-2">
      <legend className="mb-2 text-sm font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const id = `${name}-${option.value}`;
          const checked = value === option.value;
          return (
            <label key={option.value} htmlFor={id} className="cursor-pointer">
              <input
                id={id}
                type="radio"
                name={name}
                value={option.value}
                checked={checked}
                onChange={() => onChange(option.value)}
                className="peer sr-only"
              />
              <span
                className={cn(
                  "inline-flex min-h-11 items-center rounded-full border px-3.5 text-sm transition-colors md:min-h-9",
                  "peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background",
                  "peer-disabled:cursor-not-allowed peer-disabled:opacity-60",
                  checked ? "border-primary bg-primary/10 font-medium text-foreground" : "border-border bg-card text-muted-foreground hover:text-foreground",
                  "motion-reduce:transition-none",
                )}
              >
                {option.label}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
