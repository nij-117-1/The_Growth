// src/features/learning/tutor-chat/components/chat/SettingsPanel.tsx
/**
 * Left-hand settings column for a live session: the session name (renamable),
 * the master topic and additional context. The topic and context are autosaved
 * to the server (debounced) and saved again before any turn is sent. Also hosts
 * the back-to-list action. New sessions are created from the list only.
 */
"use client";

import { useState } from "react";
import { Check, Loader2, ListRestart, Pencil, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InputField, TextareaField } from "@/features/learning/explainer/components/fields";
import type { SettingsStatus, TutorSettings } from "../../hooks/useTutorChat";
import { RenameSessionDialog } from "./RenameSessionDialog";

interface SettingsPanelProps {
  settings: TutorSettings;
  onUpdate: (patch: Partial<TutorSettings>) => void;
  status: SettingsStatus;
  error: string | null;
  disabled?: boolean;
  onBackToList: () => void;
  /** The user's custom session name, or empty when none is set. */
  customName: string;
  onRename: (title: string, onDone: () => void) => void;
  /** Last failed server action, shown inside the rename dialog if open. */
  actionError: string | null;
}

export function SettingsPanel({
  settings,
  onUpdate,
  status,
  error,
  disabled,
  onBackToList,
  customName,
  onRename,
  actionError,
}: SettingsPanelProps) {
  const [renameOpen, setRenameOpen] = useState(false);
  const displayName = customName || settings.master_topic || "Untitled session";

  return (
    <div className="space-y-4">
      <Button
        variant="outline"
        size="sm"
        className="h-11 gap-1.5 sm:h-7"
        onClick={onBackToList}
        disabled={disabled}
      >
        <ListRestart className="h-3.5 w-3.5" />
        All Sessions
      </Button>

      <div className="flex min-w-0 items-start justify-between gap-2 rounded-lg border bg-card p-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">Session</p>
          <p className="truncate text-sm font-semibold" title={displayName}>
            {displayName}
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="h-11 shrink-0 gap-1.5 sm:h-7"
          onClick={() => setRenameOpen(true)}
          disabled={disabled}
        >
          <Pencil className="h-3.5 w-3.5" />
          Rename
        </Button>
      </div>

      {renameOpen && (
        <RenameSessionDialog
          currentName={customName}
          masterTopic={settings.master_topic}
          busy={disabled ?? false}
          error={actionError}
          onOpenChange={setRenameOpen}
          onSave={(title) => onRename(title, () => setRenameOpen(false))}
        />
      )}

      <InputField
        label="Master Topic"
        htmlFor="master_topic"
        placeholder="e.g. Quantum Physics"
        value={settings.master_topic}
        onChange={(event) => onUpdate({ master_topic: event.target.value })}
        disabled={disabled}
      />
      <TextareaField
        label="Your Background & Context"
        htmlFor="additional_context"
        placeholder="Optional — background, goals, or learning style…"
        hint="Saved with your session and included with every turn."
        value={settings.additional_context}
        onChange={(event) => onUpdate({ additional_context: event.target.value })}
        disabled={disabled}
      />

      <div className="flex items-center gap-1.5 text-xs text-muted-foreground" role="status">
        {status === "saving" ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>Saving…</span>
          </>
        ) : status === "saved" ? (
          <>
            <Check className="h-3.5 w-3.5 text-emerald-500" />
            <span>Saved</span>
          </>
        ) : status === "error" ? (
          <>
            <Save className="h-3.5 w-3.5 text-destructive" />
            <span>Save failed</span>
          </>
        ) : (
          <span>Edits autosave</span>
        )}
      </div>

      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
