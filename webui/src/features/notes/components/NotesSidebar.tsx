"use client";

// src/features/notes/components/NotesSidebar.tsx
/** New note, today's journal, search, pinned notes and the file tree. */
import type { ReactNode } from "react";
import { ArrowDownUp, CalendarDays, FilePlus, FolderPlus, Search, Star, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { VoiceInput } from "@/features/voice";
import { cn } from "@/lib/utils";

interface NotesSidebarProps {
  className?: string;
  /** The quick capture box. */
  capture: ReactNode;
  query: string;
  onQuery: (value: string) => void;
  onNewNote: () => void;
  onNewFolder: () => void;
  onToday: () => void;
  onQuickOpen: () => void;
  onTrash: () => void;
  sortLabel: string;
  onToggleSort: () => void;
  busy: boolean;
  pinned: string[];
  currentPath: string | null;
  onOpenNote: (path: string) => void;
  /** Search results or the file tree. */
  children: ReactNode;
}

export function NotesSidebar(props: NotesSidebarProps) {
  const searching = !!props.query.trim();
  return (
    <aside aria-label="Notes browser" className={cn("flex min-h-0 flex-col rounded-lg border", props.className)}>
      <div className="space-y-2 border-b p-2">
        {props.capture}
        <div className="flex gap-2">
          <Button type="button" className="min-h-11 flex-1 lg:min-h-8" disabled={props.busy} onClick={props.onNewNote}>
            <FilePlus aria-hidden="true" className="h-4 w-4" />
            New note
          </Button>
          <Button type="button" variant="outline" className="min-h-11 lg:min-h-8" disabled={props.busy} onClick={props.onToday} title="Open today’s journal note">
            <CalendarDays aria-hidden="true" className="h-4 w-4" />
            Today
          </Button>
        </div>
        <div className="relative">
          <label htmlFor="notes-search" className="sr-only">
            Search all notes
          </label>
          <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-2 z-10 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          {/* type="text": the browser's own clear button would sit under the mic. */}
          <VoiceInput
            id="notes-search"
            type="text"
            enterKeyHint="search"
            autoComplete="off"
            value={props.query}
            placeholder="Search all notes"
            onChange={(e) => props.onQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && props.onQuery("")}
            className="pl-8"
          />
        </div>
        {searching ? (
          <Button type="button" variant="ghost" size="sm" className="min-h-11 w-full lg:min-h-0" onClick={() => props.onQuery("")}>
            <X aria-hidden="true" className="h-4 w-4" />
            Clear search
          </Button>
        ) : null}
      </div>

      {!searching && props.pinned.length > 0 ? (
        <div className="max-h-40 shrink-0 overflow-auto border-b p-1">
          <h2 className="px-2 py-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Pinned</h2>
          <ul>
            {props.pinned.map((path) => (
              <li key={path}>
                <button
                  type="button"
                  onClick={() => props.onOpenNote(path)}
                  aria-current={path === props.currentPath ? "true" : undefined}
                  className={cn(
                    "flex min-h-11 w-full items-center gap-1.5 rounded px-2 text-left text-sm focus-visible:ring-2 focus-visible:ring-ring lg:min-h-8",
                    path === props.currentPath ? "bg-accent font-medium" : "hover:bg-muted",
                  )}
                >
                  <Star aria-hidden="true" className="h-3 w-3 shrink-0 fill-current text-warning" />
                  <span className="truncate">{path.replace(/\.md$/i, "")}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="min-h-0 flex-1 overflow-auto p-1">{props.children}</div>

      <div className="flex items-center gap-1 border-t p-1">
        {[
          { label: "New folder", icon: FolderPlus, onClick: props.onNewFolder },
          { label: props.sortLabel, icon: ArrowDownUp, onClick: props.onToggleSort },
          { label: "Find a note by name (Ctrl/⌘+O)", icon: Search, onClick: props.onQuickOpen },
          { label: "Open trash", icon: Trash2, onClick: props.onTrash },
        ].map(({ label, icon: Icon, onClick }) => (
          <Button key={label} type="button" variant="ghost" size="icon" className="size-11 lg:size-8" aria-label={label} title={label} onClick={onClick}>
            <Icon aria-hidden="true" className="h-4 w-4" />
          </Button>
        ))}
        <details className="relative ml-auto text-xs text-muted-foreground max-lg:hidden">
          <summary className="cursor-pointer list-none rounded px-2 py-1 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">
            Shortcuts
          </summary>
          <ul className="absolute right-0 bottom-full z-20 mb-1 w-64 space-y-1 rounded-md border bg-popover p-3 text-popover-foreground shadow-lg">
            <li>Ctrl/⌘+O: find a note</li>
            <li>Ctrl/⌘+S: save now</li>
            <li>Ctrl/⌘+B, I: bold, italic</li>
            <li>In the list: F2 rename, M move, Delete trash</li>
            <li>Ctrl/⌘+click a [[link]] to open it</li>
          </ul>
        </details>
      </div>
    </aside>
  );
}
