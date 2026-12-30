// src/features/linguistic/sentence-of-the-day/components/results/SentenceHistory.tsx
/**
 * Earlier sentences the learner has been given, newest first. Collapsed by default so it does
 * not push the current sentence down. Choosing one shows it again without a new model call.
 */
"use client";

import { ChevronDown, History } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SentenceResponse } from "../../types";
import { speechLang } from "@/features/voice/lib/speech-lang";

interface SentenceHistoryProps {
  entries: SentenceResponse[];
  /** The sentence currently shown, marked in the list. */
  current: SentenceResponse | null;
  onOpen: (entry: SentenceResponse) => void;
  disabled?: boolean;
}

export function SentenceHistory({ entries, current, onOpen, disabled }: SentenceHistoryProps) {
  if (entries.length === 0) return null;

  return (
    <details className="group rounded-lg border bg-card">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg px-4 text-sm font-medium outline-none hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
        <History className="h-4 w-4 text-muted-foreground" aria-hidden />
        <span className="flex-1">Earlier sentences ({entries.length})</span>
        <ChevronDown
          className="h-4 w-4 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none"
          aria-hidden
        />
      </summary>
      <ul className="divide-y overflow-y-auto md:max-h-80 border-t">
        {entries.map((entry, index) => {
          const isCurrent = current !== null && current.date === entry.date && current.target_sentence === entry.target_sentence;
          return (
            <li key={`${entry.date}-${index}-${entry.target_sentence}`} className="flex items-center justify-between gap-3 px-4 py-2">
              <div className="min-w-0">
                <p dir="auto" lang={speechLang(entry.target_language)} className="line-clamp-2 break-words text-sm">{entry.target_sentence}</p>
                <p className="text-xs text-muted-foreground">
                  {[entry.date, entry.target_language, entry.practised_on ? "Practised" : ""].filter(Boolean).join(" · ")}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-11 shrink-0 md:h-8"
                disabled={disabled || isCurrent}
                aria-current={isCurrent ? "true" : undefined}
                onClick={() => onOpen(entry)}
              >
                {isCurrent ? "Showing" : "Show"}
                <span className="sr-only"> sentence from {entry.date || "an earlier day"}</span>
              </Button>
            </li>
          );
        })}
      </ul>
    </details>
  );
}
