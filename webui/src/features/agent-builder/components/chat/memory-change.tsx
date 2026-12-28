// src/features/agent-builder/components/chat/memory-change.tsx
/**
 * A change an agent made to memory, profile or dashboard: what it did, the lines
 * removed and added, and Undo.
 */
"use client";

import { useState, useTransition } from "react";
import { Loader2, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { undoMemoryChange } from "../../actions/memory-actions";

interface MemoryChangeOutput {
  message: string;
  changeId: string;
  diff: { old: string; new: string }[];
}

// The older names stay, so changes in earlier chats can still be seen and undone.
const MEMORY_TOOL = /^(md_(edit|add)|memory_(edit|write)|profile_(edit|add)|skill_file_(edit|add)|board_note_(add|edit)|dashboard_(post|resolve))$/;

export function memoryChangeOf(toolName: string, output: unknown): MemoryChangeOutput | null {
  if (!MEMORY_TOOL.test(toolName)) return null;
  const value = output as Partial<MemoryChangeOutput> | null | undefined;
  if (typeof value?.message !== "string" || typeof value.changeId !== "string") return null;
  return { message: value.message, changeId: value.changeId, diff: Array.isArray(value.diff) ? value.diff : [] };
}

export function MemoryChangeView({ change }: { change: MemoryChangeOutput }) {
  const [undone, setUndone] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function undo() {
    start(async () => {
      const result = await undoMemoryChange(change.changeId);
      if (result.ok) setUndone(true);
      setError(result.ok ? "" : result.error);
    });
  }

  return (
    <div className="mt-1.5 space-y-1.5">
      <p className="break-words text-sm">{change.message}</p>
      {change.diff.length > 0 && (
        <div className="max-h-48 overflow-auto rounded-md border font-mono text-xs leading-relaxed">
          {change.diff.map((edit, i) => (
            <div key={i}>
              {edit.old && (
                <del className="block whitespace-pre-wrap break-words bg-destructive/10 px-2 no-underline">- {edit.old}</del>
              )}
              {edit.new && (
                <ins className="block whitespace-pre-wrap break-words bg-emerald-500/10 px-2 no-underline">+ {edit.new}</ins>
              )}
            </div>
          ))}
        </div>
      )}
      {undone ? (
        <p role="status" className="text-muted-foreground">Undone.</p>
      ) : (
        <Button variant="outline" className="h-11 md:h-7" onClick={undo} disabled={pending}>
          {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Undo2 aria-hidden="true" />}
          Undo
        </Button>
      )}
      {error && <p role="alert" className="text-destructive">{error}</p>}
    </div>
  );
}
