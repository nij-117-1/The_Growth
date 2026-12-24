// src/features/learning/tutor-chat/components/chat/SettingsPanel.tsx
/**
 * The topic and background of a session, folded away above the chat. Edits are
 * autosaved (debounced) and saved again before any turn is sent.
 */
"use client";

import { ChevronDown } from "lucide-react";
import { InputField, TextareaField } from "@/features/learning/explainer/components/fields";
import type { SettingsStatus, TutorSettings } from "../../hooks/useTutorChat";

interface SettingsPanelProps {
  settings: TutorSettings;
  onUpdate: (patch: Partial<TutorSettings>) => void;
  status: SettingsStatus;
  error: string | null;
  disabled?: boolean;
}

const STATUS_TEXT: Record<SettingsStatus, string> = {
  idle: "Edits save by themselves.",
  saving: "Saving…",
  saved: "Saved",
  error: "Save failed",
};

export function SettingsPanel({ settings, onUpdate, status, error, disabled }: SettingsPanelProps) {
  const topicMissing = settings.master_topic.trim().length < 2;

  return (
    <details className="group rounded-lg border border-border bg-card">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg px-3 text-sm select-none focus-visible:ring-2 focus-visible:ring-ring">
        <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden />
        <span className="shrink-0 font-medium">Topic and background</span>
        <span className="min-w-0 truncate text-muted-foreground">
          {error ? "Not saved" : settings.master_topic}
        </span>
      </summary>
      <div className="space-y-3 border-t border-border p-3">
        <InputField
          label="Topic"
          htmlFor="master_topic"
          placeholder="e.g. Quantum Physics"
          value={settings.master_topic}
          maxLength={300}
          error={topicMissing ? "Enter a topic of at least 2 characters." : undefined}
          onChange={(event) => onUpdate({ master_topic: event.target.value })}
          disabled={disabled}
        />
        <TextareaField
          label="Your background and goals (optional)"
          htmlFor="additional_context"
          placeholder="e.g. I know basic algebra and have an exam on Friday"
          hint="Sent to the AI model with every message."
          value={settings.additional_context}
          maxLength={2000}
          onChange={(event) => onUpdate({ additional_context: event.target.value })}
          disabled={disabled}
        />
        <p role="status" className="text-xs text-muted-foreground">{STATUS_TEXT[status]}</p>
        {error && (
          <p role="alert" className="text-xs text-destructive">
            {error}
          </p>
        )}
      </div>
    </details>
  );
}
