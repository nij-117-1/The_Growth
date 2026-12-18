// src/features/agent-builder/components/studio/studio-field.tsx
/** One labelled input or textarea, shared by the Prompt Studio and Skill Studio forms. */
"use client";

import { VoiceInput, VoiceTextarea } from "@/features/voice";
import { Label } from "@/components/ui/label";
import type { StudioField } from "../../lib/studio-config";

interface StudioFieldInputProps {
  field: StudioField;
  value: string;
  onChange?: (value: string) => void;
  disabled?: boolean;
}

export function StudioFieldInput({ field, value, onChange, disabled }: StudioFieldInputProps) {
  const id = `studio-${field.key}`;
  // Read-only (version history) fields get no mic. Fields with a format hint, such as the
  // lowercase skill name, stay plain because speech would not follow that format.
  const voiceOn = Boolean(onChange) && !field.hint;
  return (
    <div className={field.multiline ? "space-y-1.5 md:col-span-2" : "space-y-1.5"}>
      <Label htmlFor={id}>{field.label}</Label>
      {field.multiline ? (
        <VoiceTextarea
          id={id}
          voice={voiceOn}
          className="min-h-40 font-mono text-base md:text-sm"
          value={value}
          placeholder={field.placeholder}
          onChange={(event) => onChange?.(event.target.value)}
          disabled={disabled}
          readOnly={!onChange}
        />
      ) : (
        <VoiceInput
          id={id}
          voice={voiceOn}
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
