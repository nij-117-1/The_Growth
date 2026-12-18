"use client";

// src/features/notes/components/QuickSwitcher.tsx
/** Ctrl/⌘+O dialog: type part of a note's name, then Enter to open it. */
import { useMemo, useState, type KeyboardEvent } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { VoiceInput } from "@/features/voice";
import { cn } from "@/lib/utils";

interface QuickSwitcherProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  notePaths: string[];
  onPick: (path: string) => void;
}

export function QuickSwitcher({ open, onOpenChange, notePaths, onPick }: QuickSwitcherProps) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const filtered = needle
      ? notePaths.filter((p) => p.toLowerCase().includes(needle))
      : notePaths;
    return filtered.slice(0, 30);
  }, [notePaths, query]);

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((i) => Math.min(i + 1, results.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (event.key === "Enter" && results[active]) {
      event.preventDefault();
      onPick(results[active]);
      onOpenChange(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          setQuery("");
          setActive(0);
        }
        onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogTitle>Open note</DialogTitle>
        <DialogDescription className="sr-only">
          Type to filter notes by name or folder. Use the arrow keys and Enter to open one.
        </DialogDescription>
        <VoiceInput
          autoFocus
          value={query}
          placeholder="Type a note name…"
          aria-label="Filter notes"
          aria-controls="notes-switcher-list"
          aria-activedescendant={results[active] ? `switcher-${active}` : undefined}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={handleKeyDown}
        />
        <ul id="notes-switcher-list" role="listbox" aria-label="Matching notes" className="max-h-72 overflow-auto">
          {results.length === 0 ? (
            <li className="px-2 py-3 text-sm text-muted-foreground">No notes match.</li>
          ) : (
            results.map((path, i) => (
              <li
                key={path}
                id={`switcher-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseEnter={() => setActive(i)}
                onClick={() => {
                  onPick(path);
                  onOpenChange(false);
                }}
                className={cn(
                  "cursor-pointer rounded-md px-2 py-1.5 text-sm",
                  i === active ? "bg-accent text-accent-foreground" : "",
                )}
              >
                {path.replace(/\.md$/i, "")}
              </li>
            ))
          )}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
