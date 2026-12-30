"use client";

/** Saved feedback, newest first, each copyable and deletable with two taps. */
import { useState, useTransition } from "react";
import { NotebookPen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/features/common/components/states";
import { deleteFeedbackAction } from "../actions";
import type { SavedFeedback } from "../types";
import { CopyLine } from "./CopyLine";
import { FeedbackText } from "./FeedbackText";

export function SavedList({ items, onDeleted }: { items: SavedFeedback[]; onDeleted: (id: string) => void }) {
  const [armed, setArmed] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [pending, startTransition] = useTransition();

  const remove = (item: SavedFeedback) => {
    if (armed !== item.id) return setArmed(item.id);
    setError("");
    setStatus("");
    startTransition(async () => {
      try {
        const result = await deleteFeedbackAction(item.id);
        if (!result.ok) return setError(result.error);
        onDeleted(item.id);
        setStatus("Feedback deleted.");
      } catch {
        setError("Could not delete. Try again.");
      }
    });
  };

  return (
    <section aria-labelledby="saved-heading" className="space-y-3 rounded-xl border bg-card p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="saved-heading" className="font-semibold">Your saved feedback</h2>
        {items.length > 0 && <p className="text-xs text-muted-foreground">{items.length} saved</p>}
      </div>
      {items.length === 0 ? (
        <EmptyState icon={NotebookPen} title="No saved feedback yet">
          Finish a practice and its feedback is saved here. For example, after “Job interview”: “A better line: Could I have until
          Friday, and I will send a draft by then?”
        </EmptyState>
      ) : (
        <ul className="space-y-2">
          {items.map((item) => (
            <li key={item.id}>
              <details className="rounded-lg border" onToggle={() => setArmed("")}>
                <summary className="min-h-11 cursor-pointer rounded-lg px-3 py-2 text-sm break-words focus-visible:ring-3 focus-visible:ring-ring">
                  <span className="font-medium">{item.title}</span>
                  <span className="block text-xs text-muted-foreground">{item.createdAt.slice(0, 10)}</span>
                </summary>
                <div className="space-y-3 border-t p-3">
                  <p className="text-xs text-muted-foreground">Written by AI. It can be wrong.</p>
                  <FeedbackText feedback={item} />
                  <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                    <CopyLine text={item.betterLine} label="Copy better line" />
                    <Button
                      type="button"
                      variant={armed === item.id ? "destructive" : "ghost"}
                      className="h-11"
                      disabled={pending}
                      onClick={() => remove(item)}
                      onBlur={() => setArmed("")}
                    >
                      {armed === item.id ? "Tap again to delete" : "Delete"}
                      <span className="sr-only"> feedback for {item.title}, {item.createdAt.slice(0, 10)}</span>
                    </Button>
                  </div>
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
      <p role="status" className="sr-only">{status}</p>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </section>
  );
}
