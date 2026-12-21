// src/features/learning/milestones/components/MilestoneFormDialog.tsx
/** Dialog to add one milestone by hand, or edit an existing one. */
"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { MilestoneDraft, TreeOption } from "../types";
import { validateDraft } from "../lib/milestones";
import { DraftFields } from "./DraftFields";

interface MilestoneFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** "Add milestone" or "Edit milestone". */
  title: string;
  initial: MilestoneDraft;
  trees: readonly TreeOption[];
  /** Returns an error message, or null when saved. */
  onSave: (draft: MilestoneDraft) => Promise<string | null>;
}

export function MilestoneFormDialog({ open, onOpenChange, title, initial, trees, onSave }: MilestoneFormDialogProps) {
  // The parent mounts this with a fresh key per target, so state starts from `initial`.
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function save() {
    const checked = validateDraft(draft);
    if (!checked.ok) {
      setError(checked.error);
      return;
    }
    setSaving(true);
    setError(null);
    const failed = await onSave(checked.value);
    setSaving(false);
    if (failed) setError(failed);
    else onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (saving ? undefined : onOpenChange(next))}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>Describe a level-up you can show, not just tick.</DialogDescription>
        </DialogHeader>
        <DraftFields idPrefix="form" draft={draft} trees={trees} onChange={setDraft} disabled={saving} />
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <DialogFooter>
          <Button type="button" variant="outline" className="min-h-11 sm:min-h-8" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </Button>
          <Button type="button" className="min-h-11 sm:min-h-8" onClick={save} disabled={saving}>
            {saving ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden /> : null}
            {saving ? "Saving…" : "Save milestone"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
