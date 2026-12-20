// src/features/learning/memory-helper/components/results/CalendarExport.tsx
/**
 * Downloads the retention plan as an .ics calendar file. The user picks the day
 * the plan starts (default today); each review step becomes an all-day event.
 */
"use client";

import { useId, useMemo, useState } from "react";
import { CalendarDays, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { RetentionStep } from "../../types";
import { buildRetentionCalendar } from "../../lib/ics";

function todayLocal(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function fileSlug(name: string): string {
  return name.replace(/[^\w]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "retention-plan";
}

export function CalendarExport({ steps, setName }: { steps: RetentionStep[]; setName: string }) {
  const [startDate, setStartDate] = useState(todayLocal);
  const startErrorId = useId();
  const preview = useMemo(() => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) return null;
    return buildRetentionCalendar({ setName, startDate, steps });
  }, [setName, startDate, steps]);

  function download() {
    if (!preview || preview.scheduled === 0) return;
    const blob = new Blob([preview.ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `memory-review-${fileSlug(setName)}.ics`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-2 border-t border-border pt-4">
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-sm text-foreground">
          <span className="font-medium">Plan starts on</span>
          <Input
            type="date"
            value={startDate}
            onChange={(event) => setStartDate(event.target.value)}
            aria-invalid={!preview}
            aria-describedby={preview ? undefined : startErrorId}
            className="h-11 w-auto sm:h-9"
          />
        </label>
        <Button type="button" variant="outline" className="h-11 gap-2 sm:h-9" onClick={download} disabled={!preview || preview.scheduled === 0}>
          <CalendarDays className="h-4 w-4" aria-hidden />
          <Download className="h-4 w-4" aria-hidden />
          Download calendar (.ics)
        </Button>
      </div>
      <p className="text-sm text-muted-foreground sm:text-xs">
        One all-day event per review step. Calendar apps import the file on their own.
      </p>
      {!preview && (
        <p id={startErrorId} role="alert" className="text-sm text-destructive sm:text-xs">
          Pick a start date to download the calendar file.
        </p>
      )}
      {preview && preview.unscheduled.length > 0 && (
        <p className="text-sm text-muted-foreground sm:text-xs">
          {preview.unscheduled.length} step{preview.unscheduled.length === 1 ? "" : "s"} have no day or week label, so they are not in the calendar file.
        </p>
      )}
    </div>
  );
}
