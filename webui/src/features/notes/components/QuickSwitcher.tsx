"use client";

// src/features/notes/components/QuickSwitcher.tsx
/** Ctrl/⌘+O dialog: type part of a note's name, then Enter to open it. */
import { useMemo, useState, type KeyboardEvent } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { VoiceInput } from "@/features/voice";
import { cn } from "@/lib/utils";
import { nameError } from "../lib/markdown-prep";

interface QuickSwitcherProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  notePaths: string[];
  /** Most recently opened first. With no search text these are listed at the top. */
  recentPaths: string[];
  onPick: (path: string) => void;
  /** Creates a note named after the search text. */
  onCreate: (name: string) => void;
}

export function QuickSwitcher({ open, onOpenChange, notePaths, recentPaths, onPick, onCreate }: QuickSwitcherProps) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (needle) return notePaths.filter((p) => p.toLowerCase().includes(needle)).slice(0, 30);
    const recent = recentPaths.filter((p) => notePaths.includes(p));
    const rest = notePaths.filter((p) => !recent.includes(p));
    return [...recent, ...rest].slice(0, 30);
  }, [notePaths, recentPaths, query]);

  const name = query.trim();
  const canCreate =
    !nameError(name) && !notePaths.some((p) => p.replace(/\.md$/i, "").split("/").pop()?.toLowerCase() === name.toLowerCase());
  /** The "create" row, when shown, sits after the results. */
  const count = results.length + (canCreate ? 1 : 0);

  function close() {
    setQuery("");
    setActive(0);
    onOpenChange(false);
  }

  function choose(index: number) {
    if (results[index]) onPick(results[index]);
    else if (canCreate && index === results.length) onCreate(name);
    else return;
    close();
  }

  function moveTo(index: number) {
    setActive(index);
    document.getElementById(`switcher-${index}`)?.scrollIntoView({ block: "nearest" });
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      moveTo(Math.min(active + 1, count - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      moveTo(Math.max(active - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      choose(active);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => (next ? onOpenChange(true) : close())}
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
          role="combobox"
          aria-expanded="true"
          aria-controls="notes-switcher-list"
          aria-activedescendant={active < count ? `switcher-${active}` : undefined}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={handleKeyDown}
        />
        {!query.trim() && recentPaths.length > 0 ? (
          <p className="px-2 pt-1 text-xs text-muted-foreground">Recent notes first, then all notes.</p>
        ) : null}
        <ul id="notes-switcher-list" role="listbox" aria-label="Matching notes" className="max-h-72 overflow-auto">
          {count === 0 ? (
            <li className="px-2 py-3 text-sm text-muted-foreground">No notes match.</li>
          ) : (
            results.map((path, i) => (
              <li
                key={path}
                id={`switcher-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(i)}
                className={cn(
                  "cursor-pointer rounded-md px-2 py-1.5 text-sm max-sm:py-3",
                  i === active ? "bg-accent text-accent-foreground" : "",
                )}
              >
                {path.replace(/\.md$/i, "")}
              </li>
            ))
          )}
          {canCreate ? (
            <li
              id={`switcher-${results.length}`}
              role="option"
              aria-selected={active === results.length}
              onMouseEnter={() => setActive(results.length)}
              onClick={() => choose(results.length)}
              className={cn(
                "cursor-pointer rounded-md px-2 py-1.5 text-sm font-medium max-sm:py-3",
                active === results.length ? "bg-accent text-accent-foreground" : "",
              )}
            >
              Create note “{name}”
            </li>
          ) : null}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
