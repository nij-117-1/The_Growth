// src/features/agent-builder/components/studio/studio-field.tsx
/** One labelled input or Markdown box, shared by the Prompt Studio and Skill Studio forms. */
"use client";

import { VoiceInput } from "@/features/voice";
import { Label } from "@/components/ui/label";
import type { StudioField } from "../../lib/studio-config";
import { MarkdownEditor } from "../markdown-editor";

interface StudioFieldInputProps {
  field: StudioField;
  value: string;
  onChange?: (value: string) => void;
  disabled?: boolean;
  /** Keeps ids unique when two sets of fields are on one page. */
  idPrefix?: string;
}

export function StudioFieldInput({ field, value, onChange, disabled, idPrefix = "studio" }: StudioFieldInputProps) {
  const id = `${idPrefix}-${field.key}`;
  // Read-only (version history) fields get no mic. Fields with a format hint, such as the
  // lowercase skill name, stay plain because speech would not follow that format.
  const voiceOn = Boolean(onChange) && !field.hint;
  if (field.multiline) {
    return (
      <div className="min-w-0 md:col-span-2">
        <MarkdownEditor id={id} label={field.label} value={value} onChange={onChange} placeholder={field.placeholder} disabled={disabled} className="max-md:max-h-[60dvh] max-md:min-h-[35dvh] max-md:scroll-mb-24" />
      </div>
    );
  }
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{field.label}</Label>
      <VoiceInput
        id={id}
        voice={voiceOn}
        className="h-11 text-base max-md:scroll-mb-24 md:h-8 md:text-sm"
        value={value}
        placeholder={field.placeholder}
        onChange={(event) => onChange?.(event.target.value)}
        disabled={disabled}
        readOnly={!onChange}
      />
      {field.hint && <p className="text-xs text-muted-foreground">{field.hint}</p>}
    </div>
  );
}
