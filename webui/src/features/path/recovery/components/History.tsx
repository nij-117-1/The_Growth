"use client";

import { useEffect, useState } from "react";
import { ClipboardList, Download, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/features/common/components/states";
import type { DayLog } from "../../types";
import { load, longDayName, toCsv } from "../lib/recovery";

const PAGE = 14;
const CONFIRM_MS = 5000;

/** Deletes on the second tap. The confirm label names what will be deleted. */
function ConfirmDelete({ text, label, confirmLabel, disabled, onConfirm }: { text: string; label: string; confirmLabel: string; disabled: boolean; onConfirm: () => void }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const timer = setTimeout(() => setArmed(false), CONFIRM_MS);
    return () => clearTimeout(timer);
  }, [armed]);

  return (
    <Button
      type="button"
      variant={armed ? "destructive" : "ghost"}
      className="h-auto min-h-11 gap-2 whitespace-normal sm:h-auto"
      disabled={disabled}
      aria-label={armed ? confirmLabel : label}
      onClick={() => {
        setArmed(!armed);
        if (armed) onConfirm();
      }}
      onBlur={() => setArmed(false)}
    >
      <Trash2 aria-hidden="true" />
      <span aria-live="polite">{armed ? confirmLabel : text}</span>
    </Button>
  );
}

function describe(log: DayLog): string {
  return [
    log.sleepHours !== null && `Sleep ${log.sleepHours} h`,
    log.energy !== null && `Energy ${log.energy}/5`,
    log.soreness !== null && `Soreness ${log.soreness}/5`,
    log.stress !== null && `Stress ${log.stress}/5`,
    log.sessionMinutes !== null && `${log.sessionMinutes} min`,
    log.effort !== null && `Effort ${log.effort}/10`,
    load(log) > 0 && `Load ${load(log)}`,
    log.pain && "Pain",
  ]
    .filter(Boolean)
    .join(" · ");
}

function download(logs: DayLog[], today: string) {
  // The byte-order mark makes spreadsheet apps read accented letters correctly.
  const url = URL.createObjectURL(new Blob(["\uFEFF", toCsv(logs)], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `body-log-${today}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

interface HistoryProps {
  logs: DayLog[];
  today: string;
  pending: boolean;
  onEdit: (date: string) => void;
  onDelete: (date: string) => void;
  onDeleteAll: () => void;
}

export function History({ logs, today, pending, onEdit, onDelete, onDeleteAll }: HistoryProps) {
  const [limit, setLimit] = useState(PAGE);
  return (
    <section aria-labelledby="history-title" className="space-y-3 rounded-xl border bg-card p-4 sm:p-5">
      <h2 id="history-title" className="text-lg font-semibold">
        Your entries
      </h2>
      <p className="text-sm text-muted-foreground">
        This is health information. It is saved on this app&apos;s server under your account, for up to 2 years, and is not sent to any AI. People who run the
        server may be able to access its files. Other My Path pages, such as Today, can use it to suggest how hard your day should be.
      </p>
      {logs.length === 0 ? (
        <EmptyState icon={ClipboardList} title="No entries yet">
          Your first one appears here after you save it. For example: sleep 7.5 hours, energy 4 out of 5, soreness 2, stress 2. That is a normal day. This is only an example and is not saved.
        </EmptyState>
      ) : (
        <>
          <ul className="divide-y">
            {logs.slice(0, limit).map((log) => (
              <li key={log.date} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-0.5">
                  <p className="text-sm font-medium">{longDayName(log.date)}</p>
                  <p className="text-sm text-muted-foreground">{describe(log) || "Note only"}</p>
                  {log.note && <p className="text-sm break-words whitespace-pre-wrap">{log.note}</p>}
                </div>
                <div className="flex shrink-0 flex-wrap gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    className="min-h-11 gap-2"
                    disabled={pending}
                    aria-label={`Edit entry for ${longDayName(log.date)}`}
                    onClick={() => onEdit(log.date)}
                  >
                    <Pencil aria-hidden="true" />
                    Edit
                  </Button>
                  <ConfirmDelete
                    text="Delete"
                    label={`Delete entry for ${longDayName(log.date)}`}
                    confirmLabel={`Tap again to delete ${longDayName(log.date)}`}
                    disabled={pending}
                    onConfirm={() => onDelete(log.date)}
                  />
                </div>
              </li>
            ))}
          </ul>
          {logs.length > limit && (
            <Button type="button" variant="outline" className="min-h-11 w-full" onClick={() => setLimit(limit + PAGE * 2)}>
              Show older entries ({logs.length - limit} more)
            </Button>
          )}
          <div className="flex flex-col gap-2 border-t pt-3 sm:flex-row sm:justify-between">
            <Button type="button" variant="outline" className="min-h-11 gap-2" onClick={() => download(logs, today)}>
              <Download aria-hidden="true" />
              Download (spreadsheet file)
            </Button>
            <ConfirmDelete
              text="Delete all entries"
              label="Delete all entries"
              confirmLabel={`Tap again to delete all ${logs.length} body log entries`}
              disabled={pending}
              onConfirm={onDeleteAll}
            />
          </div>
        </>
      )}
    </section>
  );
}
