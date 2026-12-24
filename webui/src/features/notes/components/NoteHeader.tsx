"use client";

// src/features/notes/components/NoteHeader.tsx
/**
 * Everything above the open note: back / file list, the editable title, save status,
 * Write or Read, pin, the More menu, and the formatting toolbar.
 */
import { useState } from "react";
import {
  ArrowLeft, Bold, BookOpen, Download, FolderInput, Heading, Info, Italic, Link as LinkIcon, List,
  ListTodo, MoreHorizontal, PanelLeft, PenLine, Printer, Star, Trash2, Copy,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MicButton } from "@/features/voice/components/MicButton";
import { cn } from "@/lib/utils";
import { nameError } from "../lib/markdown-prep";
import type { FormatKind } from "./format";

export type ViewMode = "edit" | "split" | "preview" | "live";
export type SaveStatus = "saved" | "unsaved" | "saving" | "conflict" | "error";

const STATUS_TEXT: Record<SaveStatus, string> = {
  saved: "Saved",
  unsaved: "Editing…",
  saving: "Saving…",
  conflict: "Changed on disk",
  error: "Not saved",
};

const FORMATS = [
  { kind: "heading", label: "Heading", icon: Heading },
  { kind: "bold", label: "Bold (Ctrl/⌘+B)", icon: Bold },
  { kind: "italic", label: "Italic (Ctrl/⌘+I)", icon: Italic },
  { kind: "list", label: "Bulleted list", icon: List },
  { kind: "todo", label: "To-do", icon: ListTodo },
  { kind: "link", label: "Link", icon: LinkIcon },
] as const;

const ICON_BUTTON = "size-11 shrink-0 sm:size-8";

/** The note's name. Enter or leaving the field renames the file; Escape puts it back. */
function TitleField({
  path,
  autoSelect,
  onRename,
  onDone,
}: {
  path: string;
  autoSelect: boolean;
  onRename: (name: string) => Promise<string | null>;
  onDone: () => void;
}) {
  const name = path.split("/").pop()?.replace(/\.md$/i, "") ?? "";
  const [value, setValue] = useState(name);
  const [error, setError] = useState<string | null>(null);

  async function commit() {
    const next = value.trim();
    if (next === name) {
      setError(null);
      return true;
    }
    const failure = nameError(next) ?? (await onRename(next));
    setError(failure);
    return !failure;
  }

  return (
    // A minimum width: narrow screens wrap the buttons below instead of squeezing the title away.
    <div className="min-w-40 flex-1">
      <label htmlFor="note-title" className="sr-only">
        Note title
      </label>
      <input
        id="note-title"
        value={value}
        maxLength={120}
        autoComplete="off"
        enterKeyHint="done"
        autoFocus={autoSelect}
        onFocus={(e) => autoSelect && e.currentTarget.select()}
        onChange={(e) => {
          setValue(e.target.value);
          setError(null);
        }}
        onBlur={() => void commit()}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            void commit().then((ok) => ok && onDone());
          } else if (e.key === "Escape") {
            setValue(name);
            setError(null);
          }
        }}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "note-title-error" : undefined}
        className="w-full truncate rounded-md border border-transparent bg-transparent px-2 py-1 text-lg font-semibold outline-none hover:border-border focus:border-ring aria-invalid:border-destructive"
      />
      {error ? (
        <p id="note-title-error" role="alert" className="px-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

interface NoteHeaderProps {
  path: string;
  status: SaveStatus;
  mode: ViewMode;
  pinned: boolean;
  treeOpen: boolean;
  /** True just after a new note, so the title is ready to type over. */
  selectTitle: boolean;
  onToggleTree: () => void;
  onRename: (name: string) => Promise<string | null>;
  onTitleDone: () => void;
  onMode: (mode: ViewMode) => void;
  onPin: () => void;
  onMove: () => void;
  onCopy: () => void;
  onExport: () => void;
  onDelete: () => void;
  onDetails: () => void;
  onFormat: (kind: FormatKind) => void;
  onDictate: (text: string) => void;
}

export function NoteHeader(props: NoteHeaderProps) {
  const { path, status, mode, pinned, treeOpen } = props;
  const reading = mode === "preview";
  const folder = path.includes("/") ? path.slice(0, path.lastIndexOf("/")) : "";

  return (
    <div className="border-b">
      <div className="flex flex-wrap items-center gap-1 p-2">
        <Button type="button" variant="ghost" size="icon" className={cn(ICON_BUTTON, "lg:hidden")} aria-label="Back to all notes" onClick={props.onToggleTree}>
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={cn(ICON_BUTTON, "hidden lg:inline-flex")}
          aria-label={treeOpen ? "Hide note list" : "Show note list"}
          title={treeOpen ? "Hide note list" : "Show note list"}
          onClick={props.onToggleTree}
        >
          <PanelLeft aria-hidden="true" className="h-4 w-4" />
        </Button>
        <TitleField key={path} path={path} autoSelect={props.selectTitle} onRename={props.onRename} onDone={props.onTitleDone} />

        <div className="ml-auto flex items-center gap-1">
          <span
            role="status"
            className={cn("px-1 text-xs", status === "error" || status === "conflict" ? "text-destructive" : "text-muted-foreground")}
          >
            {STATUS_TEXT[status]}
          </span>
          <div role="group" aria-label="Write or read" className="flex rounded-md border">
            {[
              { value: "live" as const, label: "Write", icon: PenLine, active: !reading },
              { value: "preview" as const, label: "Read", icon: BookOpen, active: reading },
            ].map(({ value, label, icon: Icon, active }) => (
              <button
                key={value}
                type="button"
                aria-pressed={active}
                aria-label={label}
                onClick={() => props.onMode(value)}
                className={cn(
                  "flex min-h-11 min-w-11 items-center justify-center gap-1.5 px-3 text-sm first:rounded-l-md last:rounded-r-md focus-visible:ring-2 focus-visible:ring-ring sm:min-h-8",
                  active ? "bg-accent font-medium text-accent-foreground" : "hover:bg-muted",
                )}
              >
                <Icon aria-hidden="true" className="h-4 w-4" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>
          <Button type="button" variant="ghost" size="icon" className={ICON_BUTTON} aria-pressed={pinned} aria-label={pinned ? "Unpin note" : "Pin note"} title={pinned ? "Unpin note" : "Pin note"} onClick={props.onPin}>
            <Star aria-hidden="true" className={cn("h-4 w-4", pinned && "fill-current text-warning")} />
          </Button>
          <Button type="button" variant="ghost" size="icon" className={cn(ICON_BUTTON, "xl:hidden")} aria-label="Outline, links and tags" title="Outline, links and tags" onClick={props.onDetails}>
            <Info aria-hidden="true" className="h-4 w-4" />
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="ghost" size="icon" className={ICON_BUTTON} aria-label="More note actions">
                <MoreHorizontal aria-hidden="true" className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-52">
              <DropdownMenuRadioGroup value={mode} onValueChange={(v) => props.onMode(v as ViewMode)}>
                <DropdownMenuRadioItem value="live">Formatted writing</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="edit">Markdown source</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="split" className="max-md:hidden">Side by side</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={props.onMove}>
                <FolderInput aria-hidden="true" className="h-4 w-4" />
                Move to folder…
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={props.onCopy}>
                <Copy aria-hidden="true" className="h-4 w-4" />
                Copy Markdown
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={props.onExport}>
                <Download aria-hidden="true" className="h-4 w-4" />
                Export as .md
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => window.print()}>
                <Printer aria-hidden="true" className="h-4 w-4" />
                Print or save as PDF
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={props.onDelete}>
                <Trash2 aria-hidden="true" className="h-4 w-4" />
                Move to trash
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {folder ? <p className="truncate px-4 pb-1 text-xs text-muted-foreground">In {folder}</p> : null}

      {reading ? null : (
        <div role="toolbar" aria-label="Formatting" className="flex items-center gap-0.5 overflow-x-auto border-t px-2 py-1">
          {FORMATS.map(({ kind, label, icon: Icon }) => (
            <Button
              key={kind}
              type="button"
              variant="ghost"
              size="icon"
              className={ICON_BUTTON}
              aria-label={label}
              title={label}
              // Keeps the text selection while the button is pressed.
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => props.onFormat(kind)}
            >
              <Icon aria-hidden="true" className="h-4 w-4" />
            </Button>
          ))}
          <MicButton fieldLabel="note" onText={props.onDictate} />
        </div>
      )}
    </div>
  );
}
