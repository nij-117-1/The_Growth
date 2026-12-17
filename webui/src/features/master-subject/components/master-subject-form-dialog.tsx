"use client";

// src/features/master-subject/components/master-subject-form-dialog.tsx
/** Dialog to add or edit a master subject. The description is sent to the AI as hidden context. */
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { saveMasterSubject } from "../actions/master-subjects";
import { MASTER_SUBJECT_DESCRIPTION_MAX, MASTER_SUBJECT_NAME_MAX, type MasterSubjectView } from "../types";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Set to edit. Omit to create. */
  subject?: MasterSubjectView | null;
  onSaved: (subject: MasterSubjectView) => void;
}

export function MasterSubjectFormDialog(props: Props) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      {/* Radix unmounts the content when closed, so the form state starts fresh each time it opens. */}
      <DialogContent className="sm:max-w-lg">
        <MasterSubjectForm {...props} />
      </DialogContent>
    </Dialog>
  );
}

function MasterSubjectForm({ onOpenChange, subject, onSaved }: Props) {
  const [name, setName] = useState(subject?.name ?? "");
  const [description, setDescription] = useState(subject?.description ?? "");
  const [pending, startTransition] = useTransition();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const result = await saveMasterSubject({ id: subject?.id, name, description });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(subject ? "Master subject updated." : "Master subject added.");
      onSaved(result.data);
      onOpenChange(false);
    });
  }

  return (
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{subject ? "Edit master subject" : "Add master subject"}</DialogTitle>
            <DialogDescription>
              The AI uses this subject as background for every tool, so you do not need to repeat it in each form.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label htmlFor="ms-name">Name</Label>
            <Input
              id="ms-name"
              value={name}
              maxLength={MASTER_SUBJECT_NAME_MAX}
              placeholder="e.g. Machine Learning"
              onChange={(event) => setName(event.target.value)}
              required
              autoFocus
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="ms-description">About this subject (optional)</Label>
            <Textarea
              id="ms-description"
              value={description}
              maxLength={MASTER_SUBJECT_DESCRIPTION_MAX}
              rows={4}
              placeholder="Your level, goal, or what you want to focus on. e.g. Beginner, preparing for an exam in June."
              onChange={(event) => setDescription(event.target.value)}
            />
            <p className="text-xs text-muted-foreground">{description.length}/{MASTER_SUBJECT_DESCRIPTION_MAX}</p>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending || !name.trim()}>
              {pending ? "Saving..." : subject ? "Save changes" : "Add subject"}
            </Button>
          </DialogFooter>
        </form>
  );
}
