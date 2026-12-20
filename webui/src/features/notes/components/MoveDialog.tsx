"use client";

// src/features/notes/components/MoveDialog.tsx
/**
 * Choose a destination folder for a note or folder. This is the keyboard and
 * touch alternative to drag-and-drop, so every move is possible without a mouse.
 */
import { useState, type FormEvent, type KeyboardEvent } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface MoveDialogProps {
  /** Path of the note or folder being moved. */
  itemPath: string;
  /** Every folder path in the notes tree. The top level ("") is added here. */
  folders: string[];
  onOpenChange: (open: boolean) => void;
  /** Returns an error message to show, or null when the move succeeded. */
  onSubmit: (folder: string) => Promise<string | null>;
}

export function MoveDialog({ itemPath, folders, onOpenChange, onSubmit }: MoveDialogProps) {
  const name = itemPath.split("/").pop()?.replace(/\.md$/i, "") ?? itemPath;
  const isNote = /\.md$/i.test(itemPath);
  const currentFolder = itemPath.includes("/") ? itemPath.slice(0, itemPath.lastIndexOf("/")) : "";
  const [selected, setSelected] = useState(currentFolder);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // A folder cannot be moved into itself or into one of its own subfolders.
  const options = ["", ...folders].filter((f) => f !== itemPath && !f.startsWith(itemPath + "/"));

  /** Radio-group keys: arrows move the selection and focus, as in a native radio group. */
  function handleGroupKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const index = options.indexOf(selected);
    const step = event.key === "ArrowDown" ? 1 : -1;
    const next = options[(index + step + options.length) % options.length];
    setSelected(next);
    setError(null);
    requestAnimationFrame(() => {
      document.querySelector<HTMLElement>(`[data-folder-option="${CSS.escape(next || "__root")}"]`)?.focus();
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (selected === currentFolder) return;
    setBusy(true);
    const message = await onSubmit(selected);
    setBusy(false);
    if (message) setError(message);
  }

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Move “{name}”</DialogTitle>
            <DialogDescription>
              {isNote ? "Choose the folder to move this note into." : "Choose the folder to move this folder into."}
            </DialogDescription>
          </DialogHeader>

          <div
            role="radiogroup"
            aria-label="Destination folder"
            onKeyDown={handleGroupKeyDown}
            className="max-h-64 space-y-1 overflow-auto"
          >
            {options.map((folder) => {
              const depth = folder === "" ? 0 : folder.split("/").length;
              const label = folder === "" ? "Top level" : folder.split("/").pop();
              const isSelected = selected === folder;
              return (
                <button
                  key={folder || "__root"}
                  type="button"
                  role="radio"
                  data-folder-option={folder || "__root"}
                  tabIndex={isSelected ? 0 : -1}
                  aria-checked={isSelected}
                  onClick={() => {
                    setSelected(folder);
                    setError(null);
                  }}
                  style={{ paddingLeft: `${depth * 14 + 8}px` }}
                  className={cn(
                    "flex min-h-11 w-full items-center rounded-md py-1.5 pr-2 text-left text-sm focus-visible:ring-2 focus-visible:ring-ring sm:min-h-0",
                    isSelected ? "bg-accent font-medium text-accent-foreground" : "hover:bg-muted",
                  )}
                >
                  <span className="truncate">{label}</span>
                  {folder === currentFolder ? (
                    <span className="ml-2 shrink-0 text-xs text-muted-foreground">(current)</span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy || selected === currentFolder}>
              {busy ? "Moving…" : "Move here"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
