// src/features/practice/visual-feedback/components/FeedbackHistory.tsx
/** Saved critiques: list, open, delete with a two-tap confirm that names the critique. */
"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { overallRating } from "../lib/stats";
import type { VisualFeedbackEntry } from "../types";

const CONFIRM_WINDOW_MS = 4000;

interface FeedbackHistoryProps {
  entries: VisualFeedbackEntry[];
  openId: string | null;
  onOpen: (entry: VisualFeedbackEntry) => void;
  onDelete: (entry: VisualFeedbackEntry) => void;
  busy: boolean;
  error: string | null;
  /** Phones and tablets: the open critique is shown under its row, where the tap happened. */
  renderOpen: (entry: VisualFeedbackEntry) => ReactNode;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });
}

export function FeedbackHistory({ entries, openId, onOpen, onDelete, busy, error, renderOpen }: FeedbackHistoryProps) {
  const [confirmId, setConfirmId] = useState<string | null>(null);

  useEffect(() => {
    if (!confirmId) return;
    const timer = setTimeout(() => setConfirmId(null), CONFIRM_WINDOW_MS);
    return () => clearTimeout(timer);
  }, [confirmId]);

  return (
    <section aria-labelledby="vf-history-title" className="space-y-2">
      <h2 id="vf-history-title" className="text-sm font-semibold">
        Past critiques{entries.length ? ` (${entries.length})` : ""}
      </h2>
      {error && (
        <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}
      {entries.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border p-3 text-sm text-muted-foreground">
          Nothing saved yet. Each critique is kept here so you can compare attempts.
        </p>
      ) : (
        <ul className="space-y-2">
          {entries.map((entry) => {
            const overall = overallRating(entry);
            const confirming = confirmId === entry.id;
            const label = `${entry.skill}, ${formatDate(entry.createdAt)}`;
            return (
              <li key={entry.id} className="space-y-2">
              <div
                className={`flex items-center gap-2 rounded-lg border p-2 ${openId === entry.id ? "border-primary bg-primary/5" : "border-border bg-card"}`}
              >
                <button
                  type="button"
                  onClick={() => onOpen(entry)}
                  aria-current={openId === entry.id ? "true" : undefined}
                  aria-label={`Open critique: ${label}${overall !== null ? `, ${overall.toFixed(1)} of 5` : ""}`}
                  className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-md px-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {entry.thumbnail ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={entry.thumbnail} alt="" className="size-10 shrink-0 rounded border border-border object-cover" />
                  ) : null}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{entry.skill}</span>
                    <span className="block text-xs text-muted-foreground">
                      {formatDate(entry.createdAt)}
                      {overall !== null ? ` · ${overall.toFixed(1)}/5` : ""}
                    </span>
                  </span>
                </button>
                {confirming ? (
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    className="min-h-11 shrink-0 sm:min-h-8"
                    disabled={busy}
                    aria-label={`Confirm delete: ${label}`}
                    onClick={() => {
                      setConfirmId(null);
                      onDelete(entry);
                    }}
                  >
                    Tap again to delete
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-11 shrink-0 sm:size-8"
                    disabled={busy}
                    aria-label={`Delete critique: ${label}`}
                    onClick={() => setConfirmId(entry.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
              {openId === entry.id && <div className="lg:hidden">{renderOpen(entry)}</div>}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
