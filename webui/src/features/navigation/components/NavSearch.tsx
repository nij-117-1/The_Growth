// src/features/navigation/components/NavSearch.tsx
/**
 * Command palette for every page the user may open. Ctrl/⌘+K opens it; arrows and Enter
 * pick a result. With no query it offers pinned pages, then the pages visited last on this device.
 */
"use client";

import { useEffect, useId, useMemo, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { Search, Sparkles } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { VoiceInput } from "@/features/voice";
import { AssistantBox } from "@/features/assistant/components/AssistantBox";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { buildSearchIndex, searchEntries, type SearchEntry, type SearchablePage } from "../lib/nav-index";
import { readRecentRoutes } from "../lib/recent-routes";
import { usePins } from "../hooks/usePins";
import { PinButton } from "./PinButton";

export function NavSearch({ isAdmin, pages }: { isAdmin: boolean; pages: SearchablePage[] }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const [recent, setRecent] = useState<SearchEntry[]>([]);
  /** The words handed to the assistant. Null while the person is searching. */
  const [asking, setAsking] = useState<string | null>(null);
  const router = useRouter();
  const listId = useId();

  const entries = useMemo(() => buildSearchIndex(isAdmin, pages), [isAdmin, pages]);
  const { pins, isPinned } = usePins();
  // Looked up in the index, so a pin never lists a page this person may not open.
  const pinned = pins.flatMap((pin) => {
    const entry = entries.find((item) => item.href === pin.href);
    return entry ? [{ ...entry, area: "Pinned" }] : [];
  });
  const results = query.trim()
    ? searchEntries(entries, query)
    : [...pinned, ...recent.filter((entry) => !isPinned(entry.href))];
  const active = Math.min(index, results.length - 1);

  function change(next: boolean) {
    if (next) {
      setRecent(
        readRecentRoutes().map((route) => ({ title: route.title, href: route.href, area: "Recent", description: "" }))
      );
    } else {
      setQuery("");
      setIndex(0);
      setAsking(null);
    }
    setOpen(next);
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // An editor that already used Ctrl+K keeps it.
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey) || event.defaultPrevented) return;
      event.preventDefault();
      change(!open);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function select(href: string) {
    change(false);
    if (/^https?:/i.test(href)) window.open(href, "_blank", "noopener,noreferrer");
    else router.push(href);
  }

  function onInputKey(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (results.length === 0) {
      if (event.key === "Enter" && !event.nativeEvent.isComposing && query.trim()) {
        event.preventDefault();
        setAsking(query.trim());
      }
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const next = (active + (event.key === "ArrowDown" ? 1 : -1) + results.length) % results.length;
      setIndex(next);
      document.getElementById(`${listId}-${next}`)?.scrollIntoView({ block: "nearest" });
    } else if (event.key === "Enter" && !event.nativeEvent.isComposing) {
      event.preventDefault();
      select(results[active].href);
    }
  }

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        className="size-11 shrink-0 md:h-10 md:w-auto md:gap-2 md:border md:border-border md:bg-background md:px-3 md:text-muted-foreground md:max-lg:pointer-coarse:h-11"
        aria-label="Search pages"
        aria-keyshortcuts="Control+K Meta+K"
        title="Search pages (Ctrl/⌘+K)"
        onClick={() => change(true)}
      >
        <Search className="size-5 md:size-4" aria-hidden="true" />
        <span className="hidden text-sm md:inline xl:max-2xl:hidden">Search</span>
        <kbd className="hidden rounded border bg-background px-1.5 font-mono text-[10px] 2xl:inline">⌘K</kbd>
      </Button>

      <Dialog open={open} onOpenChange={change}>
        <DialogContent
          className="top-[8%] max-sm:top-[calc(env(safe-area-inset-top)+0.5rem)] max-w-[calc(100%-1rem)] -translate-y-0 gap-2 sm:top-[15%] sm:max-w-xl"
          showCloseButton={false}
          aria-describedby={undefined}
        >
          <DialogHeader className="sr-only">
            <DialogTitle>Search pages</DialogTitle>
          </DialogHeader>
          {asking !== null ? (
            <div className="max-h-[70dvh] space-y-3 overflow-y-auto overscroll-contain p-1">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold">Ask the assistant</p>
                <Button variant="ghost" className="h-11" onClick={() => setAsking(null)}>
                  Back to search
                </Button>
              </div>
              <AssistantBox initialQuery={asking} autoRun onOpen={() => change(false)} />
            </div>
          ) : (
          <>
          <div className="flex items-center gap-2 border-b pb-2">
            <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <VoiceInput
              placeholder="Search pages and tools..."
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setIndex(0);
              }}
              onKeyDown={onInputKey}
              role="combobox"
              aria-label="Search pages and tools"
              aria-expanded={results.length > 0}
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={results.length > 0 ? `${listId}-${active}` : undefined}
              autoComplete="off"
              enterKeyHint="go"
              wrapperClassName="min-w-0 flex-1"
              className="h-11 border-0 bg-transparent px-1 text-base shadow-none"
              autoFocus
            />
            <Button variant="ghost" className="h-11 shrink-0 px-2 text-muted-foreground sm:hidden" onClick={() => change(false)}>
              Close
            </Button>
          </div>

          {!query.trim() && results.length > 0 && (
            <p className="px-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {pinned.length > 0 ? "Pinned and recent" : "Recently opened"}
            </p>
          )}
          <ul id={listId} role="listbox" aria-label="Results" className="max-h-[50dvh] overflow-y-auto overscroll-contain max-sm:max-h-[40dvh]">
            {results.map((entry, i) => (
              <li key={entry.href} role="presentation" className="flex items-center gap-1">
                <div
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  onPointerMove={() => setIndex(i)}
                  onClick={() => select(entry.href)}
                  className={cn(
                    "flex min-h-11 min-w-0 flex-1 cursor-pointer items-center justify-between gap-3 rounded-lg border-l-2 border-transparent px-3 py-2 text-sm",
                    i === active && "border-primary bg-accent text-accent-foreground"
                  )}
                >
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{entry.title}</span>
                    {entry.description && (
                      <span className="block truncate text-xs text-muted-foreground">{entry.description}</span>
                    )}
                  </span>
                  {entry.area !== "Recent" && <span className="shrink-0 text-xs text-muted-foreground">{entry.area === "Pinned" ? entry.area : (entry.category ?? entry.area)}</span>}
                </div>
                <PinButton href={entry.href} title={entry.title} />
              </li>
            ))}
          </ul>

          <p role="status" className={cn("text-center text-sm text-muted-foreground", results.length > 0 ? "sr-only" : "py-6")}>
            {results.length > 0
              ? `${results.length} results`
              : query.trim()
                ? `Nothing matches “${query.trim()}”. Try a tool or area name.`
                : "Type a page or tool name."}
          </p>
          {query.trim() && (
            <Button variant="outline" className="h-11 justify-start" onClick={() => setAsking(query.trim())}>
              <Sparkles className="size-4" aria-hidden="true" />
              <span className="truncate">Ask the assistant</span>
            </Button>
          )}
          <p className="hidden border-t pt-2 text-xs text-muted-foreground sm:block">↑ ↓ to move · Enter to open · Esc to close · ☆ pins a page</p>
          </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
