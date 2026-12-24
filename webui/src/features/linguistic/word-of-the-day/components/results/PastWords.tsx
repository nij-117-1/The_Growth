/**
 * Earlier words as a quick recall check: only the word shows, the meaning opens on tap.
 */
"use client";

import { ChevronDown, History } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { WotdResponse } from "../../types";
import { speechLang } from "@/features/voice/lib/speech-lang";

interface PastWordsProps {
  words: WotdResponse[];
  /** The word on screen, left out so its meaning is not repeated here. */
  current: WotdResponse | null;
  onOpen: (word: WotdResponse) => void;
  disabled?: boolean;
}

export function PastWords({ words, current, onOpen, disabled }: PastWordsProps) {
  const earlier = words.filter(
    (entry) => entry.word !== current?.word || entry.target_language !== current?.target_language
  );
  if (earlier.length === 0) return null;

  return (
    <details className="group rounded-lg border bg-card">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg px-4 text-sm font-medium outline-none hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
        <History className="size-4 text-muted-foreground" aria-hidden />
        <span className="flex-1">Past words: do you remember them? ({earlier.length})</span>
        <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden />
      </summary>
      <ul className="divide-y overflow-y-auto md:max-h-96 border-t">
        {earlier.map((entry) => (
          <li key={`${entry.target_language}-${entry.word}`}>
            <details>
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 py-2 outline-none hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                <span dir="auto" lang={speechLang(entry.target_language)} className="min-w-0 break-words font-medium">
                  {entry.word}
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {[entry.target_language, entry.date].filter(Boolean).join(" · ")}
                </span>
              </summary>
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 pb-3">
                <p dir="auto" className="min-w-0 break-words text-sm">
                  {[entry.reading, entry.native_translation || entry.primary_definition].filter(Boolean).join(" · ")}
                </p>
                <Button type="button" variant="outline" size="sm" className="h-11 md:h-8" disabled={disabled} onClick={() => onOpen(entry)}>
                  Open<span className="sr-only"> {entry.word}</span>
                </Button>
              </div>
            </details>
          </li>
        ))}
      </ul>
    </details>
  );
}
