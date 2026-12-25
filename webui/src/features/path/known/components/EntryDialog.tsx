"use client";
/** Add or edit one piece of work. */
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { saveEntryAction } from "../actions";
import { ENTRY_TYPES, FIRST_DAY, KNOWN_LIMITS, TYPE_LABELS, type Entry, type EntryInput, type EntryType } from "../types";

export interface EntryDraft {
  id?: string;
  values: EntryInput;
}

interface Props {
  pathId: string;
  draft: EntryDraft;
  today: string;
  onClose: () => void;
  onSaved: (entry: Entry) => void;
}

export function EntryDialog({ pathId, draft, today, onClose, onSaved }: Props) {
  const [values, setValues] = useState(draft.values);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const set = (patch: Partial<EntryInput>) => setValues((current) => ({ ...current, ...patch }));

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    startTransition(async () => {
      try {
        const result = await saveEntryAction(pathId, values, draft.id);
        if (!result.ok) return setError(result.error);
        onSaved(result.data);
      } catch {
        setError("Could not save. Check your connection and try again.");
      }
    });
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !pending && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{draft.id ? "Edit your work" : "Add your work"}</DialogTitle>
          <DialogDescription>Only you can see this. Leave out other people’s private details.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <label className="block space-y-1 font-medium">
            What did you do?
            <Input
              value={values.title}
              onChange={(event) => set({ title: event.target.value })}
              required
              maxLength={KNOWN_LIMITS.title}
              placeholder="Talk about healthy lunches at my school"
              className="h-11"
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1 font-medium">
              Kind
              <select
                value={values.type}
                onChange={(event) => set({ type: event.target.value as EntryType })}
                className="h-11 w-full rounded-lg border border-input bg-background px-2 text-base font-normal outline-none focus-visible:ring-3 focus-visible:ring-ring/50 lg:text-sm"
              >
                {ENTRY_TYPES.map((type) => (
                  <option key={type} value={type}>{TYPE_LABELS[type]}</option>
                ))}
              </select>
            </label>
            <label className="block space-y-1 font-medium">
              When
              <Input
                type="date"
                value={values.date}
                onChange={(event) => set({ date: event.target.value })}
                required
                min={FIRST_DAY}
                max={today}
                className="h-11"
              />
            </label>
          </div>
          <label className="block space-y-1 font-medium">
            Link <span className="font-normal text-muted-foreground">(optional)</span>
            <Input
              type="url"
              value={values.link}
              onChange={(event) => set({ link: event.target.value })}
              maxLength={KNOWN_LIMITS.link}
              placeholder="https://"
              className="h-11"
            />
          </label>
          <label className="block space-y-1 font-medium">
            What was your part? <span className="font-normal text-muted-foreground">(optional)</span>
            <Textarea
              value={values.note}
              onChange={(event) => set({ note: event.target.value })}
              maxLength={KNOWN_LIMITS.note}
              rows={3}
              className="font-normal"
            />
          </label>
          {error && <p role="alert" className="text-destructive">{error}</p>}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" className="h-11" onClick={onClose} disabled={pending}>Cancel</Button>
            <Button type="submit" className="h-11" disabled={pending}>{pending ? "Saving…" : "Save"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
