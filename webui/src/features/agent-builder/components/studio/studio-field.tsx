// src/features/agent-builder/components/studio/studio-field.tsx
/** One labelled input or textarea, shared by the Prompt Studio and Skill Studio forms. */
"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { StudioField } from "../../lib/studio-config";

interface StudioFieldInputProps {
  field: StudioField;
  value: string;
  onChange?: (value: string) => void;
  disabled?: boolean;
}

export function StudioFieldInput({ field, value, onChange, disabled }: StudioFieldInputProps) {
  const id = `studio-${field.key}`;
  return (
    <div className={field.multiline ? "space-y-1.5 md:col-span-2" : "space-y-1.5"}>
      <Label htmlFor={id}>{field.label}</Label>
      {field.multiline ? (
        <Textarea
          id={id}
          className="min-h-40 font-mono text-base md:text-sm"
          value={value}
          placeholder={field.placeholder}
          onChange={(event) => onChange?.(event.target.value)}
          disabled={disabled}
          readOnly={!onChange}
        />
      ) : (
        <Input
          id={id}
          className="h-11 text-base md:h-8 md:text-sm"
          value={value}
          placeholder={field.placeholder}
          onChange={(event) => onChange?.(event.target.value)}
          disabled={disabled}
          readOnly={!onChange}
        />
      )}
      {field.hint && <p className="text-xs text-muted-foreground">{field.hint}</p>}
    </div>
  );
}
