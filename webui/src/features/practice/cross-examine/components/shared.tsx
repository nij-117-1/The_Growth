/** Pieces both Cross-Examine modes use. */
"use client";

import { Button } from "@/components/ui/button";
import { LEVELS, SETTINGS, type CaseRequest } from "../types";

/** How long "New case" waits for a second tap before replacing an unfinished one. */
export const CONFIRM_MS = 4000;

export function Choice<T extends string>({ label, options, value, onChange, disabled }: {
  label: string;
  options: readonly T[];
  value: T | null;
  onChange: (value: T) => void;
  disabled?: boolean;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => (
        <Button
          key={option}
          type="button"
          variant={value === option ? "default" : "outline"}
          aria-pressed={value === option}
          disabled={disabled}
          className="min-h-11"
          onClick={() => onChange(option)}
        >
          {option}
        </Button>
      ))}
    </div>
  );
}

/** Setting, level and "New case", shared by both modes. The visible captions are hidden from screen readers because each group is already named. */
export function CaseSetup({ request, onChange, busy, hydrated, armed, unfinished, onNew }: {
  request: CaseRequest;
  onChange: (request: CaseRequest) => void;
  busy: boolean;
  hydrated: boolean;
  /** The first tap on "New case" armed a second tap that drops the case in progress. */
  armed: boolean;
  unfinished: boolean;
  onNew: () => void;
}) {
  return (
    <div className="flex flex-wrap items-end gap-x-6 gap-y-3 rounded-xl border bg-card p-4">
      <div className="space-y-1">
        <p aria-hidden className="text-xs font-medium text-muted-foreground">Setting</p>
        <Choice label="Setting" options={SETTINGS} value={request.setting} disabled={busy} onChange={(setting) => onChange({ ...request, setting })} />
      </div>
      <div className="space-y-1">
        <p aria-hidden className="text-xs font-medium text-muted-foreground">Level</p>
        <Choice label="Level" options={LEVELS} value={request.level} disabled={busy} onChange={(level) => onChange({ ...request, level })} />
      </div>
      <div className="flex flex-col items-start gap-1 sm:ml-auto">
        <Button type="button" className="min-h-11" disabled={busy || !hydrated} onClick={onNew} aria-describedby={armed ? "new-case-warning" : undefined}>
          {armed ? "Tap again to drop this case" : "New case"}
        </Button>
        {armed && unfinished && (
          <p id="new-case-warning" className="text-xs text-muted-foreground">This case is not finished. Tap again to replace it.</p>
        )}
      </div>
    </div>
  );
}
