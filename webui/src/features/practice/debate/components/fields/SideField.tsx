// src/features/practice/debate/components/fields/SideField.tsx
/** "Which side are you on?" as three radio cards. */
"use client";

import { useController, type Control } from "react-hook-form";
import { cn } from "@/lib/utils";
import { userSideOptions } from "../../lib/options";
import type { PersonaFormValues } from "../../types";

export function SideField({ control, disabled }: { control: Control<PersonaFormValues>; disabled?: boolean }) {
  const { field } = useController({ control, name: "mySide" });
  const value = field.value ?? "pro";

  return (
    <fieldset className="min-w-0 space-y-2">
      <legend className="text-sm font-semibold">Your side</legend>
      <div className="grid grid-cols-3 gap-2">
        {userSideOptions.map((option) => (
          <label
            key={option.value}
            className={cn(
              "flex min-h-14 [@media(max-height:760px)]:min-h-11 cursor-pointer flex-col items-center justify-center rounded-lg border px-1 py-2 text-center has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
              value === option.value ? "border-primary bg-primary/10" : "hover:bg-muted",
              disabled && "cursor-not-allowed opacity-50"
            )}
          >
            <input
              type="radio"
              name="debate_my_side"
              value={option.value}
              checked={value === option.value}
              onChange={() => field.onChange(option.value)}
              disabled={disabled}
              className="sr-only"
            />
            <span className="text-sm font-medium">{option.label}</span>
            <span className="text-xs text-muted-foreground [@media(max-height:760px)]:sr-only">{option.hint}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
