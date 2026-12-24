// src/features/learning/roadmap/components/AddPointForm.tsx
/**
 * Inline input + add button for manually adding main points and subpoints.
 */
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { VoiceInput } from "@/features/voice";
import { Plus } from "lucide-react";

interface AddPointFormProps {
  placeholder?: string;
  submitLabel?: string;
  onSubmit: (title: string) => void;
  disabled?: boolean;
  autoFocus?: boolean;
}

export function AddPointForm({
  placeholder = "Add an item…",
  submitLabel = "Add",
  onSubmit,
  disabled,
  autoFocus,
}: AddPointFormProps) {
  const [value, setValue] = useState("");

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const title = value.trim();
    if (!title) return;
    onSubmit(title);
    setValue("");
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
      <VoiceInput
        value={value}
        wrapperClassName="min-w-0 sm:flex-1"
        onChange={(event) => setValue(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        disabled={disabled}
        autoFocus={autoFocus}
        className="h-11 sm:h-11 bg-transparent md:h-8"
      />
      <Button type="submit" variant="secondary" className="h-11 sm:h-11 shrink-0 md:h-8" disabled={disabled || !value.trim()}>
        <Plus className="h-4 w-4" />
        {submitLabel}
      </Button>
    </form>
  );
}
