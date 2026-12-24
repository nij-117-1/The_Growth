// src/features/learning/tutor-chat/components/chat/RenameSessionDialog.tsx
/**
 * Dialog for renaming a session. The name is only a label for the session
 * list and the export; the master topic that the tutor uses is unchanged. An
 * empty name removes the custom name, so the master topic is shown again.
 * Mount it only while it is open, so the field starts from the current name.
 */
"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { InputField } from "@/features/learning/explainer/components/fields";
import { RenameSessionInputSchema } from "../../types";

interface RenameSessionDialogProps {
  currentName: string;
  masterTopic: string;
  busy: boolean;
  error: string | null;
  onOpenChange: (open: boolean) => void;
  onSave: (title: string) => void;
}

export function RenameSessionDialog({
  currentName,
  masterTopic,
  busy,
  error,
  onOpenChange,
  onSave,
}: RenameSessionDialogProps) {
  const [name, setName] = useState(currentName);
  const [fieldError, setFieldError] = useState<string | null>(null);

  const handleSave = () => {
    const parsed = RenameSessionInputSchema.safeParse({ title: name });
    if (!parsed.success) {
      setFieldError(parsed.error.issues.map((issue) => issue.message).join(", "));
      return;
    }
    setFieldError(null);
    onSave(parsed.data.title);
  };

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Rename session</DialogTitle>
          <DialogDescription>
            Only the name in your session list and exports changes. The tutor keeps
            using the master topic &ldquo;{masterTopic}&rdquo;.
          </DialogDescription>
        </DialogHeader>

        <InputField
          label="Session name"
          htmlFor="session_name"
          placeholder={masterTopic}
          hint="Leave empty to show the master topic instead."
          value={name}
          onChange={(event) => setName(event.target.value)}
          error={fieldError ?? undefined}
          disabled={busy}
          maxLength={120}
        />

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <DialogFooter>
          <Button
            variant="outline"
            className="h-11 sm:h-11 md:h-9"
            onClick={() => onOpenChange(false)}
            disabled={busy}
          >
            Cancel
          </Button>
          <Button className="h-11 sm:h-11 gap-2 md:h-9" onClick={handleSave} disabled={busy}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            Save name
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
