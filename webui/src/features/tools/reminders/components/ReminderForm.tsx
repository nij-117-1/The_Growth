// src/features/tools/reminders/components/ReminderForm.tsx
"use client";

import { Check, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { VoiceInput } from "@/features/voice";
import { cn } from "@/lib/utils";
import type { ReminderDraftState } from "../hooks/useReminderDraft";
import { previewDraft } from "../lib/draft";
import { UNIT_OPTIONS, WEEKDAY_ORDER } from "../lib/labels";
import { NAME_MAX, UNIT_LIMITS, type ReminderField } from "../lib/validate";

export interface FormError {
  message: string;
  field?: ReminderField;
}

interface ReminderFormProps {
  form: ReminderDraftState;
  pending: boolean;
  error: FormError | null;
  onSubmit: () => void;
  /** Clears the error once the user starts fixing it. */
  onEdit: () => void;
}

/** Add or edit fields. The footer holds the error and the one primary button. */
export function ReminderForm({ form, pending, error, onSubmit, onEdit }: ReminderFormProps) {
  const { draft, editingId, update, toggleDay } = form;
  const limits = UNIT_LIMITS[draft.unit];
  const daily = draft.unit === "days";

  const invalid = (field: ReminderField) =>
    error?.field === field ? { "aria-invalid": true, "aria-describedby": "reminder-error" } : {};

  return (
    <form
      noValidate
      onChange={onEdit}
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <div className="space-y-2">
        <Label htmlFor="reminder-name">What to remember</Label>
        <VoiceInput
          id="reminder-name"
          placeholder="e.g. Drink water"
          value={draft.name}
          onChange={(event) => update("name", event.target.value)}
          maxLength={NAME_MAX}
          disabled={pending}
          {...invalid("name")}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="reminder-every">Repeat every</Label>
        <div className="flex flex-wrap gap-2">
          <Input
            className="w-20"
            id="reminder-every"
            inputMode="numeric"
            value={draft.every}
            onChange={(event) => update("every", event.target.value)}
            maxLength={4}
            disabled={pending}
            {...invalid("every")}
          />
          <div role="group" aria-label="Unit" className="flex gap-1">
            {UNIT_OPTIONS.map((option) => (
              <Button
                key={option.value}
                type="button"
                variant={draft.unit === option.value ? "default" : "outline"}
                aria-pressed={draft.unit === option.value}
                disabled={pending}
                className="h-11 md:h-8"
                onClick={() => update("unit", option.value)}
              >
                {option.label}
              </Button>
            ))}
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          {limits.min} to {limits.max} {draft.unit}.
        </p>
      </div>

      <div className="space-y-2">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="reminder-start">{daily ? "At" : "From"}</Label>
            <Input
              type="time"
              id="reminder-start"
              value={draft.windowStart}
              onChange={(event) => update("windowStart", event.target.value)}
              disabled={pending}
              {...invalid("window")}
            />
          </div>
          {daily ? null : (
            <div className="space-y-2">
              <Label htmlFor="reminder-end">Until</Label>
              <Input
                type="time"
                id="reminder-end"
                value={draft.windowEnd}
                onChange={(event) => update("windowEnd", event.target.value)}
                disabled={pending}
                {...invalid("window")}
              />
            </div>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          {daily
            ? "Counted from the day you create it. A day you did not pick moves to the next one you did."
            : "Times count from “From”: every 2 hours from 09:00 is 09:00, 11:00, and so on, before “Until”. The same time in both means all day."}
        </p>
      </div>

      <fieldset className="space-y-2" {...invalid("weekdays")}>
        <legend className="text-sm font-medium">Days</legend>
        <div className="grid grid-cols-4 gap-1.5 sm:flex sm:flex-wrap">
          {WEEKDAY_ORDER.map((day) => {
            const selected = draft.weekdays.includes(day.value);
            return (
              <Button
                key={day.value}
                type="button"
                variant="outline"
                aria-pressed={selected}
                disabled={pending}
                onClick={() => toggleDay(day.value)}
                className={cn(
                  "h-11 min-w-11 rounded-full md:h-9",
                  "w-full sm:w-auto",
                  selected && "border-primary bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground",
                )}
              >
                {day.label}
              </Button>
            );
          })}
        </div>
      </fieldset>

      <p className="rounded-lg bg-muted px-3 py-2 text-sm">
        <span className="font-medium">Preview: </span>
        {previewDraft(draft) ?? "Add a name, a valid repeat, and at least one day to see the schedule here."}
      </p>

      <div className="space-y-3">
        {error ? (
          <p id="reminder-error" role="alert" className="text-sm text-destructive">
            {error.message}
          </p>
        ) : null}
        <Button type="submit" className="h-11 w-full md:h-9" disabled={pending}>
          {editingId ? <Check /> : <Plus />}
          {pending ? "Saving…" : editingId ? "Save changes" : "Add reminder"}
        </Button>
      </div>
    </form>
  );
}
