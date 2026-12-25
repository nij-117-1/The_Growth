"use client";

/** Feedback the person chose to save, with a few habits counted over the latest talks. */
import { useState, useTransition } from "react";
import { deleteTalkAction } from "../actions";
import { habitCounts, type SavedTalk } from "../lib/model";
import { TwoTapDelete } from "./TwoTapDelete";

export function SavedTalks({ items, onChange }: { items: SavedTalk[]; onChange: (items: SavedTalk[]) => void }) {
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  if (items.length === 0) return null;

  const remove = (id: string) =>
    startTransition(async () => {
      setError("");
      try {
        const result = await deleteTalkAction(id);
        if (!result.ok) return setError(result.error);
        onChange(result.data);
      } catch {
        setError("Could not delete. Try again.");
      }
    });

  return (
    <section aria-labelledby="saved-talks" className="space-y-3 rounded-xl border bg-card p-4">
      <h2 id="saved-talks" className="font-semibold">Saved feedback</h2>
      <ul className="text-sm">
        {habitCounts(items).map((habit) => (
          <li key={habit.id}>{habit.label}: in {habit.count} of your last {habit.of}</li>
        ))}
      </ul>
      <p className="text-xs text-muted-foreground">Simple word checks (English only), so treat them as clues, not a grade.</p>
      <ul className="space-y-2">
        {items.map((item) => (
          <li key={item.id}>
            <details className="rounded-lg border">
              <summary className="min-h-11 cursor-pointer rounded-lg px-3 py-2 text-sm focus-visible:ring-3 focus-visible:ring-ring">
                {item.who}, {item.createdDay}
              </summary>
              <div className="space-y-2 border-t p-3 text-sm break-words">
                <p><span className="font-medium">What worked:</span> {item.wentWell}</p>
                <p><span className="font-medium">Try instead:</span> {item.tryInstead}</p>
                <p><span className="font-medium">You could say:</span> {item.sayThis}</p>
                <TwoTapDelete what={`feedback from ${item.createdDay}`} disabled={pending} onDelete={() => remove(item.id)} />
              </div>
            </details>
          </li>
        ))}
      </ul>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </section>
  );
}
