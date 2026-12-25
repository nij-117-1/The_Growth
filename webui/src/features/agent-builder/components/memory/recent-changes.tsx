/**
 * The latest changes to an agent's memory files or to a shared file, by the user or
 * an agent, with the lines removed and added, and Undo.
 */
"use client";

import { useEffect, useState, useTransition } from "react";
import { Loader2, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { listMemoryChanges, undoMemoryChange } from "../../actions/memory-actions";
import type { MemoryChange } from "../../lib/memory-store";
import type { SharedFile } from "../../lib/memory-text";

interface RecentChangesProps {
  scope: { agentId: string } | { file: SharedFile };
  /** Bump to load the list again. */
  version: number;
  onUndone: () => void;
}

/** Lines of `from` that `to` no longer has, counting repeats. */
function missingLines(from: string, to: string): string[] {
  const left = new Map<string, number>();
  for (const line of to.split("\n")) left.set(line, (left.get(line) ?? 0) + 1);
  return from.split("\n").filter((line) => {
    const count = left.get(line) ?? 0;
    if (count > 0) left.set(line, count - 1);
    return count === 0 && line.trim() !== "";
  });
}

function DiffLines({ change }: { change: MemoryChange }) {
  const removed = missingLines(change.before, change.after);
  const added = missingLines(change.after, change.before);
  if (removed.length + added.length === 0) return <p className="text-xs text-muted-foreground">Only spacing or line order changed.</p>;
  return (
    <div tabIndex={0} className="max-h-40 overflow-y-auto rounded-md border font-mono text-xs wrap-anywhere whitespace-pre-wrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
      {removed.map((line, i) => (
        <div key={`r${i}`} className="bg-destructive/10 px-2 py-0.5 text-destructive">
          <span className="sr-only">Removed: </span>- {line}
        </div>
      ))}
      {added.map((line, i) => (
        <div key={`a${i}`} className="bg-success/10 px-2 py-0.5 text-success">
          <span className="sr-only">Added: </span>+ {line}
        </div>
      ))}
    </div>
  );
}

export function RecentChanges({ scope, version, onUndone }: RecentChangesProps) {
  const agentId = "agentId" in scope ? scope.agentId : null;
  const file = "file" in scope ? scope.file : null;
  const [changes, setChanges] = useState<MemoryChange[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, startBusy] = useTransition();

  useEffect(() => {
    let current = true;
    void listMemoryChanges(file ? { file } : { agentId: agentId! }).then(
      (found) => {
        if (!current) return;
        setChanges(found);
        setFailed(false);
      },
      () => current && setFailed(true),
    );
    return () => {
      current = false;
    };
  }, [agentId, file, version]);

  function undo(id: string) {
    startBusy(async () => {
      try {
        const result = await undoMemoryChange(id);
        if (!result.ok) {
          toast.error(result.error);
          return;
        }
        toast.success("Change undone");
        onUndone();
      } catch {
        toast.error("Could not undo. Try again.");
      }
    });
  }

  return (
    <details className="rounded-lg border">
      <summary className="flex min-h-11 cursor-pointer items-center rounded-lg px-3 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        Recent changes{changes ? ` (${changes.length})` : ""}
      </summary>
      <div className="space-y-3 border-t p-3">
        {failed ? (
          <p role="alert" className="text-sm text-destructive">Could not load changes. Reload the page to try again.</p>
        ) : !changes ? (
          <p role="status" className="text-sm text-muted-foreground">Loading changes…</p>
        ) : changes.length === 0 ? (
          <p className="text-sm text-muted-foreground">No changes yet. Edits by you and by agents show up here.</p>
        ) : (
          <ul className="space-y-4">
            {changes.map((change) => {
              const file = change.file.replace(/^agents\/[^/]+\//, "");
              return (
                <li key={change.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="min-w-0 text-sm wrap-anywhere">
                      <span className="font-medium">{change.actor}</span>{" "}
                      {change.created ? "created" : change.removed ? "removed" : "changed"} {file}
                      <span className="block text-xs text-muted-foreground">{new Date(change.at).toLocaleString()}</span>
                    </p>
                    <Button variant="outline" size="sm" className="h-11 shrink-0 md:h-7" onClick={() => undo(change.id)} disabled={busy} aria-label={`Undo change to ${file} by ${change.actor}`}>
                      {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Undo2 aria-hidden="true" />}
                      Undo
                    </Button>
                  </div>
                  <DiffLines change={change} />
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </details>
  );
}
