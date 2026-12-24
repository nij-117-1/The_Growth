// src/features/tools/tasks/components/DateTimeField.tsx
/** Browser date or date-time input. Emits a local Date, or null when cleared. */
"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface DateTimeFieldProps {
  id: string;
  label: string;
  mode: "date" | "datetime";
  value: Date | null;
  /** Shown under the field, and announced. */
  error?: string;
  onChange: (value: Date | null) => void;
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function toDateInput(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function toDateTimeInput(date: Date): string {
  return `${toDateInput(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function parseInput(text: string, mode: "date" | "datetime"): Date | null {
  if (!text) return null;
  const [datePart, timePart = "00:00"] = text.split("T");
  const [year, month, day] = datePart.split("-").map(Number);
  const [hours, minutes] = timePart.split(":").map(Number);
  if (!year || !month || !day) return null;
  if (mode === "date") return new Date(year, month - 1, day);
  return new Date(year, month - 1, day, hours || 0, minutes || 0);
}

export function DateTimeField({ id, label, mode, value, error, onChange }: DateTimeFieldProps) {
  const now = new Date();
  const min = mode === "date" ? toDateInput(now) : toDateTimeInput(now);
  const display = value ? (mode === "date" ? toDateInput(value) : toDateTimeInput(value)) : "";
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        className="h-11 md:h-8"
        type={mode === "date" ? "date" : "datetime-local"}
        min={min}
        value={display}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(event) => onChange(parseInput(event.target.value, mode))}
      />
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
