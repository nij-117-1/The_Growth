"use client";

// src/features/notes/components/RecentlyDeletedDialog.tsx
/** Lists items in the notes trash so the user can put them back where they were. */
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { TrashItem } from "../types";

interface RecentlyDeletedDialogProps {
  items: TrashItem[];
  onOpenChange: (open: boolean) => void;
  /** Restores one item. Returns an error message, or null when it worked. */
  onRestore: (id: string) => Promise<string | null>;
}

function stripMd(path: string): string {
  return path.replace(/\.md$/i, "");
}

export function RecentlyDeletedDialog({ items, onOpenChange, onRestore }: RecentlyDeletedDialogProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [remaining, setRemaining] = useState(items);

  async function restore(id: string) {
    setBusyId(id);
    setError(null);
    const message = await onRestore(id);
    setBusyId(null);
    if (message) setError(message);
    else setRemaining((prev) => prev.filter((item) => item.id !== id));
  }

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Trash</DialogTitle>
          <DialogDescription>
            Items stay here until you restore them. Restoring puts them back in their original folder.
          </DialogDescription>
        </DialogHeader>

        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}

        {remaining.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Nothing is in the trash. Notes and folders you delete appear here.
          </p>
        ) : (
          <ul aria-label="Deleted items" className="max-h-80 space-y-2 overflow-auto">
            {remaining.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 rounded-md border p-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">
                    {stripMd(item.originalPath.split("/").pop() ?? item.originalPath)}
                    {item.kind === "folder" ? <span className="font-normal text-muted-foreground"> (folder)</span> : null}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {stripMd(item.originalPath)} · deleted{" "}
                    {new Date(item.deletedAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="min-h-11 shrink-0 sm:min-h-0"
                  disabled={busyId !== null}
                  onClick={() => restore(item.id)}
                  aria-label={`Restore ${stripMd(item.originalPath.split("/").pop() ?? item.originalPath)}`}
                >
                  {busyId === item.id ? "Restoring…" : "Restore"}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
