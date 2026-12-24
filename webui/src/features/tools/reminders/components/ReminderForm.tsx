// src/features/tools/reminders/components/ReminderForm.tsx
"use client";

import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { VoiceInput } from "@/features/voice";
import { Label } from "@/components/ui/label";
import { FormSection } from "@/components/ui/form-layout";
import { cn } from "@/lib/utils";
import type { ReminderDraftState } from "../hooks/useReminderDraft";
import { UNIT_OPTIONS, WEEKDAY_ORDER } from "../lib/labels";
import { NAME_MAX, UNIT_LIMITS } from "../lib/validate";

interface ReminderFormProps {
  form: ReminderDraftState;
  pending: boolean;
  error: string | null;
  onSubmit: () => void;
}

/** The add-reminder fields with validation hints. The footer holds the error and the primary button. */
export function ReminderForm({ form, pending, error, onSubmit }: ReminderFormProps) {
  const { draft, update, toggleDay } = form;
  const limits = UNIT_LIMITS[draft.unit];

  return (
    <form
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <div className="space-y-2">
        <Label htmlFor="reminder-name">What to remember</Label>
        <VoiceInput
          className="h-11 md:h-8"
          id="reminder-name"
          placeholder="e.g. Drink water"
          value={draft.name}
          onChange={(event) => update("name", event.target.value)}
          maxLength={NAME_MAX}
          disabled={pending}
        />
      </div>

      <FormSection title="Schedule" description="How often, when, and on which days.">
      <div className="grid gap-4 sm:grid-cols-[1fr_1fr]">
        <div className="space-y-2">
          <Label htmlFor="reminder-every">Repeat every</Label>
          <Input
          className="h-11 md:h-8"
            id="reminder-every"
            inputMode="numeric"
            placeholder="e.g. 2"
            value={draft.every}
            onChange={(event) => update("every", event.target.value)}
            maxLength={4}
            disabled={pending}
          />
          <p className="text-xs text-muted-foreground">
            Allowed: {limits.min} to {limits.max} {draft.unit}.
          </p>
        </div>
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Unit</legend>
          <div className="flex flex-wrap gap-2">
            {UNIT_OPTIONS.map((option) => {
              const selected = draft.unit === option.value;
              return (
                <Button
                  key={option.value}
                  type="button"
                  variant={selected ? "default" : "outline"}
                  aria-pressed={selected}
                  disabled={pending}
                  className="h-11 sm:h-8"
                  onClick={() => update("unit", option.value)}
                >
                  {option.label}
                </Button>
              );
            })}
          </div>
        </fieldset>
      </div>

      <div className="space-y-2">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="reminder-start">Active from</Label>
            <Input
          className="h-11 md:h-8"
              id="reminder-start"
              placeholder="09:00"
              value={draft.windowStart}
              onChange={(event) => update("windowStart", event.target.value)}
              maxLength={5}
              disabled={pending}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="reminder-end">Active until</Label>
            <Input
          className="h-11 md:h-8"
              id="reminder-end"
              placeholder="21:00"
              value={draft.windowEnd}
              onChange={(event) => update("windowEnd", event.target.value)}
              maxLength={5}
              disabled={pending}
            />
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          24-hour time. Windows can cross midnight, such as 22:00 to 06:00.
        </p>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Days</legend>
        <div className="flex flex-wrap gap-2">
          {WEEKDAY_ORDER.map((day) => {
            const selected = draft.weekdays.includes(day.value);
            return (
              <Button
                key={day.value}
                type="button"
                variant="outline"
                aria-pressed={selected}
                aria-label={day.label}
                disabled={pending}
                onClick={() => toggleDay(day.value)}
                className={cn(
                  "h-11 min-w-11 rounded-full sm:h-9",
                  selected && "border-primary bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground",
                )}
              >
                {day.label}
              </Button>
            );
          })}
        </div>
      </fieldset>
      </FormSection>

      <div className="space-y-3">
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <Button type="submit" className="h-11 w-full sm:h-9" disabled={pending}>
          <Plus />
          {pending ? "Adding…" : "Add reminder"}
        </Button>
      </div>
    </form>
  );
}
