"use client";

/** Saved feedback, newest first, each deletable with two taps. */
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { deleteFeedbackAction } from "../actions";
import type { SavedFeedback } from "../types";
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
      <h2 id="saved-heading" className="font-semibold">Your saved feedback</h2>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nothing yet. Finish a practice and its feedback appears here, for example one better line to try next time.
        </p>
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
