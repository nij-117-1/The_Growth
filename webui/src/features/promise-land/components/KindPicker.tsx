/** Goal or promise: two choices, so both are visible instead of hidden in a select. */
"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";
import { KIND_LABELS } from "../lib/promises";
import type { PromiseKind } from "../types";

const KIND_HINTS: Record<PromiseKind, string> = {
  goal: "A goal is something you aim for.",
  promise: "A promise is something you have committed to yourself.",
};

export function KindPicker({ value, onChange }: { value: PromiseKind; onChange: (kind: PromiseKind) => void }) {
  const name = useId();
  return (
    <fieldset aria-describedby={`${name}-hint`} className="min-w-0 space-y-1.5">
      <legend className="mb-1.5 text-sm font-medium">Type</legend>
      <div className="flex gap-1">
        {(Object.keys(KIND_LABELS) as PromiseKind[]).map((kind) => (
          <label
            key={kind}
            className={cn(
              "flex h-11 cursor-pointer items-center rounded-full border px-4 text-sm has-focus-visible:ring-2 has-focus-visible:ring-ring md:h-8",
              value === kind ? "border-primary bg-primary text-primary-foreground" : "border-input bg-background",
            )}
          >
            <input type="radio" name={name} value={kind} checked={value === kind} onChange={() => onChange(kind)} className="sr-only" />
            {KIND_LABELS[kind]}
          </label>
        ))}
      </div>
      <p id={`${name}-hint`} className="text-xs text-muted-foreground">
        {KIND_HINTS[value]}
      </p>
    </fieldset>
  );
}
